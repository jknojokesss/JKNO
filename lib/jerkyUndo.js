// ── Jerky Munch connector: take back a one-step entry ─────────────────────
// SERVER-SIDE ONLY.
//
// Checks, expenses, direct sales and ad channels save in one step (they move
// no store totals and touch nothing outside the app). That made a slip
// permanent from chat, and made the tools impossible to test end to end
// without leaving junk in Efraim's lists. Every one of them can now be removed
// — by id, and only through the same read-back-then-confirm as everything
// else, because removing the wrong row is as bad as adding one.
//
// Not here, on purpose: invoices. Deleting an invoice or un-marking a payment
// deletes records in QuickBooks; that stays a deliberate click in the app
// (Invoice Stores tab → Void / un-mark). Store entries are undone with
// remove_entry (totals roll back); a store itself with remove_store.
import { signConfirm, verifyConfirm, PREVIEW_NEXT, STALE } from './jerkyConfirm.js'
import { formatJerkyMoney as money } from './jerkyMoney.js'

const must = (r) => { if (r && r.error) throw new Error(r.error.message || 'database error'); return r.data }
const KINDS = {
  check: { table: 'store_checks', cols: 'id, store_text, amount, check_date, status', say: (r) => `the ${money(r.amount)} check from ${r.store_text || 'unknown store'} dated ${r.check_date} (${r.status})` },
  expense: { table: 'expenses', cols: 'id, vendor, cat, amt, pay, exp_date', say: (r) => `the ${money(r.amt)} expense at ${r.vendor} (${r.cat}, ${r.exp_date})` },
  direct_sale: { table: 'direct_sales', cols: 'id, who, source, units, rev, sale_date', say: (r) => `the direct sale to ${r.who}: ${r.units} units, ${money(r.rev)} (${r.source}, ${r.sale_date})` },
  ad_channel: { table: 'ad_channels', cols: 'id, channel, spend, rev, track', say: (r) => `the ad channel "${r.channel}" (spend ${money(r.spend)}, revenue ${money(r.rev)})` },
}
export const REMOVABLE_KINDS = Object.keys(KINDS)

export async function removeRecord(db, a) {
  const k = KINDS[a.kind]
  if (!k) return { error: `kind must be one of: ${REMOVABLE_KINDS.join(', ')}. A store entry (drop-off, payment, count, payment notice) is removed with remove_entry instead.` }
  if (!a.id) return { error: 'Pass the id from the matching list tool.' }
  const row = must(await db.from(k.table).select(k.cols).eq('id', String(a.id)).maybeSingle())
  if (!row) return { error: 'Nothing with that id (already removed, or the wrong id). Call the list tool again.' }
  const input = { kind: a.kind, id: row.id }, state = row
  if (!a.confirm_token) return { preview: true, will_remove: k.say(row), permanent: true, confirm_token: signConfirm('remove-record', input, state), next: PREVIEW_NEXT }
  if (!verifyConfirm(a.confirm_token, 'remove-record', input, state)) return { error: STALE }
  const gone = must(await db.from(k.table).delete().eq('id', row.id).select('id'))
  if (!gone || !gone.length) return { error: 'It was already removed.' }
  return { ok: true, removed: k.say(row) }
}
