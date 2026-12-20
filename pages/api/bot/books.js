// POST /api/bot/books — the WhatsApp bookkeeper's door into QuickBooks.
//
// Caller: the Supabase edge function `whatsapp-webhook` (same Supabase
// project as this site). Auth: `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`
// — a key that function already holds and that already outranks anything this
// route can do. Compared in constant time. No key configured = closed.
//
// Body: { client: '<qbo slug>', action, ...args }
//   context                         company, accounts, vendors, customers, items
//   query      { sql }              SELECT … FROM <Entity> (allowlisted)
//   report     { name, params }     allowlisted QBO report
//   create     { entity, body, requestId }
//   send_invoice { id, email? }
//   attach     { entity, id, fileName, contentType, base64, note? }
//   undo       { entity, id }       only records the bot itself created
//   brief      { today, weekly? }   the morning text, computed in code
//   pdf        { entity, id }       Invoice / Estimate / SalesReceipt PDF as base64
//
// The "read it back and wait for yes" step lives in the bot. This route trusts
// that a create/undo it receives has already been confirmed by the owner.

import { timingSafeEqual } from 'crypto'
import { connect, context, query, report, create, sendInvoice, attach, undo, brief, invoicePdf, BotBooksError } from '../../../lib/botBooks'

export const config = { api: { bodyParser: { sizeLimit: '30mb' } } }

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!key || !sameSecret(bearer, key)) return res.status(401).json({ error: 'unauthorized' })

  const { client, action } = req.body || {}
  const a = req.body || {}
  try {
    const conn = await connect(String(client || ''))
    let out
    switch (action) {
      case 'context': out = await context(conn, client); break
      case 'query': out = await query(conn, a.sql); break
      case 'report': out = await report(conn, a.name, a.params); break
      case 'create': out = await create(conn, a.entity, a.body, a.requestId); break
      case 'send_invoice': out = await sendInvoice(conn, a.id, a.email); break
      case 'attach': out = await attach(conn, a); break
      case 'undo': out = await undo(conn, a.entity, a.id); break
      case 'brief': out = await brief(conn, { today: a.today, weekly: !!a.weekly }); break
      case 'pdf': out = await invoicePdf(conn, a.entity, a.id); break
      default: throw new BotBooksError(`Unknown action "${action}".`)
    }
    return res.status(200).json({ ok: true, ...out })
  } catch (e) {
    const status = e instanceof BotBooksError ? e.status : (e.needsReconnect ? 409 : (e.status && e.status < 500 ? 422 : 502))
    return res.status(status).json({ ok: false, error: String(e.message || e) })
  }
}
