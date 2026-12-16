// Store entries by chat must produce EXACTLY what the app's Consignment tab
// produces. Run with: npm run test:jerky-connector
import assert from 'assert'
import { planVisit, partnerView, logVisit, storeStatus, removeEntry, updateStore, addStore, setPaymentMonth } from '../../lib/jerkyVisit.js'
import {
  paymentPiecesFromCheck, partnerDeliveryMode, formatDropLogNote, buildPayLogNote, formatPickupLogNote, formatSoldLogNote,
  formatCountLogNote, formatStartingCountLogNote, hasDropActivity, hasLoggedConsignmentActivity, formatCalendarDate, recon,
  parseLogEvent, defaultPayMonth, payMonthLabel, buildActivityLedger,
} from '../../lib/consignmentRecon.js'
import { formatJerkyMoney as money } from '../../lib/jerkyMoney.js'
import { makeDb } from './fakeDb.mjs'

// ── reference: `logVisit` from pages/jerky-munch.js, reduced to its arithmetic ──
function pageLogVisit(c, { visitDate, dropPieces = 0, payAmt = 0, pickupPieces = 0, cntRaw = '', soldPieces = 0, startCntRaw = '', payMonth = null }) {
  const showFirstVisit = !hasLoggedConsignmentActivity(c) && !hasDropActivity(c)
  const calc = paymentPiecesFromCheck(payAmt, c.price)
  const payResolved = calc && payAmt > 0 ? { pieces: calc.rounded } : null
  const logs = []; let { sent, paid, returned, counted, countedDate } = c
  if (showFirstVisit && startCntRaw !== '' && Number(startCntRaw) >= 0) logs.push({ at: visitDate, note: formatStartingCountLogNote(Number(startCntRaw), visitDate) })
  if (dropPieces > 0) { sent += dropPieces; logs.push({ at: visitDate, note: formatDropLogNote(dropPieces, visitDate, partnerDeliveryMode(c)) }) }
  if (payResolved?.pieces > 0) { paid += payAmt; logs.push({ at: visitDate, note: buildPayLogNote(visitDate, payAmt, c.price, money, payMonth) }) }
  if (pickupPieces > 0) { returned += pickupPieces; logs.push({ at: visitDate, note: formatPickupLogNote(pickupPieces, visitDate) }) }
  if (soldPieces > 0) logs.push({ at: visitDate, note: formatSoldLogNote(soldPieces, visitDate) })
  if (cntRaw !== '') { counted = Number(cntRaw); countedDate = visitDate; logs.push({ at: visitDate, note: formatCountLogNote(Number(cntRaw), formatCalendarDate(visitDate)) }) }
  return { logs, after: { sent, paid, returned, counted } }
}

const base = { id: 'p1', store: 'Seasons Lakewood', type: 'consignment', price: 5, sent: 40, paid: 100, returned: 2, counted: 10, counted_date: '2026-12-01', delivery_mode: 'drop_off', restock: 'good' }
const log0 = [{ id: 'l0', partner_id: 'p1', note: 'Dropped off 40 pieces on 2026-11-01 (drop-off)', at: '2026-11-01', created_at: '2026-11-01T10:00:00Z' }]
const D = '2026-12-14'
let n = 0
for (const mode of ['drop_off', 'ship']) for (const drop of [0, 24]) for (const pay of [0, 125]) for (const pick of [0, 3]) for (const sold of [0, 7]) for (const cnt of ['', 12, 0]) for (const pm of [null, '2026-11']) {
  const c = partnerView({ ...base, delivery_mode: mode }, log0)
  const ref = pageLogVisit(c, { visitDate: D, dropPieces: drop, payAmt: pay, pickupPieces: pick, soldPieces: sold, cntRaw: cnt, payMonth: pm })
  const got = planVisit(c, { visit_date: D, drop_pieces: drop || null, payment_amount: pay || null, pickup_pieces: pick || null, sold_pieces: sold || null, shelf_count: cnt === '' ? null : cnt, payment_for_month: pm })
  if (!ref.logs.length) { assert.ok(got.error, 'nothing to log must error'); continue }
  assert.deepStrictEqual(got.logs, ref.logs, `notes differ ${JSON.stringify({ mode, drop, pay, pick, sold, cnt })}`)
  assert.deepStrictEqual(got.after, ref.after, `totals differ ${JSON.stringify({ mode, drop, pay, pick, sold, cnt })}`)
  n++
}
console.log('visit: matches the page in', n, 'combinations')

// ── input rules ──
const c0 = partnerView(base, log0)
assert.ok(planVisit(c0, { drop_pieces: -1 }).error)
assert.ok(planVisit(c0, { drop_pieces: 2.5 }).error)
assert.ok(planVisit(c0, { visit_date: 'yesterday', drop_pieces: 1 }).error)
assert.ok(planVisit(c0, { starting_count: 5 }).error)
assert.ok(planVisit(partnerView({ ...base, price: 0 }, log0), { payment_amount: 50 }).error)
assert.ok(planVisit(c0, { visit_date: D, payment_amount: 128 }).needsDecision)
assert.ok(/for 26 pieces/.test(planVisit(c0, { visit_date: D, payment_amount: 128, accept_uneven_payment: true }).logs[0].note))
assert.equal(planVisit(partnerView({ ...base, sent: 0, paid: 0, returned: 0, counted: null, counted_date: null }, []), { visit_date: D, starting_count: 8, drop_pieces: 24 }).logs.length, 2)
assert.equal(planVisit(partnerView({ ...base, price: 0.2, paid: 0.1 }, log0), { visit_date: D, payment_amount: 0.2 }).after.paid, 0.3)

// ── preview / confirm against the fake database ──
const mk = () => makeDb({
  consignment_partners: [{ ...base }, { id: 'p2', store: 'Super Stop', type: 'consignment', price: 4, sent: 0, paid: 0, returned: 0, counted: null, restock: 'good', delivery_mode: 'drop_off' },
    { id: 'p3', store: 'Kosher West', type: 'invoice', price: 0, sent: 0, paid: 0, returned: 0, counted: null }],
  store_profiles: [], consignment_log: JSON.parse(JSON.stringify(log0)),
})
let db = mk()
const args = { store: 'seasons lakewood', visit_date: D, drop_pieces: 24, payment_amount: 125 }
const pre = await logVisit(db, args)
assert.ok(pre.preview && pre.confirm_token && db.calls.rpc === 0 && db.calls.writes === 0, 'preview saves nothing')
const done = await logVisit(db, { ...args, confirm_token: pre.confirm_token })
assert.ok(done.saved, JSON.stringify(done))
assert.equal(db.T.consignment_partners[0].sent, 64); assert.equal(db.T.consignment_partners[0].paid, 225); assert.equal(db.T.consignment_log.length, 3)
// what it reports back equals the app's own recon of the saved rows
const saved = partnerView(db.T.consignment_partners[0], db.T.consignment_log.filter((l) => l.partner_id === 'p1').sort((a, b) => b.at.localeCompare(a.at)))
assert.equal(done.now.expected_on_shelf, recon(saved).expected); assert.equal(done.now.sold_not_paid_pieces, recon(saved).soldUnpaid)
assert.ok((await logVisit(db, { ...args, confirm_token: pre.confirm_token })).error, 'a confirmation applies once')
assert.equal(db.T.consignment_partners[0].sent, 64)
db = mk(); let p = await logVisit(db, args)
assert.ok((await logVisit(db, { ...args, drop_pieces: 240, confirm_token: p.confirm_token })).error, 'cannot preview 24 and save 240'); assert.equal(db.T.consignment_partners[0].sent, 40)
db = mk(); p = await logVisit(db, args); db.T.consignment_partners[0].sent = 50
assert.ok((await logVisit(db, { ...args, confirm_token: p.confirm_token })).error, 'edited in the app in between → refused'); assert.equal(db.T.consignment_partners[0].sent, 50)
db = mk(); const sa = { store: 'Seasons Lakewood', visit_date: D, sold_pieces: 5 }; p = await logVisit(db, sa)
assert.ok((await logVisit(db, { ...sa, confirm_token: p.confirm_token })).saved)
assert.ok((await logVisit(db, { ...sa, confirm_token: p.confirm_token })).error, 'a note-only entry cannot double either'); assert.equal(db.T.consignment_log.length, 2)
assert.ok((await logVisit(mk(), { ...args, confirm_token: 'x.y' })).error)
assert.ok((await logVisit(mk(), { store: 'Kosher West', drop_pieces: 5 })).error, 'invoice stores do not take visits')
assert.ok((await logVisit(mk(), { store: 'nowhere', drop_pieces: 5 })).error)
// the database itself refuses a stale write even if the token check were bypassed
db = mk(); assert.ok((await db.rpc('jm_apply_entry', { p_partner: 'p1', p_expect: { sent: 1, paid: 100, returned: 2, counted: 10, price: 5, log_count: 1 }, p_patch: { sent: 999 }, p_logs: [] })).error)
assert.equal(db.T.consignment_partners[0].sent, 40)
console.log('visit: preview/confirm/replay/stale ok')

// ── undo ──
db = mk(); p = await logVisit(db, args); await logVisit(db, { ...args, confirm_token: p.confirm_token })
let st = await storeStatus(db, { store: 'Seasons Lakewood' })
const payEntry = st.recent_activity.find((e) => /^Paid /.test(e.note)); assert.ok(payEntry && payEntry.removable)
let u = await removeEntry(db, { store: 'Seasons Lakewood', entry_id: payEntry.entry_id }); assert.ok(u.preview && db.T.consignment_partners[0].paid === 225)
u = await removeEntry(db, { store: 'Seasons Lakewood', entry_id: payEntry.entry_id, confirm_token: u.confirm_token }); assert.ok(u.ok, JSON.stringify(u))
assert.equal(db.T.consignment_partners[0].paid, 100, 'payment rolled back'); assert.equal(db.T.consignment_log.length, 2)
assert.ok((await removeEntry(db, { store: 'Seasons Lakewood', entry_id: payEntry.entry_id })).error, 'already gone')
// ── store setup ──
db = mk(); u = await updateStore(db, { store: 'Super Stop', price_per_bag: 4.5, restock: 'now' }); assert.ok(u.preview && db.T.consignment_partners[1].price === 4)
u = await updateStore(db, { store: 'Super Stop', price_per_bag: 4.5, restock: 'now', confirm_token: u.confirm_token }); assert.ok(u.saved)
assert.equal(db.T.consignment_partners[1].price, 4.5); assert.equal(db.T.consignment_partners[1].restock, 'now')
assert.ok(db.T.consignment_log.some((l) => l.note === 'Set price to $4.50/bag'), 'same note the app writes')
assert.ok((await updateStore(db, { store: 'Super Stop', price_per_bag: 0 })).error)
assert.ok((await addStore(db, { store: 'super stop', price_per_bag: 5 })).error, 'duplicate name refused')
u = await addStore(db, { store: 'New Deli', price_per_bag: 6 }); assert.ok(u.preview && db.T.consignment_partners.length === 3)
const addTok = u.confirm_token
u = await addStore(db, { store: 'New Deli', price_per_bag: 6, confirm_token: addTok }); assert.ok(u.ok && db.T.consignment_partners.length === 4)
assert.ok((await addStore(db, { store: 'New Deli 2', price_per_bag: 6, confirm_token: addTok })).error, 'a token for one store cannot add another')
st = await storeStatus(db, {}); assert.equal(st.stores.length, 4); assert.equal(st.stores.find((s) => s.store === 'Kosher West').kind, 'invoice store')
// a database failure is a failure, not an empty answer
await assert.rejects(() => storeStatus(makeDb({}, { failAll: true }), {}))
await assert.rejects(() => logVisit(makeDb({}, { failAll: true }), args))
console.log('visit: undo, store setup, failure handling ok')

// ── month a payment covers (Efraim, Dec 2026) ──
{
  const old = parseLogEvent('Paid 2026-12-11: $3,208.50 for 279 pieces')
  assert.equal(old.type, 'pay'); assert.equal(old.dollars, 3208.5); assert.equal(old.pieces, 279); assert.equal(old.forMonth, null, 'old notes still read, no month')
  const tagged = parseLogEvent('Paid 2026-12-11: $3,208.50 for 279 pieces · for 2026-11')
  assert.equal(tagged.dollars, 3208.5); assert.equal(tagged.pieces, 279); assert.equal(tagged.forMonth, '2026-11')
  assert.equal(defaultPayMonth('2026-12-11'), '2026-11'); assert.equal(defaultPayMonth('2027-01-05'), '2026-12')
  assert.equal(payMonthLabel('2026-11'), 'November 2026')
  assert.ok(planVisit(partnerView(base, log0), { payment_amount: 125, payment_for_month: 'Nov' }).error, 'bad month refused')
  // the month doesn't change any totals
  const withM = partnerView({ ...base, paid: 225 }, [...log0, { id: 'l9', partner_id: 'p1', note: 'Paid 2026-12-11: $125.00 for 25 pieces · for 2026-11', at: '2026-12-11', created_at: '2026-12-11T10:00:00Z' }])
  const noM = partnerView({ ...base, paid: 225 }, [...log0, { id: 'l9', partner_id: 'p1', note: 'Paid 2026-12-11: $125.00 for 25 pieces', at: '2026-12-11', created_at: '2026-12-11T10:00:00Z' }])
  assert.deepStrictEqual(recon(withM), recon(noM), 'recon identical with or without the month')
  assert.ok(buildActivityLedger(withM).some((r) => /for November 2026/.test(JSON.stringify(r))), 'history shows the month')
  // set / change / clear it on an existing payment
  const db2 = makeDb({ consignment_partners: [{ ...base, paid: 225 }], consignment_log: [...log0, { id: 'l9', partner_id: 'p1', note: 'Paid 2026-12-11: $125.00 for 25 pieces', at: '2026-12-11', created_at: '2026-12-11T10:00:00Z' }] })
  let r = await setPaymentMonth(db2, { store: 'Seasons Lakewood', entry_id: 'l9', for_month: '2026-11' })
  assert.ok(r.ok, JSON.stringify(r)); assert.equal(db2.T.consignment_log[1].note, 'Paid 2026-12-11: $125.00 for 25 pieces · for 2026-11')
  assert.equal(db2.T.consignment_partners[0].paid, 225, 'totals untouched')
  r = await setPaymentMonth(db2, { store: 'Seasons Lakewood', entry_id: 'l9', for_month: '2026-10' }); assert.equal(r.previous_month, '2026-11')
  r = await setPaymentMonth(db2, { store: 'Seasons Lakewood', entry_id: 'l9', for_month: '' }); assert.equal(db2.T.consignment_log[1].note, 'Paid 2026-12-11: $125.00 for 25 pieces')
  assert.ok((await setPaymentMonth(db2, { store: 'Seasons Lakewood', entry_id: 'l0', for_month: '2026-11' })).error, 'not a payment')
  assert.ok((await setPaymentMonth(db2, { store: 'Seasons Lakewood', entry_id: 'l9', for_month: '11/2026' })).error, 'bad month')
  console.log('visit: payment month ok')
}
