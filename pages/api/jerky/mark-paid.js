// POST /api/jerky/mark-paid  Body: { id: <store_invoices uuid>, paid: bool }
// Marking paid also records a customer Payment against the invoice in QuickBooks,
// so QB's A/R matches the portal. Un-marking deletes that payment (reopens it).
// Legacy rows with no qb_invoice_id just flip the local status.
import { requireJerkyUser } from '../../../lib/requireJerkyUser'
import { markPaidCore } from '../../../lib/jerkyInvoiceOps'

// The work itself lives in lib/jerkyInvoiceOps.js (shared with the connector).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const gate = await requireJerkyUser(req)
  if (!gate.ok) return res.status(401).json({ error: gate.reason })
  const r = await markPaidCore(gate.db, req.body || {})
  return res.status(r.status).json(r.body)
}
