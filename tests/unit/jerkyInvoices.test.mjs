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
  return { did,
    markPaidCore: async (d, b, o) => { did.payments.push({ id: b.id, date: o.paidDate, requestId: o.requestId }); const r = db.T.store_invoices.find((x) => x.id === b.id); r.status = 'paid'; r.paid_date = o.paidDate; return { status: 200, body: { ok: true, qb: true, paymentId: 'P1' } } },
    storePricingCore: async (d, q) => ({ status: 200, body: pricing || { store: 'Kosher West', customer: { id: '7', name: 'Kosher West', email: 'ap@kosherwest.example' }, matchError: null, last: { docNumber: '1052', txnDate: '2026-12-01', total: 1650, lines: [{ item: 'Beef Jerky Original 3oz', itemId: 'I1', qty: 300, unitPrice: 5.5 }] }, items } }),
    createInvoiceCore: async (d, b, o) => { did.invoices.push({ ...b, requestId: o.requestId }); db.T.store_invoices.push({ id: 'new-' + did.invoices.length, partner_id: b.partnerId, amount: 1, status: 'unpaid' }); if (b.send) did.emails.push(b.email); return { status: 200, body: { ok: true, docNumber: '1060', total: b.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0), sent: !!b.send, sendError: null, invoiceId: 'new-1', saveError: null } } },
    sendInvoiceCore: async (d, b, o = {}) => { const to = b.email || 'ap@kosherwest.example'; if (o.dryRun) return { status: 200, body: { ok: true, dryRun: true, to } }; did.emails.push(to); db.T.store_invoices.find((x) => x.id === b.id).sent_at = 'now'; return { status: 200, body: { ok: true, to } } },
  }
}
let db = makeDb(seed()), ops = fakeOps(db)

// listing / finding
let l = await listInvoices(db, {}); assert.equal(l.count, 3); assert.equal(l.total, 3600)
assert.equal((await listInvoices(db, { store: 'kosher west' })).count, 2);
assert.ok(!('emailed' in l.invoices[0]) && l.invoices.filter((i) => 'emailed_from_app_on' in i).length === 1, 'never claims an invoice was not emailed'); assert.equal((await listInvoices(db, { status: 'all' })).count, 4)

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
assert.ok(/WILL BE EMAILED to ap@kosherwest.example/.test(p.email)); assert.equal(p.total, 70); assert.equal(p.lines[0].price_from, 'he gave it')
r = await createInvoice(db, { store: 'Kosher West', lines: [{ quantity: 10, item: 'teriyaki', unit_price: 7 }], email_it: true, confirm_token: p.confirm_token }, ops); assert.equal(r.emailed, 'ap@kosherwest.example')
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
assert.ok((await sendInvoice(db, { invoice: '1041', confirm_token: p.confirm_token }, ops)).error); assert.equal(ops.did.emails.length, 1)
p = await sendInvoice(db, { invoice: '1053' }, ops)
assert.ok((await sendInvoice(db, { invoice: '1053', email_to: 'someone@else.example', confirm_token: p.confirm_token }, ops)).error, 'cannot redirect the email after the read-back'); assert.equal(ops.did.emails.length, 1)
// QuickBooks down → clear failure
const downOps = { ...ops, markPaidCore: async () => ({ status: 409, body: { error: 'Reconnect QuickBooks.' } }) }
p = await markInvoicePaid(db, { invoice: '1053' }, downOps); r = await markInvoicePaid(db, { invoice: '1053', confirm_token: p.confirm_token }, downOps); assert.ok(r.error && r.needs_quickbooks_reconnect)
console.log('invoices: list, pay, create, email — read-back, replay and tamper checks ok')
