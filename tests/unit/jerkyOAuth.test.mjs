// Sign-in for the connector, end to end through the real route handlers, with
// Jerky's Supabase replaced by a stub at the network edge.
import assert from 'assert'
import { createHash, randomBytes } from 'crypto'

const HOST = 'https://jjcnzpicenrbxqrjqsnn.supabase.co'
const world = { users: { 'aaaaaaaa-0000-4000-8000-000000000001': 'efraim@example.com', 'aaaaaaaa-0000-4000-8000-000000000002': 'worker@example.com' }, passwords: { 'efraim@example.com': 'right', 'worker@example.com': 'right' }, roles: { 'worker@example.com': 'counter' }, prefs: new Set(), seen: [] }
const J = (status, body) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url)
  const method = (init.method || (typeof input !== 'string' && input.method) || 'GET').toUpperCase()
  const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined))
  assert.equal(url.origin, HOST, 'sign-in talks only to Jerky\'s own Supabase: ' + url.origin)
  world.seen.push(`${method} ${url.pathname}`)
  const body = init.body ? JSON.parse(init.body) : null
  if (url.pathname === '/auth/v1/token' && method === 'POST') {
    const ok = world.passwords[body.email] && world.passwords[body.email] === body.password
    const id = Object.keys(world.users).find((k) => world.users[k] === body.email)
    return ok ? J(200, { access_token: 'x', user: { id, email: body.email } }) : J(400, { error: 'invalid_grant' })
  }
  if (url.pathname.startsWith('/auth/v1/admin/users/')) { const id = url.pathname.split('/').pop(); return world.users[id] ? J(200, { id, email: world.users[id] }) : J(404, { msg: 'User not found' }) }
  if (url.pathname === '/rest/v1/user_roles') {
    const email = decodeURIComponent((url.searchParams.get('email') || '').replace(/^ilike\./, '')), role = world.roles[email]
    if ((headers.get('accept') || '').includes('vnd.pgrst.object')) return role ? J(200, { role }) : J(406, { code: 'PGRST116', details: '0 rows', message: 'no rows' })
    return J(200, role ? [{ role }] : [])
  }
  if (url.pathname === '/rest/v1/connector_prefs' && method === 'POST') { if (world.prefs.has(body.key)) return J(409, { code: '23505', message: 'duplicate key value' }); world.prefs.add(body.key); return J(201, null) }
  if (url.pathname === '/rest/v1/connector_prefs' && method === 'DELETE') return J(204, null)
  return J(500, { message: 'unexpected call in test: ' + method + ' ' + url.pathname })
}

const { default: metadata } = await import('../../pages/api/jerky/oauth/metadata.js')
const { default: register } = await import('../../pages/api/jerky/oauth/register.js')
const { default: authorize } = await import('../../pages/api/jerky/oauth/authorize.js')
const { default: token } = await import('../../pages/api/jerky/oauth/token.js')
const { default: mcp } = await import('../../pages/api/jerky/mcp.js')

async function call(handler, { method = 'GET', query = {}, body, headers = {} } = {}) {
  const out = { status: 200, headers: {}, body: undefined }
  const res = {
    status(c) { out.status = c; return res }, setHeader(k, v) { out.headers[k.toLowerCase()] = v; return res },
    json(b) { out.body = b; return res }, send(b) { out.body = b; return res }, end() { return res },
    redirect(c, u) { out.status = c; out.headers.location = u; return res },
  }
  await handler({ method, query, body, headers }, res)
  return out
}
const CB = 'https://claude.ai/api/mcp/auth_callback'
const rpc = (m, p) => ({ jsonrpc: '2.0', id: 1, method: m, params: p })

// discovery
let r = await call(metadata, { query: { doc: 'resource' } }); assert.equal(r.body.resource, 'https://www.jknojokes.com/api/jerky/mcp'); assert.deepEqual(r.body.authorization_servers, ['https://www.jknojokes.com'])
r = await call(metadata, { query: { doc: 'server' } }); assert.equal(r.body.issuer, 'https://www.jknojokes.com'); assert.ok(r.body.token_endpoint.startsWith('https://www.jknojokes.com/'), 'no address we hand out goes through the apex redirect'); assert.deepEqual(r.body.code_challenge_methods_supported, ['S256']); assert.ok(r.body.registration_endpoint)

// nobody gets in without signing in
r = await call(mcp, { method: 'POST', body: rpc('tools/list') }); assert.equal(r.status, 401); assert.ok(/resource_metadata="https:\/\/www\.jknojokes\.com\/\.well-known\/oauth-protected-resource"/.test(r.headers['www-authenticate']))
process.env.JERKY_MCP_KEY = 'static-key-0123456789abcdef0123456789abcdef'
r = await call(mcp, { method: 'POST', query: { key: process.env.JERKY_MCP_KEY }, body: rpc('tools/list') }); assert.equal(r.status, 401, 'a key in the URL is never accepted')
r = await call(mcp, { method: 'GET' }); assert.equal(r.status, 405)

// registration: only Claude's callback
assert.equal((await call(register, { method: 'POST', body: { redirect_uris: ['https://evil.example/cb'] } })).status, 400)
assert.equal((await call(register, { method: 'POST', body: { redirect_uris: [CB, 'https://evil.example/cb'] } })).status, 400)
assert.equal((await call(register, { method: 'POST', body: {} })).status, 400)
r = await call(register, { method: 'POST', body: { client_name: 'Claude', redirect_uris: [CB] } }); assert.equal(r.status, 201)
const client_id = r.body.client_id; assert.equal(r.body.token_endpoint_auth_method, 'none')

// the sign-in page
const verifier = randomBytes(32).toString('base64url'), challenge = createHash('sha256').update(verifier).digest('base64url')
const q = { response_type: 'code', client_id, redirect_uri: CB, code_challenge: challenge, code_challenge_method: 'S256', state: 'st 123&x=1', resource: 'https://www.jknojokes.com/api/jerky/mcp' }
assert.equal((await call(authorize, { query: { ...q, client_id: 'forged.sig' } })).status, 400)
assert.equal((await call(authorize, { query: { ...q, redirect_uri: 'https://evil.example/cb' } })).status, 400, 'never redirects a code anywhere but Claude')
assert.equal((await call(authorize, { query: { ...q, code_challenge_method: 'plain' } })).status, 400)
assert.equal((await call(authorize, { query: { ...q, resource: 'https://other.example/mcp' } })).status, 400)
assert.equal((await call(authorize, { query: { ...q, resource: 'https://jknojokes.com/api/jerky/mcp/' } })).status, 200, 'typed without www is still this connector')
r = await call(authorize, { query: q }); assert.equal(r.status, 200); assert.ok(/type="password"/.test(r.body)); assert.equal(r.headers['x-frame-options'], 'DENY')
const reqTok = r.body.match(/name="req" value="([^"]+)"/)[1]

r = await call(authorize, { method: 'POST', body: { req: reqTok, email: 'efraim@example.com', password: 'wrong' } }); assert.equal(r.status, 401); assert.ok(!r.headers.location); assert.ok(/not right/.test(r.body)); assert.ok(!r.body.includes('wrong'), 'the password is never echoed back')
r = await call(authorize, { method: 'POST', body: { req: reqTok, email: 'worker@example.com', password: 'right' } }); assert.equal(r.status, 403, 'count-only staff cannot connect'); assert.ok(!r.headers.location)
r = await call(authorize, { method: 'POST', body: { req: 'bogus', email: 'efraim@example.com', password: 'right' } }); assert.equal(r.status, 400)
r = await call(authorize, { method: 'POST', body: { req: reqTok, email: '<script>', password: 'x' } }); assert.ok(!r.body.includes('<script>'), 'input is escaped')
r = await call(authorize, { method: 'POST', body: { req: reqTok, email: 'efraim@example.com', password: 'right' } }); assert.equal(r.status, 302)
const loc = new URL(r.headers.location); assert.equal(loc.origin + loc.pathname, CB); assert.equal(loc.searchParams.get('state'), 'st 123&x=1')
const code = loc.searchParams.get('code')

// code → tokens (PKCE, single use)
const tk = (b) => call(token, { method: 'POST', body: b })
assert.equal((await tk({ grant_type: 'authorization_code', code, client_id, redirect_uri: CB, code_verifier: 'not-the-verifier' })).body.error, 'invalid_grant')
assert.equal((await tk({ grant_type: 'authorization_code', code, client_id: 'other', redirect_uri: CB, code_verifier: verifier })).status, 401)
assert.equal((await tk({ grant_type: 'authorization_code', code, client_id, redirect_uri: 'https://claude.com/api/mcp/auth_callback', code_verifier: verifier })).body.error, 'invalid_grant')
r = await tk({ grant_type: 'authorization_code', code, client_id, redirect_uri: CB, code_verifier: verifier }); assert.equal(r.status, 200, JSON.stringify(r.body))
const { access_token, refresh_token } = r.body; assert.equal(r.body.token_type, 'Bearer'); assert.equal(r.headers['cache-control'], 'no-store')
assert.equal((await tk({ grant_type: 'authorization_code', code, client_id, redirect_uri: CB, code_verifier: verifier })).body.error, 'invalid_grant', 'a code works once')
assert.equal((await tk({ grant_type: 'password', username: 'a', password: 'b' })).body.error, 'unsupported_grant_type')

// the connector with a real sign-in
const auth = (t) => ({ authorization: 'Bearer ' + t })
r = await call(mcp, { method: 'POST', headers: auth(access_token), body: rpc('initialize', { protocolVersion: '2025-06-18' }) }); assert.equal(r.status, 200); assert.equal(r.body.result.protocolVersion, '2025-06-18'); assert.ok(r.body.result.instructions.length > 200)
r = await call(mcp, { method: 'POST', headers: auth(access_token), body: rpc('tools/list') })
const tools = r.body.result.tools; assert.equal(tools.length, 28); assert.equal(new Set(tools.map((t) => t.name)).size, 28)
for (const t of tools) { assert.ok(t.description.length > 20 && t.inputSchema.type === 'object', t.name); for (const req of t.inputSchema.required) assert.ok(req in t.inputSchema.properties, t.name + ' requires unknown ' + req) }
assert.ok(!tools.some((t) => /void|invoice.*(delete|remove)|(delete|remove).*invoice|unpay|unmark/.test(t.name)), 'nothing deletes from QuickBooks')
for (const t of tools.filter((x) => /TWO STEPS/.test(x.description))) assert.ok('confirm_token' in t.inputSchema.properties, t.name)
assert.equal((await call(mcp, { method: 'POST', headers: auth(access_token), body: rpc('tools/call', { name: 'drop_tables' }) })).body.error.code, -32602)
assert.equal((await call(mcp, { method: 'POST', headers: auth(access_token), body: { jsonrpc: '2.0', method: 'notifications/initialized' } })).status, 202)
// a tool whose database call fails answers with a plain failure, no internals
r = await call(mcp, { method: 'POST', headers: auth(access_token), body: rpc('tools/call', { name: 'list_stores', arguments: {} }) })
assert.equal(r.body.result.isError, true); assert.ok(/Nothing was saved/.test(r.body.result.content[0].text)); assert.ok(!/unexpected call|supabase|rest\/v1/i.test(r.body.result.content[0].text))

// wrong kinds of token
assert.equal((await call(mcp, { method: 'POST', headers: auth(refresh_token), body: rpc('tools/list') })).status, 401, 'a refresh token is not an access token')
assert.equal((await call(mcp, { method: 'POST', headers: auth(code), body: rpc('tools/list') })).status, 401)
assert.equal((await call(mcp, { method: 'POST', headers: auth(access_token.slice(0, -2) + 'xx'), body: rpc('tools/list') })).status, 401)
const [pl] = access_token.split('.'); const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(pl, 'base64url')), email: 'attacker@example.com' })).toString('base64url') + '.' + access_token.split('.')[1]
assert.equal((await call(mcp, { method: 'POST', headers: auth(forged), body: rpc('tools/list') })).status, 401)

// refresh, then lose access the moment the login is removed or demoted
r = await tk({ grant_type: 'refresh_token', refresh_token, client_id }); assert.equal(r.status, 200); const access2 = r.body.access_token
assert.equal((await call(mcp, { method: 'POST', headers: auth(access2), body: rpc('ping') })).status, 200)
world.roles['efraim@example.com'] = 'counter'
assert.equal((await call(mcp, { method: 'POST', headers: auth(access2), body: rpc('ping') })).status, 401, 'demoted login is cut off immediately')
assert.equal((await tk({ grant_type: 'refresh_token', refresh_token, client_id })).body.error, 'invalid_grant')
delete world.roles['efraim@example.com']; delete world.users['aaaaaaaa-0000-4000-8000-000000000001']
assert.equal((await call(mcp, { method: 'POST', headers: auth(access2), body: rpc('ping') })).status, 401, 'deleted login is cut off immediately')
world.users['aaaaaaaa-0000-4000-8000-000000000001'] = 'efraim@example.com'

// static key: header only, and only while configured
assert.equal((await call(mcp, { method: 'POST', headers: auth(process.env.JERKY_MCP_KEY), body: rpc('ping') })).status, 200)
delete process.env.JERKY_MCP_KEY
assert.equal((await call(mcp, { method: 'POST', headers: auth('static-key-0123456789abcdef0123456789abcdef'), body: rpc('ping') })).status, 401)

// no secret configured → everything closed
const keep = process.env.JERKY_CONNECTOR_SECRET; delete process.env.JERKY_CONNECTOR_SECRET
assert.equal((await call(register, { method: 'POST', body: { redirect_uris: [CB] } })).status, 503)
assert.ok([401, 503].includes((await call(mcp, { method: 'POST', headers: auth(access2), body: rpc('ping') })).status))
assert.ok((await call(authorize, { query: q })).status >= 400)
assert.ok((await tk({ grant_type: 'refresh_token', refresh_token, client_id })).status >= 400)
process.env.JERKY_CONNECTOR_SECRET = 'a-different-secret-0123456789abcdef0123456789'
assert.equal((await call(mcp, { method: 'POST', headers: auth(access2), body: rpc('ping') })).status, 401, 'rotating the secret signs everyone out')
process.env.JERKY_CONNECTOR_SECRET = keep
assert.ok(!world.seen.some((s) => /password/.test(s)))
console.log('sign-in: discovery, registration, login page, PKCE, single-use code, refresh, revocation, fail-closed ok')
