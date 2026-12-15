// The 12/15 report, as a test: the app's invoice table had drifted from
// QuickBooks. Every case below is one of the things that was wrong that day.
import assert from 'assert'
import { shape, liveInvoices, forgetLiveInvoices, withRetry } from '../../lib/jerkyQboInvoices.js'
import { lateStores, payTimeStats, dailyBrief, todayET, addDays } from '../../lib/jerkyChecks.js'
import { makeDb } from './fakeDb.mjs'

const T = todayET(), d = (n) => addDays(T, n), since = d(-540)
const inv = (Id, DocNumber, cust, name, TxnDate, TotalAmt, Balance, DueDate) => ({ Id, DocNumber, CustomerRef: { value: cust, name }, TxnDate, DueDate: DueDate || addDays(TxnDate, 30), TotalAmt, Balance, Line: [{ DetailType: 'SalesItemLineDetail', Description: '2oz bag', SalesItemLineDetail: { Qty: 10, UnitPrice: TotalAmt / 10, ItemRef: { value: 'I1', name: '2oz bag' } } }] })
const pay = (TxnDate, ...invIds) => ({ TxnDate, Line: invIds.map((id) => ({ LinkedTxn: [{ TxnId: id, TxnType: 'Invoice' }] })) })
const qb = () => ({
  customers: [{ id: '10', name: 'Kosher West' }, { id: '20', name: 'Frieds Gourmet' }, { id: '30', name: 'Seasons - Lakewood' }, { id: '40', name: 'Tessler Catering' }, { id: '50', name: 'Lakewood Exxon - Kennedy' }, { id: '60', name: 'Manko Grocery' }],
  invoices: [
    inv('101', '1362', '10', 'Kosher West', d(-78), 862.5, 0),            // app said unpaid; paid in QuickBooks
    inv('102', '1381', '10', 'Kosher West', d(-57), 1150, 0),             // same, paid by a later payment
    inv('103', '1356', '20', 'Frieds Gourmet', d(-89), 425.5, 87),        // partly paid: $87 left
    inv('104', '1396', '10', 'Kosher West', d(-34), 632.5, 632.5),        // created after the last sync: missing in the app
    inv('105', '1411', '30', 'Seasons - Lakewood', d(-11), 1046.5, 1046.5), // store tagged consignment, invoiced in QuickBooks
    inv('106', '1386', '40', 'Tessler Catering', d(-47), 280, 280),       // a customer that is not a store
    inv('107', '1402', '50', 'Lakewood Exxon - Kennedy', d(-22), 418, 418), // name too different to tie to a store safely
    inv('108', '1204', '60', 'Manko Grocery', d(-285), 230, 230),         // genuinely old and open
    inv('109', '0900', '10', 'Kosher West', d(-700), 50, 50),             // open and older than the window: still counted
  ],
  payments: [pay(d(-48), '101'), pay(d(-40), '102'), pay(d(-20), '102'), pay(d(-45), '103')],
})
const partners = () => [
  { id: 'kw', store: 'Kosher West', type: 'consignment', qb_customer_id: null }, { id: 'fg', store: 'Frieds Gourmet', type: 'invoice', qb_customer_id: '20' },
  { id: 'sl', store: 'Seasons Lakewood', type: 'consignment', qb_customer_id: null }, { id: 'ex', store: 'Exxon Madison', type: 'invoice', qb_customer_id: null },
  { id: 'mk', store: 'Manko', type: 'invoice', qb_customer_id: null },
]
const rows = () => [
  { id: 'r1', partner_id: 'kw', qb_invoice_id: '101', qb_doc_number: '1362', inv_date: d(-78), due_date: d(-48), amount: 862.5, status: 'unpaid', paid_date: null },
  { id: 'r2', partner_id: 'kw', qb_invoice_id: '102', qb_doc_number: '1381', inv_date: d(-57), due_date: d(-27), amount: 1150, status: 'unpaid', paid_date: null },
  { id: 'r3', partner_id: 'fg', qb_invoice_id: '103', qb_doc_number: '1356', inv_date: d(-89), due_date: d(-59), amount: 425.5, status: 'unpaid', paid_date: null },
  { id: 'r8', partner_id: 'mk', qb_invoice_id: '108', qb_doc_number: '1204', inv_date: d(-285), due_date: d(-255), amount: 230, status: 'unpaid', paid_date: null, sent_at: '2026-03-06T10:00:00Z' },
  { id: 'r9', partner_id: 'ex', qb_invoice_id: '999', qb_doc_number: '1415', inv_date: d(-3), amount: 11, status: 'paid', paid_date: d(-3) },   // test invoice deleted in QuickBooks
  { id: 'r0', partner_id: 'ex', qb_invoice_id: null, inv_date: d(-400), amount: 40, status: 'unpaid' },                                          // hand-entered, never in QuickBooks: untouched
  { id: 'rx', partner_id: 'ex', qb_invoice_id: '555', inv_date: d(-800), amount: 70, status: 'paid' },                                           // older than the window: never deleted
]
let s = shape({ ...qb(), partners: partners(), localRows: rows(), sinceIso: since })
const by = Object.fromEntries(s.live.map((l) => [l.number, l]))

// 1. what is owed is QuickBooks' balance
assert.equal(by['1362'].status, 'paid'); assert.equal(by['1381'].status, 'paid')
assert.equal(by['1356'].balance, 87); assert.equal(by['1356'].total, 425.5); assert.equal(by['1356'].status, 'unpaid')
assert.ok(by['1396'] && by['1396'].status === 'unpaid', 'an invoice made after the last sync is there')
const openTotal = s.live.filter((l) => l.status === 'unpaid').reduce((t, l) => t + l.balance, 0)
assert.equal(openTotal, 87 + 632.5 + 1046.5 + 280 + 418 + 230 + 50, 'open total equals QuickBooks open A/R, to the cent')
// 2. paid date is the date of the payment that cleared it
assert.equal(by['1362'].paid_date, d(-48)); assert.equal(by['1381'].paid_date, d(-20), 'the LAST payment, not the first'); assert.notEqual(by['1362'].paid_date, by['1362'].date)
assert.equal(by['1356'].paid_date, null, 'a partly paid invoice has no paid date')
// 4. customers tied to stores only when certain
assert.equal(by['1362'].store, 'Kosher West', 'tied by an invoice the app already filed, even though the store is tagged consignment')
assert.equal(by['1356'].store, 'Frieds Gourmet'); assert.equal(by['1204'].store, 'Manko')
assert.equal(by['1411'].store, 'Seasons Lakewood', '"Seasons - Lakewood" is unmistakably Seasons Lakewood')
assert.equal(by['1386'].store, null); assert.equal(by['1402'].store, null, '"Lakewood Exxon - Kennedy" is NOT guessed into Exxon Madison')
assert.deepEqual(s.unlinked_customers.map((u) => u.customer).sort(), ['Lakewood Exxon - Kennedy', 'Tessler Catering'])
assert.equal(by['1204'].emailed_from_app_on, '2026-03-06')
// 3. repairs to the app's table
const up = Object.fromEntries(s.upserts.map((u) => [u.qb_doc_number, u]))
assert.equal(up['1362'].status, 'paid'); assert.equal(up['1362'].paid_date, d(-48)); assert.equal(up['1396'].partner_id, 'kw'); assert.equal(up['1411'].partner_id, 'sl')
assert.ok(!up['1204'], 'a row that is already right is not rewritten'); assert.ok(!up['1386'] && !up['1402'], 'unlinked customers never become rows')
assert.deepEqual(s.deletes, ['r9'], 'the deleted test invoice goes; hand-entered and out-of-window rows stay')
// two stores that could both be the customer → no link
s = shape({ ...qb(), partners: [...partners(), { id: 'sl2', store: 'Seasons, Lakewood', type: 'consignment' }], localRows: [], sinceIso: since })
assert.equal(s.live.find((l) => l.number === '1411').store, null)

// end to end against the fake table, twice (second pass must change nothing)
forgetLiveInvoices()
let db = makeDb({ consignment_partners: partners(), store_invoices: rows(), consignment_log: [], store_profiles: [{ partner_id: 'kw', usual_days: 30 }], store_checks: [], connector_prefs: [] })
let calls = 0; const fetcher = async () => { calls++; return qb() }
let L = await liveInvoices(db, { fetcher })
assert.equal(L.repaired.removed, 1); assert.ok(L.repaired.updated >= 5)
const t = Object.fromEntries(db.T.store_invoices.map((r) => [r.qb_doc_number || r.id, r]))
assert.equal(t['1362'].status, 'paid'); assert.equal(t['1362'].paid_date, d(-48)); assert.ok(t['1396'] && t['1411']); assert.ok(!t['1415']); assert.ok(t['r0'] && t['rx'])
assert.ok(L.invoices.find((l) => l.number === '1396').row_id, 'a newly added invoice can be paid or emailed straight away')
assert.equal(t['1204'].sent_at, '2026-03-06T10:00:00Z', 'repair keeps what the app knew (when it emailed)')
await liveInvoices(db, { fetcher }); assert.equal(calls, 1, 'answers within a few seconds share one QuickBooks read'); assert.ok(L.read_at, 'every answer says when QuickBooks was read')
L = await liveInvoices(db, { fetcher, force: true }); assert.deepEqual([L.repaired.updated, L.repaired.removed], [0, 0], 'a second pass finds nothing left to fix')
// QuickBooks answers with nothing (outage, wrong company): the table is NOT wiped
db = makeDb({ consignment_partners: partners(), store_invoices: rows() })
L = await liveInvoices(db, { force: true, fetcher: async () => ({ invoices: [], payments: [], customers: [] }) })
assert.equal(db.T.store_invoices.length, 7); assert.equal(L.repaired.removed, 0)
// ...and a response that would delete most of the table is refused too
db = makeDb({ consignment_partners: partners(), store_invoices: Array.from({ length: 30 }, (_, i) => ({ id: 'z' + i, partner_id: 'kw', qb_invoice_id: 'gone' + i, inv_date: d(-10), amount: 1, status: 'unpaid' })) })
L = await liveInvoices(db, { force: true, fetcher: async () => ({ ...qb(), invoices: qb().invoices.slice(0, 1) }) })
assert.equal(db.T.store_invoices.filter((r) => String(r.id).startsWith('z')).length, 30); assert.equal(L.repaired.skipped_removals, 30)
await assert.rejects(() => liveInvoices(makeDb({}), { force: true, fetcher: async () => { throw new Error('reconnect') } }))

// the answers he actually asks for, on live data
db = makeDb({ consignment_partners: partners().map((p) => ({ ...p, price: 5, sent: 0, paid: 0, returned: 0, counted: null })), store_invoices: rows(), consignment_log: [], store_profiles: [], store_checks: [], connector_prefs: [] })
L = await liveInvoices(db, { force: true, fetcher })
const ext = { invoices: L.invoices }
const late = await lateStores(db, ext)
assert.ok(!late.late.some((x) => x.invoice_number === '1362' || x.invoice_number === '1381'), 'paid invoices are not chased')
assert.equal(late.late.find((x) => x.invoice_number === '1356').amount_owed, 87)
assert.ok(late.late.some((x) => x.store === 'Tessler Catering'), 'an overdue customer with no store still shows')
const pt = await payTimeStats(db, ext); const kw = pt.stores.find((x) => x.store === 'Kosher West' && x.kind === 'invoices')
assert.deepEqual([kw.samples, kw.fastest, kw.slowest], [2, 30, 37], 'pay times are real days, not 0')
const brief = await dailyBrief(db, ext); assert.equal(brief.open_invoices.total_owed, openTotal); assert.equal(brief.open_invoices.count, 7)
// QuickBooks down: invoice answers are withheld, not invented from the stale table
const blind = await dailyBrief(db, { invoicesError: true }); assert.ok(blind.open_invoices.unavailable && !('total_owed' in blind.open_invoices))
const unk = await lateStores(db, { invoicesError: true })
assert.equal(unk.invoice_stores.status, 'unavailable'); assert.equal(unk.complete, false)
assert.ok(!('late' in unk) && !('count' in unk), 'no top-level empty list or zero that could read as "nobody is late"')
assert.ok(Array.isArray(unk.consignment_stores.late)); assert.equal(blind.late_stores.invoice_stores.status, 'unavailable')
assert.equal((await lateStores(db, ext)).complete, true)

// throttling: four questions at once (12/15, 11:44) must not turn into "QuickBooks unreachable"
const noWait = async () => {}
const throttle = () => Object.assign(new Error('QBO API 429'), { status: 429 })
let n = 0; assert.equal(await withRetry(async () => { if (++n < 3) throw throttle(); return 'ok' }, { pause: noWait }), 'ok'); assert.equal(n, 3)
n = 0; await assert.rejects(() => withRetry(async () => { n++; throw Object.assign(new Error('bad query'), { status: 400 }) }, { pause: noWait })); assert.equal(n, 1, 'a rejected query is not retried')
n = 0; await assert.rejects(() => withRetry(async () => { n++; throw throttle() }, { pause: noWait, tries: 4 })); assert.equal(n, 4)
forgetLiveInvoices(); db = makeDb({ consignment_partners: partners(), store_invoices: rows() }); calls = 0
const slow = async () => { calls++; await new Promise((r) => setTimeout(r, 20)); return qb() }
const four = await Promise.all([1, 2, 3, 4].map(() => liveInvoices(db, { fetcher: slow })))
assert.equal(calls, 1, 'four simultaneous questions share ONE QuickBooks read'); assert.ok(four.every((x) => x === four[0]))
forgetLiveInvoices(); calls = 0
L = await liveInvoices(db, { pause: noWait, fetcher: async () => { if (++calls === 1) throw throttle(); return qb() } }); assert.equal(calls, 2, 'a failed read is tried once more'); assert.ok(L.invoices.length)
forgetLiveInvoices(); calls = 0
await assert.rejects(() => liveInvoices(db, { pause: noWait, fetcher: async () => { calls++; throw Object.assign(new Error('dead'), { needsReconnect: true }) } })); assert.equal(calls, 1, 'a dead connection is not hammered')
console.log('invoices vs QuickBooks: balance, paid dates, new/deleted invoices, linking, repair, outage ok')
