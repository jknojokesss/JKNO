// Daily Jerky Munch reminder email to Efraim (vercel.json cron).
//   1. Post-dated checks whose date has arrived — "deposit these today".
//   2. Stores past their usual pay time — "ask about these".
// Sends ONLY when there is something to say (no empty daily mail). Where it
// goes is Efraim's own setting (he tells his Claude "turn on my daily email";
// stored in connector_prefs), or JERKY_REMINDER_TO if set. Neither = skipped,
// never an error and never a guess.
// ?key=CRON_SECRET is the manual escape hatch; add &dry=1 to see the text
// without sending. Cron routes require CRON_SECRET (fails closed).
import { targetFor } from '../../../lib/qboTargets'
import { checksDue, lateStores, getPrefs } from '../../../lib/jerkyChecks'
import { sendOwnerNotice } from '../../../lib/jerkyMailer'
import { liveInvoices } from '../../../lib/jerkyQboInvoices'

const money = (n) => '$' + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const short = (d) => { const [, m, day] = String(d).split('-'); return `${parseInt(m, 10)}/${parseInt(day, 10)}` }

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.authorization || ''
  const ok = secret && (auth === `Bearer ${secret}` || req.query.key === secret)
  if (!ok) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const db = targetFor('jerky').db
    // Daily: pull invoices from QuickBooks and repair the app's invoice list, whether
    // or not an email goes out. If QuickBooks is down, the email covers checks and
    // consignment only and says so.
    let ext = { invoicesError: true }, repaired = null
    try { const L = await liveInvoices(db, { force: true }); ext = { invoices: L.invoices }; repaired = L.repaired } catch (e) { console.error('[jerky-reminders] quickbooks', e && e.message) }
    const prefs = await getPrefs(db)
    if (prefs.reminder_on === 'off') return res.status(200).json({ ok: true, skipped: true, reason: 'turned off', repaired })
    const to = (prefs.reminder_on === 'on' && prefs.reminder_to) || process.env.JERKY_REMINDER_TO
    if (!to) return res.status(200).json({ ok: true, skipped: true, reason: 'no reminder address set', repaired })
    const [due, lateRaw] = await Promise.all([checksDue(db, { days_ahead: 0 }), lateStores(db, ext)])
    // QuickBooks unreachable: the email lists consignment stores only and says so
    const late = lateRaw.complete ? lateRaw : { late: lateRaw.consignment_stores.late, count: lateRaw.consignment_stores.count, invoices_unavailable: true }
    if (due.error || late.error) return res.status(500).json({ error: due.error || late.error })
    if (!due.count && !late.count) return res.status(200).json({ ok: true, skipped: true, reason: 'nothing to report', repaired })

    const lines = []
    if (due.count) {
      lines.push(`Deposit today (${due.count}, ${money(due.total)}):`)
      for (const c of due.checks) lines.push(`  • ${c.store} — ${money(c.amount)}, dated ${short(c.check_date)}${c.days_past_date ? ` (${c.days_past_date} days past)` : ''}`)
      lines.push('')
    }
    if (late.count) {
      lines.push(`Past their usual pay time (${late.count}):`)
      for (const l of late.late) lines.push(`  • ${l.store} — ${money(l.amount_owed)} owed, ${l.days_late} days past ${l.basis}${l.checks_in_drawer ? ` (check in the drawer dated ${short(l.next_check_date)})` : ''}`)
      lines.push('')
    }
    if (late.invoices_unavailable) lines.push('(QuickBooks could not be reached this morning, so overdue invoices are not listed.)', '')
    lines.push('Tell your Claude when a check is deposited or a payment lands.')
    const text = lines.join('\n')
    const subject = due.count ? `Jerky Munch: ${due.count} check${due.count > 1 ? 's' : ''} to deposit today` : `Jerky Munch: ${late.count} store${late.count > 1 ? 's' : ''} past usual pay time`

    if (req.query.dry) return res.status(200).json({ ok: true, dry: true, subject, text })
    await sendOwnerNotice({ to, subject, text })
    return res.status(200).json({ ok: true, sent: true, checks: due.count, late: late.count })
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) })
  }
}
