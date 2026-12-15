// ── Jerky Munch: invoices straight from QuickBooks ────────────────────────
// SERVER-SIDE ONLY.
//
// What went wrong before it looked like this (found 12/15, the connector's
// first day): the connector answered "what's outstanding" from the app's
// store_invoices table. That table is only as fresh as the last time someone
// pressed "sync" in the app — it had not been pressed since 11/10. Result: 9
// of 17 "unpaid" invoices were already paid in QuickBooks, every invoice made
// after 11/10 was missing, a partly-paid invoice showed its full amount, a
// deleted test invoice was still listed, and paid_date was a copy of the
// invoice date (so "how long do they take to pay" came out as 0 days).
// A wrong receivables list is worse than none — he chases stores that paid.
//
// So: QuickBooks is read live on every invoice question (short cache), what is
// owed is QuickBooks' Balance — never a local paid flag — and the paid date is
// the date of the payment that cleared it. The same pass repairs the app's
// table (for stores we can tie to a QuickBooks customer) so the Invoice Stores
// tab, mark-paid and send keep working off correct rows. It also runs nightly.
//
// Customers are tied to stores only when that is certain: the store's saved
// QuickBooks customer, an invoice the app already filed under that store, or
// an unmistakable name match. Anything else is reported under the QuickBooks
// customer's own name, never guessed into a store.
import { getLiveToken } from './qboAuth'
import { qboGet } from './qbo'
import { invoiceToRow } from './qboWrite'

const MINOR_VERSION = '75'
const WINDOW_MONTHS = 18
// How long one QuickBooks read may be reused. Long enough to cover a burst of
// questions asked together, short enough that "live" is not a lie: at 45s a
// test invoice deleted in QuickBooks was still listed half a minute later and
// looked like a row the reconcile had missed (12/15). Every answer also carries
// the time of the read it came from.
const CACHE_MS = 15 * 1000
const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const round2 = (n) => Math.round(Number(n) * 100) / 100
const NOISE = new Set(['the', 'llc', 'inc', 'co', 'corp'])
const tokens = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((t) => t && !NOISE.has(t)).sort().join(' ')

// QuickBooks throttles a company at a handful of simultaneous requests. His
// Claude asks several things at once (brief + invoices + pay times), each of
// which lands here — on 12/15 that was 16 queries in the same second and
// QuickBooks answered 429 to some, so the brief reported "unreachable" while
// QuickBooks was fine. So: as few queries as possible (3), at most two at a
// time, each retried with a growing pause when throttled or on a server
// hiccup, one read shared by everything in the same instance, and the whole
// read retried once from a fresh token.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const retriable = (e) => !e || e.status === 429 || e.status >= 500 || e.status === undefined
export async function withRetry(fn, { tries = 4, base = 500, pause = sleep } = {}) {
  for (let i = 1; ; i++) {
    try { return await fn() } catch (e) {
      if (i >= tries || !retriable(e)) throw e
      await pause(base * 2 ** (i - 1) + Math.floor(Math.random() * base))
    }
  }
}
async function queryAll(env, token, realmId, entity, where) {
  const out = []
  for (let start = 1; ; start += 1000) {
    const q = `select * from ${entity} ${where} startposition ${start} maxresults 1000`
    const json = await withRetry(() => qboGet(env, token, `/v3/company/${realmId}/query?query=${encodeURIComponent(q)}&minorversion=${MINOR_VERSION}`))
    const batch = (json.QueryResponse && json.QueryResponse[entity]) || []
    out.push(...batch)
    if (batch.length < 1000) break
  }
  return out
}

export async function fetchFromQuickBooks(sinceIso) {
  const { env, token, realmId } = await getLiveToken('jerky')
  // every open invoice, however old — this is what makes the total equal QuickBooks' open A/R.
  // Only a query QuickBooks rejects as invalid (400) may fall back to the date
  // window; being throttled must NOT, or old open invoices silently vanish.
  const openQ = queryAll(env, token, realmId, 'Invoice', `where Balance > '0'`).catch((e) => {
    if (e && e.status === 400) { console.error('[jerky-invoices] open-balance query rejected; using the date window only', e.message); return [] }
    throw e
  })
  const recentQ = queryAll(env, token, realmId, 'Invoice', `where TxnDate >= '${sinceIso}'`)
  const [open, recent] = await Promise.all([openQ, recentQ])
  const payments = await queryAll(env, token, realmId, 'Payment', `where TxnDate >= '${sinceIso}'`)
  const byId = new Map()
  for (const inv of [...recent, ...open]) byId.set(String(inv.Id), inv)
  // customer names ride on each invoice; no separate customer query needed
  const names = new Map()
  for (const inv of byId.values()) if (inv.CustomerRef && inv.CustomerRef.value) names.set(String(inv.CustomerRef.value), inv.CustomerRef.name || '')
  return { invoices: [...byId.values()], payments, customers: [...names.entries()].map(([id, name]) => ({ id, name })) }
}

// Pure: QuickBooks data + the app's stores and rows → the live picture and the
// repairs the app's table needs. No I/O, so it is tested directly.
export function shape({ invoices, payments, customers, partners, localRows, sinceIso }) {
  // date of the last payment applied to each invoice
  const lastPaid = new Map()
  for (const p of payments || []) {
    for (const line of p.Line || []) for (const lt of line.LinkedTxn || []) {
      if (lt.TxnType !== 'Invoice') continue
      const id = String(lt.TxnId)
      if (!lastPaid.has(id) || p.TxnDate > lastPaid.get(id)) lastPaid.set(id, p.TxnDate)
    }
  }
  const custName = new Map((customers || []).map((c) => [String(c.id), c.name]))
  const partnerById = new Map((partners || []).map((p) => [p.id, p]))

  // customer → store, certain links only
  const link = new Map()
  for (const p of partners || []) if (p.qb_customer_id) link.set(String(p.qb_customer_id), p.id)
  const invById = new Map(invoices.map((i) => [String(i.Id), i]))
  const votes = new Map()
  for (const r of localRows || []) {
    const inv = r.qb_invoice_id && invById.get(String(r.qb_invoice_id))
    if (!inv || !r.partner_id || !partnerById.has(r.partner_id)) continue
    const cid = String(inv.CustomerRef && inv.CustomerRef.value)
    if (!votes.has(cid)) votes.set(cid, new Map())
    votes.get(cid).set(r.partner_id, (votes.get(cid).get(r.partner_id) || 0) + 1)
  }
  for (const [cid, m] of votes) if (!link.has(cid)) link.set(cid, [...m.entries()].sort((a, b) => b[1] - a[1])[0][0])
  const linkedPartners = new Set(link.values())
  const withInvoices = new Set(invoices.map((i) => String(i.CustomerRef && i.CustomerRef.value)))
  for (const cid of withInvoices) {
    if (link.has(cid)) continue
    const t = tokens(custName.get(cid))
    if (!t) continue
    const hits = (partners || []).filter((p) => !linkedPartners.has(p.id) && tokens(p.store) === t)
    const rivals = [...withInvoices].filter((o) => o !== cid && tokens(custName.get(o)) === t)
    if (hits.length === 1 && !rivals.length) { link.set(cid, hits[0].id); linkedPartners.add(hits[0].id) }
  }

  const rowByQb = new Map((localRows || []).filter((r) => r.qb_invoice_id).map((r) => [String(r.qb_invoice_id), r]))
  const live = invoices.map((inv) => {
    const id = String(inv.Id), cid = String(inv.CustomerRef && inv.CustomerRef.value)
    const balance = round2(inv.Balance || 0), unpaid = balance > 0.005
    const partnerId = link.get(cid) || null
    const row = rowByQb.get(id) || null
    return {
      qb_id: id, row_id: row ? row.id : null, number: inv.DocNumber || null,
      customer: custName.get(cid) || (inv.CustomerRef && inv.CustomerRef.name) || '(unknown customer)',
      partner_id: partnerId, store: partnerId ? partnerById.get(partnerId).store : null,
      date: inv.TxnDate || null, due: inv.DueDate || null, total: round2(inv.TotalAmt || 0), balance,
      status: unpaid ? 'unpaid' : 'paid', paid_date: unpaid ? null : (lastPaid.get(id) || null),
      emailed_from_app_on: row && row.sent_at ? String(row.sent_at).slice(0, 10) : null,
      emailed_in_quickbooks: inv.EmailStatus === 'EmailSent', raw: inv,
    }
  })

  // repairs for the app's table: only invoices tied to a store
  const upserts = []
  for (const l of live) {
    if (!l.partner_id) continue
    const want = { ...invoiceToRow(l.raw, l.partner_id), status: l.status, paid_date: l.paid_date }
    const have = rowByQb.get(l.qb_id)
    const same = have && have.partner_id === want.partner_id && have.status === want.status && (have.paid_date || null) === (want.paid_date || null)
      && round2(have.amount) === round2(want.amount) && (have.due_date || null) === (want.due_date || null) && (have.inv_date || null) === (want.inv_date || null)
      && (have.qb_doc_number || null) === (want.qb_doc_number || null)
    if (!same) upserts.push(want)
  }
  // rows whose QuickBooks invoice no longer exists (deleted / voided there).
  // Only inside the window we fully fetched; older rows are left alone.
  const deletes = (localRows || []).filter((r) => r.qb_invoice_id && !invById.has(String(r.qb_invoice_id)) && r.inv_date && r.inv_date >= sinceIso).map((r) => r.id)
  const unlinked = new Map()
  for (const l of live) if (!l.partner_id && l.status === 'unpaid') unlinked.set(l.customer, round2((unlinked.get(l.customer) || 0) + l.balance))
  return { live: live.map(({ raw, ...l }) => l), upserts, deletes, unlinked_customers: [...unlinked.entries()].map(([customer, owed]) => ({ customer, owed })) }
}

let cache = null
let inflight = null
// → { invoices: [...], unlinked_customers, repaired: { updated, removed } }
export async function liveInvoices(db, opts = {}) {
  if (!opts.force && cache && Date.now() - cache.at < CACHE_MS) return cache.data
  // everything asking at the same moment in this instance shares one read
  if (!inflight) inflight = readAndRepair(db, opts).finally(() => { inflight = null })
  return inflight
}
async function readAndRepair(db, { fetcher = fetchFromQuickBooks, pause = sleep } = {}) {
  const since = new Date(); since.setMonth(since.getMonth() - WINDOW_MONTHS)
  const sinceIso = since.toISOString().slice(0, 10)
  // one more try from scratch (fresh token read) before giving up
  let qb
  try { qb = await fetcher(sinceIso) } catch (e) {
    if (e && e.needsReconnect) throw e
    await pause(1200 + Math.floor(Math.random() * 600)); qb = await fetcher(sinceIso)
  }
  const [partners, localRows] = await Promise.all([
    db.from('consignment_partners').select('id, store, type, qb_customer_id').then(must),
    db.from('store_invoices').select('id, partner_id, inv_date, due_date, paid_date, amount, status, qb_invoice_id, qb_doc_number, sent_at').order('id').range(0, 4999).then(must),
  ])
  const s = shape({ ...qb, partners, localRows, sinceIso })

  // Repair the app's table. Never delete on a suspiciously empty answer from QuickBooks.
  let updated = 0, removed = 0
  if (qb.invoices.length > 0) {
    for (let i = 0; i < s.upserts.length; i += 200) {
      must(await db.from('store_invoices').upsert(s.upserts.slice(i, i + 200), { onConflict: 'qb_invoice_id' }))
      updated += Math.min(200, s.upserts.length - i)
    }
    if (s.deletes.length && s.deletes.length <= Math.max(5, Math.floor((localRows || []).length / 4))) {
      must(await db.from('store_invoices').delete().in('id', s.deletes)); removed = s.deletes.length
    }
  }
  let invoices = s.live
  if (updated) {
    // pick up ids of rows we just created so they can be paid / emailed right away
    const rows = must(await db.from('store_invoices').select('id, qb_invoice_id').order('id').range(0, 4999)) || []
    const ids = new Map(rows.filter((r) => r.qb_invoice_id).map((r) => [String(r.qb_invoice_id), r.id]))
    invoices = invoices.map((l) => ({ ...l, row_id: ids.get(l.qb_id) || l.row_id }))
  }
  const data = { read_at: new Date().toISOString(), invoices, unlinked_customers: s.unlinked_customers, repaired: { updated, removed, skipped_removals: removed ? 0 : s.deletes.length } }
  cache = { at: Date.now(), data }
  return data
}
export const forgetLiveInvoices = () => { cache = null }
