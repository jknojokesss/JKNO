// ── Jerky Munch: who owes money, one line per store ───────────────────────
// Pure: takes the live invoice list (lib/jerkyQboInvoices.js) and today's
// New York date, returns the Overview's "Who owes you money" card.
//
// It replaced "Sold this month, by product", which showed 0 for every flavor
// because nobody types in per-product counts. The rule for this card is that
// it only uses what is already in QuickBooks — nothing here waits on Efraim.
//
// "Owed" is QuickBooks' open Balance, so a part-paid invoice counts only what
// is left. Consignment pieces sold but not paid are NOT added in: a store can
// be both consignment and invoiced, and that would count the same money twice.
const round2 = (n) => Math.round(Number(n) * 100) / 100
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000)

export function owedByStore(invoices, today) {
  const byStore = new Map()
  for (const inv of invoices || []) {
    if (inv.status !== 'unpaid' || !(inv.balance > 0.005)) continue
    const key = inv.partner_id || `qb:${inv.customer}`
    const s = byStore.get(key) || { key, store: inv.store || inv.customer, owed: 0, overdue: 0, invoices: 0, days_late: 0, next_due: null }
    s.owed = round2(s.owed + inv.balance)
    s.invoices += 1
    if (inv.due && inv.due < today) {
      s.overdue = round2(s.overdue + inv.balance)
      s.days_late = Math.max(s.days_late, daysBetween(inv.due, today))
    } else if (inv.due && (!s.next_due || inv.due < s.next_due)) s.next_due = inv.due
    byStore.set(key, s)
  }
  // Late stores first, longest-late on top; then everyone else, biggest balance first.
  const stores = [...byStore.values()].sort((a, b) => b.days_late - a.days_late || b.owed - a.owed || a.store.localeCompare(b.store))
  const sum = (f) => round2(stores.reduce((t, s) => t + s[f], 0))
  return { total: sum('owed'), overdue: sum('overdue'), stores }
}
