// ── Jerky Munch connector: direct sales, expenses, ad channels ────────────
// SERVER-SIDE ONLY. Same rows the app's own "add" forms insert (addDirect,
// addExpense, addAd, setAdField in pages/jerky-munch.js) — keep them in step.
// These are plain list entries: no store totals, no QuickBooks, no email. So
// they save in one step, but a repeat of the identical entry on the same day
// is refused unless the caller says it is intentional (a chat retries; a
// person re-reads the same receipt).
import { todayET } from './jerkyChecks.js'

const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const round2 = (n) => Math.round(Number(n) * 100) / 100
const norm = (s) => String(s || '').trim().toLowerCase()
export const DIRECT_SOURCES = ['Shopify / online', 'Farmers market', 'Pop-up event', 'Wholesale / bulk', 'Other']
export const EXP_CATS = ['Ingredients', 'Packaging', 'Marketing', 'Fees', 'Equipment', 'Travel', 'Other']
// Nothing given → the fallback. Something given that matches no option → null,
// and the caller ASKS. It used to save an unrecognised category as "Other"
// without a word ("Snacks" → Other), which quietly mis-files his expenses.
const oneOf = (list, v, fallback) => (v == null || String(v).trim() === '' ? fallback
  : list.find((x) => norm(x) === norm(v)) || list.find((x) => norm(x).includes(norm(v)) && norm(v).length >= 3) || null)
const pick = (what, given, list) => ({ needs_choice: true, message: `"${given}" is not one of the ${what} options. Ask him which fits, then call again.`, candidates: list })
const DUP = 'Already recorded today with the same details. If it really is a second one, call again with allow_duplicate true.'

// ── direct sales ──
export async function addDirectSale(db, a) {
  const who = String(a.who || '').trim()
  if (!who) return { error: 'Say who bought (a name or short description).' }
  const units = Math.round(Number(a.units) || 0), rev = round2(a.revenue || 0)
  if (units < 0 || rev < 0) return { error: 'Units and revenue can\'t be negative.' }
  if (!units && !rev) return { error: 'Give the units, the revenue, or both.' }
  const source = oneOf(DIRECT_SOURCES, a.source, 'Other')
  if (!source) return pick('source', a.source, DIRECT_SOURCES)
  const row = { who: who.slice(0, 120), source, units, rev }
  if (a.sale_date) { if (!/^\d{4}-\d{2}-\d{2}$/.test(a.sale_date)) return { error: 'sale_date must be YYYY-MM-DD.' }; row.sale_date = a.sale_date }
  if (!a.allow_duplicate) {
    const same = must(await db.from('direct_sales').select('id, who, source, units, rev').eq('sale_date', row.sale_date || todayET())) || []
    if (same.some((r) => norm(r.who) === norm(row.who) && r.source === row.source && Number(r.units) === units && Number(r.rev) === rev)) return { already_recorded: true, message: DUP }
  }
  const data = must(await db.from('direct_sales').insert(row).select('id, who, source, units, rev, sale_date').single())
  return { ok: true, saved: { id: data.id, who: data.who, source: data.source, units: data.units, revenue: Number(data.rev), date: data.sale_date } }
}
export async function listDirectSales(db, { limit = 25 } = {}) {
  const rows = must(await db.from('direct_sales').select('id, who, source, units, rev, sale_date').order('sale_date', { ascending: false }).order('id').range(0, Math.min(Math.max(Number(limit) || 25, 1), 200) - 1)) || []
  return { count: rows.length, sales: rows.map((r) => ({ id: r.id, who: r.who, source: r.source, units: r.units, revenue: Number(r.rev), date: r.sale_date })) }
}

// ── expenses ──
export async function addExpense(db, a) {
  const vendor = String(a.vendor || '').trim()
  const amt = round2(a.amount)
  if (!vendor) return { error: 'Say who was paid (the vendor).' }
  if (!(amt > 0)) return { error: 'Amount must be more than 0.' }
  const pay = a.paid_with === 'business' ? 'business' : 'personal'
  const cat = oneOf(EXP_CATS, a.category, 'Other')
  if (!cat) return pick('category', a.category, EXP_CATS)
  const row = { vendor: vendor.slice(0, 120), cat, amt, pay }
  if (a.expense_date) { if (!/^\d{4}-\d{2}-\d{2}$/.test(a.expense_date)) return { error: 'expense_date must be YYYY-MM-DD.' }; row.exp_date = a.expense_date }
  if (!a.allow_duplicate) {
    const same = must(await db.from('expenses').select('id, vendor, amt').eq('exp_date', row.exp_date || todayET())) || []
    if (same.some((r) => norm(r.vendor) === norm(row.vendor) && Number(r.amt) === amt)) return { already_recorded: true, message: DUP }
  }
  const data = must(await db.from('expenses').insert(row).select('id, vendor, cat, amt, pay, exp_date').single())
  return { ok: true, saved: { id: data.id, vendor: data.vendor, category: data.cat, amount: Number(data.amt), paid_with: data.pay, date: data.exp_date } }
}
export async function listExpenses(db, { limit = 25 } = {}) {
  const rows = must(await db.from('expenses').select('id, vendor, cat, amt, pay, exp_date').order('exp_date', { ascending: false }).order('id').range(0, Math.min(Math.max(Number(limit) || 25, 1), 200) - 1)) || []
  return { count: rows.length, total: round2(rows.reduce((s, r) => s + Number(r.amt), 0)), expenses: rows.map((r) => ({ id: r.id, vendor: r.vendor, category: r.cat, amount: Number(r.amt), paid_with: r.pay, date: r.exp_date })) }
}

// ── ad channels (one row per channel: running spend, revenue, how it's tracked) ──
export async function listAdChannels(db) {
  const rows = must(await db.from('ad_channels').select('id, channel, spend, rev, track, tracked').order('channel')) || []
  return { channels: rows.map((r) => ({ id: r.id, channel: r.channel, spend: Number(r.spend), revenue: Number(r.rev), tracking: r.track, tracked: !!r.tracked })) }
}
// Create the channel, or update the one with that name. Numbers REPLACE the
// channel's figures (never "add to") so repeating the same call changes nothing.
export async function setAdChannel(db, a) {
  const name = String(a.channel || '').trim()
  if (!name) return { error: 'Give the channel name (e.g. Instagram ads).' }
  for (const k of ['spend', 'revenue']) if (a[k] != null && !(Number(a[k]) >= 0)) return { error: `${k} can't be negative.` }
  const all = must(await db.from('ad_channels').select('id, channel, spend, rev, track, tracked')) || []
  const hits = all.filter((r) => norm(r.channel) === norm(name))
  if (hits.length > 1) return { error: `There are ${hits.length} channels named "${name}". Fix that in the app first.` }
  if (!hits.length) {
    const tr = String(a.tracking || '').trim()
    const row = { channel: name.slice(0, 80), spend: round2(a.spend || 0), rev: round2(a.revenue || 0), track: tr || 'Estimated — needs a promo code', tracked: !!tr }
    const d = must(await db.from('ad_channels').insert(row).select('id, channel, spend, rev, track').single())
    return { ok: true, created: true, channel: d.channel, spend: Number(d.spend), revenue: Number(d.rev), tracking: d.track }
  }
  const cur = hits[0], patch = {}
  if (a.spend != null) patch.spend = round2(a.spend)
  if (a.revenue != null) patch.rev = round2(a.revenue)
  if (a.tracking != null) { patch.track = String(a.tracking); patch.tracked = String(a.tracking).trim().length > 0 }
  if (!Object.keys(patch).length) return { ok: true, unchanged: true, channel: cur.channel, spend: Number(cur.spend), revenue: Number(cur.rev) }
  const d = must(await db.from('ad_channels').update(patch).eq('id', cur.id).select('id, channel, spend, rev, track').single())
  return { ok: true, updated: true, channel: d.channel, was: { spend: Number(cur.spend), revenue: Number(cur.rev) }, now: { spend: Number(d.spend), revenue: Number(d.rev) }, tracking: d.track }
}
