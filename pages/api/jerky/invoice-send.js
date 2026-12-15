// POST /api/jerky/invoice-send  Body: { id: <store_invoices uuid>, email? }
// Emails an already-created invoice to the store from orders@jerkymunch.com,
// with the QuickBooks-generated PDF attached (not Intuit's own mailer).
import { requireJerkyUser } from '../../../lib/requireJerkyUser'
import { sendInvoiceCore } from '../../../lib/jerkyInvoiceOps'

// The work itself lives in lib/jerkyInvoiceOps.js (shared with the connector).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const gate = await requireJerkyUser(req)
  if (!gate.ok) return res.status(401).json({ error: gate.reason })
  const r = await sendInvoiceCore(gate.db, req.body || {})
  return res.status(r.status).json(r.body)
}
