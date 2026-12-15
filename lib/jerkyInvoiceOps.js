// ── Jerky Munch invoice operations (QuickBooks-backed) ────────────────────
// SERVER-SIDE ONLY. The bodies of the /api/jerky/{create-invoice,mark-paid,
// invoice-send,store-pricing} routes, moved here UNCHANGED so the same code
// serves two callers: the app (those routes, gated by requireJerkyUser) and
// Efraim's Claude (pages/api/jerky/mcp.js, gated by jerkyConnectorAuth).
// One implementation — the connector must never grow its own copy of "post a
// payment to QuickBooks".
//
// Each returns { status, body } exactly as the route used to respond. `db` is
// the Jerky service-role client the gate hands back. The optional `opts` are
// used only by the connector and default to the routes' original behaviour:
//   requestId — a stable Intuit requestid so a replayed confirmation is
//               deduplicated on QuickBooks' side;
//   paidDate  — the day the money arrived (default: today, as before);
//   dryRun    — invoice-send: work out the recipient and stop (for a preview).
//   via       — 'quickbooks': email through QuickBooks' own invoice-send instead
//               of our mailer. QuickBooks then marks the invoice as sent
//               (EmailStatus), uses Efraim's QuickBooks template, and includes
//               the pay link if he has QuickBooks Payments. The connector uses
//               this; the app's buttons still send from accounting@jerkymunch.com
//               (lib/jerkyMailer.js) — see that header for why that exists.
// These create real invoices, post real payments and send real email. Callers
// own the "are you sure" step.
import { getLiveToken } from './qboAuth'
import {
  fetchCustomerRefs, resolveCustomer, buildInvoice, postInvoice, fetchInvoicePdf, fetchInvoiceEmailPrefs, nextInvoiceNumber,
  fetchInvoice, buildPayment, postPayment, fetchPayment, deletePayment, fetchLastInvoiceForCustomer, fetchItemRefs,
  sendInvoice as qboSendInvoice,
} from './qboWrite'
import { sendInvoiceEmail, jerkyMailerConfigured } from './jerkyMailer'
import { ensureInvoicePartner } from './ensureInvoicePartner'

const round2 = (n) => Math.round(Number(n) * 100) / 100

const R = (status, body) => ({ status, body })

// Send through QuickBooks and insist on proof it went: QuickBooks answers with
// the invoice, and only EmailStatus 'EmailSent' counts.
async function sendViaQuickBooks(env, token, realmId, qbInvoiceId, to) {
  const j = await qboSendInvoice(env, token, realmId, qbInvoiceId, to)
  const status = j && j.Invoice && j.Invoice.EmailStatus
  if (status !== 'EmailSent') throw new Error(`QuickBooks did not confirm the email was sent (status: ${status || 'unknown'}).`)
  return status
}

export async function createInvoiceCore(db, b = {}, opts = {}) {

  const lines = Array.isArray(b.lines) ? b.lines.filter((l) => l && l.itemId && Number(l.qty) > 0) : []
  if (!lines.length) return R(400, { error: 'Add at least one line with an item and quantity.' })
  const txnDate = b.txnDate || new Date().toISOString().slice(0, 10)

  try {
    const { env, token, realmId } = await getLiveToken('jerky')
    const customers = await fetchCustomerRefs(env, token, realmId)

    let partnerId = b.partnerId || null
    let customer = null
    if (!partnerId) {
      const cid = b.customerId ? String(b.customerId).trim() : ''
      if (!cid) return R(400, { error: 'QuickBooks customer id is required when no invoice store is selected.' })
      customer = customers.find((c) => c.id === cid)
      if (!customer) return R(400, { error: 'That QuickBooks customer was not found.' })
      partnerId = await ensureInvoicePartner(db, { qbCustomerId: customer.id, displayName: customer.name })
    } else {
      customer = b.customerId ? customers.find((c) => c.id === b.customerId) : null
      if (!customer && b.storeName) { const r = resolveCustomer(customers, b.storeName); if (r.customer) customer = r.customer }
      if (!customer) return R(400, { error: `No QuickBooks customer for "${b.storeName || b.customerId}". Set one up in QuickBooks first.` })
    }

    // If QB has "Custom transaction numbers" on, it will NOT auto-number an
    // API invoice — supply the next sequential number ourselves. (Off = omit,
    // and QuickBooks numbers it.)
    const prefs = await fetchInvoiceEmailPrefs(env, token, realmId).catch(() => null)
    let docNumber = null
    if (prefs && prefs.customTxnNumbers) docNumber = await nextInvoiceNumber(env, token, realmId).catch(() => null)

    // record the store's email on the invoice for the record, but delivery is
    // via our own SMTP (from accounting@jerkymunch.com), not Intuit's mailer
    const recipient = b.email || customer.email || null
    const built = buildInvoice({
      customerId: customer.id, customerName: customer.name, txnDate, dueDate: b.dueDate || null,
      memo: b.memo || null, billEmail: recipient, lines, docNumber,
    })
    if (built.errors.length) return R(400, { error: built.errors.join(' ') })

    // requestid makes an accidental double-submit idempotent on Intuit's side
    const requestId = opts.requestId || `jm-${(partnerId || 'x').slice(0, 8)}-${Date.now()}`
    const posted = await postInvoice(env, token, realmId, built.payload, requestId)
    const inv = posted.Invoice || {}
    // Read it back before believing it. QuickBooks can answer a repeated request
    // id with its saved reply for an invoice that has since been deleted (12/15);
    // an invoice that cannot be fetched was not created, whatever the reply said.
    const check = inv.Id ? await fetchInvoice(env, token, realmId, inv.Id).catch(() => null) : null
    if (!check || String(check.Id) !== String(inv.Id)) {
      return R(502, { error: 'QuickBooks did not create the invoice (it could not be read back). Nothing was recorded. Try again.' })
    }

    let sent = false, sendError = null
    if (b.send) {
      try {
        if (!recipient) throw new Error('No email address on file for this store.')
        if (opts.via === 'quickbooks') {
          await sendViaQuickBooks(env, token, realmId, inv.Id, recipient)
        } else {
          if (!jerkyMailerConfigured()) throw new Error("Email isn't set up yet — add the SMTP credentials.")
          const pdf = await fetchInvoicePdf(env, token, realmId, inv.Id)
          await sendInvoiceEmail({ to: recipient, storeName: customer.name, docNumber: inv.DocNumber, total: built.total, dueDate: b.dueDate || null, invoiceDate: txnDate, pdf, subject: prefs && prefs.subject, message: prefs && prefs.message })
        }
        sent = true
      } catch (e) { sendError = String(e.message || e) }
    }

    // record locally for the portal's A/R view (service-role, bypasses RLS)
    const totalQty = round2(lines.reduce((s, l) => s + Number(l.qty || 0), 0))
    const single = lines.length === 1 ? lines[0] : null
    const row = {
      partner_id: partnerId || null,
      inv_date: txnDate,
      units: single ? Math.round(Number(single.qty)) : Math.round(totalQty),
      unit_price: single ? round2(single.unitPrice) : null,
      amount: built.total,
      description: b.memo || lines.map((l) => `${l.qty}× ${l.item || 'item'}`).join(', '),
      due_date: b.dueDate || null,
      status: 'unpaid',
      qb_invoice_id: inv.Id || null,
      qb_doc_number: inv.DocNumber || null,
      qb_sync_token: inv.SyncToken != null ? String(inv.SyncToken) : null,
      line_item: single ? (single.item || null) : `${lines.length} items`,
      sent_at: sent ? new Date().toISOString() : null,
      source: 'app',
    }
    const { data: saved, error: saveErr } = await db.from('store_invoices').insert(row).select('id').maybeSingle()

    return R(200, {
      ok: true,
      docNumber: inv.DocNumber || null,
      qbId: inv.Id || null,
      total: built.total,
      customer: customer.name,
      sent, sendError,
      partnerId: partnerId || null,
      invoiceId: saved ? saved.id : null,
      saveError: saveErr ? saveErr.message : null,
    })
  } catch (e) {
    return R(e.needsReconnect ? 409 : 500, { error: String(e.message || e) })
  }
}

export async function markPaidCore(db, b = {}, opts = {}) {

  const id = b.id ? String(b.id) : null
  const paid = !!b.paid
  if (!id) return R(400, { error: 'Pass an invoice id.' })
  const today = opts.paidDate || new Date().toISOString().slice(0, 10)

  try {
    const { data: row } = await db.from('store_invoices')
      .select('qb_invoice_id, qb_payment_id, amount').eq('id', id).maybeSingle()
    if (!row) return R(404, { error: 'Invoice not found.' })

    // Legacy / non-QB invoice: local flip only.
    if (!row.qb_invoice_id) {
      await db.from('store_invoices').update({ status: paid ? 'paid' : 'unpaid', paid_date: paid ? today : null }).eq('id', id)
      return R(200, { ok: true, qb: false })
    }

    const { env, token, realmId } = await getLiveToken('jerky')

    if (paid) {
      const inv = await fetchInvoice(env, token, realmId, row.qb_invoice_id)
      if (!inv) return R(404, { error: 'That invoice no longer exists in QuickBooks.' })
      const balance = Number(inv.Balance || 0)
      let paymentId = row.qb_payment_id || null
      // only create a payment if QB still shows a balance owed
      if (!paymentId && balance > 0.005) {
        const payload = buildPayment({ customerId: inv.CustomerRef.value, invoiceId: row.qb_invoice_id, amount: balance, txnDate: today })
        const posted = await postPayment(env, token, realmId, payload, opts.requestId || `jm-pay-${id.slice(0, 8)}-${Date.now()}`)
        paymentId = (posted.Payment && posted.Payment.Id) || null
      }
      await db.from('store_invoices').update({ status: 'paid', paid_date: today, qb_payment_id: paymentId }).eq('id', id)
      return R(200, { ok: true, qb: true, paymentId, alreadyPaidInQb: balance <= 0.005 })
    }

    // Un-mark: delete the payment we created (if any), which reopens the invoice.
    if (row.qb_payment_id) {
      const pay = await fetchPayment(env, token, realmId, row.qb_payment_id).catch(() => null)
      if (pay) await deletePayment(env, token, realmId, pay.Id, pay.SyncToken)
    }
    await db.from('store_invoices').update({ status: 'unpaid', paid_date: null, qb_payment_id: null }).eq('id', id)
    return R(200, { ok: true, qb: true, reversed: true })
  } catch (e) {
    return R(e.needsReconnect ? 409 : 500, { error: String(e.message || e) })
  }
}

export async function sendInvoiceCore(db, b = {}, opts = {}) {

  const id = b.id ? String(b.id) : null
  if (!id) return R(400, { error: 'Pass an invoice id.' })
  if (opts.via !== 'quickbooks' && !jerkyMailerConfigured()) return R(503, { error: "Email isn't set up yet — add the SMTP credentials in the site settings." })

  try {
    const { data: row } = await db.from('store_invoices')
      .select('qb_invoice_id, qb_doc_number, amount, due_date, inv_date').eq('id', id).maybeSingle()
    if (!row || !row.qb_invoice_id) return R(404, { error: 'No QuickBooks invoice on this record.' })

    const { env, token, realmId } = await getLiveToken('jerky')
    const inv = await fetchInvoice(env, token, realmId, row.qb_invoice_id)
    if (!inv) return R(404, { error: 'That invoice no longer exists in QuickBooks.' })

    // recipient: explicit override → invoice BillEmail → the customer's email on file
    let to = b.email || (inv.BillEmail && inv.BillEmail.Address) || null
    const storeName = inv.CustomerRef && inv.CustomerRef.name
    if (!to && inv.CustomerRef) {
      const cust = (await fetchCustomerRefs(env, token, realmId)).find((c) => c.id === inv.CustomerRef.value)
      if (cust) to = cust.email
    }
    if (!to) return R(400, { error: 'No email address on file for this store.' })
    if (opts.dryRun) return R(200, { ok: true, dryRun: true, to, storeName, docNumber: row.qb_doc_number || inv.DocNumber, total: Number(row.amount) || Number(inv.TotalAmt) || 0 })

    if (opts.via === 'quickbooks') {
      await sendViaQuickBooks(env, token, realmId, row.qb_invoice_id, to)
      await db.from('store_invoices').update({ sent_at: new Date().toISOString() }).eq('id', id)
      return R(200, { ok: true, to, via: 'quickbooks' })
    }
    const pdf = await fetchInvoicePdf(env, token, realmId, row.qb_invoice_id)
    const prefs = await fetchInvoiceEmailPrefs(env, token, realmId).catch(() => null)
    await sendInvoiceEmail({ to, storeName, docNumber: row.qb_doc_number || inv.DocNumber, total: Number(row.amount) || Number(inv.TotalAmt) || 0, dueDate: row.due_date, invoiceDate: row.inv_date, pdf, subject: prefs && prefs.subject, message: prefs && prefs.message })

    await db.from('store_invoices').update({ sent_at: new Date().toISOString() }).eq('id', id)
    return R(200, { ok: true, to })
  } catch (e) {
    return R(e.needsReconnect ? 409 : 500, { error: String(e.message || e) })
  }
}

export async function storePricingCore(db, query = {}) {

  try {
    let storeName = query.store ? String(query.store) : null
    let savedCustomerId = query.customer ? String(query.customer) : null
    if (query.partner) {
      const { data: p } = await db.from('consignment_partners')
        .select('store, qb_customer_id').eq('id', String(query.partner)).maybeSingle()
      if (p) { storeName = p.store; savedCustomerId = p.qb_customer_id || savedCustomerId }
    }
    if (!storeName && !savedCustomerId) return R(400, { error: 'Pass ?partner=, ?customer=, or ?store=.' })

    const { env, token, realmId } = await getLiveToken('jerky')
    const customers = await fetchCustomerRefs(env, token, realmId)

    let customer = savedCustomerId ? customers.find((c) => c.id === savedCustomerId) : null
    let matchError = null
    if (!customer) {
      const r = resolveCustomer(customers, storeName)
      if (r.customer) customer = r.customer
      else matchError = r.error
    }

    const items = (await fetchItemRefs(env, token, realmId))
      .filter((i) => i.active).map((i) => ({ id: i.id, name: i.name, unitPrice: i.unitPrice }))

    let last = null
    if (customer) {
      const inv = await fetchLastInvoiceForCustomer(env, token, realmId, customer.id)
      if (inv) last = { docNumber: inv.docNumber, txnDate: inv.txnDate, total: inv.total, lines: inv.lines }
    }

    return R(200, {
      store: storeName,
      customer: customer ? { id: customer.id, name: customer.name, email: customer.email } : null,
      matchError,
      last,
      items,
    })
  } catch (e) {
    return R(e.needsReconnect ? 409 : 500, { error: String(e.message || e) })
  }
}
