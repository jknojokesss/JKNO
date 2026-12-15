// POST /api/jerky/sync-invoices — the app's "sync with QuickBooks" button.
// Uses the same QuickBooks reconcile as the connector and the nightly job
// (lib/jerkyQboInvoices.js), so all three agree. The old version here only
// looked at stores tagged "invoice" and stamped paid invoices with their
// invoice date; see that module's header for what that cost.
import { requireJerkyUser } from '../../../lib/requireJerkyUser'
import { liveInvoices } from '../../../lib/jerkyQboInvoices'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const gate = await requireJerkyUser(req)
  if (!gate.ok) return res.status(401).json({ error: gate.reason })
  try {
    const L = await liveInvoices(gate.db, { force: true })
    const stores = new Set(L.invoices.filter((i) => i.partner_id).map((i) => i.partner_id)).size
    return res.status(200).json({ ok: true, upserted: L.repaired.updated, removed: L.repaired.removed, stores, unmatched: L.unlinked_customers.map((u) => u.customer) })
  } catch (e) {
    return res.status(e.needsReconnect ? 409 : 500).json({ error: String(e.message || e) })
  }
}
