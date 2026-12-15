// OAuth discovery for the Jerky Munch connector (served at /.well-known/* via
// rewrites in next.config.js). Public by design: it only says where to sign in.
import { BASE, RESOURCE } from '../../../../lib/jerkyConnectorAuth'

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 'public, max-age=300')
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Headers', '*'); return res.status(204).end() }
  if (req.query.doc === 'resource') {
    return res.status(200).json({ resource: RESOURCE, authorization_servers: [BASE], bearer_methods_supported: ['header'], resource_name: 'Jerky Munch' })
  }
  return res.status(200).json({
    issuer: BASE,
    authorization_endpoint: `${BASE}/api/jerky/oauth/authorize`,
    token_endpoint: `${BASE}/api/jerky/oauth/token`,
    registration_endpoint: `${BASE}/api/jerky/oauth/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['jerky'],
  })
}
