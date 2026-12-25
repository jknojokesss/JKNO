// ── WhatsApp bookkeeper: the bot's hands in QuickBooks ───────────────────
// SERVER-SIDE ONLY. Called by the WhatsApp bot (Supabase edge function
// `whatsapp-webhook`) through /api/bot/books. The bot does the talking and
// the asking-for-yes; this module only reads and writes one client's books.
//
// Why it lives here and not in the edge function: Intuit ROTATES the refresh
// token on every refresh. Tokens must go through lib/qboAuth.js, which saves
// the new one before anything else, or the nightly sync and the bot race each
// other and one of them kills the connection. So the bot never touches tokens.
//
// Guard rails, each for a reason:
//   * Only slugs in BOT_BOOKS_CLIENTS (default: our own books, `jkno`). A new
//     client is turned on deliberately, never by a typo in the bot.
//   * Reads are SELECT-only queries on an allowlist of entities, and reports
//     from an allowlist. Nothing here can read tokens or another company.
//   * Every write carries BOT_TAG in its PrivateNote and a requestid, so a
//     retry or double "yes" cannot post twice, and undo can only delete what
//     the bot itself created (it re-reads the record and checks the tag).
//   * No voids, no deleting anything a person entered, no bank transfers.

import { qboGet } from './qbo'
import { qboPost } from './qboWrite'
import { getLiveToken } from './qboAuth'

export const BOT_TAG = '[via WhatsApp]'
const MINOR = '75'

export function allowedClients() {
  return String(process.env.BOT_BOOKS_CLIENTS || 'jkno')
    .split(',').map((s) => s.trim()).filter(Boolean)
}

// Entities the bot may look up. Everything an owner asks about; nothing that
// holds credentials or settings.
const READ_ENTITIES = new Set([
  'Account', 'Bill', 'BillPayment', 'Class', 'CreditMemo', 'Customer', 'Department',
  'Deposit', 'Employee', 'Estimate', 'Invoice', 'Item', 'JournalEntry', 'Payment',
  'PaymentMethod', 'Purchase', 'PurchaseOrder', 'RefundReceipt', 'SalesReceipt',
  'Term', 'Transfer', 'Vendor', 'VendorCredit', 'Attachable', 'CompanyInfo',
])

const REPORTS = new Set([
  'ProfitAndLoss', 'ProfitAndLossDetail', 'BalanceSheet', 'CashFlow', 'AgedReceivables',
  'AgedReceivableDetail', 'AgedPayables', 'AgedPayableDetail', 'CustomerIncome',
  'CustomerBalance', 'VendorExpenses', 'VendorBalance', 'TransactionList',
  'GeneralLedger', 'TrialBalance', 'AccountList', 'SalesByProduct', 'SalesByCustomer',
])

// What the bot may create, and what it may undo (only its own, tag-checked).
const WRITE_ENTITIES = new Set([
  'Purchase', 'Bill', 'Invoice', 'Payment', 'Deposit', 'SalesReceipt',
  'Vendor', 'Customer', 'BillPayment', 'VendorCredit', 'CreditMemo', 'Estimate',
])
const UNDOABLE = new Set([
  'Purchase', 'Bill', 'Invoice', 'Payment', 'Deposit', 'SalesReceipt',
  'BillPayment', 'VendorCredit', 'CreditMemo', 'Estimate',
])

export class BotBooksError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}

export async function connect(client) {
  if (!allowedClients().includes(client)) {
    throw new BotBooksError(`The bookkeeper is not turned on for "${client}".`, 403)
  }
  return getLiveToken(client) // { env, token, realmId }
}

// ── reads ────────────────────────────────────────────────────────────────

export function checkQuery(sql) {
  const q = String(sql || '').trim().replace(/;+\s*$/, '')
  const m = /^select\s+[\s\S]+?\s+from\s+([A-Za-z]+)\b/i.exec(q)
  if (!m) throw new BotBooksError('Only SELECT … FROM <Entity> queries are allowed.')
  const entity = [...READ_ENTITIES].find((e) => e.toLowerCase() === m[1].toLowerCase())
  if (!entity) throw new BotBooksError(`Can't look up "${m[1]}".`)
  if (/[;]/.test(q)) throw new BotBooksError('One query at a time.')
  // QBO caps a page at 1000; keep answers small enough for a phone.
  return /\bmaxresults\b/i.test(q) ? q : `${q} MAXRESULTS 200`
}

export async function query(conn, sql) {
  const q = checkQuery(sql)
  const j = await qboGet(conn.env, conn.token, `/v3/company/${conn.realmId}/query?minorversion=${MINOR}&query=${encodeURIComponent(q)}`)
  const r = j.QueryResponse || {}
  const key = Object.keys(r).find((k) => Array.isArray(r[k]))
  return { rows: key ? r[key].map(slim) : [], totalCount: r.totalCount ?? null }
}

// Drop QBO noise (MetaData, domain, sparse…) so the model reads what matters.
function slim(o) {
  if (Array.isArray(o)) return o.map(slim)
  if (!o || typeof o !== 'object') return o
  const out = {}
  for (const [k, v] of Object.entries(o)) {
    if (['domain', 'sparse', 'MetaData', 'CurrencyRef'].includes(k)) continue
    if (v === null || v === '' || (Array.isArray(v) && !v.length)) continue
    out[k] = slim(v)
  }
  if (o.MetaData) out.CreatedTime = o.MetaData.CreateTime
  return out
}

export async function report(conn, name, params = {}) {
  if (!REPORTS.has(name)) throw new BotBooksError(`Unknown report "${name}".`)
  const p = new URLSearchParams({ minorversion: MINOR })
  for (const [k, v] of Object.entries(params || {})) {
    if (v != null && v !== '' && /^[a-z_]+$/i.test(k)) p.set(k, String(v))
  }
  const j = await qboGet(conn.env, conn.token, `/v3/company/${conn.realmId}/reports/${name}?${p}`)
  return { header: pickHeader(j.Header), lines: flattenReport(j) }
}

function pickHeader(h = {}) {
  return { name: h.ReportName, start: h.StartPeriod, end: h.EndPeriod, basis: h.ReportBasis, currency: h.Currency }
}

// A QBO report → short indented "name: values" lines. Columns titled.
export function flattenReport(rep, maxLines = 400) {
  const cols = (rep.Columns?.Column || []).map((c) => c.ColTitle || c.ColType || '')
  const lines = []
  if (cols.length > 2) lines.push(`columns: ${cols.join(' | ')}`)
  const vals = (cd) => (cd || []).map((c) => c.value ?? '')
  const walk = (rows, d) => {
    for (const r of rows || []) {
      if (lines.length >= maxLines) { lines.push('… (cut; ask for a narrower date range)'); return }
      const pad = '  '.repeat(d)
      if (r.Header?.ColData) { const h = vals(r.Header.ColData).filter(Boolean); if (h.length) lines.push(pad + h.join(' | ')) }
      if (r.ColData) { const v = vals(r.ColData); if (v.some(Boolean)) lines.push(pad + v.join(' | ')) }
      if (r.Rows?.Row) walk(r.Rows.Row, d + 1)
      if (r.Summary?.ColData) { const v = vals(r.Summary.ColData); if (v.some(Boolean)) lines.push(pad + v.join(' | ')) }
    }
  }
  walk(rep.Rows?.Row, 0)
  return lines
}

// Everything the bot needs to know about this company to fill in a form and
// to tell the transcriber which names to expect. Cached per lambda.
const ctxCache = new Map()
export async function context(conn, client) {
  const hit = ctxCache.get(client)
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data
  const all = async (entity, fields, where = "Active = true") => {
    const out = []
    for (let start = 1; start < 5000; start += 1000) {
      const q = `SELECT ${fields} FROM ${entity} WHERE ${where} STARTPOSITION ${start} MAXRESULTS 1000`
      const j = await qboGet(conn.env, conn.token, `/v3/company/${conn.realmId}/query?minorversion=${MINOR}&query=${encodeURIComponent(q)}`)
      const rows = (j.QueryResponse || {})[entity] || []
      out.push(...rows)
      if (rows.length < 1000) break
    }
    return out
  }
  const [info, accounts, vendors, customers, items, methods, terms] = await Promise.all([
    qboGet(conn.env, conn.token, `/v3/company/${conn.realmId}/companyinfo/${conn.realmId}?minorversion=${MINOR}`),
    all('Account', '*'),
    all('Vendor', 'Id, DisplayName'),
    all('Customer', 'Id, DisplayName, PrimaryEmailAddr, Balance'),
    all('Item', 'Id, Name, Type, UnitPrice'),
    all('PaymentMethod', 'Id, Name'),
    all('Term', 'Id, Name, DueDays'),
  ])
  const ci = info.CompanyInfo || {}
  const data = {
    company: { name: ci.CompanyName, legalName: ci.LegalName, fiscalYearStartMonth: ci.FiscalYearStartMonth, country: ci.Country },
    accounts: accounts.map((a) => ({ id: a.Id, name: a.FullyQualifiedName || a.Name, type: a.AccountType, subType: a.AccountSubType, balance: a.CurrentBalance })),
    vendors: vendors.map((v) => ({ id: v.Id, name: v.DisplayName })),
    customers: customers.map((c) => ({ id: c.Id, name: c.DisplayName, email: c.PrimaryEmailAddr?.Address || null, balance: c.Balance })),
    items: items.map((i) => ({ id: i.Id, name: i.Name, type: i.Type, price: i.UnitPrice })),
    paymentMethods: methods.map((m) => ({ id: m.Id, name: m.Name })),
    terms: terms.map((t) => ({ id: t.Id, name: t.Name, days: t.DueDays })),
  }
  ctxCache.set(client, { at: Date.now(), data })
  return data
}

// ── writes ───────────────────────────────────────────────────────────────

function tagNote(body) {
  const note = String(body.PrivateNote || '').replace(BOT_TAG, '').trim()
  return { ...body, PrivateNote: (note ? `${note} ${BOT_TAG}` : BOT_TAG).slice(0, 4000) }
}

export async function create(conn, entity, body, requestId) {
  if (!WRITE_ENTITIES.has(entity)) throw new BotBooksError(`Can't create a ${entity}.`)
  if (!requestId || !/^[A-Za-z0-9_-]{8,50}$/.test(requestId)) throw new BotBooksError('requestId is required (8–50 letters, digits, - or _).')
  const isName = entity === 'Vendor' || entity === 'Customer'
  const payload = isName ? body : tagNote(body)
  const j = await qboPost(conn.env, conn.token, conn.realmId, entity.toLowerCase(), payload, { requestId })
  const rec = j[entity] || {}
  ctxCache.clear() // a new vendor/customer must show up in the next context
  return { entity, id: rec.Id, docNumber: rec.DocNumber || null, total: rec.TotalAmt ?? null, syncToken: rec.SyncToken, record: slim(rec) }
}

export async function sendInvoice(conn, id, email) {
  const p = new URLSearchParams({ minorversion: MINOR })
  if (email) p.set('sendTo', email)
  const res = await fetch(`${conn.env.apiBase}/v3/company/${conn.realmId}/invoice/${encodeURIComponent(id)}/send?${p}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${conn.token}`, Accept: 'application/json', 'Content-Type': 'application/octet-stream' },
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new BotBooksError(`QuickBooks would not send invoice ${id}: ${j.Fault?.Error?.[0]?.Message || res.status}`, 502)
  const inv = j.Invoice || {}
  return { id: inv.Id, emailStatus: inv.EmailStatus, sentTo: inv.BillEmail?.Address || email || null }
}

// Undo: only a transaction the bot created (tag check on a fresh read).
export async function undo(conn, entity, id) {
  if (!UNDOABLE.has(entity)) throw new BotBooksError(`Can't undo a ${entity}.`)
  const j = await qboGet(conn.env, conn.token, `/v3/company/${conn.realmId}/${entity.toLowerCase()}/${encodeURIComponent(id)}?minorversion=${MINOR}`)
  const rec = j[entity]
  if (!rec) throw new BotBooksError(`${entity} ${id} not found.`, 404)
  if (!String(rec.PrivateNote || '').includes(BOT_TAG)) {
    throw new BotBooksError(`${entity} ${id} wasn't entered from WhatsApp, so it can't be undone from here.`, 403)
  }
  await qboPost(conn.env, conn.token, conn.realmId, entity.toLowerCase(), { Id: rec.Id, SyncToken: rec.SyncToken }, { operation: 'delete' })
  return { entity, id: rec.Id, deleted: true }
}

// Attach a photo / PDF to a transaction (QuickBooks "Attachments").
const ATTACH_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'application/pdf'])
export async function attach(conn, { entity, id, fileName, contentType, base64, note }) {
  if (!UNDOABLE.has(entity)) throw new BotBooksError(`Can't attach to a ${entity}.`)
  if (!ATTACH_TYPES.has(contentType)) throw new BotBooksError(`Can't attach a ${contentType} file.`)
  const bytes = Buffer.from(String(base64 || ''), 'base64')
  if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new BotBooksError('File is empty or over 20 MB.')
  const meta = {
    AttachableRef: [{ EntityRef: { type: entity, value: String(id) }, IncludeOnSend: false }],
    FileName: fileName || `whatsapp-${Date.now()}`,
    ContentType: contentType,
    Note: `${note ? note + ' ' : ''}${BOT_TAG}`.slice(0, 2000),
  }
  const fd = new FormData()
  fd.append('file_metadata_01', new Blob([JSON.stringify(meta)], { type: 'application/json' }), 'metadata.json')
  fd.append('file_content_01', new Blob([bytes], { type: contentType }), meta.FileName)
  const res = await fetch(`${conn.env.apiBase}/v3/company/${conn.realmId}/upload?minorversion=${MINOR}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${conn.token}`, Accept: 'application/json' },
    body: fd,
  })
  const j = await res.json().catch(() => ({}))
  const fault = j.AttachableResponse?.[0]?.Fault || j.Fault
  if (!res.ok || fault) throw new BotBooksError(`QuickBooks would not take the attachment: ${fault?.Error?.[0]?.Message || res.status}`, 502)
  return { attachableId: j.AttachableResponse?.[0]?.Attachable?.Id || null }
}

// ── the morning text ─────────────────────────────────────────────────────
// Numbers are computed here, in code, from QuickBooks — never by the model —
// so the brief can't hallucinate. Each section fails on its own: a report that
// times out drops that line, not the whole text.

const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(Number(n) || 0)).toLocaleString('en-US')
const ymdUTC = (d) => d.toISOString().slice(0, 10)
const addDays = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return ymdUTC(d) }
const short = (ymd) => new Date(ymd + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const sum = (rows, f) => rows.reduce((s, r) => s + (Number(f(r)) || 0), 0)

// Federal dates every small business trips on. Shown when they're within a week.
export function taxDates(year) {
  return [
    [`${year}-01-15`, 'Q4 estimated tax payment due'],
    [`${year}-01-31`, '1099s and W-2s due to contractors, staff and the IRS'],
    [`${year}-03-15`, 'Partnership and S-corp returns due'],
    [`${year}-04-15`, 'Tax day, and Q1 estimated tax payment due'],
    [`${year}-06-15`, 'Q2 estimated tax payment due'],
    [`${year}-09-15`, 'Q3 estimated tax payment due'],
    [`${year}-10-15`, 'Extended individual returns due'],
  ]
}
export function upcomingTaxDates(today, days = 7) {
  const y = Number(today.slice(0, 4))
  const end = addDays(today, days)
  return [...taxDates(y), ...taxDates(y + 1)].filter(([d]) => d >= today && d <= end)
}

// Same vendor, same amount, within 3 days = probably charged twice.
export function findDuplicates(purchases) {
  const out = []
  const rows = purchases.filter((p) => Number(p.TotalAmt) > 0).sort((a, b) => a.TxnDate.localeCompare(b.TxnDate))
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i], b = rows[j]
      const days = (Date.parse(b.TxnDate) - Date.parse(a.TxnDate)) / 86400000
      if (days > 3) break
      const va = a.EntityRef?.name || a.EntityRef?.value, vb = b.EntityRef?.name || b.EntityRef?.value
      if (va && va === vb && Number(a.TotalAmt) === Number(b.TotalAmt)) out.push({ vendor: va, amount: Number(a.TotalAmt), dates: [a.TxnDate, b.TxnDate], ids: [a.Id, b.Id] })
    }
  }
  return out
}

function reportTotal(rep, labelRe) {
  let found = null
  const walk = (rows) => {
    for (const r of rows || []) {
      const s = r.Summary?.ColData
      if (s && labelRe.test(s[0]?.value || '')) found = Number(s[s.length - 1]?.value)
      const c = r.ColData
      if (c && labelRe.test(c[0]?.value || '')) found = Number(c[c.length - 1]?.value)
      if (r.Rows?.Row) walk(r.Rows.Row)
    }
  }
  walk(rep?.Rows?.Row)
  return found
}

function topRows(rep, n = 5) {
  const out = []
  for (const r of rep?.Rows?.Row || []) {
    const c = r.ColData || r.Summary?.ColData
    if (!c || /^total/i.test(c[0]?.value || '')) continue
    const v = Number(c[c.length - 1]?.value)
    if (c[0]?.value && Number.isFinite(v) && v !== 0) out.push([c[0].value, v])
  }
  return out.sort((a, b) => b[1] - a[1]).slice(0, n)
}

// `day` is the day the "In" line reports on; normally yesterday, but Friday when
// the text goes out on Sunday.
export async function brief(conn, { today, day, weekly = false }) {
  const q = async (sql) => { try { return (await query(conn, sql)).rows } catch { return null } }
  const rep = async (name, params) => {
    try {
      const p = new URLSearchParams({ minorversion: MINOR, ...params })
      return await qboGet(conn.env, conn.token, `/v3/company/${conn.realmId}/reports/${name}?${p}`)
    } catch { return null }
  }
  const yesterday = addDays(today, -1)
  const reportOn = day || yesterday
  const monthStart = today.slice(0, 8) + '01'
  const lines = []
  const flags = []

  const [payments, receipts, deposits, openInv, openBills, purchases, pnl] = await Promise.all([
    q(`SELECT * FROM Payment WHERE TxnDate = '${reportOn}' MAXRESULTS 500`),
    q(`SELECT * FROM SalesReceipt WHERE TxnDate = '${reportOn}' MAXRESULTS 500`),
    q(`SELECT * FROM Deposit WHERE TxnDate = '${reportOn}' MAXRESULTS 500`),
    q(`SELECT * FROM Invoice WHERE Balance > '0' MAXRESULTS 1000`),
    q(`SELECT * FROM Bill WHERE Balance > '0' MAXRESULTS 1000`),
    q(`SELECT * FROM Purchase WHERE TxnDate >= '${addDays(today, -14)}' MAXRESULTS 1000`),
    rep('ProfitAndLoss', { start_date: monthStart, end_date: today }),
  ])

  if (payments && receipts && deposits) {
    const inn = sum(payments, (r) => r.TotalAmt) + sum(receipts, (r) => r.TotalAmt)
    lines.push(`*In ${reportOn === yesterday ? 'yesterday' : new Date(reportOn + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })} (${short(reportOn)}):* ${money(inn)}${deposits.length ? `, ${deposits.length} deposit${deposits.length > 1 ? 's' : ''} recorded` : ''}`)
  }
  if (openInv) {
    const total = sum(openInv, (r) => r.Balance)
    const late = openInv.filter((r) => r.DueDate && r.DueDate < today)
    const byCust = {}
    for (const r of late) byCust[r.CustomerRef?.name || '?'] = (byCust[r.CustomerRef?.name || '?'] || 0) + Number(r.Balance)
    const top = Object.entries(byCust).sort((a, b) => b[1] - a[1]).slice(0, 3)
    lines.push(`*Owed to you:* ${money(total)}${late.length ? `, ${money(sum(late, (r) => r.Balance))} of it late${top.length ? ` (${top.map(([c, v]) => `${c} ${money(v)}`).join(', ')})` : ''}` : ''}`)
  }
  if (openBills) {
    const soon = openBills.filter((b) => b.DueDate && b.DueDate <= addDays(today, 7)).sort((a, b) => a.DueDate.localeCompare(b.DueDate))
    if (soon.length) lines.push(`*Bills due this week:* ${soon.slice(0, 5).map((b) => `${b.VendorRef?.name || 'bill'} ${money(b.Balance)} ${b.DueDate < today ? '(late)' : short(b.DueDate)}`).join(', ')}${soon.length > 5 ? ` +${soon.length - 5} more` : ''}`)
  }
  const net = reportTotal(pnl, /^net income$/i)
  if (net != null && Number.isFinite(net)) lines.push(`*Profit so far this month:* ${money(net)}`)

  for (const [d, what] of upcomingTaxDates(today)) flags.push(`📅 ${short(d)}: ${what}`)
  if (purchases) {
    for (const dup of findDuplicates(purchases).slice(0, 3)) flags.push(`⚠️ ${dup.vendor} charged ${money(dup.amount)} twice (${dup.dates.map(short).join(' and ')}). Double charge?`)
    const att = await q(`SELECT * FROM Attachable WHERE AttachableRef.EntityRef.Type = 'Purchase' MAXRESULTS 1000`)
    if (att) {
      const has = new Set(att.flatMap((a) => (a.AttachableRef || []).map((r) => String(r.EntityRef?.value))))
      const missing = purchases.filter((p) => Number(p.TotalAmt) >= 25 && !has.has(String(p.Id)))
      if (missing.length) flags.push(`🧾 ${missing.length} purchase${missing.length > 1 ? 's' : ''} from the last 2 weeks ${missing.length > 1 ? 'have' : 'has'} no receipt. Reply *receipts* to see which.`)
    }
  }

  if (weekly) {
    const start = addDays(today, -7), end = yesterday
    const [wk, cust, prod] = await Promise.all([
      rep('ProfitAndLoss', { start_date: start, end_date: end }),
      rep('CustomerIncome', { start_date: start, end_date: end }),
      rep('SalesByProduct', { start_date: start, end_date: end }),
    ])
    const wkNet = reportTotal(wk, /^net income$/i)
    const wkInc = reportTotal(wk, /^total income$/i)
    if (wkNet != null) lines.push(`\n*Last week (${short(start)}–${short(end)}):* ${money(wkInc ?? 0)} in sales, ${money(wkNet)} profit`)
    const tc = topRows(cust, 3)
    if (tc.length) lines.push(`Top customers: ${tc.map(([n, v]) => `${n} ${money(v)}`).join(', ')}`)
    const tp = topRows(prod, 3)
    if (tp.length) lines.push(`Top items: ${tp.map(([n, v]) => `${n} ${money(v)}`).join(', ')}`)
  }

  const head = `Good morning! Here's your money for ${short(today)}.`
  const text = [head, '', ...lines, ...(flags.length ? ['', ...flags] : [])].join('\n')
  const summaryLine = lines.slice(0, 3).map((l) => l.replace(/\*/g, '')).join(' · ').slice(0, 900)
  return { text, summaryLine, lines, flags }
}

// ── a PDF back into the chat ("send me Joe's last invoice") ──────────────
const PDF_ENTITIES = new Set(['Invoice', 'Estimate', 'SalesReceipt', 'CreditMemo'])
export async function invoicePdf(conn, entity, id) {
  if (!PDF_ENTITIES.has(entity)) throw new BotBooksError(`No PDF for a ${entity}.`)
  const res = await fetch(`${conn.env.apiBase}/v3/company/${conn.realmId}/${entity.toLowerCase()}/${encodeURIComponent(id)}/pdf?minorversion=${MINOR}`, {
    headers: { Authorization: `Bearer ${conn.token}`, Accept: 'application/pdf' },
  })
  if (!res.ok) throw new BotBooksError(`QuickBooks would not give the PDF for ${entity} ${id} (${res.status}).`, 502)
  const bytes = Buffer.from(await res.arrayBuffer())
  return { entity, id, contentType: 'application/pdf', base64: bytes.toString('base64') }
}
