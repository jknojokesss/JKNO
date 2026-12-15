// ── Jerky Munch: post-dated checks, store pay-profiles, late stores ───────
// SERVER-SIDE ONLY. Every function takes the Jerky service-role client `db`
// (from targetFor('jerky').db) — callers must have already proven the caller
// is the owner (see pages/api/jerky/mcp.js). RLS does not apply to that client.
//
// What went wrong before it looked like this: nothing yet — this is new. The
// rules below are deliberate:
//   * NOTHING here marks an invoice paid or touches QuickBooks. Marking paid
//     posts a real Payment into Efraim's books (pages/api/jerky/mark-paid.js),
//     so that stays a click in the app. This module only records checks and
//     payment notices and reads invoices.
//   * Store names arrive as free text from a chat. Never guess between two
//     stores: matchStore() returns candidates and the caller must ask.
//   * Dates are America/New_York calendar days (jerkyBooksTz.js), not UTC —
//     a check dated today must not flip to "tomorrow" at 7pm ET.

const TZ = 'America/New_York'
export const todayET = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ })

const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000)
// A failed query must never read as an empty result ("nothing late" when the
// database is actually down). must() throws; callers surface a generic error.
const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()

// ── store lookup ──────────────────────────────────────────────────────────
// exact name or exact payer alias wins; otherwise every store that contains the
// words. One result → match. Several → candidates (caller asks which).
export async function matchStore(db, text) {
  const q = norm(text)
  if (!q) return { match: null, candidates: [] }
  const [rp, rpf] = await Promise.all([
    db.from('consignment_partners').select('id, store').order('store'),
    db.from('store_profiles').select('partner_id, payer_names'),
  ])
  const partners = must(rp), profiles = must(rpf)
  const aliases = new Map((profiles || []).map((p) => [p.partner_id, (p.payer_names || []).map(norm)]))
  const all = partners || []
  const exact = all.filter((p) => norm(p.store) === q || (aliases.get(p.id) || []).includes(q))
  if (exact.length === 1) return { match: exact[0], candidates: [] }
  const words = q.split(' ')
  const loose = all.filter((p) => {
    const hay = [norm(p.store), ...(aliases.get(p.id) || [])].join(' | ')
    return words.every((w) => hay.includes(w))
  })
  if (loose.length === 1) return { match: loose[0], candidates: [] }
  return { match: null, candidates: (exact.length ? exact : loose).map((p) => ({ id: p.id, store: p.store })) }
}

const storeNames = async (db) => {
  const data = must(await db.from('consignment_partners').select('id, store'))
  return new Map((data || []).map((p) => [p.id, p.store]))
}

// ── checks ────────────────────────────────────────────────────────────────
export async function logCheck(db, { store, amount, check_date, notes }) {
  const amt = Number(amount)
  if (!(amt > 0)) return { error: 'Amount must be more than 0.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(check_date || ''))) return { error: 'check_date must be YYYY-MM-DD (the date on the check).' }
  const m = await matchStore(db, store)
  if (!m.match && m.candidates.length > 1) return { needs_choice: true, message: 'More than one store fits. Which one?', candidates: m.candidates }
  // No store matched: keep the name as written rather than refuse — he can
  // still be reminded; the store link can be fixed later.
  const row = {
    partner_id: m.match ? m.match.id : null,
    store_text: m.match ? m.match.store : String(store || '').slice(0, 120),
    amount: amt, check_date, notes: String(notes || '').slice(0, 500),
  }
  const { data, error } = await db.from('store_checks').insert(row).select('id, store_text, amount, check_date, status').single()
  if (error) return { error: error.message }
  return { ok: true, check: data, store_matched: !!m.match }
}

export async function checksDue(db, { days_ahead = 0, include_all_held = false } = {}) {
  const horizon = addDays(todayET(), Math.max(0, Math.min(Number(days_ahead) || 0, 90)))
  let q = db.from('store_checks').select('id, partner_id, store_text, amount, check_date, notes').eq('status', 'held').order('check_date')
  if (!include_all_held) q = q.lte('check_date', horizon)
  const { data, error } = await q
  if (error) return { error: error.message }
  const today = todayET()
  const rows = (data || []).map((c) => ({
    id: c.id, store: c.store_text, amount: Number(c.amount), check_date: c.check_date,
    overdue_days: c.check_date < today ? daysBetween(c.check_date, today) : 0, notes: c.notes || '',
  }))
  return { as_of: today, count: rows.length, total: rows.reduce((s, r) => s + r.amount, 0), checks: rows }
}

export async function markCheckDeposited(db, { id, deposited_date }) {
  if (!id) return { error: 'Pass the check id.' }
  const d = deposited_date && /^\d{4}-\d{2}-\d{2}$/.test(deposited_date) ? deposited_date : todayET()
  const { data, error } = await db.from('store_checks')
    .update({ status: 'deposited', deposited_date: d }).eq('id', id).eq('status', 'held')
    .select('id, store_text, amount, check_date, deposited_date').maybeSingle()
  if (error) return { error: error.message }
  if (!data) return { error: 'No held check with that id (already deposited, or wrong id).' }
  return { ok: true, check: data }
}

// ── store profiles ────────────────────────────────────────────────────────
export async function setStoreProfile(db, { store, payer_names, pay_method, usual_days, notes }) {
  const m = await matchStore(db, store)
  if (!m.match) {
    return m.candidates.length
      ? { needs_choice: true, message: 'More than one store fits. Which one?', candidates: m.candidates }
      : { error: `No store matches "${store}". Check the name.` }
  }
  const patch = { partner_id: m.match.id, updated_at: new Date().toISOString() }
  if (Array.isArray(payer_names)) patch.payer_names = payer_names.map((s) => String(s).slice(0, 80)).slice(0, 10)
  if (pay_method != null) patch.pay_method = String(pay_method).slice(0, 60)
  if (usual_days != null) {
    const n = Math.round(Number(usual_days))
    if (!(n >= 0 && n <= 365)) return { error: 'usual_days must be 0 to 365.' }
    patch.usual_days = n
  }
  if (notes != null) patch.notes = String(notes).slice(0, 500)
  const { data, error } = await db.from('store_profiles').upsert(patch, { onConflict: 'partner_id' })
    .select('partner_id, payer_names, pay_method, usual_days, notes').single()
  if (error) return { error: error.message }
  return { ok: true, store: m.match.store, profile: data }
}

export async function listStores(db) {
  const [rp, rpf] = await Promise.all([
    db.from('consignment_partners').select('id, store').order('store'),
    db.from('store_profiles').select('partner_id, payer_names, pay_method, usual_days, notes'),
  ])
  const partners = must(rp), profiles = must(rpf)
  const by = new Map((profiles || []).map((p) => [p.partner_id, p]))
  return {
    stores: (partners || []).map((p) => {
      const pr = by.get(p.id) || {}
      return { store: p.store, payer_names: pr.payer_names || [], pay_method: pr.pay_method || '', usual_days: pr.usual_days ?? null, notes: pr.notes || '' }
    }),
  }
}

// ── late stores + observed pay times ──────────────────────────────────────
// median days from invoice date to paid date over each store's paid invoices.
// Median, not mean: one 68-day outlier shouldn't make a 30-day payer look slow.
export async function payTimeStats(db) {
  const [names, rpaid] = await Promise.all([
    storeNames(db),
    db.from('store_invoices').select('partner_id, inv_date, paid_date').eq('status', 'paid').not('paid_date', 'is', null).not('inv_date', 'is', null),
  ])
  const paid = must(rpaid)
  const per = new Map()
  for (const r of paid || []) {
    const d = daysBetween(r.inv_date, r.paid_date)
    if (d < 0 || d > 400) continue
    if (!per.has(r.partner_id)) per.set(r.partner_id, [])
    per.get(r.partner_id).push(d)
  }
  const med = (a) => { const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2) }
  return {
    stores: [...per.entries()].map(([id, a]) => ({
      store: names.get(id) || '(unknown)', paid_invoices: a.length, median_days: med(a), fastest: Math.min(...a), slowest: Math.max(...a),
    })).sort((x, y) => x.store.localeCompare(y.store)),
  }
}

// Unpaid invoices past the store's usual pay time. Falls back to the invoice's
// own due date when the store has no usual_days yet, and says which it used.
export async function lateStores(db) {
  const today = todayET()
  const [names, rpf, ropen] = await Promise.all([
    storeNames(db),
    db.from('store_profiles').select('partner_id, usual_days'),
    db.from('store_invoices').select('id, partner_id, inv_date, due_date, amount, description').eq('status', 'unpaid'),
  ])
  const profiles = must(rpf), open = must(ropen)
  const usual = new Map((profiles || []).map((p) => [p.partner_id, p.usual_days]))
  const late = []
  for (const inv of open || []) {
    const u = usual.get(inv.partner_id)
    let expected, basis
    if (u != null && inv.inv_date) { expected = addDays(inv.inv_date, u); basis = `usual ${u} days` }
    else if (inv.due_date) { expected = inv.due_date; basis = 'invoice due date' }
    else continue
    if (expected >= today) continue
    late.push({
      store: names.get(inv.partner_id) || '(unknown)', invoice_id: inv.id, amount: Number(inv.amount),
      invoice_date: inv.inv_date, expected_by: expected, days_late: daysBetween(expected, today), basis,
    })
  }
  late.sort((a, b) => b.days_late - a.days_late)
  return { as_of: today, count: late.length, late }
}

// Note on a store's activity feed (consignment_log) — e.g. "payment notice $3,300".
// A note only. It does not mark anything paid.
export async function logPaymentNotice(db, { store, amount, note }) {
  const m = await matchStore(db, store)
  if (!m.match) {
    return m.candidates.length
      ? { needs_choice: true, message: 'More than one store fits. Which one?', candidates: m.candidates }
      : { error: `No store matches "${store}".` }
  }
  const text = `Payment notice${amount ? ` $${Number(amount).toLocaleString()}` : ''}${note ? ` — ${String(note).slice(0, 300)}` : ''}`
  const { error } = await db.from('consignment_log').insert({ partner_id: m.match.id, note: text })
  if (error) return { error: error.message }
  return { ok: true, store: m.match.store, logged: text, reminder: 'Not marked paid. Mark the invoice paid in the app when the money lands.' }
}
