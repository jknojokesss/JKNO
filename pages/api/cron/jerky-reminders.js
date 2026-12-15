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
import { getPrefs } from '../../../lib/jerkyChecks'
import { composeReminder } from '../../../lib/jerkyReminder'
import { sendOwnerNotice } from '../../../lib/jerkyMailer'
import { liveInvoices } from '../../../lib/jerkyQboInvoices'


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
    const r = await composeReminder(db, ext)
    if (r.empty) return res.status(200).json({ ok: true, skipped: true, reason: 'nothing to report', repaired })
    if (req.query.dry) return res.status(200).json({ ok: true, dry: true, subject: r.subject, text: r.text })
    await sendOwnerNotice({ to, subject: r.subject, text: r.text })
    return res.status(200).json({ ok: true, sent: true, checks: r.checks, late: r.late })
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) })
  }
}
