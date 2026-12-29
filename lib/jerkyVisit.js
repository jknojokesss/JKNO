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
// Two-step by design (lib/jerkyConfirm.js). planVisit is pure (no database).
// The caller shows the plan to Efraim and only commits after a yes; the save
// itself is one transaction (jm_apply_entry in supabase-jerky-connector.sql)
// that refuses if the store is not exactly as previewed.
import {
  paymentPiecesFromCheck, partnerDeliveryMode, formatDropLogNote, buildPayLogNote,
  formatPickupLogNote, formatSoldLogNote, formatCountLogNote, formatStartingCountLogNote,
  hasDropActivity, hasLoggedConsignmentActivity, formatCalendarDate, isoDateOnly,
  parseLogEvent, partnerStateAfterLogDelete, recon, consignStoreRenameError, PAID_NOTE, formatPayLogNote,
  dropsSincePaidMonth, buildConsignMetrics,
} from './consignmentRecon.js'
import { formatJerkyMoney } from './jerkyMoney.js'
import { todayET, matchStore } from './jerkyChecks.js'
import { signConfirm, verifyConfirm, PREVIEW_NEXT, STALE } from './jerkyConfirm.js'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const num = (v) => (v === undefined || v === null || v === '' ? null : Number(v))

// Row (snake_case, as stored) + its log rows → the shape the page's helpers use.
export function partnerView(row, logRows) {
  return {
    id: row.id, store: row.store, price: Number(row.price) || 0,
    sent: Number(row.sent) || 0, paid: Number(row.paid) || 0, returned: Number(row.returned) || 0,
    counted: row.counted == null ? null : Number(row.counted), countedDate: row.counted_date || null,
    deliveryMode: row.delivery_mode === 'ship' ? 'ship' : 'drop_off',
    type: row.type || 'consignment', restock: row.restock || 'good',
    // same shape and order the page builds in loadConsign (newest first)
    log: (logRows || []).map((r) => ({ logId: r.id, t: r.note, atIso: isoDateOnly(r.at), createdAt: r.created_at || '' })),
  }
}

// input: { visit_date, drop_pieces, payment_amount, accept_uneven_payment, pickup_pieces,
//          sold_pieces, shelf_count, starting_count, payment_for_month }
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

  const forMonth = input.payment_for_month || null
  if (forMonth !== null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(forMonth)) return { error: 'payment_for_month must be YYYY-MM, e.g. 2026-11.' }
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
    logs.push({ at: visitDate, note: buildPayLogNote(visitDate, pay, c.price, formatJerkyMoney, forMonth) })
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

// ── database-facing steps (db = Jerky service-role client) ────────────────
const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }

async function loadPartner(db, id) {
  const [r1, r2] = await Promise.all([
    db.from('consignment_partners').select('*').eq('id', id).maybeSingle(),
    db.from('consignment_log').select('id, note, at, created_at').eq('partner_id', id).order('at', { ascending: false }),
  ])
  const row = must(r1), logs = must(r2)
  return row ? partnerView(row, logs) : null
}

// What jm_apply_entry compares before it writes.
const stateOf = (c) => ({ sent: c.sent, paid: c.paid, returned: c.returned, counted: c.counted, price: c.price, log_count: c.log.length })

async function findStore(db, name, opts) {
  const m = await matchStore(db, name, opts)
  if (m.match) return { c: await loadPartner(db, m.match.id) }
  return {
    out: m.candidates.length
      ? { needs_choice: true, message: 'More than one store fits. Ask him which one, then call again with the exact name.', candidates: m.candidates }
      : { error: `No store matches "${name}". Use list_stores to see the names.` },
  }
}

async function apply(db, c, patch, logs, deleteLog = null) {
  const { error } = await db.rpc('jm_apply_entry', { p_partner: c.id, p_expect: stateOf(c), p_patch: patch, p_logs: logs, p_delete_log: deleteLog })
  if (!error) return null
  return { error: /changed since the plan/.test(error.message) ? 'The store was just changed in the app. ' + STALE : 'Could not save. Nothing was recorded.' }
}

const inputOf = (a) => ({
  visit_date: a.visit_date || null, drop_pieces: num(a.drop_pieces), payment_amount: num(a.payment_amount),
  accept_uneven_payment: !!a.accept_uneven_payment, pickup_pieces: num(a.pickup_pieces),
  sold_pieces: num(a.sold_pieces), shelf_count: num(a.shelf_count), starting_count: num(a.starting_count),
  payment_for_month: a.payment_for_month || null,
})

// The app's own reconciliation of a store (lib/consignmentRecon.js) — so what
// his Claude says matches what the Consignment tab shows.
function position(c) {
  if (c.type !== 'consignment') return { kind: 'invoice store' }
  const r = recon(c), today = todayET(), d = dropsSincePaidMonth(c, today)
  return {
    kind: 'consignment', price_per_bag: c.price, expected_on_shelf: r.expected, sold_not_paid_pieces: r.soldUnpaid,
    sold_not_paid_value: Math.round(r.soldUnpaid * c.price * 100) / 100, total_dropped: r.totalDropped, paid_pieces: r.paidUnits,
    paid_dollars: c.paid, last_count: c.counted, last_count_date: c.countedDate || null,
    // A never-counted store's shelf number is only "not paid for yet"; some of it has sold.
    ...(c.countedDate || buildConsignMetrics(c).lastCountDate ? {} : { shelf_note: 'Shelf never counted. expected_on_shelf is just pieces not paid for yet, and some have likely sold. Do not tell him they are on the shelf.' }),
    put_in_since_paid_month: d.sincePieces, counting_since: d.since || null, paid_through_month: d.paidThrough || null,
    ...(d.assumed ? { paid_through_note: 'No month is saved on that payment, so it is taken as the month before it was paid.' } : {}),
    older_pieces_not_paid_for: d.olderUnpaid, last_payment_date: d.lastPayDate || null,
    dropped_this_month: d.thisMonth, sold_this_year: buildConsignMetrics(c).soldByYear[today.slice(0, 4)] || 0,
    count_status: r.status, missing_pieces: r.variance > 0 ? r.variance : 0,
  }
}

const summarize = (c, plan) => ({ store: c.store, date: plan.visitDate, will_record: plan.logs.map((l) => l.note), totals_before: plan.before, totals_after: plan.after })

// No token = preview (saves nothing). Token = commit.
export async function logVisit(db, a) {
  const f = await findStore(db, a.store, { prefer: 'consignment' }); if (f.out) return f.out
  const c = f.c
  if (c.type !== 'consignment') return { error: `${c.store} is an invoice store, not consignment. Use create_invoice / mark_invoice_paid for it.` }
  const input = inputOf(a)
  const plan = planVisit(c, input)
  if (plan.error) return plan
  if (plan.needsDecision) return { needs_decision: true, message: plan.message }
  const state = stateOf(c)
  if (!a.confirm_token) return { preview: true, ...summarize(c, plan), confirm_token: signConfirm('visit:' + c.id, input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'visit:' + c.id, input, state)) return { error: STALE }
  const err = await apply(db, c, plan.patch, plan.logs)
  if (err) return err
  const after = await loadPartner(db, c.id)
  return { ok: true, saved: true, ...summarize(c, plan), now: position(after) }
}

// Read-only. One store in depth, or every consignment store in one line each.
export async function storeStatus(db, { store } = {}) {
  if (!store) {
    const [r1, r2] = await Promise.all([
      db.from('consignment_partners').select('*').order('store'),
      db.from('consignment_log').select('id, partner_id, note, at, created_at').order('at', { ascending: false }),
    ])
    const rows = must(r1), logs = must(r2)
    const by = new Map()
    for (const l of logs || []) { if (!by.has(l.partner_id)) by.set(l.partner_id, []); by.get(l.partner_id).push(l) }
    return {
      stores: (rows || []).map((row) => {
        const c = partnerView(row, by.get(row.id) || [])
        const p = position(c)
        return c.type !== 'consignment'
          ? { store: c.store, kind: 'invoice store' }
          : { store: c.store, kind: 'consignment', expected_on_shelf: p.expected_on_shelf, sold_not_paid_pieces: p.sold_not_paid_pieces, sold_not_paid_value: p.sold_not_paid_value, restock: c.restock, last_count_date: p.last_count_date, put_in_since_paid_month: p.put_in_since_paid_month, counting_since: p.counting_since, paid_through_month: p.paid_through_month, older_pieces_not_paid_for: p.older_pieces_not_paid_for }
      }),
    }
  }
  const f = await findStore(db, store); if (f.out) return f.out
  const c = f.c
  return {
    store: c.store, delivery: c.deliveryMode, restock: c.restock, ...position(c),
    recent_activity: c.log.slice(0, 15).map((e) => ({ entry_id: e.logId, date: e.atIso, note: e.t, removable: removable(e.t) })),
  }
}

// A payment notice is a plain note written by the connector (log_payment_notice);
// it moves no totals, so it can be taken back like any entry.
const isNotice = (t) => /^Payment notice\b/.test(String(t || ''))
const removable = (t) => !!parseLogEvent(t) || isNotice(t)

// Undo one entry (same rules as the trash icon in the app: totals roll back).
export async function removeEntry(db, a) {
  const f = await findStore(db, a.store); if (f.out) return f.out
  const c = f.c
  const entry = c.log.find((e) => e.logId === a.entry_id)
  if (!entry) return { error: 'No entry with that id on this store. Call store_status to see its recent entries.' }
  if (!removable(entry.t)) return { error: 'That entry is a plain note and can only be removed in the app.' }
  const remaining = c.log.filter((e) => e.logId !== entry.logId)
  const p = isNotice(entry.t) ? {} : partnerStateAfterLogDelete(c, entry, remaining)
  const patch = {}
  for (const k of ['sent', 'paid', 'returned', 'counted']) if (k in p) patch[k] = p[k]
  if ('countedDate' in p) patch.counted_date = p.countedDate || null
  const input = { entry_id: entry.logId }, state = stateOf(c)
  if (!a.confirm_token) return { preview: true, store: c.store, will_remove: `${entry.atIso} ${entry.t}`, totals_change: patch, confirm_token: signConfirm('remove:' + c.id, input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'remove:' + c.id, input, state)) return { error: STALE }
  const err = await apply(db, c, patch, [], entry.logId)
  if (err) return err
  return { ok: true, removed: `${entry.atIso} ${entry.t}`, store: c.store, now: position(await loadPartner(db, c.id)) }
}

// Price per bag / restock flag / drop-off vs ship. Mirrors the page's `upd`.
export async function updateStore(db, a) {
  const f = await findStore(db, a.store); if (f.out) return f.out
  const c = f.c
  const patch = {}, logs = [], says = []
  if (a.price_per_bag != null) {
    const v = Math.round(Number(a.price_per_bag) * 100) / 100
    if (!(v > 0)) return { error: 'Price per bag must be greater than $0.' }
    if (v !== c.price) { patch.price = v; logs.push({ at: todayET(), note: `Set price to ${formatJerkyMoney(v)}/bag` }); says.push(`price ${formatJerkyMoney(c.price)} → ${formatJerkyMoney(v)} per bag`) }
  }
  if (a.restock != null) {
    if (!['good', 'soon', 'now'].includes(a.restock)) return { error: 'restock must be good, soon or now.' }
    if (a.restock !== c.restock) { patch.restock = a.restock; says.push(`restock: ${a.restock}`) }
  }
  if (a.delivery != null) {
    if (!['drop_off', 'ship'].includes(a.delivery)) return { error: 'delivery must be drop_off or ship.' }
    if (a.delivery !== c.deliveryMode) { patch.delivery_mode = a.delivery; says.push(`delivery: ${a.delivery === 'ship' ? 'ship' : 'drop off'}`) }
  }
  // the area heading a store sits under in the app; '' puts it back under "Other"
  let areaWas, areaNew
  if (a.area != null) {
    const v = String(a.area).trim()
    if (v.length > 40) return { error: 'area must be a short place name, 40 characters or less.' }
    const row = must(await db.from('consignment_partners').select('id, region').eq('id', c.id).single())
    areaWas = row.region || ''
    if (v !== areaWas) { areaNew = v; says.push(`area: ${areaWas || 'none'} → ${v || 'none'}`) }
  }
  if (!says.length) return { ok: true, unchanged: true, store: c.store }
  const input = { price_per_bag: patch.price ?? null, restock: patch.restock ?? null, delivery: patch.delivery_mode ?? null, area: areaNew ?? null, area_was: areaWas ?? null }, state = stateOf(c)
  // The app values every sold-but-unpaid piece at the store's CURRENT price, so a
  // price change re-prices what the store already owes. Say so before it happens.
  let heads_up
  if ('price' in patch && c.type === 'consignment') {
    const unpaid = recon(c).soldUnpaid
    if (unpaid > 0) heads_up = `${c.store} has ${unpaid} pieces sold and not yet paid. They are counted at the store's current price, so this change moves what it owes from ${formatJerkyMoney(unpaid * c.price)} to ${formatJerkyMoney(unpaid * patch.price)}. If those pieces should stay at the old price, collect for them first, then change the price. Tell him this before he says yes.`
  }
  if (!a.confirm_token) return { preview: true, store: c.store, will_change: says, heads_up, confirm_token: signConfirm('update:' + c.id, input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'update:' + c.id, input, state)) return { error: STALE }
  if (Object.keys(patch).length) { const err = await apply(db, c, patch, logs); if (err) return err }
  // The area is a label, not a total, and jm_apply_entry ignores columns it does not know, so it is saved here.
  if (areaNew !== undefined) {
    const { data, error } = await db.from('consignment_partners').update({ region: areaNew }).eq('id', c.id).select('id')
    if (error || !data || !data.length) return { error: Object.keys(patch).length ? 'The other changes were saved, but the area was not. Try the area again.' : 'Could not save. Nothing was changed.' }
  }
  // `previous` is what to send back to this tool to put the store as it was
  return { ok: true, saved: true, store: c.store, changed: says, previous: { ...('price' in patch ? { price_per_bag: c.price } : {}), ...('restock' in patch ? { restock: c.restock } : {}), ...('delivery_mode' in patch ? { delivery: c.deliveryMode } : {}), ...(areaNew !== undefined ? { area: areaWas } : {}) } }
}

// Remove a store — only one that was never used (added by mistake, or a test).
// A store with any activity, money, invoice or check is refused outright.
export async function removeStore(db, a) {
  const f = await findStore(db, a.store); if (f.out) return f.out
  const c = f.c
  const [inv, chk] = await Promise.all([
    db.from('store_invoices').select('id').eq('partner_id', c.id).then(must),
    db.from('store_checks').select('id').eq('partner_id', c.id).then(must),
  ])
  // Setup notes are not activity: adding the store and setting its price each
  // leave a note, and a store that has only those was still never used. (The
  // first live test store had exactly these two notes and could not be removed.)
  const setupNote = (t) => t === 'Added consignment partner' || /^Set price to \S+\/bag$/.test(String(t || ''))
  const real = c.log.filter((e) => !setupNote(e.t))
  const why = []
  if (real.length) why.push(`${real.length} recorded entr${real.length === 1 ? 'y' : 'ies'}`)
  if (c.sent || c.paid || c.returned || c.counted != null) why.push('pieces or payments on its totals')
  if ((inv || []).length) why.push(`${inv.length} invoice(s)`)
  if ((chk || []).length) why.push(`${chk.length} check(s)`)
  if (why.length) return { error: `${c.store} can't be removed because it has ${why.join(', ')}. Only a store that was never used can be removed. Remove those first, or leave the store.` }
  const input = { store: c.id }, state = { ...stateOf(c), name: c.store }
  if (!a.confirm_token) return { preview: true, will_remove: `the store "${c.store}" (never used)`, permanent: true, confirm_token: signConfirm('remove-store', input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'remove-store', input, state)) return { error: STALE }
  // guard again at the moment of deletion: only if still untouched
  const gone = must(await db.from('consignment_partners').delete().eq('id', c.id).eq('sent', 0).eq('paid', 0).eq('returned', 0).select('id'))
  if (!gone || !gone.length) return { error: 'The store changed just now and was not removed. ' + STALE }
  return { ok: true, removed: c.store }
}

// New consignment store. Same row and first note as the page's addPartner.
export async function addStore(db, a) {
  const name = String(a.store || '').trim()
  const price = Math.round(Number(a.price_per_bag) * 100) / 100
  if (!name) return { error: 'Give the store name.' }
  if (!(price > 0)) return { error: 'Price per bag must be greater than $0.' }
  const all = must(await db.from('consignment_partners').select('id, store'))
  const dup = consignStoreRenameError(name, null, all)
  if (dup) return { error: dup }
  const input = { store: name, price_per_bag: price }, state = { stores: (all || []).length }
  if (!a.confirm_token) return { preview: true, will_add: `${name} at ${formatJerkyMoney(price)} per bag (consignment)`, confirm_token: signConfirm('add-store', input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'add-store', input, state)) return { error: STALE }
  const row = must(await db.from('consignment_partners').insert({ store: name, price, sent: 0, returned: 0, paid: 0, counted: null, cycle: 1, restock: 'good' }).select('id').single())
  must(await db.from('consignment_log').insert({ partner_id: row.id, note: 'Added consignment partner' }))
  return { ok: true, added: name, price_per_bag: price }
}

// Set or change the month an existing payment covers (e.g. paid Dec 11 for
// November). Changes only the entry's label — no totals move — so one call;
// call again to change it back.
export async function setPaymentMonth(db, a) {
  const f = await findStore(db, a.store, { prefer: 'consignment' }); if (f.out) return f.out
  const c = f.c
  const month = a.for_month || null
  if (month !== null && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return { error: 'for_month must be YYYY-MM, e.g. 2026-11, or empty to clear it.' }
  const { data: row, error } = await db.from('consignment_log').select('id, partner_id, note, at').eq('id', a.entry_id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!row || row.partner_id !== c.id) return { error: `No such entry for ${c.store}. Use store_status to see entry ids.` }
  const m = String(row.note || '').match(PAID_NOTE)
  if (!m) return { error: 'That entry is not a payment.' }
  const note = formatPayLogNote(m[1], m[2], Number(m[3]), month)
  if (note === row.note) return { ok: true, unchanged: true, store: c.store, entry: note }
  const { data: upd, error: e2 } = await db.from('consignment_log').update({ note }).eq('id', row.id).eq('note', row.note).select('id')
  if (e2) throw new Error(e2.message)
  if (!upd?.length) return { error: 'That entry was just changed in the app. ' + STALE }
  return { ok: true, store: c.store, entry: note, previous_month: m[4] || null, for_month: month }
}
