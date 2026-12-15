// POST /api/jerky/oauth/register — Dynamic Client Registration (RFC 7591).
// Stateless: the client_id is a signed note of the redirect URIs it asked for.
// Only Claude's own callback URLs are accepted, so an auth code can never be
// sent anywhere else no matter who registers.
import { sign, ALLOWED_REDIRECTS } from '../../../../lib/jerkyConnectorAuth'

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Headers', '*'); return res.status(204).end() }
  if (req.method !== 'POST') return res.status(405).json({ error: 'invalid_request' })
  const b = req.body && typeof req.body === 'object' ? req.body : {}
  const uris = Array.isArray(b.redirect_uris) ? b.redirect_uris.map(String) : []
  if (!uris.length || uris.length > 5 || !uris.every((u) => ALLOWED_REDIRECTS.includes(u))) {
    return res.status(400).json({ error: 'invalid_redirect_uri', error_description: 'This connector only works with Claude.' })
  }
  let client_id
  try { client_id = sign({ t: 'client', r: uris }) } catch (e) { return res.status(503).json({ error: 'temporarily_unavailable' }) }
  return res.status(201).json({
    client_id, client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: typeof b.client_name === 'string' ? b.client_name.slice(0, 80) : 'Claude',
    redirect_uris: uris, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none',
  })
}
