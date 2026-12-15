// ── Jerky Munch: the reminder email (what to deposit, who is late) ─────────
// SERVER-SIDE ONLY. One composer for the 7am job (pages/api/cron/jerky-reminders.js)
// and for "send me my reminder now" from chat, so the two can never differ —
// and so the email can be tested on demand instead of waiting for morning.
// It only ever goes to the owner's own saved address (or the login he connected
// with): a chat cannot aim his receivables at someone else's inbox.
import { checksDue, lateStores, getPrefs } from './jerkyChecks.js'
import { sendOwnerNotice, jerkyMailerConfigured } from './jerkyMailer'
import { formatJerkyMoney as money } from './jerkyMoney.js'

const short = (d) => { const [, m, day] = String(d).split('-'); return `${parseInt(m, 10)}/${parseInt(day, 10)}` }

export async function composeReminder(db, ext = {}) {
  const [due, lateRaw] = await Promise.all([checksDue(db, { days_ahead: 0 }), lateStores(db, ext)])
  if (due.error) throw new Error(due.error)
  // QuickBooks unreachable: consignment stores only, and the email says so
  const late = lateRaw.complete ? lateRaw : { late: lateRaw.consignment_stores.late, count: lateRaw.consignment_stores.count, invoices_unavailable: true }
  const lines = []
  if (due.count) {
    lines.push(`Deposit today (${due.count}, ${money(due.total)}):`)
    for (const c of due.checks) lines.push(`  • ${c.store} — ${money(c.amount)}, dated ${short(c.check_date)}${c.days_past_date ? ` (${c.days_past_date} days past)` : ''}`)
    lines.push('')
  }
  if (late.count) {
    lines.push(`Past their usual pay time (${late.count}):`)
    for (const l of late.late) lines.push(`  • ${l.store}${l.invoice_number ? ` #${l.invoice_number}` : ''} — ${money(l.amount_owed)} owed, ${l.days_late} days past ${l.basis}${l.checks_in_drawer ? ` (check in the drawer dated ${short(l.next_check_date)})` : ''}`)
    lines.push('')
  }
  if (late.invoices_unavailable) lines.push('(QuickBooks could not be reached, so overdue invoices are not listed.)', '')
  const empty = !due.count && !late.count
  if (empty) lines.push('Nothing to deposit today and no store is past its usual pay time.', '')
  lines.push('Tell your Claude when a check is deposited or a payment lands.')
  const subject = due.count ? `Jerky Munch: ${due.count} check${due.count > 1 ? 's' : ''} to deposit today`
    : late.count ? `Jerky Munch: ${late.count} past usual pay time` : 'Jerky Munch: nothing needs attention today'
  return { empty, subject, text: lines.join('\n'), checks: due.count, late: late.count }
}

// "Send it now" from chat. Goes to his saved reminder address, else his login.
export async function sendReminderNow(db, ext, caller) {
  if (!jerkyMailerConfigured()) return { error: 'Email is not set up on the server yet. Tell JK.' }
  const prefs = await getPrefs(db)
  const to = prefs.reminder_to || (caller && /@/.test(caller) ? caller : null)
  if (!to) return { error: 'There is no reminder address yet. Ask him which email to use and save it with reminder_settings first.' }
  const r = await composeReminder(db, ext)
  await sendOwnerNotice({ to, subject: r.subject, text: r.text })
  return { ok: true, sent_to: to, subject: r.subject, lists: { checks_to_deposit: r.checks, late: r.late } }
}
