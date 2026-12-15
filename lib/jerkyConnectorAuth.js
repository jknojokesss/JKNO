// ── Jerky Munch connector: who is calling, and signed tokens ──────────────
// SERVER-SIDE ONLY. FAILS CLOSED.
//
// Efraim's Claude reaches /api/jerky/mcp. This module answers "is this caller
// the Jerky owner?" and signs every short-lived token the connector uses
// (OAuth client ids, auth codes, access/refresh tokens, and the read-back
// confirmations in lib/jerkyConfirm.js).
//
// What went wrong before it looked like this: the first version of the
// connector took a secret key in the URL (?key=...). A URL ends up in chat
// history, screenshots and logs, and whoever holds it is the owner. That was
// acceptable for read-only check lists and is NOT acceptable now that the
// connector records payments and creates invoices. So:
//   * sign-in is OAuth with his own Jerky Munch login (pages/api/jerky/oauth/*);
//   * a key in the URL is never accepted again — don't bring ?key= back;
//   * a static key is honored only as an Authorization header and only while
//     JERKY_MCP_KEY is set (a fallback for clients that can't do OAuth —
//     unset the env var to turn it off);
//   * every request re-checks that the account still exists and is not a
//     count-only user, so removing his login in Supabase cuts access at once.
//
// Everything is stateless (HMAC-signed, no token table) so it survives a
// handover: whoever runs the app needs one secret, JERKY_CONNECTOR_SECRET.
// Rotating that secret signs everyone out.
import { createHmac, createHash, timingSafeEqual, randomBytes } from 'crypto'
import { targetFor } from './qboTargets'

// The site's real address is www: jknojokes.com answers with a redirect, and a
// sign-in client that follows a redirect on a POST is not something to count
// on (found on the first live check). Every address we hand out is www.
export const BASE = (process.env.JERKY_CONNECTOR_BASE || 'https://www.jknojokes.com').replace(/\/+$/, '')
export const RESOURCE = `${BASE}/api/jerky/mcp`
// The same connector named without/with www is still this connector.
export const sameResource = (u) => {
  const strip = (x) => String(x || '').replace(/\/+$/, '').replace(/^(https?:\/\/)www\./i, '$1').toLowerCase()
  return strip(u) === strip(RESOURCE)
}
// Claude's hosted callback (claude.com is the announced successor). Nothing else
// may receive an auth code.
export const ALLOWED_REDIRECTS = ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback']

const b64u = (buf) => Buffer.from(buf).toString('base64url')
function secret() {
  const s = process.env.JERKY_CONNECTOR_SECRET
  if (!s || s.length < 32) throw new Error('Jerky connector is not configured.')
  return s
}
const mac = (data) => createHmac('sha256', secret()).update(data).digest('base64url')
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y) }

// sign({t:'access', ...}, ttlSeconds) → "payload.sig"; verify(token, 't') → payload | null
export function sign(payload, ttlSec) {
  const body = { ...payload, iat: Math.floor(Date.now() / 1000), jti: b64u(randomBytes(6)) }
  if (ttlSec) body.exp = body.iat + ttlSec
  const p = b64u(JSON.stringify(body))
  return `${p}.${mac(p)}`
}
export function verify(token, type) {
  try {
    const [p, sig] = String(token || '').split('.')
    if (!p || !sig || !safeEq(sig, mac(p))) return null
    const body = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'))
    if (body.t !== type) return null
    if (body.exp && body.exp < Math.floor(Date.now() / 1000)) return null
    return body
  } catch (e) { return null }
}
export const sha256b64u = (s) => createHash('sha256').update(s).digest('base64url')
export const hmacHex = (s) => createHmac('sha256', secret()).update(s).digest('hex')

// Is this Jerky account allowed to act as the owner right now?
export async function ownerStillValid(db, userId, email) {
  const { data, error } = await db.auth.admin.getUserById(userId)
  if (error || !data || !data.user || !data.user.email) return false
  if (String(data.user.email).toLowerCase() !== String(email).toLowerCase()) return false
  if (data.user.banned_until && new Date(data.user.banned_until) > new Date()) return false
  const { data: roleRow, error: rErr } = await db.from('user_roles').select('role').ilike('email', email).maybeSingle()
  if (rErr) return false
  if (roleRow && roleRow.role === 'counter') return false
  return true
}

// → { ok, db, email, via } | { ok:false, status, reason }
export async function requireConnectorCaller(req) {
  const auth = req.headers.authorization || ''
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  if (!bearer) return { ok: false, status: 401, reason: 'Sign in required.' }

  let db
  try { db = targetFor('jerky').db } catch (e) { return { ok: false, status: 503, reason: 'Jerky project is not configured on the server.' } }

  // 1. OAuth access token (the normal path)
  let tok = null
  try { tok = verify(bearer, 'access') } catch (e) { return { ok: false, status: 503, reason: 'Connector is not configured.' } }
  if (tok) {
    if (tok.aud !== RESOURCE) return { ok: false, status: 401, reason: 'Token is for a different service.' }
    if (!(await ownerStillValid(db, tok.sub, tok.email))) return { ok: false, status: 401, reason: 'This login can no longer use the connector.' }
    return { ok: true, db, email: tok.email, via: 'oauth' }
  }

  // 2. Static key, header only, only while the env var exists.
  const key = process.env.JERKY_MCP_KEY
  if (key && key.length >= 32 && safeEq(bearer, key)) return { ok: true, db, email: 'static-key', via: 'key' }

  return { ok: false, status: 401, reason: 'Sign in again.' }
}
