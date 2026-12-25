// Every one-step write can be taken back, and a full add → remove leaves the
// lists exactly as they were (that is what makes the tools testable on live data).
import assert from 'assert'
import { logCheck, checksDue, markCheckDeposited, logPaymentNotice, setStoreProfile, todayET } from '../../lib/jerkyChecks.js'
import { addExpense, listExpenses, addDirectSale, listDirectSales, setAdChannel, listAdChannels } from '../../lib/jerkyLedgerTools.js'
import { addStore, removeStore, updateStore, storeStatus, removeEntry, logVisit } from '../../lib/jerkyVisit.js'
import { removeRecord } from '../../lib/jerkyUndo.js'
import { makeDb } from './fakeDb.mjs'

const T = todayET()
const db = makeDb({ consignment_partners: [{ id: 'p1', store: 'Seasons Lakewood', type: 'consignment', price: 5, sent: 0, paid: 0, returned: 0, counted: null, restock: 'good', delivery_mode: 'drop_off' }], consignment_log: [], store_profiles: [], store_checks: [], store_invoices: [], expenses: [], direct_sales: [], ad_channels: [], connector_prefs: [] })
const snap = () => JSON.stringify(['store_checks', 'expenses', 'direct_sales', 'ad_channels', 'consignment_log', 'consignment_partners'].map((t) => db.T[t]))
const before = snap()
const twoStep = async (fn, args) => { const p = await fn(db, args); assert.ok(p.preview && p.confirm_token, JSON.stringify(p)); const mid = snap(); const r = await fn(db, { ...args, confirm_token: p.confirm_token }); return { p, r, mid } }

// check: add → list (has id) → deposit → undo deposit → remove
const c = await logCheck(db, { store: 'Seasons Lakewood', amount: 250, check_date: T })
let due = await checksDue(db, {}); assert.equal(due.checks[0].id, c.check.id)
assert.ok((await markCheckDeposited(db, { id: c.check.id })).ok); assert.equal((await checksDue(db, {})).count, 0)
assert.equal((await checksDue(db, { status: 'deposited' })).checks[0].id, c.check.id, 'a deposited check can still be found by id')
const back = await markCheckDeposited(db, { id: c.check.id, undo: true }); assert.ok(back.ok); assert.equal(db.T.store_checks[0].status, 'held'); assert.equal(db.T.store_checks[0].deposited_date, null)
assert.ok((await markCheckDeposited(db, { id: c.check.id, undo: true })).error, 'nothing to undo twice')
let x = await twoStep(removeRecord, { kind: 'check', id: c.check.id }); assert.ok(/\$250\.00 check from Seasons Lakewood/.test(x.p.will_remove)); assert.ok(x.r.ok); assert.equal(db.T.store_checks.length, 0)
assert.ok((await removeRecord(db, { kind: 'check', id: c.check.id })).error)

// expense, direct sale, ad channel
const e = await addExpense(db, { vendor: 'Restaurant Depot', amount: 86.5, category: 'ingredients' })
assert.equal((await listExpenses(db, {})).expenses[0].id, e.saved.id)
x = await twoStep(removeRecord, { kind: 'expense', id: e.saved.id }); assert.ok(x.r.ok); assert.equal(db.T.expenses.length, 0)
const s = await addDirectSale(db, { who: 'Dovid', source: 'Farmers market', units: 4, revenue: 40 })
assert.equal((await listDirectSales(db, {})).sales[0].id, s.saved.id)
x = await twoStep(removeRecord, { kind: 'direct_sale', id: s.saved.id }); assert.ok(x.r.ok)
await setAdChannel(db, { channel: 'Test ads', spend: 10 }); const ad = (await listAdChannels(db)).channels[0]; assert.ok(ad.id)
x = await twoStep(removeRecord, { kind: 'ad_channel', id: ad.id }); assert.ok(x.r.ok)
// preview alone removes nothing; a token for one row cannot remove another; a changed row is refused
const e1 = await addExpense(db, { vendor: 'A', amount: 1 }), e2 = await addExpense(db, { vendor: 'B', amount: 2 })
const pv = await removeRecord(db, { kind: 'expense', id: e1.saved.id }); assert.equal(db.T.expenses.length, 2)
assert.ok((await removeRecord(db, { kind: 'expense', id: e2.saved.id, confirm_token: pv.confirm_token })).error); assert.equal(db.T.expenses.length, 2)
db.T.expenses.find((r) => r.id === e1.saved.id).amt = 999
assert.ok((await removeRecord(db, { kind: 'expense', id: e1.saved.id, confirm_token: pv.confirm_token })).error, 'row changed since the read-back'); assert.equal(db.T.expenses.length, 2)
db.T.expenses.length = 0
assert.ok((await removeRecord(db, { kind: 'invoice', id: 'x' })).error, 'invoices are not removable here'); assert.ok((await removeRecord(db, { kind: 'expense' })).error)

// payment notice: listed with an id, removable, moves no totals
await logPaymentNotice(db, { store: 'Seasons Lakewood', amount: 3300 })
let st = await storeStatus(db, { store: 'Seasons Lakewood' }); const n = st.recent_activity.find((a) => /^Payment notice/.test(a.note)); assert.ok(n && n.removable && n.entry_id)
x = await twoStep(removeEntry, { store: 'Seasons Lakewood', entry_id: n.entry_id }); assert.ok(x.r.ok, JSON.stringify(x.r)); assert.equal(db.T.consignment_log.length, 0)
db.T.consignment_log.push({ id: 'manual', partner_id: 'p1', at: T, note: 'Called the manager', created_at: 'x' })
st = await storeStatus(db, { store: 'Seasons Lakewood' }); assert.equal(st.recent_activity[0].removable, false, 'his own free-text notes stay app-only')
assert.ok((await removeEntry(db, { store: 'Seasons Lakewood', entry_id: 'manual' })).error); db.T.consignment_log.length = 0

// previous values come back so a change can be put back
// price change with unpaid sold pieces: the read-back spells out what it does to the balance
{ const d2 = makeDb({ consignment_partners: [{ id: 'q', store: 'Owes', type: 'consignment', price: 10, sent: 20, paid: 0, returned: 0, counted: null, restock: 'good' }], store_profiles: [], consignment_log: [{ id: 'a', partner_id: 'q', at: '2026-12-01', note: 'Dropped off 20 pieces on 2026-12-01 (drop-off)', created_at: '2026-12-01T10:00:00Z' }, { id: 'b', partner_id: 'q', at: '2026-12-05', note: 'Sold 3 pieces on 2026-12-05', created_at: '2026-12-05T10:00:00Z' }] })
  const pp = await updateStore(d2, { store: 'Owes', price_per_bag: 12 }); assert.ok(/3 pieces/.test(pp.heads_up) && /\$30\.00 to \$36\.00/.test(pp.heads_up), pp.heads_up)
  assert.equal((await updateStore(d2, { store: 'Owes', restock: 'soon' })).heads_up, undefined) }
let u = await twoStep(updateStore, { store: 'Seasons Lakewood', price_per_bag: 6, restock: 'now' }); assert.deepEqual(u.r.previous, { price_per_bag: 5, restock: 'good' })
u = await twoStep(updateStore, { store: 'Seasons Lakewood', ...u.r.previous }); assert.equal(db.T.consignment_partners[0].price, 5); assert.equal(db.T.consignment_partners[0].restock, 'good')
// area: only the region changes, and `previous` puts it back
{ const was = db.T.consignment_partners[0].region || '', price = db.T.consignment_partners[0].price
  u = await twoStep(updateStore, { store: 'Seasons Lakewood', area: 'Test Area' }); assert.deepEqual(u.r.previous, { area: was }); assert.equal(db.T.consignment_partners[0].region, 'Test Area'); assert.equal(db.T.consignment_partners[0].price, price)
  u = await twoStep(updateStore, { store: 'Seasons Lakewood', ...u.r.previous }); assert.equal(db.T.consignment_partners[0].region, was); delete db.T.consignment_partners[0].region }
db.T.consignment_log.length = 0   // the two "Set price" notes are real history in the app; cleared here only to compare lists
let pr = await setStoreProfile(db, { store: 'Seasons Lakewood', usual_days: 60, payer_names: ['SL Foods'] }); assert.deepEqual(pr.previous, { payer_names: [], pay_method: '', usual_days: null, notes: '' })
pr = await setStoreProfile(db, { store: 'Seasons Lakewood', usual_days: 45 }); assert.equal(pr.previous.usual_days, 60); assert.deepEqual(pr.previous.payer_names, ['SL Foods'])

// test store: add → remove; a used store is refused
x = await twoStep(addStore, { store: 'ZZ Test Store', price_per_bag: 5 }); assert.ok(x.r.ok); assert.equal(db.T.consignment_partners.length, 2)
// exactly what the live test left: a price change note and a pay profile on an otherwise unused store
await twoStep(updateStore, { store: 'ZZ Test Store', price_per_bag: 12 }); await setStoreProfile(db, { store: 'ZZ Test Store', payer_names: ['ZZ Test Payer LLC'], pay_method: 'check', usual_days: 7 })
assert.ok(db.T.consignment_log.some((l) => l.note === 'Set price to $12.00/bag'))
x = await twoStep(removeStore, { store: 'ZZ Test Store' }); assert.ok(x.r.ok, JSON.stringify(x.r)); assert.equal(db.T.consignment_partners.length, 1)
await twoStep(addStore, { store: 'ZZ Used Store', price_per_bag: 5 }); await twoStep(logVisit, { store: 'ZZ Used Store', visit_date: T, drop_pieces: 3 })
const no = await removeStore(db, { store: 'ZZ Used Store' }); assert.ok(no.error && /recorded entr/.test(no.error) && !no.confirm_token, 'a store with activity is never removable')
db.T.store_checks.push({ id: 'k', partner_id: 'p1', amount: 1, check_date: T, status: 'held' }); assert.ok(/check/.test((await removeStore(db, { store: 'Seasons Lakewood' })).error)); db.T.store_checks.length = 0
db.T.store_invoices.push({ id: 'i', partner_id: 'p1' }); assert.ok(/invoice/.test((await removeStore(db, { store: 'Seasons Lakewood' })).error)); db.T.store_invoices.length = 0
// a store that picked up a drop-off between read-back and confirm is not removed
await twoStep(addStore, { store: 'ZZ Race', price_per_bag: 5 }); const rp = await removeStore(db, { store: 'ZZ Race' }); db.T.consignment_partners.find((p) => p.store === 'ZZ Race').sent = 9
assert.ok((await removeStore(db, { store: 'ZZ Race', confirm_token: rp.confirm_token })).error); assert.ok(db.T.consignment_partners.some((p) => p.store === 'ZZ Race'))

// clean up the two leftover test stores and confirm everything else is exactly as it started
db.T.consignment_partners = db.T.consignment_partners.filter((p) => p.id === 'p1'); db.T.consignment_log = []
assert.equal(snap(), before, 'add then remove leaves every list exactly as it was')
console.log('undo: checks, notices, expenses, sales, ad channels, deposit reversal, previous values, unused-store removal ok')
