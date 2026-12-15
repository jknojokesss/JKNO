// GET /api/jerky/store-pricing?partner=<uuid>  (or ?store=<name>)
// Returns the QuickBooks customer for a store and the line items + prices from
// their most recent invoice, so a new invoice can prefill everything but qty.
import { requireJerkyUser } from '../../../lib/requireJerkyUser'
import { storePricingCore } from '../../../lib/jerkyInvoiceOps'

// The work itself lives in lib/jerkyInvoiceOps.js (shared with the connector).
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' })
  const gate = await requireJerkyUser(req)
  if (!gate.ok) return res.status(401).json({ error: gate.reason })
  const r = await storePricingCore(gate.db, req.query || {})
  return res.status(r.status).json(r.body)
}
