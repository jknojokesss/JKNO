// ── Jerky Munch: post-dated checks, store pay-profiles, who's late ────────
// SERVER-SIDE ONLY. Every function takes the Jerky service-role client `db`
// (targetFor('jerky').db) — the caller has already proven it is the owner
// (lib/jerkyConnectorAuth.js). RLS does not apply to that client.
//
// What went wrong before it looked like this:
//   * A failed query used to read as an empty list — "no late stores" while
//     the database was down. Every read now goes through must(), which throws.
//   * "Late" first looked only at invoices. Most of Efraim's stores are
//     CONSIGNMENT: they never get an invoice, they pay at visits or mail a
//     post-dated check. Nutmeg and Super Stop — the two he asked about — were
//     invisible. Lateness for a consignment store is now "sold-but-unpaid
//     pieces (the app's own recon) and no payment for longer than its usual
//     pace". A post-dated check already in the drawer is shown, not hidden.
//   * Store names arrive as free text from a chat. Never guess between two
//     stores: matchStore() returns candidates and the caller must ask. Two
//     real stores differ only by capital letters, so candidates carry an id.
//   * Dates are America/New_York calendar days, not UTC — a check dated today
//     must not flip to "tomorrow" at 7pm ET.
// Nothing here marks an invoice paid or touches QuickBooks.
import { recon, parseLogEvent, isoDateOnly } from './consignmentRecon.js'

const TZ = 'America/New_York'
export const todayET = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })

export const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000)
const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ISO = /^\d{4}-\d{2}-\d{2}$/
const median = (a) => { const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2) }
const kindOf = (p) => ((p.type || 'consignment') === 'invoice' ? 'invoice store' : 'consignment')

// ── store lookup ──────────────────────────────────────────────────────────
// A store id wins. Then an exact name or payer alias. Then every store that
// contains all the words. One result → match; several → candidates.
// opts.prefer ('consignment' | 'invoice') only breaks a tie; it never excludes.
export async function matchStore(db, text, opts = {}) {
  const raw = String(text || '').trim()
  if (!raw) return { match: null, candidates: [] }
  const [rp, rpf] = await Promise.all([
    db.from('consignment_partners').select('id, store, type, region').order('store'),
    db.from('store_profiles').select('partner_id, payer_names'),
  ])
  const all = must(rp) || [], profiles = must(rpf) || []
  if (UUID.test(raw)) { const hit = all.find((p) => p.id === raw); return { match: hit || null, candidates: [] } }
  const q = norm(raw)
  const aliases = new Map(profiles.map((p) => [p.partner_id, (p.payer_names || []).map(norm)]))
  const pick = (list) => {
    if (list.length === 1) return list[0]
    if (list.length > 1 && opts.prefer) {
      const narrowed = list.filter((p) => (p.type || 'consignment') === opts.prefer)
      if (narrowed.length === 1) return narrowed[0]
    }
    return null
  }
  const exact = all.filter((p) => norm(p.store) === q || (aliases.get(p.id) || []).includes(q))
  let hit = pick(exact)
  if (hit) return { match: hit, candidates: [] }
  const words = q.split(' ')
  const loose = exact.length ? exact : all.filter((p) => {
    const hay = [norm(p.store), ...(aliases.get(p.id) || [])].join(' | ')
    return words.every((w) => hay.includes(w))
  })
  hit = pick(loose)
  if (hit) return { match: hit, candidates: [] }
  return { match: null, candidates: loose.map((p) => ({ id: p.id, store: p.store, kind: kindOf(p), region: p.region || '' })) }
}
export const ask = (m, name) => (m.candidates.length
  ? { needs_choice: true, message: 'More than one store fits. Ask him which one, then call again passing that candidate\'s id as the store.', candidates: m.candidates }
  : { error: `No store matches "${name}". Use list_stores to see the names.` })

// ── checks ────────────────────────────────────────────────────────────────
export async function logCheck(db, { store, amount, check_date, notes, allow_duplicate }) {
  const amt = Math.round(Number(amount) * 100) / 100
  if (!(amt > 0)) return { error: 'Amount must be more than 0.' }
  if (!ISO.test(String(check_date || ''))) return { error: 'check_date must be YYYY-MM-DD (the date written on the check).' }
  const m = await matchStore(db, store)
  if (!m.match && m.candidates.length > 1) return ask(m, store)
  // No store matched: keep the name as written rather than refuse — he still
  // gets reminded; the store link can be fixed later.
  const row = {
    partner_id: m.match ? m.match.id : null,
    store_text: m.match ? m.match.store : String(store || '').slice(0, 120),
    amount: amt, check_date, notes: String(notes || '').slice(0, 500),
  }
  if (!allow_duplicate) {
    // The same email gets read twice; the same check must not be logged twice.
    const same = must(await db.from('store_checks').select('id, store_text, amount, check_date, status').eq('check_date', check_date).eq('amount', amt)) || []
    const dup = same.find((c) => norm(c.store_text) === norm(row.store_text))
    if (dup) return { already_logged: true, check: dup, message: 'This check is already recorded. If it really is a second check for the same amount and date, call again with allow_duplicate true.' }
  }
  const data = must(await db.from('store_checks').insert(row).select('id, store_text, amount, check_date, status').single())
  return { ok: true, check: data, store_matched: !!m.match, note: m.match ? undefined : 'No store matched that name, so it is saved under the name as written.' }
}

export async function checksDue(db, { days_ahead = 0, include_all_held = false, status = 'held' } = {}) {
  const today = todayET()
  const horizon = addDays(today, Math.max(0, Math.min(Number(days_ahead) || 0, 365)))
  if (!['held', 'deposited', 'bounced', 'all'].includes(status)) return { error: 'status must be held, deposited, bounced or all.' }
  let q = db.from('store_checks').select('id, partner_id, store_text, amount, check_date, notes, status, deposited_date').order('check_date')
  if (status !== 'all') q = q.eq('status', status)
  // the date filter is about "what do I deposit now"; it only applies to held checks
  if (status === 'held' && !include_all_held) q = q.lte('check_date', horizon)
  const rows = (must(await q) || []).map((c) => ({
    id: c.id, store: c.store_text, amount: Number(c.amount), check_date: c.check_date, status: c.status, ...(c.deposited_date ? { deposited_date: c.deposited_date } : {}),
    days_past_date: c.check_date < today ? daysBetween(c.check_date, today) : 0,
    days_until: c.check_date > today ? daysBetween(today, c.check_date) : 0, notes: c.notes || '',
  }))
  return { as_of: today, count: rows.length, total: Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100, checks: rows }
}

export async function markCheckDeposited(db, { id, deposited_date, bounced, undo }) {
  if (!id) return { error: 'Pass the check id (from list_checks_due).' }
  if (undo) {
    // back to "in the drawer": for a deposit (or bounce) marked by mistake
    const back = must(await db.from('store_checks').update({ status: 'held', deposited_date: null }).eq('id', id).in('status', ['deposited', 'bounced'])
      .select('id, store_text, amount, check_date, status').maybeSingle())
    if (!back) return { error: 'No deposited or bounced check with that id (it may already be back in the drawer).' }
    return { ok: true, check: back, now: 'back in the drawer, not deposited' }
  }
  const d = deposited_date && ISO.test(deposited_date) ? deposited_date : todayET()
  const patch = bounced ? { status: 'bounced' } : { status: 'deposited', deposited_date: d }
  const from = bounced ? 'deposited' : 'held'
  const data = must(await db.from('store_checks').update(patch).eq('id', id).eq('status', from)
    .select('id, store_text, amount, check_date, deposited_date, status').maybeSingle())
  if (!data) return { error: bounced ? 'No deposited check with that id.' : 'No held check with that id (already deposited, or wrong id).' }
  return { ok: true, check: data, reminder: bounced ? undefined : 'If this pays for consignment pieces, record the payment with log_visit so the store\'s balance drops.' }
}

// ── store profiles ────────────────────────────────────────────────────────
export async function setStoreProfile(db, { store, payer_names, pay_method, usual_days, notes }) {
  const m = await matchStore(db, store)
  if (!m.match) return ask(m, store)
  const patch = { partner_id: m.match.id, updated_at: new Date().toISOString() }
  if (Array.isArray(payer_names)) patch.payer_names = payer_names.map((s) => String(s).slice(0, 80)).filter(Boolean).slice(0, 10)
  if (pay_method != null) patch.pay_method = String(pay_method).slice(0, 60)
  if (usual_days != null) {
    const n = Math.round(Number(usual_days))
    if (!(n >= 0 && n <= 365)) return { error: 'usual_days must be 0 to 365.' }
    patch.usual_days = n
  }
  if (notes != null) patch.notes = String(notes).slice(0, 500)
  const shape = (r) => ({ payer_names: [...((r && r.payer_names) || [])], pay_method: (r && r.pay_method) || '', usual_days: r && r.usual_days != null ? r.usual_days : null, notes: (r && r.notes) || '' })
  // `previous` is what to send back to this tool to put the profile as it was
  const previous = shape(must(await db.from('store_profiles').select('payer_names, pay_method, usual_days, notes').eq('partner_id', m.match.id).maybeSingle()))
  const data = must(await db.from('store_profiles').upsert(patch, { onConflict: 'partner_id' })
    .select('partner_id, payer_names, pay_method, usual_days, notes').single())
  return { ok: true, store: m.match.store, profile: shape(data), previous }
}

export async function listStores(db) {
  const [rp, rpf] = await Promise.all([
    db.from('consignment_partners').select('id, store, type, region, price').order('store'),
    db.from('store_profiles').select('partner_id, payer_names, pay_method, usual_days, notes'),
  ])
  const by = new Map((must(rpf) || []).map((p) => [p.partner_id, p]))
  return {
    stores: (must(rp) || []).map((p) => {
      const pr = by.get(p.id) || {}
      return { id: p.id, store: p.store, kind: kindOf(p), region: p.region || '', price_per_bag: kindOf(p) === 'consignment' ? Number(p.price) || 0 : undefined, pays_under: pr.payer_names || [], pay_method: pr.pay_method || '', usual_days: pr.usual_days ?? null, notes: pr.notes || '' }
    }),
  }
}

// ── everything needed to judge pace and lateness, loaded once ─────────────
// ext.invoices: the live QuickBooks list (lib/jerkyQboInvoices.js). When given it
// REPLACES the app's invoice table, which can be weeks stale. ext.invoicesError
// means QuickBooks could not be read: invoice answers are then withheld, not
// filled in from the stale table.
async function loadWorld(db, ext = {}) {
  const [rp, rl, rpf, ri, rc] = await Promise.all([
    db.from('consignment_partners').select('*').order('store'),
    db.from('consignment_log').select('id, partner_id, note, at, created_at').order('at', { ascending: false }),
    db.from('store_profiles').select('partner_id, usual_days'),
    db.from('store_invoices').select('id, partner_id, inv_date, due_date, paid_date, amount, status, qb_doc_number'),
    db.from('store_checks').select('partner_id, amount, check_date, status').eq('status', 'held'),
  ])
  const logs = new Map()
  for (const l of must(rl) || []) { if (!logs.has(l.partner_id)) logs.set(l.partner_id, []); logs.get(l.partner_id).push(l) }
  const held = new Map()
  for (const c of must(rc) || []) { if (!c.partner_id) continue; if (!held.has(c.partner_id)) held.set(c.partner_id, []); held.get(c.partner_id).push(c) }
  return {
    partners: (must(rp) || []).map((p) => ({
      id: p.id, store: p.store, type: p.type || 'consignment', restock: p.restock || 'good',
      price: Number(p.price) || 0, sent: Number(p.sent) || 0, paid: Number(p.paid) || 0, returned: Number(p.returned) || 0,
      counted: p.counted == null ? null : Number(p.counted), countedDate: p.counted_date || '',
      deliveryMode: p.delivery_mode === 'ship' ? 'ship' : 'drop_off',
      log: (logs.get(p.id) || []).map((l) => ({ logId: l.id, t: l.note, atIso: isoDateOnly(l.at), createdAt: l.created_at || '' })),
    })),
    usual: new Map((must(rpf) || []).map((p) => [p.partner_id, p.usual_days])),
    invoices: ext.invoicesError ? [] : ext.invoices
      ? ext.invoices.map((l) => ({ id: l.row_id, partner_id: l.partner_id, customer: l.customer, inv_date: l.date, due_date: l.due, paid_date: l.paid_date, amount: l.status === 'unpaid' ? l.balance : l.total, status: l.status, qb_doc_number: l.number }))
      : (must(ri) || []),
    invoicesUnavailable: !!ext.invoicesError, held,
  }
}

// dated payment / drop events from a store's activity log, oldest first
function datedEvents(c, type) {
  return c.log.map((e) => { const ev = parseLogEvent(e.t); return ev && ev.type === type ? (isoDateOnly(e.atIso || ev.dateIso) || null) : null })
    .filter(Boolean).sort()
}
function paceOf(c) {
  const pays = datedEvents(c, 'pay')
  const gaps = []
  for (let i = 1; i < pays.length; i++) { const g = daysBetween(pays[i - 1], pays[i]); if (g > 0 && g < 400) gaps.push(g) }
  return { pays, gaps }
}

// How long each store really takes. Invoice stores: invoice date → paid date.
// Consignment stores: days between one payment and the next. Median, not mean:
// one 68-day outlier shouldn't make a 30-day payer look slow.
export async function payTimeStats(db, ext = {}) {
  const w = await loadWorld(db, ext)
  const out = []
  for (const c of w.partners) {
    // a store can be both: invoiced in QuickBooks and visited on consignment
    const d = w.invoices.filter((i) => i.partner_id === c.id && i.status === 'paid' && i.inv_date && i.paid_date)
      .map((i) => daysBetween(i.inv_date, i.paid_date)).filter((x) => x >= 0 && x <= 400)
    if (d.length) out.push({ store: c.store, kind: 'invoices', measured: 'days from invoice to payment', samples: d.length, usual_days_observed: median(d), fastest: Math.min(...d), slowest: Math.max(...d), usual_days_set: w.usual.get(c.id) ?? null })
    if (c.type !== 'invoice') {
      const { gaps } = paceOf(c)
      if (gaps.length) out.push({ store: c.store, kind: 'consignment', measured: 'days between payments', samples: gaps.length, usual_days_observed: median(gaps), fastest: Math.min(...gaps), slowest: Math.max(...gaps), usual_days_set: w.usual.get(c.id) ?? null })
    }
  }
  return { invoices_unavailable: w.invoicesUnavailable ? 'QuickBooks could not be reached, so invoice pay times are left out.' : undefined, stores: out, note: 'Stores with too little payment history are left out. Suggest usual_days from these; he confirms before you save with set_store_profile.' }
}

export async function lateStores(db, ext = {}) {
  const today = todayET()
  const w = await loadWorld(db, ext)
  const names = new Map(w.partners.map((p) => [p.id, p.store]))
  const late = [], no_pace_yet = []
  const drawer = (id) => { const h = w.held.get(id) || []; return h.length ? { checks_in_drawer: h.length, checks_total: Math.round(h.reduce((s, c) => s + Number(c.amount), 0) * 100) / 100, next_check_date: h.map((c) => c.check_date).sort()[0] } : {} }

  // invoice stores: each unpaid invoice against usual days (or its due date)
  for (const inv of w.invoices) {
    if (inv.status !== 'unpaid') continue
    const u = w.usual.get(inv.partner_id)
    let expected, basis
    if (u != null && inv.inv_date) { expected = addDays(inv.inv_date, u); basis = `usual ${u} days from invoice` }
    else if (inv.due_date) { expected = inv.due_date; basis = 'invoice due date' }
    else continue
    if (expected >= today) continue
    late.push({ store: names.get(inv.partner_id) || inv.customer || '(unknown)', kind: 'invoice', invoice_id: inv.id, invoice_number: inv.qb_doc_number || null, amount_owed: Number(inv.amount), since: inv.inv_date, expected_by: expected, days_late: daysBetween(expected, today), basis, ...drawer(inv.partner_id) })
  }

  // consignment stores: sold-but-unpaid pieces and no payment within their pace
  for (const c of w.partners) {
    if (c.type !== 'consignment') continue
    const r = recon(c)
    if (!(r.soldUnpaid > 0)) continue
    const { pays, gaps } = paceOf(c)
    const since = pays.length ? pays[pays.length - 1] : (datedEvents(c, 'drop')[0] || null)
    if (!since) continue
    const set = w.usual.get(c.id)
    const pace = set != null ? set : (gaps.length >= 2 ? median(gaps) : null)
    const owed = Math.round(r.soldUnpaid * c.price * 100) / 100
    if (pace == null) { no_pace_yet.push({ store: c.store, sold_not_paid_pieces: r.soldUnpaid, amount_owed: owed, days_since: daysBetween(since, today), since_what: pays.length ? 'last payment' : 'first drop-off', ...drawer(c.id) }); continue }
    const expected = addDays(since, pace)
    if (expected >= today) continue
    late.push({ store: c.store, kind: 'consignment', sold_not_paid_pieces: r.soldUnpaid, amount_owed: owed, since, since_what: pays.length ? 'last payment' : 'first drop-off', expected_by: expected, days_late: daysBetween(expected, today), basis: set != null ? `usual ${set} days` : `its own pace (about ${pace} days between payments)`, ...drawer(c.id) })
  }
  late.sort((a, b) => b.days_late - a.days_late)
  if (w.invoicesUnavailable) {
    // No "late" list and no count here on purpose: an empty list reads as
    // "nobody is late". Invoice stores are UNKNOWN right now, not clear.
    return {
      as_of: today, complete: false,
      invoice_stores: { status: 'unavailable', message: 'QuickBooks could not be reached, so it is NOT known which invoiced stores are overdue. Say that plainly and offer to try again; do not say nobody is late.' },
      consignment_stores: { status: 'ok', count: late.length, late }, no_pace_yet,
    }
  }
  return { as_of: today, complete: true, count: late.length, late, no_pace_yet, note: no_pace_yet.length ? 'no_pace_yet stores owe money but have no usual pay time set and too little history to judge. Offer to set one with set_store_profile.' : undefined }
}

// Note on a store's activity feed — e.g. "payment notice $3,300". A note only.
export async function logPaymentNotice(db, { store, amount, note }) {
  const m = await matchStore(db, store)
  if (!m.match) return ask(m, store)
  const text = `Payment notice${amount ? ` $${Number(amount).toLocaleString('en-US')}` : ''}${note ? ` — ${String(note).slice(0, 300)}` : ''}`
  const recent = must(await db.from('consignment_log').select('id').eq('partner_id', m.match.id).eq('note', text).eq('at', todayET())) || []
  if (recent.length) return { already_logged: true, store: m.match.store, logged: text }
  must(await db.from('consignment_log').insert({ partner_id: m.match.id, note: text, at: todayET() }))
  return { ok: true, store: m.match.store, logged: text, reminder: 'This is only a note. When the money actually arrives, record it (log_visit for consignment, mark_invoice_paid for an invoice).' }
}

// ── connector settings (connector_prefs) ──────────────────────────────────
export async function getPrefs(db) {
  return Object.fromEntries((must(await db.from('connector_prefs').select('key, value').in('key', ['reminder_to', 'reminder_on'])) || []).map((r) => [r.key, r.value]))
}
export async function reminderSettings(db, { email, on } = {}, caller) {
  const prefs = await getPrefs(db)
  const changes = []
  if (email != null) {
    const e = String(email).trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { error: 'That does not look like an email address.' }
    changes.push({ key: 'reminder_to', value: e })
  }
  if (on != null) {
    changes.push({ key: 'reminder_on', value: on ? 'on' : 'off' })
    // turning it on with no address anywhere: use the login he connected with
    if (on && email == null && !prefs.reminder_to && caller && /@/.test(caller)) changes.push({ key: 'reminder_to', value: caller })
  }
  for (const c of changes) { must(await db.from('connector_prefs').upsert({ ...c, updated_at: new Date().toISOString() }, { onConflict: 'key' })); prefs[c.key] = c.value }
  const to = prefs.reminder_to || null
  return { daily_email: prefs.reminder_on === 'on' && to ? 'on' : 'off', sends_to: to, when: 'every morning, only on days there is a check to deposit or a store past its usual pay time' }
}

// One call for "what do I need to know today?"
export async function dailyBrief(db, ext = {}) {
  const today = todayET()
  const [dueNow, dueWeek, late, w, prefs] = await Promise.all([checksDue(db, { days_ahead: 0 }), checksDue(db, { days_ahead: 7 }), lateStores(db, ext), loadWorld(db, ext), getPrefs(db)])
  const unpaid = w.invoices.filter((i) => i.status === 'unpaid')
  const restock = w.partners.filter((p) => p.type === 'consignment' && p.restock !== 'good').map((p) => ({ store: p.store, restock: p.restock }))
  // Payment notices not yet followed by a payment on that store: things waiting
  // for him to confirm (e.g. the morning deposit check saw a check land in Chase).
  // The note alone records nothing; he confirms, then his Claude records it.
  const since = addDays(today, -21)
  const recentLog = must(await db.from('consignment_log').select('partner_id, note, at, created_at').gte('at', since).order('created_at', { ascending: true })) || []
  const storeName = Object.fromEntries(w.partners.map((p) => [p.id, p.store]))
  const waiting = []
  for (const r of recentLog) {
    if (!/^Payment notice/.test(r.note || '')) continue
    const paidAfter = recentLog.some((x) => x.partner_id === r.partner_id && /^Paid /.test(x.note || '') && String(x.created_at) > String(r.created_at))
    if (!paidAfter) waiting.push({ store: storeName[r.partner_id] || 'Unknown store', date: String(r.at).slice(0, 10), note: r.note })
  }
  const owed = w.partners.filter((p) => p.type === 'consignment').map((c) => { const r = recon(c); return { store: c.store, pieces: r.soldUnpaid, value: Math.round(r.soldUnpaid * c.price * 100) / 100 } }).filter((x) => x.pieces > 0)
  return {
    as_of: today,
    deposit_today: dueNow.checks, deposit_today_total: dueNow.total,
    checks_coming_this_week: dueWeek.checks.filter((c) => c.check_date > today),
    late_stores: late.complete ? late.late : { invoice_stores: late.invoice_stores, consignment_late: late.consignment_stores.late }, stores_owing_with_no_pace_set: late.no_pace_yet.length,
    open_invoices: w.invoicesUnavailable
      ? { unavailable: 'QuickBooks could not be reached, so there are no invoice figures right now. Say so; do not give a total.' }
      : { source: 'QuickBooks, live', count: unpaid.length, total_owed: Math.round(unpaid.reduce((s, i) => s + Number(i.amount), 0) * 100) / 100 },
    caution: 'Some stores are both invoiced and tracked on consignment. Do not add open_invoices and consignment_sold_not_paid into one grand total: for those stores it may be the same money.',
    consignment_sold_not_paid: { stores: owed.length, total: Math.round(owed.reduce((s, x) => s + x.value, 0) * 100) / 100 },
    needs_restock: restock,
    waiting_to_confirm: waiting.length
      ? { items: waiting, how: 'Read each one to him and ask if it is right. A notice is not a payment: only after he says yes, record it (a check: mark_check_deposited, then log_visit with the payment and the month it covers; a store payment: log_visit for consignment or mark_invoice_paid for an invoice). If he says it is wrong, leave it.' }
      : [],
    // He only finds out the morning email exists if someone tells him. While it
    // is off, his Claude offers it at the end of the brief — until he answers
    // (turning it on, or saying no, which is saved as off and ends the offers).
    daily_email: prefs.reminder_on === 'on' && prefs.reminder_to ? { status: 'on', sends_to: prefs.reminder_to }
      : prefs.reminder_on === 'off' ? { status: 'off', he_declined: true }
        : { status: 'not set up', offer: `After the brief, offer once in one sentence: this same list can be emailed to him each morning, only on days there is something to do${prefs.reminder_to ? ` (to ${prefs.reminder_to})` : ''}. If he says yes, call reminder_settings with on true (and his email if he names one). If he says no, call reminder_settings with on false so he is not asked again.` },
  }
}
