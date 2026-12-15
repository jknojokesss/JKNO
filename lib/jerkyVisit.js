// ── Jerky Munch: log a store visit (drop-off, payment, pickup, sold, count) ──
// SERVER-SIDE. Used by Efraim's Claude (pages/api/jerky/mcp.js).
//
// THIS MIRRORS `logVisit` in pages/jerky-munch.js. A store's sent / paid /
// returned / counted totals and its activity log are written together there;
// the Recon and Metrics screens read both. If this module and the page
// disagree, Efraim's numbers drift. So:
//   * every note comes from lib/consignmentRecon.js (the page's own formatters);
//   * the page itself is NOT touched (no way to run its browser tests here);
//   * test/jerkyVisit.test.mjs pins this to the page's exact outputs. If you
//     change logVisit in the page, change planVisit and that test with it.
//
// Two-step by design. planVisit is pure (no database). The caller shows the
// plan to Efraim and only commits after a yes, with a token that proves the
// store's totals are unchanged since the plan — so a retry or a double-tap can
// never record the same drop-off twice.
import { createHmac, timingSafeEqual } from 'crypto'
import {
  paymentPiecesFromCheck, partnerDeliveryMode, formatDropLogNote, buildPayLogNote,
  formatPickupLogNote, formatSoldLogNote, formatCountLogNote, formatStartingCountLogNote,
  hasDropActivity, hasLoggedConsignmentActivity, formatCalendarDate,
} from './consignmentRecon.js'
import { formatJerkyMoney } from './jerkyMoney.js'
import { todayET, matchStore } from './jerkyChecks.js'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v))

// Row (snake_case, as stored) + its log rows → the shape the page's helpers use.
export function partnerView(row, logRows) {
  return {
    id: row.id, store: row.store, price: Number(row.price) || 0,
    sent: Number(row.sent) || 0, paid: Number(row.paid) || 0, returned: Number(row.returned) || 0,
    counted: row.counted == null ? null : Number(row.counted), countedDate: row.counted_date || null,
    deliveryMode: row.delivery_mode || 'drop_off',
    log: (logRows || []).map((r) => ({ t: r.note, atIso: r.at })),
  }
}

// input: { visit_date, drop_pieces, payment_amount, accept_uneven_payment, pickup_pieces,
//          sold_pieces, shelf_count, starting_count }
export function planVisit(c, input = {}) {
  const visitDate = input.visit_date || todayET()
  if (!ISO.test(visitDate)) return { error: 'visit_date must be YYYY-MM-DD.' }
  const drop = num(input.drop_pieces), pay = num(input.payment_amount), pickup = num(input.pickup_pieces)
  const sold = num(input.sold_pieces), cnt = num(input.shelf_count), start = num(input.starting_count)
  for (const [k, v] of [['drop_pieces', drop], ['payment_amount', pay], ['pickup_pieces', pickup], ['sold_pieces', sold], ['shelf_count', cnt], ['starting_count', start]]) {
    if (v !== null && !Number.isFinite(v)) return { error: `${k} must be a number.` }
    if (v !== null && v < 0) return { error: `${k} can't be negative.` }
  }
  for (const [k, v] of [['drop_pieces', drop], ['pickup_pieces', pickup], ['sold_pieces', sold]]) {
    if (v !== null && v > 0 && !Number.isInteger(v)) return { error: `${k} must be a whole number.` }
  }

  const firstVisit = !hasLoggedConsignmentActivity(c) && !hasDropActivity(c)
  if (start !== null && !firstVisit) return { error: 'A starting count is only for a store\'s very first visit. Use shelf_count instead.' }

  // Payment → pieces, exactly as the page's resolvePayPieces.
  let payPieces = null
  if (pay !== null && pay > 0) {
    if (!(c.price > 0)) return { error: `${c.store} has no price per bag set yet. Set the price first.` }
    const calc = paymentPiecesFromCheck(pay, c.price)
    if (!calc) return { error: 'Could not work out bags from that payment.' }
    if (!calc.even && !input.accept_uneven_payment) {
      return {
        needsDecision: true,
        message: `${formatJerkyMoney(pay)} at ${formatJerkyMoney(c.price)}/bag is ${calc.exact.toFixed(2)} bags, not a whole number. Ask Efraim: is the amount right? If yes, call again with accept_uneven_payment true (it logs as ${calc.rounded} bags).`,
      }
    }
    payPieces = calc.rounded
  }

  const logs = []
  let { sent, paid, returned, counted, countedDate } = c
  if (start !== null && start >= 0) logs.push({ at: visitDate, note: formatStartingCountLogNote(start, visitDate) })
  if (drop !== null && drop > 0) {
    sent += drop
    logs.push({ at: visitDate, note: formatDropLogNote(drop, visitDate, partnerDeliveryMode(c)) })
  }
  if (payPieces > 0) {
    paid = Math.round((paid + pay) * 100) / 100
    logs.push({ at: visitDate, note: buildPayLogNote(visitDate, pay, c.price, formatJerkyMoney) })
  }
  if (pickup !== null && pickup > 0) {
    returned += pickup
    logs.push({ at: visitDate, note: formatPickupLogNote(pickup, visitDate) })
  }
  if (sold !== null && sold > 0) logs.push({ at: visitDate, note: formatSoldLogNote(sold, visitDate) })
  if (cnt !== null) {
    counted = cnt; countedDate = visitDate
    logs.push({ at: visitDate, note: formatCountLogNote(cnt, formatCalendarDate(visitDate)) })
  }
  if (!logs.length) return { error: 'Nothing to log. Give at least one of: drop_pieces, payment_amount, pickup_pieces, sold_pieces, shelf_count.' }

  const patch = {}
  if (sent !== c.sent) patch.sent = sent
  if (paid !== c.paid) patch.paid = paid
  if (returned !== c.returned) patch.returned = returned
  if (counted !== c.counted || countedDate !== c.countedDate) { patch.counted = counted; patch.counted_date = countedDate }
  return {
    ok: true, visitDate, patch, logs,
    before: { sent: c.sent, paid: c.paid, returned: c.returned, counted: c.counted },
    after: { sent, paid, returned, counted },
  }
}

// ── confirm token ─────────────────────────────────────────────────────────
// Signs (store id, inputs, the totals the plan started from, expiry). Changes
// if the totals move, so a confirmed visit can only apply once.
const secret = () => {
  const k = process.env.JERKY_MCP_KEY
  if (!k || k.length < 24) throw new Error('not configured')
  return k
}
const canon = (id, input, before) => JSON.stringify([id, input, before])
export function signPlan(id, input, before, ttlMs = 15 * 60 * 1000) {
  const exp = Date.now() + ttlMs
  const mac = createHmac('sha256', secret()).update(canon(id, input, before) + '|' + exp).digest('hex')
  return `${exp}.${mac}`
}
export function verifyPlan(token, id, input, before) {
  const [exp, mac] = String(token || '').split('.')
  if (!exp || !mac || Number(exp) < Date.now()) return false
  const want = createHmac('sha256', secret()).update(canon(id, input, before) + '|' + exp).digest('hex')
  const a = Buffer.from(mac), b = Buffer.from(want)
  return a.length === b.length && timingSafeEqual(a, b)
}

// ── database-facing steps (db = Jerky service-role client) ────────────────

const loadPartner = async (db, id) => {
  const [{ data: row, error: e1 }, { data: logs, error: e2 }] = await Promise.all([
    db.from('consignment_partners').select('*').eq('id', id).maybeSingle(),
    db.from('consignment_log').select('note, at').eq('partner_id', id),
  ])
  if (e1 || e2) throw new Error((e1 || e2).message)
  return row ? partnerView(row, logs) : null
}

const inputOf = (a) => ({
  visit_date: a.visit_date || null, drop_pieces: num(a.drop_pieces), payment_amount: num(a.payment_amount),
  accept_uneven_payment: !!a.accept_uneven_payment, pickup_pieces: num(a.pickup_pieces),
  sold_pieces: num(a.sold_pieces), shelf_count: num(a.shelf_count), starting_count: num(a.starting_count),
})

const summarize = (c, plan) => ({
  store: c.store, date: plan.visitDate,
  will_record: plan.logs.map((l) => l.note),
  totals_before: plan.before, totals_after: plan.after,
})

// Step 1 and 2 in one tool: no token = preview; token = commit.
export async function logVisit(db, a) {
  const m = await matchStore(db, a.store)
  if (!m.match) {
    return m.candidates.length
      ? { needs_choice: true, message: 'More than one store fits. Which one?', candidates: m.candidates }
      : { error: `No store matches "${a.store}".` }
  }
  const c = await loadPartner(db, m.match.id)
  if (!c) return { error: 'Store not found.' }
  const input = inputOf(a)
  const plan = planVisit(c, input)
  if (plan.error || plan.needsDecision) return plan

  if (!a.confirm_token) {
    return {
      preview: true, ...summarize(c, plan),
      confirm_token: signPlan(c.id, input, { ...plan.before, log_count: c.log.length }),
      next: 'Read this back to Efraim. Only after he says yes, call log_visit again with the same fields plus this confirm_token. Nothing has been saved yet.',
    }
  }
  if (!verifyPlan(a.confirm_token, c.id, input, { ...plan.before, log_count: c.log.length })) {
    return { error: 'That confirmation is no longer valid (expired, changed, or already used). Start again without a confirm_token and read the new preview back.' }
  }
  const { error } = await db.rpc('jm_apply_visit', {
    p_partner: c.id, p_expect: plan.before, p_patch: plan.patch,
    p_logs: plan.logs,
  })
  if (error) return { error: /changed since the plan/.test(error.message) ? 'The store was just changed in the app. Start again without a confirm_token.' : 'Could not save. Nothing was recorded.' }
  return { ok: true, saved: true, ...summarize(c, plan) }
}

// Read-only: one store's raw numbers + latest notes, or every store's totals.
// Raw numbers only — the app's Recon/Metrics screens do the analysis; don't
// re-derive "owed" here and risk disagreeing with them.
export async function storeStatus(db, { store } = {}) {
  if (!store) {
    const { data, error } = await db.from('consignment_partners').select('store, price, sent, returned, paid, counted, counted_date').order('store')
    if (error) throw new Error(error.message)
    return { stores: (data || []).map((r) => ({ store: r.store, price_per_bag: Number(r.price) || 0, sent: r.sent || 0, returned: r.returned || 0, paid: Number(r.paid) || 0, counted_on_shelf: r.counted ?? null, counted_date: r.counted_date || null })) }
  }
  const m = await matchStore(db, store)
  if (!m.match) return m.candidates.length ? { needs_choice: true, message: 'More than one store fits. Which one?', candidates: m.candidates } : { error: `No store matches "${store}".` }
  const c = await loadPartner(db, m.match.id)
  const recent = [...c.log].sort((a, b) => String(b.atIso || '').localeCompare(String(a.atIso || ''))).slice(0, 8).map((e) => `${e.atIso || ''} ${e.t}`.trim())
  return { store: c.store, price_per_bag: c.price, delivery: c.deliveryMode, sent: c.sent, returned: c.returned, paid: c.paid, counted_on_shelf: c.counted, counted_date: c.countedDate, recent_activity: recent }
}
