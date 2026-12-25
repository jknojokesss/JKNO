// GET /api/cron/wa-brief — the automatic morning summary (vercel.json, 12:00 UTC:
// 7 AM New York in winter, 8 AM in summer).
//
// Goes only to numbers with daily_summary switched on, not paused by the owner,
// and never on Shabbos or Yom Tov. Builds each summary in code (lib/waSummary.js),
// puts it in wa_outbox, then wakes the `wa-send` edge function, which holds the
// Twilio login and decides text or template. dedupe_key means one per number per
// day, however many times this runs.
//
// ?dry=1 returns the texts without queueing anything. &all=1 (dry only) also shows
// what numbers that are switched off would get.
// Requires CRON_SECRET (Bearer, or ?key=); fails closed.
import { supabaseAdmin } from '../../../lib/supabaseAdmin'
import { buildSummary, isRestDay } from '../../../lib/waSummary'

export const config = { maxDuration: 300 }
const todayET = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.authorization || ''
  if (!secret || !(auth === `Bearer ${secret}` || req.query.key === secret)) return res.status(401).json({ error: 'unauthorized' })
  const dry = req.query.dry === '1'
  const all = dry && req.query.all === '1'
  const today = todayET()
  if (!dry && isRestDay(today)) return res.status(200).json({ ok: true, today, skipped: 'Shabbos or Yom Tov' })

  let q = supabaseAdmin.from('wa_authorized_numbers').select('*').eq('active', true)
  if (!all) q = q.eq('daily_summary', true)
  const { data: numbers, error } = await q
  if (error) return res.status(500).json({ error: error.message })

  const out = []
  const built = {}
  let queued = 0
  for (const w of numbers || []) {
    const row = { phone: w.phone_e164.slice(-4), client: w.books_client || w.handler, channel: w.channel }
    try {
      if (w.books_role === 'staff') { out.push({ ...row, skipped: 'staff number' }); continue }
      if (w.summary_paused_at) { out.push({ ...row, skipped: 'they paused it' }); continue }
      const sms = w.channel === 'sms'
      if (!dry && sms && (w.sms_opted_out_at || !w.sms_consent_at)) { out.push({ ...row, skipped: w.sms_opted_out_at ? 'replied STOP' : 'no SMS consent on record' }); continue }
      const s = await (built[row.client] ||= buildSummary(w, today))
      if (s.skip) { out.push({ ...row, skipped: s.skip }); continue }
      const body = sms ? `JK No Jokes Financials, daily summary for ${s.sms}\nReply with any question. Reply STOP to end.` : s.text
      if (dry) { out.push({ ...row, body, label: s.label, line: s.line }); continue }
      const { error: e } = await supabaseAdmin.from('wa_outbox').insert({
        kind: 'message', dedupe_key: `summary:${today}:${w.phone_e164}`, phone_e164: w.phone_e164, channel: sms ? 'sms' : 'whatsapp',
        body, template_vars: { 1: s.label, 2: s.line },
      })
      if (e && e.code === '23505') { out.push({ ...row, skipped: 'already sent today' }); continue }
      if (e) throw new Error(e.message)
      queued++
      out.push({ ...row, queued: true })
    } catch (e) {
      out.push({ ...row, error: String(e.message || e).slice(0, 300) })
    }
  }
  let sender = null
  if (queued) {
    try {
      const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, '')}/functions/v1/wa-send`, { method: 'POST', signal: AbortSignal.timeout(120000) })
      sender = await r.json()
    } catch (e) { sender = { error: String(e.message || e).slice(0, 200) } }
  }
  if (out.some((r) => r.error) || sender?.error || sender?.failed) console.error('wa-brief', JSON.stringify({ out: out.map(({ body, line, ...r }) => r), sender }))
  return res.status(200).json({ ok: true, today, results: out, sender })
}
