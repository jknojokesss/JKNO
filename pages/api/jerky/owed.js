// GET /api/jerky/owed — who owes money right now, one line per store, for the
// Overview. Reads QuickBooks live through the same module as the connector and
// the sync button (lib/jerkyQboInvoices.js). If QuickBooks can't be read this
// errors; it never falls back to the app's own invoice table, which can be stale.
import { requireJerkyUser } from '../../../lib/requireJerkyUser'
import { liveInvoices } from '../../../lib/jerkyQboInvoices'
import { owedByStore } from '../../../lib/jerkyOwed'
import { todayET } from '../../../lib/jerkyChecks'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' })
  const gate = await requireJerkyUser(req)
  if (!gate.ok) return res.status(401).json({ error: gate.reason })
  try {
    const L = await liveInvoices(gate.db)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json({ read_at: L.read_at, ...owedByStore(L.invoices, todayET()) })
  } catch (e) {
    console.error('[jerky-owed]', e && e.message)
    return res.status(e && e.needsReconnect ? 409 : 500).json({ error: 'QuickBooks could not be read just now.' })
  }
}
