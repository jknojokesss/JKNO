import assert from 'assert'
import { listInvoices, markInvoicePaid, invoiceOptions, createInvoice, sendInvoice } from '../../lib/jerkyInvoiceTools.js'
import { todayET, addDays } from '../../lib/jerkyChecks.js'
import { makeDb } from './fakeDb.mjs'

const T = todayET()
const seed = () => ({
  consignment_partners: [{ id: 'kw', store: 'Kosher West', type: 'invoice', qb_customer_id: '7' }, { id: 'zk', store: 'Zip K', type: 'invoice', qb_customer_id: '9' }, { id: 'ss', store: 'Super Stop', type: 'consignment' }],
  store_profiles: [],
  store_invoices: [
    { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', partner_id: 'kw', inv_date: '2026-11-01', amount: 1650, status: 'unpaid', qb_invoice_id: 'Q1', qb_doc_number: '1041', sent_at: null },
    { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', partner_id: 'kw', inv_date: '2026-12-01', amount: 1650, status: 'unpaid', qb_invoice_id: 'Q2', qb_doc_number: '1052', sent_at: '2026-12-01T10:00:00Z' },
    { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', partner_id: 'zk', inv_date: '2026-12-02', amount: 300, status: 'unpaid', qb_invoice_id: 'Q3', qb_doc_number: '1053', sent_at: null },
    { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', partner_id: 'zk', inv_date: '2026-10-02', amount: 200, status: 'paid', paid_date: '2026-11-01', qb_invoice_id: 'Q4', qb_doc_number: '1020' },
  ],
})
// stand-in for QuickBooks: records every real-world side effect it is asked for
function fakeOps(db, { pricing } = {}) {
  const did = { payments: [], invoices: [], emails: [] }
  const items = [{ id: 'I1', name: 'Beef Jerky Original 3oz', unitPrice: 6 }, { id: 'I2', name: 'Beef Jerky Teriyaki 3oz', unitPrice: 6 }]
  const names = () => new Map(db.T.consignment_partners.map((p) => [p.id, p.store]))
  const live = async () => ({ unlinked_customers: [], invoices: db.T.store_invoices.map((r) => ({ qb_id: r.qb_invoice_id || r.id, row_id: r.id, number: r.qb_doc_number || null, customer: names().get(r.partner_id), partner_id: r.partner_id, store: names().get(r.partner_id), date: r.inv_date, due: r.due_date || null, total: Number(r.amount), balance: r.status === 'paid' ? 0 : Number(r.balance ?? r.amount), status: r.status, paid_date: r.paid_date || null, emailed_from_app_on: r.sent_at ? String(r.sent_at).slice(0, 10) : null })) })
  return { did, live, forget: () => {},
    markPaidCore: async (d, b, o) => { did.payments.push({ id: b.id, date: o.paidDate, requestId: o.requestId }); const r = db.T.store_invoices.find((x) => x.id === b.id); r.status = 'paid'; r.paid_date = o.paidDate; return { status: 200, body: { ok: true, qb: true, paymentId: 'P1' } } },
    storePricingCore: async (d, q) => ({ status: 200, body: pricing || { store: 'Kosher West', customer: { id: '7', name: 'Kosher West', email: 'ap@kosherwest.example' }, matchError: null, last: { docNumber: '1052', txnDate: '2026-12-01', total: 1650, lines: [{ item: 'Beef Jerky Original 3oz', itemId: 'I1', qty: 300, unitPrice: 5.5 }] }, items } }),
    createInvoiceCore: async (d, b, o) => { did.invoices.push({ ...b, requestId: o.requestId, via: o.via }); if (!did.ghost) db.T.store_invoices.push({ id: 'new-' + did.invoices.length, partner_id: b.partnerId, amount: 1, status: 'unpaid', qb_invoice_id: 'QN' + did.invoices.length, qb_doc_number: '1060' }); if (b.send) did.emails.push(b.email); return { status: 200, body: { ok: true, docNumber: '1060', qbId: 'QN' + did.invoices.length, total: b.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0), sent: !!b.send, sendError: null, invoiceId: 'new-1', saveError: null } } },
    sendInvoiceCore: async (d, b, o = {}) => { const to = b.email || 'ap@kosherwest.example'; did.via = o.via; if (o.dryRun) return { status: 200, body: { ok: true, dryRun: true, to } }; did.emails.push(to); db.T.store_invoices.find((x) => x.id === b.id).sent_at = 'now'; return { status: 200, body: { ok: true, to } } },
  }
}
let db = makeDb(seed()), ops = fakeOps(db)

// listing / finding
let l = await listInvoices(db, {}, ops); assert.equal(l.count, 3); assert.equal(l.total_owed, 3600); assert.equal(l.source, 'QuickBooks, live')
assert.equal((await listInvoices(db, { store: 'kosher west' }, ops)).count, 2);
assert.ok(!('emailed' in l.invoices[0]) && l.invoices.filter((i) => i.emailed === true).length === 1 && !l.invoices.some((i) => i.emailed === false), 'never claims an invoice was not emailed'); assert.equal((await listInvoices(db, { status: 'all' }, ops)).count, 4)

// mark paid: by number, read-back first, one payment only
let p = await markInvoicePaid(db, { invoice: '#1041' }, ops); assert.ok(p.preview && /QuickBooks/.test(p.will_do)); assert.equal(ops.did.payments.length, 0, 'preview posts nothing to QuickBooks')
let r = await markInvoicePaid(db, { invoice: '1041', confirm_token: p.confirm_token }, ops); assert.ok(r.paid, JSON.stringify(r)); assert.equal(ops.did.payments.length, 1); assert.equal(ops.did.payments[0].date, T)
assert.ok((await markInvoicePaid(db, { invoice: '1041', confirm_token: p.confirm_token }, ops)).already_paid); assert.equal(ops.did.payments.length, 1, 'a replay cannot pay twice')
// token for one invoice cannot pay another
p = await markInvoicePaid(db, { invoice: '1053' }, ops)
assert.ok((await markInvoicePaid(db, { invoice: '1052', confirm_token: p.confirm_token }, ops)).error); assert.equal(ops.did.payments.length, 1)
// ...nor with a different date than was read back
assert.ok((await markInvoicePaid(db, { invoice: '1053', paid_date: addDays(T, -3), confirm_token: p.confirm_token }, ops)).error)
assert.ok((await markInvoicePaid(db, { invoice: '1053', paid_date: addDays(T, 5) }, ops)).error, 'a future date is a post-dated check, not a payment')
// "the Kosher West one" when it has exactly one unpaid; ask when a store has several
assert.ok((await markInvoicePaid(db, { invoice: 'Kosher West' }, ops)).preview)
db = makeDb(seed()); ops = fakeOps(db)
assert.ok((await markInvoicePaid(db, { invoice: 'kosher west' }, ops)).needs_choice); assert.ok((await markInvoicePaid(db, { invoice: '9999' }, ops)).error)
// stable QuickBooks request id for the same confirmed action (Intuit dedupes on it)
p = await markInvoicePaid(db, { invoice: '1041' }, ops); await markInvoicePaid(db, { invoice: '1041', confirm_token: p.confirm_token }, ops)
assert.ok(/^jm-c-[0-9a-f]{32}$/.test(ops.did.payments[0].requestId))
// 12/15 regression: the SAME invoice asked for again (same store, qty, date, memo, same
// number of invoices on file) must be a NEW QuickBooks request, never a replay of the old one
{ const d2 = makeDb(seed()), o2 = fakeOps(d2), args = { store: 'Kosher West', lines: [{ quantity: 1 }], memo: 'CONNECTOR TEST - delete' }
  const p1 = await createInvoice(d2, args, o2); const r1 = await createInvoice(d2, { ...args, confirm_token: p1.confirm_token }, o2); assert.ok(r1.created && r1.confirmed_in_quickbooks, JSON.stringify(r1))
  d2.T.store_invoices.pop()                                   // the test invoice is deleted again → identical state
  const p2 = await createInvoice(d2, args, o2); const r2 = await createInvoice(d2, { ...args, confirm_token: p2.confirm_token }, o2); assert.ok(r2.created)
  assert.notEqual(o2.did.invoices[0].requestId, o2.did.invoices[1].requestId, 'a fresh preview is a fresh QuickBooks request')
  // QuickBooks says yes but the invoice is not there when read back → NOT reported as created
  d2.T.store_invoices.pop(); o2.did.ghost = true
  const p3 = await createInvoice(d2, args, o2); const r3 = await createInvoice(d2, { ...args, confirm_token: p3.confirm_token }, o2)
  assert.ok(r3.error && r3.unconfirmed && !r3.created, 'no "created" without a read-back: ' + JSON.stringify(r3)) }
// paid is only reported once QuickBooks shows it paid
{ const d3 = makeDb(seed()), o3 = fakeOps(d3); o3.markPaidCore = async () => ({ status: 200, body: { ok: true, qb: true, paymentId: 'stale' } })   // says ok, changes nothing
  const pp = await markInvoicePaid(d3, { invoice: '1041' }, o3); const rr = await markInvoicePaid(d3, { invoice: '1041', confirm_token: pp.confirm_token }, o3)
  assert.ok(rr.error && rr.unconfirmed && !rr.paid) }

// create invoice: defaults from the store's last invoice, read-back, single creation
db = makeDb(seed()); ops = fakeOps(db)
assert.ok((await createInvoice(db, { store: 'Kosher West' }, ops)).error)
p = await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 300 }] }, ops)
assert.ok(p.preview); assert.equal(p.total, 1650); assert.equal(p.lines[0].item, 'Beef Jerky Original 3oz'); assert.equal(p.lines[0].unit_price, 5.5); assert.equal(p.email, 'will NOT be emailed'); assert.equal(ops.did.invoices.length, 0)
r = await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 300 }], confirm_token: p.confirm_token }, ops); assert.ok(r.created, JSON.stringify(r))
assert.equal(ops.did.invoices.length, 1); assert.equal(ops.did.invoices[0].customerId, '7'); assert.equal(ops.did.invoices[0].send, false); assert.equal(ops.did.emails.length, 0)
assert.ok(!('price_from' in ops.did.invoices[0].lines[0]))
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 300 }], confirm_token: p.confirm_token }, ops)).error); assert.equal(ops.did.invoices.length, 1, 'a replay cannot create a second invoice')
// cannot preview 300 and create 3000
p = await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 300 }] }, ops)
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 3000 }], confirm_token: p.confirm_token }, ops)).error)
// email is explicit, shown, and cannot be switched on between preview and confirm
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 300 }], email_it: true, confirm_token: p.confirm_token }, ops)).error); assert.equal(ops.did.emails.length, 0)
p = await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 10, item: 'teriyaki', unit_price: 7 }], email_it: true }, ops)
assert.ok(/WILL BE EMAILED to ap@kosherwest.example through QuickBooks/.test(p.email)); assert.equal(p.total, 70); assert.equal(p.lines[0].price_from, 'he gave it')
r = await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 10, item: 'teriyaki', unit_price: 7 }], email_it: true, confirm_token: p.confirm_token }, ops); assert.equal(r.emailed, 'ap@kosherwest.example'); assert.equal(ops.did.invoices.at(-1).via, 'quickbooks')
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 5, item: 'beef jerky' }] }, ops)).needs_choice, 'ambiguous item → ask')
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 0 }] }, ops)).error)
const noCust = fakeOps(db, { pricing: { customer: null, matchError: 'No QuickBooks customer matches.', last: null, items: [] } })
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 5 }] }, noCust)).error)
const noEmail = fakeOps(db, { pricing: { customer: { id: '7', name: 'Kosher West', email: null }, last: { lines: [{ item: 'A', itemId: 'I1', qty: 1, unitPrice: 5 }] }, items: [{ id: 'I1', name: 'A', unitPrice: 5 }] } })
assert.ok((await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 5 }], email_it: true }, noEmail)).needs_decision)
assert.ok((await invoiceOptions(db, { store: 'Kosher West' }, ops)).last_invoice.lines[0].unit_price === 5.5)

// send: shows the real recipient first, sends once per confirmation
db = makeDb(seed()); ops = fakeOps(db)
p = await sendInvoice(db, { invoice: '1041' }, ops); assert.ok(p.preview && /ap@kosherwest.example/.test(p.will_do)); assert.equal(ops.did.emails.length, 0)
r = await sendInvoice(db, { invoice: '1041', confirm_token: p.confirm_token }, ops); assert.equal(r.emailed_to, 'ap@kosherwest.example'); assert.equal(ops.did.emails.length, 1)
assert.equal(ops.did.via, 'quickbooks'); assert.equal(r.sent_through, 'QuickBooks'); assert.ok(/through QuickBooks/.test(p.will_do))
const ov = await sendInvoice(db, { invoice: '1052', email_to: 'owner@store.example' }, ops); assert.ok(/owner@store.example also becomes the email on this invoice/.test(ov.will_do), 'the override is spelled out')
assert.ok((await sendInvoice(db, { invoice: '1041', confirm_token: p.confirm_token }, ops)).error); assert.equal(ops.did.emails.length, 1)
p = await sendInvoice(db, { invoice: '1053' }, ops)
assert.ok((await sendInvoice(db, { invoice: '1053', email_to: 'someone@else.example', confirm_token: p.confirm_token }, ops)).error, 'cannot redirect the email after the read-back'); assert.equal(ops.did.emails.length, 1)
// QuickBooks down → clear failure
const downOps = { ...ops, live: ops.live, markPaidCore: async () => ({ status: 409, body: { error: 'Reconnect QuickBooks.' } }) }
p = await markInvoicePaid(db, { invoice: '1053' }, downOps); r = await markInvoicePaid(db, { invoice: '1053', confirm_token: p.confirm_token }, downOps); assert.ok(r.error && r.needs_quickbooks_reconnect)
// partly paid: the read-back and the payment are for the open balance, not the invoice total
db = makeDb(seed()); db.T.store_invoices[2].amount = 425.5; db.T.store_invoices[2].balance = 87; ops = fakeOps(db)
l = await listInvoices(db, { store: 'Zip K' }, ops); assert.equal(l.invoices[0].owed, 87); assert.equal(l.invoices[0].partly_paid, 338.5); assert.equal(l.total_owed, 87)
p = await markInvoicePaid(db, { invoice: '1053' }, ops); assert.ok(/\$87\.00/.test(p.will_do) && /already paid/.test(p.will_do), p.will_do)
// QuickBooks unreachable → says so; never an invoice list from stale rows
const qbDown = { ...ops, live: async () => { throw new Error('token expired') } }
r = await listInvoices(db, {}, qbDown); assert.ok(r.error && /QuickBooks/.test(r.error) && !r.invoices)
assert.ok((await markInvoicePaid(db, { invoice: '1053' }, qbDown)).error)
// a QuickBooks customer with no store in the app is listed, but can't be paid by chat
const unl = { ...ops, live: async () => ({ unlinked_customers: [{ customer: 'Tessler Catering', owed: 280 }], invoices: [{ qb_id: 'Q9', row_id: null, number: '1386', customer: 'Tessler Catering', partner_id: null, store: null, date: '2026-10-29', due: '2026-11-28', total: 280, balance: 280, status: 'unpaid', paid_date: null }] }) }
l = await listInvoices(db, {}, unl); assert.equal(l.invoices[0].store, 'Tessler Catering'); assert.ok(l.invoices[0].not_linked_to_a_store); assert.equal(l.not_linked_to_a_store[0].owed, 280)
assert.equal((await listInvoices(db, { store: 'tessler' }, unl)).count, 1)
assert.ok(/isn't linked/.test((await markInvoicePaid(db, { invoice: '1386' }, unl)).error))
console.log('invoices: list, pay, create, email — read-back, replay and tamper checks ok')
