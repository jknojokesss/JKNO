// ── Jerky Munch connector: invoices (QuickBooks) ──────────────────────────
// SERVER-SIDE ONLY. The connector-facing wrappers around lib/jerkyInvoiceOps.js.
// Emails go out through QuickBooks' own invoice-send (so QuickBooks shows the
// invoice as sent), not the app's mailer. They add what a chat needs and the app's buttons don't: finding the invoice
// from "invoice 1042" or "the Kosher West one", and a read-back before any
// real invoice is created, any payment is posted to QuickBooks, or any email
// goes to a store. Voiding an invoice and un-marking a payment are NOT here on
// purpose — those delete from QuickBooks and stay a deliberate click in the app.
import { matchStore, ask, todayET } from './jerkyChecks.js'
import { createInvoiceCore, markPaidCore, sendInvoiceCore, storePricingCore } from './jerkyInvoiceOps'
import { resolveItem } from './qboWrite'
import { liveInvoices, forgetLiveInvoices } from './jerkyQboInvoices'
import { signConfirm, verifyConfirm, requestIdFromToken, PREVIEW_NEXT, STALE } from './jerkyConfirm.js'
import { formatJerkyMoney as money } from './jerkyMoney.js'

// The QuickBooks-backed operations; a parameter only so tests can stand in for QuickBooks.
const OPS = { createInvoiceCore, markPaidCore, sendInvoiceCore, storePricingCore, live: liveInvoices, forget: forgetLiveInvoices }

const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const ISO = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const round2 = (n) => Math.round(Number(n) * 100) / 100

// Invoices are read LIVE from QuickBooks (lib/jerkyQboInvoices.js) — never from
// the app's table, which is only as fresh as the last sync. "owed" is
// QuickBooks' open balance. An invoice emailed out of QuickBooks is not marked
// here at all, so nothing ever claims an invoice "was not emailed".
const daysLate = (due) => (due && due < todayET() ? Math.round((new Date(todayET() + 'T12:00:00Z') - new Date(due + 'T12:00:00Z')) / 86400000) : 0)
const view = (l) => ({
  invoice_id: l.row_id || undefined, number: l.number, store: l.store || l.customer,
  ...(l.store ? {} : { not_linked_to_a_store: true }),
  date: l.date, due: l.due, total: l.total, owed: l.balance,
  ...(l.status === 'unpaid' && l.balance < l.total ? { partly_paid: round2(l.total - l.balance) } : {}),
  status: l.status, ...(l.status === 'unpaid' ? { days_past_due: daysLate(l.due) } : { paid_date: l.paid_date }),
  // only ever a positive: "not marked sent" is not proof it was never sent
  ...(l.emailed_in_quickbooks || l.emailed_from_app_on ? { emailed: true } : {}),
})
const qbDown = (e) => ({ error: 'QuickBooks could not be reached just now, so I can\'t give invoice figures I trust. Try again in a minute; if it keeps happening, QuickBooks may need to be reconnected (tell JK).', detail: e && e.needsReconnect ? 'reconnect needed' : undefined })
async function live(db, ops) { try { return { data: await ops.live(db) } } catch (e) { console.error('[jerky-invoices] live', e && e.message); return { out: qbDown(e) } } }

export async function listInvoices(db, { store, status = 'unpaid' } = {}, ops = OPS) {
  const L = await live(db, ops); if (L.out) return L.out
  let list = L.data.invoices
  if (status === 'unpaid' || status === 'paid') list = list.filter((i) => i.status === status)
  if (store) {
    const m = await matchStore(db, store, { prefer: 'invoice' })
    const q = String(store).trim().toLowerCase()
    if (m.match) list = list.filter((i) => i.partner_id === m.match.id)
    else {
      const byCustomer = list.filter((i) => !i.partner_id && i.customer.toLowerCase().includes(q))
      if (!byCustomer.length) return ask(m, store)
      list = byCustomer
    }
  }
  list = [...list].sort((x, y) => String(y.date).localeCompare(String(x.date)) || String(y.number).localeCompare(String(x.number)))
  const shown = list.slice(0, 200).map(view)
  return {
    source: 'QuickBooks, live', read_from_quickbooks_at: L.data.read_at ? new Date(L.data.read_at).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', second: '2-digit' }) + ' ET' : undefined, count: list.length, total_owed: round2(list.reduce((s, i) => s + i.balance, 0)), invoices: shown,
    not_linked_to_a_store: status !== 'paid' && !store && L.data.unlinked_customers.length ? L.data.unlinked_customers : undefined,
    note: list.length > 200 ? 'Showing the newest 200. Narrow by store.' : undefined,
  }
}

// "1042", an invoice_id, a store with exactly one unpaid invoice, or a customer name.
async function findInvoice(db, ref, { store } = {}, ops = OPS) {
  const L = await live(db, ops); if (L.out) return { out: L.out }
  const all = L.data.invoices
  const raw = String(ref || '').trim().replace(/^#/, '')
  let rows = []
  if (UUID.test(raw)) rows = all.filter((i) => i.row_id === raw)
  else if (raw) rows = all.filter((i) => i.number === raw)
  if (!rows.length && (store || raw)) {
    const m = await matchStore(db, store || raw, { prefer: 'invoice' })
    if (m.match) rows = all.filter((i) => i.partner_id === m.match.id && i.status === 'unpaid')
    else { const q = String(store || raw).toLowerCase(); rows = all.filter((i) => i.status === 'unpaid' && i.customer.toLowerCase().includes(q)) }
  }
  if (rows.length === 1) return { inv: rows[0] }
  if (rows.length > 1) return { out: { needs_choice: true, message: 'More than one invoice fits. Ask him which, then call again with that invoice number.', candidates: rows.map(view) } }
  return { out: { error: `No invoice found for "${ref || store}". Use list_invoices to see them.` } }
}
const NOT_LINKED = (l) => ({ error: `${l.customer} is a QuickBooks customer that isn't linked to a store in the app yet, so this invoice can only be handled in QuickBooks for now. Link the customer on the app's Invoice Stores tab (or tell JK), then try again.` })

export async function markInvoicePaid(db, a, ops = OPS) {
  const f = await findInvoice(db, a.invoice, a, ops); if (f.out) return f.out
  const inv = f.inv, v = view(inv)
  if (inv.status === 'paid') return { already_paid: true, invoice: v }
  if (!inv.row_id) return NOT_LINKED(inv)
  const paidDate = a.paid_date || todayET()
  if (!ISO.test(paidDate)) return { error: 'paid_date must be YYYY-MM-DD.' }
  if (paidDate > todayET()) return { error: 'paid_date is in the future. A post-dated check is logged with log_check, and marked paid once it is deposited.' }
  const input = { invoice_id: inv.row_id, paid_date: paidDate }, state = { status: inv.status, balance: inv.balance }
  if (!a.confirm_token) {
    return {
      preview: true, invoice: v,
      will_do: `Record a payment of ${money(inv.balance)} in QuickBooks on ${paidDate} for invoice ${v.number ? '#' + v.number : ''} (${v.store})` + (inv.balance < inv.total ? ` — the open balance; ${money(round2(inv.total - inv.balance))} of its ${money(inv.total)} was already paid.` : ', which pays it in full.'),
      confirm_token: signConfirm('pay-invoice', input, state), next: PREVIEW_NEXT,
    }
  }
  if (!verifyConfirm(a.confirm_token, 'pay-invoice', input, state)) return { error: STALE }
  const r = await ops.markPaidCore(db, { id: inv.row_id, paid: true }, { paidDate, requestId: requestIdFromToken(a.confirm_token) })
  ops.forget()
  if (r.status !== 200) return { error: r.body.error || 'Could not mark it paid. Nothing was recorded.', needs_quickbooks_reconnect: r.status === 409 || undefined }
  if (r.body.qb) {
    let after = null
    try { after = (await ops.live(db, { force: true })).invoices.find((i) => i.qb_id === inv.qb_id) || null } catch (e) { console.error('[jerky-invoices] read-back', e && e.message) }
    if (!after || after.status !== 'paid') return { error: `QuickBooks accepted the request but invoice ${v.number ? '#' + v.number : ''} still does not show as paid when read back, so do NOT tell him it is paid. Check list_invoices in a minute.`, unconfirmed: true }
  }
  return { ok: true, paid: true, confirmed_in_quickbooks: r.body.qb ? true : undefined, invoice: { ...v, status: 'paid', owed: 0, paid_date: paidDate }, quickbooks: r.body.qb ? (r.body.alreadyPaidInQb ? 'was already paid in QuickBooks' : `payment of ${money(inv.balance)} recorded`) : 'not a QuickBooks invoice; marked paid in the app only' }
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
    total, email: send ? `WILL BE EMAILED to ${recipient} through QuickBooks` : 'will NOT be emailed',
  }
  if (!a.confirm_token) return { preview: true, will_do: 'Create a REAL invoice in QuickBooks' + (send ? ' and email it to the store.' : '.'), ...shown, confirm_token: signConfirm('create-invoice', input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'create-invoice', input, state)) return { error: STALE }
  const r = await ops.createInvoiceCore(db, {
    partnerId: m.match.id, storeName: m.match.store, customerId: p.customer.id, txnDate, dueDate: a.due_date || null, memo: a.memo || null,
    send, email: recipient, lines: lines.map(({ price_from, ...l }) => l),
  }, { requestId: requestIdFromToken(a.confirm_token), via: 'quickbooks' })
  ops.forget()
  if (r.status !== 200) return { error: r.body.error || 'Could not create the invoice. Nothing was created.', needs_quickbooks_reconnect: r.status === 409 || undefined }
  const b = r.body
  // "created" is only said once the invoice is seen in a fresh read of QuickBooks.
  let seen = null
  try { seen = (await ops.live(db, { force: true })).invoices.find((i) => String(i.qb_id) === String(b.qbId)) || null } catch (e) { console.error('[jerky-invoices] read-back', e && e.message) }
  if (!seen) return { error: `QuickBooks accepted the request but invoice ${b.docNumber ? '#' + b.docNumber : ''} does not show up when read back, so do NOT tell him it was created. Check list_invoices in a minute; if it is not there, try again.`, unconfirmed: true }
  return {
    ok: true, created: true, confirmed_in_quickbooks: true, invoice_number: seen.number || b.docNumber, invoice_id: seen.row_id || b.invoiceId, store: m.match.store, total: b.total,
    emailed: b.sent ? recipient : false,
    problem: b.sendError ? `The invoice WAS created, but the email failed: ${b.sendError}. Use send_invoice to try again.` : (b.saveError ? 'The invoice WAS created in QuickBooks but did not save to the app list. Tell JK.' : undefined),
  }
}

export async function sendInvoice(db, a, ops = OPS) {
  const f = await findInvoice(db, a.invoice, a, ops); if (f.out) return f.out
  const inv = f.inv, v = view(inv)
  if (!inv.row_id) return NOT_LINKED(inv)
  const email = a.email_to ? String(a.email_to).trim() : null
  const dry = await ops.sendInvoiceCore(db, { id: inv.row_id, email }, { dryRun: true, via: 'quickbooks' })
  if (dry.status !== 200) return { error: dry.body.error || 'Could not prepare the email.', needs_quickbooks_reconnect: dry.status === 409 || undefined }
  const input = { invoice_id: inv.row_id, to: dry.body.to }, state = { sent: inv.emailed_from_app_on || null, qb: !!inv.emailed_in_quickbooks }
  if (!a.confirm_token) {
    return { preview: true, invoice: v, will_do: `EMAIL invoice ${v.number ? '#' + v.number : ''} (${money(inv.total)}) to ${dry.body.to} through QuickBooks (his QuickBooks invoice email, marked as sent there).` + (email ? ` ${email} also becomes the email on this invoice in QuickBooks.` : '') + (inv.emailed_in_quickbooks || inv.emailed_from_app_on ? ' Note: it was already emailed once.' : ''), confirm_token: signConfirm('send-invoice', input, state), next: PREVIEW_NEXT }
  }
  if (!verifyConfirm(a.confirm_token, 'send-invoice', input, state)) return { error: STALE }
  const r = await ops.sendInvoiceCore(db, { id: inv.row_id, email: dry.body.to }, { via: 'quickbooks' })
  ops.forget()
  if (r.status !== 200) return { error: r.body.error || 'The email did not send.' }
  return { ok: true, emailed_to: r.body.to, sent_through: 'QuickBooks', invoice: v }
}
