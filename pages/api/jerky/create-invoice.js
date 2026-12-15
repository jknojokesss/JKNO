// POST /api/jerky/create-invoice
// Body: { partnerId, storeName, customerId?, txnDate, dueDate?, memo?, send?, email?,
//         lines: [{ itemId, item?, qty, unitPrice, description? }] }
// Creates a real invoice in Efraim's QuickBooks, optionally emails it, and
// records it in Jerky's store_invoices so the portal's A/R view stays in sync.
import { requireJerkyUser } from '../../../lib/requireJerkyUser'
import { createInvoiceCore } from '../../../lib/jerkyInvoiceOps'

// The work itself lives in lib/jerkyInvoiceOps.js (shared with the connector).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const gate = await requireJerkyUser(req)
  if (!gate.ok) return res.status(401).json({ error: gate.reason })
  const r = await createInvoiceCore(gate.db, req.body || {})
  return res.status(r.status).json(r.body)
}
