// POST /api/jerky/oauth/token — swaps a sign-in code (or a refresh token) for
// the access token Claude sends to /api/jerky/mcp. Public client + PKCE.
// A code works once: its id is recorded in connector_prefs and a second use is
// refused. FAILS CLOSED (no table, no secret → no token).
import { sign, verify, sha256b64u, ownerStillValid, RESOURCE } from '../../../../lib/jerkyConnectorAuth'
import { targetFor } from '../../../../lib/qboTargets'

const ACCESS_TTL = 60 * 60            // 1 hour
const REFRESH_TTL = 60 * 24 * 60 * 60 // 60 days; every refresh re-checks the login still exists
const bad = (res, error, description, status = 400) => res.status(status).json({ error, error_description: description })

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Pragma', 'no-cache')
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Headers', '*'); return res.status(204).end() }
  if (req.method !== 'POST') return bad(res, 'invalid_request', 'POST only', 405)
  const b = req.body && typeof req.body === 'object' ? req.body : {}
  try {
    const db = targetFor('jerky').db
    let sub, email, cid

    if (b.grant_type === 'authorization_code') {
      const code = verify(String(b.code || ''), 'code')
      if (!code) return bad(res, 'invalid_grant', 'Code is invalid or expired.')
      if (!b.client_id || sha256b64u(String(b.client_id)) !== code.cid || !verify(String(b.client_id), 'client')) return bad(res, 'invalid_client', 'Unknown client.', 401)
      if (String(b.redirect_uri || '') !== code.ru) return bad(res, 'invalid_grant', 'redirect_uri does not match.')
      if (!b.code_verifier || sha256b64u(String(b.code_verifier)) !== code.cc) return bad(res, 'invalid_grant', 'PKCE check failed.')
      // single use: the primary key makes a replay fail
      const { error: usedErr } = await db.from('connector_prefs').insert({ key: `code:${code.jti}`, value: String(code.exp) })
      if (usedErr) return bad(res, 'invalid_grant', 'Code was already used.')
      db.from('connector_prefs').delete().like('key', 'code:%').lt('updated_at', new Date(Date.now() - 86400000).toISOString()).then(() => {}, () => {})
      ;({ sub, email, cid } = code)
    } else if (b.grant_type === 'refresh_token') {
      const rt = verify(String(b.refresh_token || ''), 'refresh')
      if (!rt) return bad(res, 'invalid_grant', 'Sign in again.')
      if (b.client_id && sha256b64u(String(b.client_id)) !== rt.cid) return bad(res, 'invalid_client', 'Unknown client.', 401)
      ;({ sub, email, cid } = rt)
    } else return bad(res, 'unsupported_grant_type', 'Use authorization_code or refresh_token.')

    if (!(await ownerStillValid(db, sub, email))) return bad(res, 'invalid_grant', 'This login can no longer use the connector.')
    return res.status(200).json({
      access_token: sign({ t: 'access', sub, email, aud: RESOURCE }, ACCESS_TTL), token_type: 'Bearer', expires_in: ACCESS_TTL,
      refresh_token: sign({ t: 'refresh', sub, email, cid }, REFRESH_TTL), scope: 'jerky',
    })
  } catch (e) {
    console.error('[jerky-oauth] token', e && e.message)
    return bad(res, 'server_error', 'Sign-in is not available right now.', 503)
  }
}
