// GET/POST /api/jerky/oauth/authorize — the sign-in page Efraim sees once when
// he connects his Claude. He types his own Jerky Munch email and password
// here; they go straight to Jerky's Supabase auth and are never stored, logged
// or shown to Claude. Only an owner login gets through (count-only users are
// refused, same as the invoice routes). FAILS CLOSED.
import { sign, verify, sha256b64u, ownerStillValid, ALLOWED_REDIRECTS, RESOURCE } from '../../../../lib/jerkyConnectorAuth'
import { JERKY_URL, JERKY_ANON_KEY } from '../../../../lib/supabaseJerky'
import { targetFor } from '../../../../lib/qboTargets'

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function page(res, status, { req, error, email, fatal }) {
  res.status(status)
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://claude.ai https://claude.com; frame-ancestors 'none'; base-uri 'none'")
  const body = fatal
    ? `<h1>Can't connect</h1><p class="lead">${esc(fatal)}</p><p class="fine">Close this page and try adding the connector again from Claude.</p>`
    : `<h1>Connect Claude to Jerky Munch</h1>
       <p class="lead">Sign in with your Jerky Munch login. After this, your Claude can look things up and make entries for you — and it reads every entry back to you before it saves.</p>
       ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
       <form method="post" action="/api/jerky/oauth/authorize" autocomplete="on">
         <input type="hidden" name="req" value="${esc(req)}">
         <label for="email">Email</label>
         <input id="email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" required value="${esc(email)}">
         <label for="password">Password</label>
         <input id="password" name="password" type="password" autocomplete="current-password" required>
         <button type="submit">Sign in and connect</button>
       </form>
       <p class="fine">Your password goes only to Jerky Munch. Claude never sees it.</p>`
  res.send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Connect Claude · Jerky Munch</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#F6F1E7;color:#2B2018;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{width:100%;max-width:400px;background:#fff;border:1px solid #E5DCCB;border-radius:14px;padding:28px 24px}
.brand{font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:12px;color:#8A3B1E;margin:0 0 14px}
h1{font-size:22px;line-height:1.25;margin:0 0 8px}.lead{margin:0 0 18px;color:#5B4A3C;font-size:15px}
label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px}
input[type=email],input[type=password]{width:100%;font-size:16px;padding:12px;border:1px solid #CFC3AE;border-radius:9px;background:#fff;color:inherit}
input:focus{outline:2px solid #8A3B1E;outline-offset:1px;border-color:#8A3B1E}
button{width:100%;margin-top:20px;padding:13px;font-size:16px;font-weight:600;color:#fff;background:#8A3B1E;border:0;border-radius:9px;cursor:pointer}
button:active{background:#6E2E17}.err{background:#FCEBE6;border:1px solid #E7B8A8;color:#8A2A12;padding:10px 12px;border-radius:9px;font-size:14px;margin:0 0 6px}
.fine{font-size:13px;color:#7A6A5B;margin:16px 0 0}
</style></head><body><main><p class="brand">Jerky Munch</p>${body}</main></body></html>`)
}

async function passwordSignIn(email, password) {
  const r = await fetch(`${JERKY_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: JERKY_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (r.status === 429) return { error: 'Too many tries. Wait a minute and try again.' }
  if (!r.ok) return { error: 'That email or password is not right.' }
  const j = await r.json().catch(() => null)
  if (!j || !j.user || !j.user.id || !j.user.email) return { error: 'That email or password is not right.' }
  return { user: j.user }
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const q = req.query
      const client = verify(String(q.client_id || ''), 'client')
      const ru = String(q.redirect_uri || '')
      if (!client || !ALLOWED_REDIRECTS.includes(ru) || !(client.r || []).includes(ru)) return page(res, 400, { fatal: 'This sign-in link is not valid.' })
      if (q.response_type !== 'code' || q.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43,128}$/.test(String(q.code_challenge || ''))) return page(res, 400, { fatal: 'This sign-in link is missing something it needs.' })
      if (q.resource && String(q.resource).replace(/\/+$/, '') !== RESOURCE) return page(res, 400, { fatal: 'This sign-in link is for a different service.' })
      const reqTok = sign({ t: 'authreq', cid: sha256b64u(String(q.client_id)), ru, cc: String(q.code_challenge), st: q.state == null ? null : String(q.state).slice(0, 2000) }, 15 * 60)
      return page(res, 200, { req: reqTok })
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).end() }

    const b = req.body && typeof req.body === 'object' ? req.body : {}
    const ar = verify(String(b.req || ''), 'authreq')
    if (!ar) return page(res, 400, { fatal: 'This sign-in page expired.' })
    const email = String(b.email || '').trim().slice(0, 200), password = String(b.password || '')
    if (!email || !password) return page(res, 400, { req: b.req, email, error: 'Enter your email and password.' })

    const si = await passwordSignIn(email, password)
    if (si.error) return page(res, 401, { req: b.req, email, error: si.error })
    const db = targetFor('jerky').db
    if (!(await ownerStillValid(db, si.user.id, si.user.email))) return page(res, 403, { req: b.req, email, error: 'This login can\'t connect Claude. Use the owner login.' })

    const code = sign({ t: 'code', sub: si.user.id, email: si.user.email, cid: ar.cid, ru: ar.ru, cc: ar.cc }, 120)
    const dest = new URL(ar.ru)
    dest.searchParams.set('code', code)
    if (ar.st != null) dest.searchParams.set('state', ar.st)
    res.setHeader('Cache-Control', 'no-store')
    return res.redirect(302, dest.toString())
  } catch (e) {
    console.error('[jerky-oauth] authorize', e && e.message)
    return page(res, 503, { fatal: 'Jerky Munch sign-in is not available right now.' })
  }
}
