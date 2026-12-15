// Daily Jerky Munch reminder email to Efraim (vercel.json cron).
//   1. Post-dated checks whose date has arrived — "deposit these today".
//   2. Stores past their usual pay time — "ask about these".
// Sends ONLY when there is something to say (no empty daily mail), and only to
// JERKY_REMINDER_TO. Unset = skipped, never an error and never a guess.
// ?key=CRON_SECRET is the manual escape hatch; add &dry=1 to see the text
// without sending. Cron routes require CRON_SECRET (fails closed).
import { targetFor } from '../../../lib/qboTargets'
import { checksDue, lateStores } from '../../../lib/jerkyChecks'
import { sendOwnerNotice } from '../../../lib/jerkyMailer'

const money = (n) => '$' + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const short = (d) => { const [, m, day] = String(d).split('-'); return `${parseInt(m, 10)}/${parseInt(day, 10)}` }

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.authorization || ''
  const ok = secret && (auth === `Bearer ${secret}` || req.query.key === secret)
  if (!ok) return res.status(401).json({ error: 'Unauthorized' })

  const to = process.env.JERKY_REMINDER_TO
  if (!to) return res.status(200).json({ ok: true, skipped: true, reason: 'JERKY_REMINDER_TO not set' })

  try {
    const db = targetFor('jerky').db
    const [due, late] = await Promise.all([checksDue(db, { days_ahead: 0 }), lateStores(db)])
    if (due.error || late.error) return res.status(500).json({ error: due.error || late.error })
    if (!due.count && !late.count) return res.status(200).json({ ok: true, skipped: true, reason: 'nothing to report' })

    const lines = []
    if (due.count) {
      lines.push(`Deposit today (${due.count}, ${money(due.total)}):`)
      for (const c of due.checks) lines.push(`  • ${c.store} — ${money(c.amount)}, dated ${short(c.check_date)}${c.overdue_days ? ` (${c.overdue_days} days past)` : ''}`)
      lines.push('')
    }
    if (late.count) {
      lines.push(`Past their usual pay time (${late.count}):`)
      for (const l of late.late) lines.push(`  • ${l.store} — ${money(l.amount)}, invoiced ${short(l.invoice_date || l.expected_by)}, ${l.days_late} days late`)
      lines.push('')
    }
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
