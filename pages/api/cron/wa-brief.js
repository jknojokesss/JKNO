// GET /api/cron/wa-brief — the 7 AM WhatsApp text (vercel.json, 12:00 UTC).
//
// For every active bookkeeper number (owner, not staff) it builds the brief in
// code from QuickBooks (lib/botBooks.js#brief — no model, so no made-up
// numbers) and sends it through Twilio. Mondays add last week's profit and top
// customers / items.
//
// WhatsApp only lets a business text first with an approved template. So:
//   * owner wrote to the bot in the last 24h  → the full brief as a normal text;
//   * otherwise, and WA_BRIEF_TEMPLATE_SID set → the template, {{1}} = one-line
//     summary; they reply "brief" for the full thing;
//   * otherwise → skipped, and the run says so. Nothing is ever sent twice a day
//     (wa_messages is checked for today's brief first).
// ?key=CRON_SECRET to run by hand; &dry=1 returns the texts without sending.
// Cron routes require CRON_SECRET (fails closed).
import { supabaseAdmin } from '../../../lib/supabaseAdmin'
import { connect, brief, allowedClients } from '../../../lib/botBooks'

export const config = { maxDuration: 300 }
const todayET = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const TAG = '☀️'

// Plain text messages have no bold, so *word* would show its asterisks.
export const plainText = (t) => String(t || '').replace(/(^|[\s(])\*(\S[^*\n]*?)\*(?=[\s.,!?:;)]|$)/gm, '$1$2')

async function twilioSend(to, fields, sms = false) {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN
  const from = sms ? (process.env.TWILIO_SMS_FROM || String(process.env.TWILIO_WA_FROM || '').replace(/^whatsapp:/, '')) : process.env.TWILIO_WA_FROM
  if (!sid || !token || !from) throw new Error('Twilio is not configured (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WA_FROM).')
  if (sms) {
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ From: from, To: to, ...fields }),
    })
    if (!r.ok) throw new Error(`Twilio ${r.status}: ${(await r.text()).slice(0, 200)}`)
    return
  }
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ From: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`, To: `whatsapp:${to}`, ...fields }),
  })
  if (!r.ok) throw new Error(`Twilio ${r.status}: ${(await r.text()).slice(0, 200)}`)
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.authorization || ''
  if (!secret || !(auth === `Bearer ${secret}` || req.query.key === secret)) return res.status(401).json({ error: 'unauthorized' })
  const dry = req.query.dry === '1'
  const today = todayET()
  const weekly = new Date(today + 'T12:00:00Z').getUTCDay() === 1

  const { data: numbers, error } = await supabaseAdmin.from('wa_authorized_numbers')
    .select('*').eq('handler', 'books').eq('active', true)
  if (error) return res.status(500).json({ error: error.message })

  const allowed = allowedClients()
  const out = []
  const cache = {}
  for (const n of numbers || []) {
    const row = { phone: n.phone_e164.slice(-4), client: n.books_client }
    try {
      if (n.books_role === 'staff' || !allowed.includes(n.books_client)) { out.push({ ...row, skipped: 'not an owner number for an enabled client' }); continue }
      const dayStart = new Date(today + 'T00:00:00-05:00').toISOString()
      const { data: sentToday } = await supabaseAdmin.from('wa_messages').select('id').eq('phone_e164', n.phone_e164).eq('direction', 'out').gte('created_at', dayStart).like('body', `${TAG}%`).limit(1)
      if (sentToday && sentToday.length && !dry) { out.push({ ...row, skipped: 'already sent today' }); continue }
      cache[n.books_client] = cache[n.books_client] || await brief(await connect(n.books_client), { today, weekly })
      const b = cache[n.books_client]
      const text = `${TAG} ${b.text}`
      const since = new Date(Date.now() - 23.5 * 3600 * 1000).toISOString()
      const { data: recentIn } = await supabaseAdmin.from('wa_messages').select('id').eq('phone_e164', n.phone_e164).eq('direction', 'in').gte('created_at', since).limit(1)
      const open = !!(recentIn && recentIn.length)
      const tpl = process.env.WA_BRIEF_TEMPLATE_SID
      // A number that texts by plain SMS has no 24-hour window and no template.
      if (n.channel === 'sms') {
        if (dry) { out.push({ ...row, how: 'sms', text: plainText(text) }); continue }
        await twilioSend(n.phone_e164, { Body: plainText(text).slice(0, 1500) }, true)
        await supabaseAdmin.from('wa_messages').insert({ direction: 'out', phone_e164: n.phone_e164, client_id: n.client_id, authorized: true, body: text })
        out.push({ ...row, sent: 'sms' }); continue
      }
      if (dry) { out.push({ ...row, how: open ? 'text' : tpl ? 'template' : 'skip', text }); continue }
      if (open) await twilioSend(n.phone_e164, { Body: text.slice(0, 1500) })
      else if (tpl) await twilioSend(n.phone_e164, { ContentSid: tpl, ContentVariables: JSON.stringify({ 1: b.summaryLine }) })
      else { out.push({ ...row, skipped: 'no chat in 24h and no template set' }); continue }
      await supabaseAdmin.from('wa_messages').insert({ direction: 'out', phone_e164: n.phone_e164, client_id: n.client_id, authorized: true, body: open ? text : `${TAG} ${b.summaryLine}` })
      out.push({ ...row, sent: open ? 'text' : 'template' })
    } catch (e) {
      out.push({ ...row, error: String(e.message || e).slice(0, 300) })
    }
  }
  return res.status(200).json({ ok: true, today, weekly, results: out })
}
