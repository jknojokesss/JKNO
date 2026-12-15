// Emailing an invoice from chat goes through QuickBooks' own send endpoint, and
// only counts as sent when QuickBooks says so. Real route code; network stubbed.
import assert from 'assert'
process.env.QBO_CLIENT_ID = 'cid'; process.env.QBO_CLIENT_SECRET = 'cs'; process.env.QBO_ENV = 'production'
const seen = [], patched = []
let emailStatus = 'EmailSent', smtpTouched = false
const J = (status, body) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url), method = (init.method || 'GET').toUpperCase()
  const obj = (new Headers(init.headers || {}).get('accept') || '').includes('vnd.pgrst.object')
  seen.push(`${method} ${url.host}${url.pathname}${url.search}`)
  if (url.host === 'example.supabase.co' && url.pathname === '/rest/v1/qbo_connections') { const c = { client_slug: 'jerky', realm_id: 'R1', access_token: 'AT', access_expires_at: new Date(Date.now() + 3600e3).toISOString(), refresh_token: 'RT', status: 'connected' }; return J(200, obj ? c : [c]) }
  if (url.host.startsWith('jjcnzpicenrbxqrjqsnn') && url.pathname === '/rest/v1/store_invoices') {
    if (method === 'PATCH') { patched.push(JSON.parse(init.body)); return J(204, null) }
    const r = { qb_invoice_id: 'Q1', qb_doc_number: '1041', amount: 1650, due_date: '2026-12-31', inv_date: '2026-12-01' }; return J(200, obj ? r : [r])
  }
  if (url.host === 'quickbooks.api.intuit.com' && url.pathname === '/v3/company/R1/invoice/Q1' && method === 'GET') return J(200, { Invoice: { Id: 'Q1', DocNumber: '1041', TotalAmt: 1650, BillEmail: { Address: 'ap@kosherwest.example' }, CustomerRef: { value: '7', name: 'Kosher West' } } })
  if (url.host === 'quickbooks.api.intuit.com' && url.pathname === '/v3/company/R1/invoice/Q1/send' && method === 'POST') return J(200, { Invoice: { Id: 'Q1', EmailStatus: emailStatus } })
  if (/smtp|gmail/.test(url.host)) smtpTouched = true
  return J(500, { message: 'unexpected call in test: ' + method + ' ' + url.href })
}
const { sendInvoiceCore } = await import('../../lib/jerkyInvoiceOps.js')
const { targetFor } = await import('../../lib/qboTargets.js')
const db = targetFor('jerky').db
const sends = () => seen.filter((s) => s.includes('/invoice/Q1/send'))

// preview: finds the recipient, sends nothing
let r = await sendInvoiceCore(db, { id: 'row1' }, { dryRun: true, via: 'quickbooks' }); assert.equal(r.status, 200); assert.equal(r.body.to, 'ap@kosherwest.example'); assert.equal(sends().length, 0)
// send: QuickBooks' endpoint, address on file, recorded as sent in the app
r = await sendInvoiceCore(db, { id: 'row1' }, { via: 'quickbooks' }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.via, 'quickbooks')
assert.equal(sends().length, 1); assert.ok(sends()[0].includes('sendTo=ap%40kosherwest.example')); assert.equal(patched.length, 1); assert.ok(patched[0].sent_at)
assert.ok(!seen.some((s) => s.includes('/pdf')), 'no PDF fetched: QuickBooks builds its own email'); assert.equal(smtpTouched, false)
// override address is what QuickBooks is asked to send to
r = await sendInvoiceCore(db, { id: 'row1', email: 'owner@store.example' }, { via: 'quickbooks' }); assert.equal(r.body.to, 'owner@store.example'); assert.ok(sends()[1].includes('sendTo=owner%40store.example'))
// QuickBooks answers without confirming → reported as NOT sent, and not recorded as sent
emailStatus = 'NotSet'
r = await sendInvoiceCore(db, { id: 'row1' }, { via: 'quickbooks' }); assert.equal(r.status, 500); assert.ok(/did not confirm/.test(r.body.error)); assert.equal(patched.length, 2, 'no sent_at written on a failed send')
console.log('invoice email: through QuickBooks, override honoured, only "EmailSent" counts')
