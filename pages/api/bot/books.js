// POST /api/bot/books — the WhatsApp bookkeeper's door into QuickBooks.
//
// Caller: the Supabase edge function `whatsapp-webhook` (same Supabase
// project as this site). Auth: `Authorization: Bearer <a service-role key of
// this Supabase project>` — a key that function already holds and that already
// outranks anything this route can do. No key configured = closed.
//
// The first version compared the bearer to this site's own copy of the key and
// turned the bot away on its very first message: a project has more than one
// valid service-role key (the legacy JWT and the newer sb_secret_ form), and
// the edge runtime held a different one than Vercel. So a bearer that isn't
// our copy is proven by use instead: it must be able to read `qbo_connections`,
// a table with RLS on and no policies, which only a service-role key can. An
// anon key gets an empty list and is refused. Any error = refused.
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

import { timingSafeEqual, createHash } from 'crypto'
import { connect, context, query, report, create, sendInvoice, attach, undo, brief, invoicePdf, BotBooksError } from '../../../lib/botBooks'

export const config = { api: { bodyParser: { sizeLimit: '30mb' } } }

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y)
}

// Bearers already proven, by hash, so a chat doesn't pay the check every message.
const proven = new Map()
const PROVEN_MS = 10 * 60 * 1000

export async function isServiceKey(bearer, { key = process.env.SUPABASE_SERVICE_ROLE_KEY, url = process.env.NEXT_PUBLIC_SUPABASE_URL, fetchImpl = fetch, now = Date.now() } = {}) {
  if (!key || !bearer || bearer.length < 30) return false
  if (sameSecret(bearer, key)) return true
  if (!url) return false
  const h = createHash('sha256').update(bearer).digest('hex')
  if ((proven.get(h) || 0) > now) return true
  try {
    const r = await fetchImpl(`${url.replace(/\/$/, '')}/rest/v1/qbo_connections?select=client_slug&limit=1`, {
      headers: { apikey: bearer, Authorization: `Bearer ${bearer}` },
    })
    if (!r.ok) return false
    const rows = await r.json()
    if (!Array.isArray(rows) || rows.length < 1 || typeof rows[0]?.client_slug !== 'string') return false
    proven.set(h, now + PROVEN_MS)
    return true
  } catch {
    return false
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!(await isServiceKey(bearer))) return res.status(401).json({ error: 'unauthorized' })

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
