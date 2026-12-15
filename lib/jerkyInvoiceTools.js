// ── Jerky Munch connector: invoices (QuickBooks) ──────────────────────────
// SERVER-SIDE ONLY. The connector-facing wrappers around lib/jerkyInvoiceOps.js.
// They add what a chat needs and the app's buttons don't: finding the invoice
// from "invoice 1042" or "the Kosher West one", and a read-back before any
// real invoice is created, any payment is posted to QuickBooks, or any email
// goes to a store. Voiding an invoice and un-marking a payment are NOT here on
// purpose — those delete from QuickBooks and stay a deliberate click in the app.
import { matchStore, ask, todayET } from './jerkyChecks.js'
import { createInvoiceCore, markPaidCore, sendInvoiceCore, storePricingCore } from './jerkyInvoiceOps'
import { resolveItem } from './qboWrite'
import { signConfirm, verifyConfirm, requestIdFor, PREVIEW_NEXT, STALE } from './jerkyConfirm.js'
import { formatJerkyMoney as money } from './jerkyMoney.js'

// The QuickBooks-backed operations; a parameter only so tests can stand in for QuickBooks.
const OPS = { createInvoiceCore, markPaidCore, sendInvoiceCore, storePricingCore }

const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const ISO = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const round2 = (n) => Math.round(Number(n) * 100) / 100
const COLS = 'id, partner_id, inv_date, due_date, paid_date, amount, status, description, qb_invoice_id, qb_doc_number, sent_at'

// sent_at only records an email sent FROM THIS APP. An invoice emailed out of
// QuickBooks has it empty too, so "not emailed" would be a false alarm (the
// first live run told him 17 stores might never have received their invoices).
// Report it only when we know it was sent.
const view = (i, names) => ({
  invoice_id: i.id, number: i.qb_doc_number || null, store: names.get(i.partner_id) || '(unknown)',
  date: i.inv_date, due: i.due_date || null, amount: Number(i.amount), status: i.status,
  paid_date: i.paid_date || null, what: i.description || '',
  ...(i.sent_at ? { emailed_from_app_on: String(i.sent_at).slice(0, 10) } : {}),
})
const storeNames = async (db) => new Map((must(await db.from('consignment_partners').select('id, store')) || []).map((p) => [p.id, p.store]))

export async function listInvoices(db, { store, status = 'unpaid' } = {}) {
  let q = db.from('store_invoices').select(COLS).order('inv_date', { ascending: false }).order('id')
  if (status === 'unpaid' || status === 'paid') q = q.eq('status', status)
  if (store) {
    const m = await matchStore(db, store, { prefer: 'invoice' })
    if (!m.match) return ask(m, store)
    q = q.eq('partner_id', m.match.id)
  }
  const [rows, names] = await Promise.all([q.range(0, 199).then(must), storeNames(db)])
  const list = (rows || []).map((i) => view(i, names))
  return { count: list.length, total: round2(list.reduce((s, i) => s + i.amount, 0)), invoices: list, note: list.length === 200 ? 'Showing the newest 200. Narrow by store.' : undefined }
}

// "1042", an invoice_id, or a store name with exactly one unpaid invoice.
async function findInvoice(db, ref, { store } = {}) {
  const names = await storeNames(db)
  const raw = String(ref || '').trim().replace(/^#/, '')
  let rows = []
  if (UUID.test(raw)) rows = must(await db.from('store_invoices').select(COLS).eq('id', raw)) || []
  else if (raw) rows = must(await db.from('store_invoices').select(COLS).eq('qb_doc_number', raw)) || []
  if (!rows.length && (store || raw)) {
    const m = await matchStore(db, store || raw, { prefer: 'invoice' })
    if (m.match) rows = must(await db.from('store_invoices').select(COLS).eq('partner_id', m.match.id).eq('status', 'unpaid').order('inv_date')) || []
  }
  if (rows.length === 1) return { inv: rows[0], names }
  if (rows.length > 1) return { out: { needs_choice: true, message: 'More than one invoice fits. Ask him which, then call again with that invoice_id.', candidates: rows.map((i) => view(i, names)) } }
  return { out: { error: `No invoice found for "${ref || store}". Use list_invoices to see them.` } }
}

export async function markInvoicePaid(db, a, ops = OPS) {
  const f = await findInvoice(db, a.invoice, a); if (f.out) return f.out
  const inv = f.inv, v = view(inv, f.names)
  if (inv.status === 'paid') return { already_paid: true, invoice: v }
  const paidDate = a.paid_date || todayET()
  if (!ISO.test(paidDate)) return { error: 'paid_date must be YYYY-MM-DD.' }
  if (paidDate > todayET()) return { error: 'paid_date is in the future. A post-dated check is logged with log_check, and marked paid once it is deposited.' }
  const input = { invoice_id: inv.id, paid_date: paidDate }, state = { status: inv.status }
  if (!a.confirm_token) {
    return {
      preview: true, invoice: v,
      will_do: `Mark invoice ${v.number ? '#' + v.number : ''} for ${v.store} (${money(v.amount)}) as PAID on ${paidDate}.` + (inv.qb_invoice_id ? ' This records a payment for its full open balance in QuickBooks.' : ''),
      confirm_token: signConfirm('pay-invoice', input, state), next: PREVIEW_NEXT,
    }
  }
  if (!verifyConfirm(a.confirm_token, 'pay-invoice', input, state)) return { error: STALE }
  const r = await ops.markPaidCore(db, { id: inv.id, paid: true }, { paidDate, requestId: requestIdFor('pay-invoice', input, state) })
  if (r.status !== 200) return { error: r.body.error || 'Could not mark it paid. Nothing was recorded.', needs_quickbooks_reconnect: r.status === 409 || undefined }
  return { ok: true, paid: true, invoice: { ...v, status: 'paid', paid_date: paidDate }, quickbooks: r.body.qb ? (r.body.alreadyPaidInQb ? 'was already paid in QuickBooks' : 'payment recorded') : 'not a QuickBooks invoice; marked paid in the app only' }
}

// What a new invoice for this store would normally contain.
export async function invoiceOptions(db, { store } = {}, ops = OPS) {
  const m = await matchStore(db, store, { prefer: 'invoice' })
  if (!m.match) return ask(m, store)
  const r = await ops.storePricingCore(db, { partner: m.match.id })
  if (r.status !== 200) return { error: r.body.error || 'Could not reach QuickBooks.', needs_quickbooks_reconnect: r.status === 409 || undefined }
  const b = r.body
  return {
    store: m.match.store,
    quickbooks_customer: b.customer ? { name: b.customer.name, email: b.customer.email || null } : null,
    problem: b.customer ? undefined : (b.matchError || 'No QuickBooks customer is linked to this store. Link it in the app first.'),
    last_invoice: b.last ? { number: b.last.docNumber, date: b.last.txnDate, total: b.last.total, lines: b.last.lines.map((l) => ({ item: l.item, quantity: l.qty, unit_price: l.unitPrice })) } : null,
    items: b.items.map((i) => ({ item: i.name, list_price: i.unitPrice })),
  }
}

export async function createInvoice(db, a, ops = OPS) {
  const m = await matchStore(db, a.store, { prefer: 'invoice' })
  if (!m.match) return ask(m, a.store)
  const wanted = Array.isArray(a.lines) && a.lines.length ? a.lines : null
  if (!wanted) return { error: 'Give at least one line: { item, quantity, unit_price? }. Call invoice_options to see this store\'s usual item and price.' }
  if (wanted.length > 20) return { error: 'Too many lines for one invoice.' }
  const txnDate = a.invoice_date || todayET()
  if (!ISO.test(txnDate)) return { error: 'invoice_date must be YYYY-MM-DD.' }
  if (a.due_date && !ISO.test(a.due_date)) return { error: 'due_date must be YYYY-MM-DD.' }

  const pr = await ops.storePricingCore(db, { partner: m.match.id })
  if (pr.status !== 200) return { error: pr.body.error || 'Could not reach QuickBooks.', needs_quickbooks_reconnect: pr.status === 409 || undefined }
  const p = pr.body
  if (!p.customer) return { error: p.matchError || `${m.match.store} is not linked to a QuickBooks customer. Link it in the app first.` }
  const lastByItem = new Map(((p.last && p.last.lines) || []).filter((l) => l.itemId).map((l) => [String(l.itemId), l]))

  const lines = []
  for (const [i, w] of wanted.entries()) {
    const qty = Number(w.quantity)
    if (!(qty > 0)) return { error: `Line ${i + 1}: quantity must be more than 0.` }
    let item = null
    if (w.item) {
      const r = resolveItem(p.items.map((x) => ({ ...x, fullName: x.name, active: true })), w.item)
      if (!r.item) return { needs_choice: true, message: `Line ${i + 1}: ${r.error} Ask him which item.`, candidates: (r.candidates && r.candidates.length ? r.candidates : p.items).map((x) => x.name).slice(0, 40) }
      item = r.item
    } else if (p.last && p.last.lines.length === 1 && p.last.lines[0].itemId) {
      item = p.items.find((x) => String(x.id) === String(p.last.lines[0].itemId)) || null
    }
    if (!item) return { needs_choice: true, message: `Line ${i + 1}: which item? Ask him.`, candidates: p.items.map((x) => x.name).slice(0, 40) }
    const last = lastByItem.get(String(item.id))
    let price = w.unit_price != null ? Number(w.unit_price) : (last && last.unitPrice != null ? last.unitPrice : item.unitPrice)
    if (price == null || !(price >= 0) || !Number.isFinite(price)) return { needs_decision: true, message: `Line ${i + 1}: no price on file for ${item.name} at this store. Ask him the price per unit.` }
    const price_from = w.unit_price != null ? 'he gave it' : (last && last.unitPrice != null ? 'this store\'s last invoice' : 'QuickBooks list price')
    lines.push({ itemId: item.id, item: item.name, qty, unitPrice: round2(price), description: w.description ? String(w.description).slice(0, 500) : undefined, price_from })
  }
  const total = round2(lines.reduce((s, l) => s + round2(l.qty * l.unitPrice), 0))
  const send = !!a.email_it
  const recipient = send ? (a.email_to || p.customer.email || null) : null
  if (send && !recipient) return { needs_decision: true, message: 'No email address on file for this store. Ask him for one (email_to), or create it without emailing.' }

  const existing = must(await db.from('store_invoices').select('id').eq('partner_id', m.match.id)) || []
  const input = { store: m.match.id, txnDate, due: a.due_date || null, memo: a.memo || null, send, recipient, lines: lines.map((l) => [l.itemId, l.qty, l.unitPrice, l.description || null]) }
  const state = { invoices_on_file: existing.length }
  const shown = {
    store: m.match.store, quickbooks_customer: p.customer.name, invoice_date: txnDate, due_date: a.due_date || null, memo: a.memo || null,
    lines: lines.map((l) => ({ item: l.item, quantity: l.qty, unit_price: l.unitPrice, line_total: round2(l.qty * l.unitPrice), price_from: l.price_from })),
    total, email: send ? `WILL BE EMAILED to ${recipient}` : 'will NOT be emailed',
  }
  if (!a.confirm_token) return { preview: true, will_do: 'Create a REAL invoice in QuickBooks' + (send ? ' and email it to the store.' : '.'), ...shown, confirm_token: signConfirm('create-invoice', input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'create-invoice', input, state)) return { error: STALE }
  const r = await ops.createInvoiceCore(db, {
    partnerId: m.match.id, storeName: m.match.store, customerId: p.customer.id, txnDate, dueDate: a.due_date || null, memo: a.memo || null,
    send, email: recipient, lines: lines.map(({ price_from, ...l }) => l),
  }, { requestId: requestIdFor('create-invoice', input, state) })
  if (r.status !== 200) return { error: r.body.error || 'Could not create the invoice. Nothing was created.', needs_quickbooks_reconnect: r.status === 409 || undefined }
  const b = r.body
  return {
    ok: true, created: true, invoice_number: b.docNumber, invoice_id: b.invoiceId, store: m.match.store, total: b.total,
    emailed: b.sent ? recipient : false,
    problem: b.sendError ? `The invoice WAS created, but the email failed: ${b.sendError}. Use send_invoice to try again.` : (b.saveError ? 'The invoice WAS created in QuickBooks but did not save to the app list. Tell JK.' : undefined),
  }
}

export async function sendInvoice(db, a, ops = OPS) {
  const f = await findInvoice(db, a.invoice, a); if (f.out) return f.out
  const inv = f.inv, v = view(inv, f.names)
  if (!inv.qb_invoice_id) return { error: 'That invoice is not in QuickBooks, so there is no PDF to send.' }
  const email = a.email_to ? String(a.email_to).trim() : null
  const dry = await ops.sendInvoiceCore(db, { id: inv.id, email }, { dryRun: true })
  if (dry.status !== 200) return { error: dry.body.error || 'Could not prepare the email.', needs_quickbooks_reconnect: dry.status === 409 || undefined }
  const input = { invoice_id: inv.id, to: dry.body.to }, state = { sent_at: inv.sent_at || null }
  if (!a.confirm_token) {
    return { preview: true, invoice: v, will_do: `EMAIL invoice ${v.number ? '#' + v.number : ''} (${money(v.amount)}) to ${dry.body.to} from Jerky Munch, with the PDF attached.` + (inv.sent_at ? ' Note: it was already emailed once.' : ''), confirm_token: signConfirm('send-invoice', input, state), next: PREVIEW_NEXT }
  }
  if (!verifyConfirm(a.confirm_token, 'send-invoice', input, state)) return { error: STALE }
  const r = await ops.sendInvoiceCore(db, { id: inv.id, email: dry.body.to })
  if (r.status !== 200) return { error: r.body.error || 'The email did not send.' }
  return { ok: true, emailed_to: r.body.to, invoice: v }
}
