// Run: npx esbuild tests/unit/jerkyVisit.test.mjs --bundle --platform=node --format=esm --outfile=/tmp/jv.mjs && JERKY_MCP_KEY=... node /tmp/jv.mjs
import assert from 'assert'
import { planVisit, partnerView, logVisit } from '../../lib/jerkyVisit.js'
import {
  paymentPiecesFromCheck, partnerDeliveryMode, formatDropLogNote, buildPayLogNote, formatPickupLogNote,
  formatSoldLogNote, formatCountLogNote, formatStartingCountLogNote, hasDropActivity, hasLoggedConsignmentActivity, formatCalendarDate,
} from '../../lib/consignmentRecon.js'
import { formatJerkyMoney as money } from '../../lib/jerkyMoney.js'

// ── reference: the page's logVisit, copied verbatim in behaviour ──
function pageLogVisit(c, { visitDate, dropPieces = 0, payAmt = 0, pickupPieces = 0, cntRaw = '', soldPieces = 0, startCntRaw = '', payEvenOrOk = true }) {
  const showFirstVisit = !hasLoggedConsignmentActivity(c) && !hasDropActivity(c)
  const calc = paymentPiecesFromCheck(payAmt, c.price)
  const payResolved = calc && payAmt > 0 ? (calc.even || payEvenOrOk ? { pieces: calc.rounded } : null) : null
  const logs = []; let { sent, paid, returned, counted, countedDate } = c
  if (showFirstVisit && startCntRaw !== '' && Number(startCntRaw) >= 0) logs.push({ at: visitDate, note: formatStartingCountLogNote(Number(startCntRaw), visitDate) })
  if (dropPieces > 0) { sent += dropPieces; logs.push({ at: visitDate, note: formatDropLogNote(dropPieces, visitDate, partnerDeliveryMode(c)) }) }
  if (payResolved?.pieces > 0) { paid += payAmt; logs.push({ at: visitDate, note: buildPayLogNote(visitDate, payAmt, c.price, money) }) }
  if (pickupPieces > 0) { returned += pickupPieces; logs.push({ at: visitDate, note: formatPickupLogNote(pickupPieces, visitDate) }) }
  if (soldPieces > 0) logs.push({ at: visitDate, note: formatSoldLogNote(soldPieces, visitDate) })
  if (cntRaw !== '') { counted = Number(cntRaw); countedDate = visitDate; logs.push({ at: visitDate, note: formatCountLogNote(Number(cntRaw), formatCalendarDate(visitDate)) }) }
  return { logs, after: { sent, paid, returned, counted } }
}

const base = { id: 'p1', store: 'Seasons Lakewood', price: 5, sent: 40, paid: 100, returned: 2, counted: 10, counted_date: '2026-12-01', delivery_mode: 'drop_off' }
const existingLog = [{ note: 'Dropped off 40 pieces on 2026-11-01 (drop-off)', at: '2026-11-01' }]
const D = '2026-12-14'
let n = 0
for (const mode of ['drop_off', 'ship']) for (const drop of [0, 24]) for (const pay of [0, 125]) for (const pick of [0, 3]) for (const sold of [0, 7]) for (const cnt of ['', 12, 0]) {
  const row = { ...base, delivery_mode: mode }
  const c = partnerView(row, existingLog)
  const ref = pageLogVisit(c, { visitDate: D, dropPieces: drop, payAmt: pay, pickupPieces: pick, soldPieces: sold, cntRaw: cnt })
  const got = planVisit(c, { visit_date: D, drop_pieces: drop || null, payment_amount: pay || null, pickup_pieces: pick || null, sold_pieces: sold || null, shelf_count: cnt === '' ? null : cnt })
  if (!ref.logs.length) { assert.ok(got.error, 'nothing to log must error'); continue }
  assert.deepStrictEqual(got.logs, ref.logs, `notes differ ${JSON.stringify({ mode, drop, pay, pick, sold, cnt })}`)
  assert.deepStrictEqual(got.after, ref.after, `totals differ ${JSON.stringify({ mode, drop, pay, pick, sold, cnt })}`)
  n++
}
console.log('MATCHES PAGE LOGIC in', n, 'combinations')

// ── rules ──
const c = partnerView(base, existingLog)
assert.ok(planVisit(c, { drop_pieces: -1 }).error, 'negative refused')
assert.ok(planVisit(c, { drop_pieces: 2.5 }).error, 'fractional bags refused')
assert.ok(planVisit(c, { visit_date: 'yesterday', drop_pieces: 1 }).error, 'bad date refused')
assert.ok(planVisit(c, { starting_count: 5 }).error, 'starting count only on first visit')
assert.ok(planVisit(partnerView({ ...base, price: 0 }, existingLog), { payment_amount: 50 }).error, 'payment needs a price')
const uneven = planVisit(c, { visit_date: D, payment_amount: 128 }); assert.ok(uneven.needsDecision, 'uneven payment must ask')
const ok = planVisit(c, { visit_date: D, payment_amount: 128, accept_uneven_payment: true }); assert.ok(ok.ok); assert.ok(/for 26 pieces/.test(ok.logs[0].note))
const first = planVisit(partnerView({ ...base, sent: 0, paid: 0, returned: 0, counted: null, counted_date: null }, []), { visit_date: D, starting_count: 8, drop_pieces: 24 })
assert.ok(first.ok && first.logs.length === 2, 'first visit takes a starting count')
assert.equal(planVisit(partnerView({ ...base, price: 0.2, paid: 0.1 }, existingLog), { visit_date: D, payment_amount: 0.2 }).after.paid, 0.3, 'paid rounded to cents')

// ── confirm flow against a fake database (rpc behaves like jm_apply_visit) ──
function makeDb(seed) {
  const T = JSON.parse(JSON.stringify(seed)); let rpcCalls = 0
  const from = (t) => { const q = { f: [], ord: null }
    const api = { select() { return api }, order(c) { q.ord = c; return api }, eq(c, v) { q.f.push((r) => r[c] === v); return api },
      maybeSingle() { return Promise.resolve({ data: (T[t] || []).filter((r) => q.f.every((fn) => fn(r)))[0] || null, error: null }) },
      then(a, b) { let rows = (T[t] || []).filter((r) => q.f.every((fn) => fn(r))); if (q.ord) rows = [...rows].sort((x, y) => String(x[q.ord]).localeCompare(String(y[q.ord]))); return Promise.resolve({ data: rows, error: null }).then(a, b) } }
    return api }
  const rpc = async (name, a) => { rpcCalls++
    const r = T.consignment_partners.find((x) => x.id === a.p_partner)
    const e = a.p_expect
    if ((r.sent || 0) !== (e.sent || 0) || (r.paid || 0) !== (e.paid || 0) || (r.returned || 0) !== (e.returned || 0) || (r.counted ?? null) !== (e.counted ?? null)) return { error: { message: 'store changed since the plan; plan again' } }
    Object.assign(r, a.p_patch); for (const l of a.p_logs) T.consignment_log.push({ partner_id: a.p_partner, note: l.note, at: l.at }); return { error: null } }
  return { from, rpc, T, calls: () => rpcCalls }
}
const mk = () => makeDb({ consignment_partners: [{ ...base }, { id: 'p2', store: 'Super Stop', price: 4, sent: 0, paid: 0, returned: 0, counted: null }], store_profiles: [], consignment_log: [{ partner_id: 'p1', ...existingLog[0] }] })

let db = mk()
const args = { store: 'seasons lakewood', visit_date: D, drop_pieces: 24, payment_amount: 125 }
const pre = await logVisit(db, args)
assert.ok(pre.preview && pre.confirm_token && db.calls() === 0, 'preview saves nothing')
assert.equal(db.T.consignment_partners[0].sent, 40)
const done = await logVisit(db, { ...args, confirm_token: pre.confirm_token })
assert.ok(done.saved, JSON.stringify(done)); assert.equal(db.T.consignment_partners[0].sent, 64); assert.equal(db.T.consignment_partners[0].paid, 225)
assert.equal(db.T.consignment_log.length, 3, 'two notes added')
const again = await logVisit(db, { ...args, confirm_token: pre.confirm_token })
assert.ok(again.error && /no longer valid/.test(again.error), 'same token cannot apply twice'); assert.equal(db.T.consignment_partners[0].sent, 64)
// different inputs with a valid-looking token are refused
db = mk(); const p2 = await logVisit(db, args)
assert.ok((await logVisit(db, { ...args, drop_pieces: 999, confirm_token: p2.confirm_token })).error, 'token bound to the exact inputs')
// store edited in the app between preview and confirm
db = mk(); const p3 = await logVisit(db, args); db.T.consignment_partners[0].sent = 50
assert.ok((await logVisit(db, { ...args, confirm_token: p3.confirm_token })).error, 'changed store refused'); assert.equal(db.T.consignment_partners[0].sent, 50)
// sold-only (no totals change) still cannot double-apply
db = mk(); const sa = { store: 'Seasons Lakewood', visit_date: D, sold_pieces: 5 }; const ps = await logVisit(db, sa)
assert.ok((await logVisit(db, { ...sa, confirm_token: ps.confirm_token })).saved)
assert.ok((await logVisit(db, { ...sa, confirm_token: ps.confirm_token })).error, 'sold-only note cannot be recorded twice'); assert.equal(db.T.consignment_log.length, 2)
// bad token / no key
assert.ok((await logVisit(mk(), { ...args, confirm_token: 'x.y' })).error)
console.log('CONFIRM FLOW OK')
