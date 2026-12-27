// Texting rules end to end, with a pretend Twilio and database: nothing is sent.
// Bundles the real edge functions with esbuild. `node tests/unit/waTexting.mjs`
// WA_ROUTER=path/to/index.ts also runs the live router's SMS rules (the router
// isn't kept in this repo because it carries other clients' handlers).
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { mkdirSync, rmSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import esbuild from 'esbuild'
import { makeDb } from './waDb.mjs'

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://db.example'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service'
process.env.CRON_SECRET = 'cron'
const env = { SUPABASE_URL: 'https://db.example', SUPABASE_SERVICE_ROLE_KEY: 'service', TWILIO_AUTH_TOKEN: 'tok' }
let served
globalThis.Deno = { env: { get: (k) => env[k] }, serve: (f) => { served = f } }
globalThis.__createClient = () => ({ from: (t) => globalThis.__db.from(t) })
const out = resolve('node_modules/.cache/wa-tests'); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
let k = 0
async function load(entry, stubs = {}) {
  const outfile = `${out}/m${++k}.mjs`
  await esbuild.build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error', plugins: [{ name: 'fakes', setup(b) {
    const fake = (filter, contents) => { b.onResolve({ filter }, () => ({ path: String(filter), namespace: 'fake' })); b.onLoad({ filter: /.*/, namespace: 'fake' }, (a) => ({ contents: map[a.path] })); map[String(filter)] = contents }
    const map = {}
    fake(/^jsr:/, ''); fake(/supabase-js(@2)?$/, 'export const createClient = (...a) => globalThis.__createClient(...a)')
    for (const [re, code] of Object.entries(stubs)) fake(new RegExp(re), code)
  } }] })
  return import(pathToFileURL(outfile))
}
const JK = '+15550000001', SMS = '+15550000002', OUT = '+15550000003'
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
let sent = []
const twilioFake = async (url, init) => {
  const f = init?.body ? Object.fromEntries(new URLSearchParams(init.body.toString())) : null
  if (f) sent.push(f)
  return { ok: true, status: 200, json: async () => ({ sid: 'SM' + sent.length, status: 'delivered' }), text: async () => '' }
}
const realFetch = globalThis.fetch

// ---------- plain characters and keywords ----------
const { gsm, smsKeyword, summarySwitch } = await load('supabase/functions/whatsapp-webhook/sms.ts')
assert.equal(gsm('☀️ *Owed to you:* $500 — “Joe’s” · 3 × 2…'), `Owed to you: $500 - "Joe's" - 3 x 2...`)
assert.equal(gsm('1. A\n• B'), '1. A\n- B')
assert.equal(smsKeyword(' STOP '), 'stop'); assert.equal(smsKeyword('Cancel'), 'stop'); assert.equal(smsKeyword('cancel my order'), null); assert.equal(smsKeyword('yes'), null)
assert.equal(summarySwitch('Stop the daily summary'), 'off'); assert.equal(summarySwitch('please stop sending me the morning texts.'), 'off'); assert.equal(summarySwitch('start the daily summary'), 'on')
assert.equal(summarySwitch('stop'), null); assert.equal(summarySwitch('what is the daily summary'), null)

// ---------- wa-send ----------
await load('supabase/functions/wa-send/index.ts'); const send = served
const run = async () => { globalThis.fetch = twilioFake; sent = []; const r = await (await send(new Request('https://x', { method: 'POST' }))).json(); return r }
const people = (o = {}) => [
  { phone_e164: JK, active: true, client_id: null, channel: 'whatsapp', daily_summary: true, handler: 'books', books_client: 'reydel' },
  { phone_e164: SMS, active: true, client_id: null, channel: 'sms', daily_summary: true, handler: 'books', books_client: 'reydel', sms_consent_at: ago(1), ...o },
]
const set = [{ key: 'account_sid', value: 'AC1' }, { key: 'wa_from', value: '+15551110000' }, { key: 'sms_from', value: '+18005550000' }]
const msg = (phone_e164, channel, x = {}) => ({ id: phone_e164 + channel, kind: 'message', status: 'queued', created_at: ago(0), phone_e164, channel, body: 'B', template_vars: { 1: 'Friday', 2: 'L' }, ...x })
const seed = (o) => { globalThis.__db = makeDb({ wa_settings: set, wa_authorized_numbers: people(), wa_messages: [], ...o }); return globalThis.__db.T }

let T = seed({ wa_outbox: [msg(SMS, 'sms')] })
assert.deepEqual(await run(), { sent: 1, skipped: 0, failed: 0 })
assert.deepEqual(sent, [{ From: '+18005550000', To: SMS, Body: 'B' }])
assert.equal(T.wa_outbox[0].status, 'sent')
await run(); assert.equal(sent.length, 0, 'never sent twice')
T = seed({ wa_authorized_numbers: people({ sms_opted_out_at: ago(1) }), wa_outbox: [msg(SMS, 'sms')] }); await run(); assert.equal(sent.length, 0); assert.equal(T.wa_outbox[0].error, 'replied STOP')
T = seed({ wa_authorized_numbers: people({ sms_consent_at: null }), wa_outbox: [msg(SMS, 'sms')] }); await run(); assert.equal(sent.length, 0)
T = seed({ wa_outbox: [msg('+15559999999', 'sms')] }); await run(); assert.equal(sent.length, 0, 'only known numbers')
T = seed({ wa_outbox: [msg(JK, 'whatsapp', { created_at: ago(5) })] }); await run(); assert.equal(sent.length, 0, 'stale summary is dropped')
// WhatsApp: normal text inside 24h, template outside, nothing without a template
T = seed({ wa_outbox: [msg(JK, 'whatsapp')], wa_messages: [{ phone_e164: JK, direction: 'in', channel: 'whatsapp', created_at: ago(2) }] }); await run()
assert.deepEqual(sent, [{ From: 'whatsapp:+15551110000', To: `whatsapp:${JK}`, Body: 'B' }])
T = seed({ wa_outbox: [msg(JK, 'whatsapp')], wa_messages: [{ phone_e164: JK, direction: 'in', channel: 'sms', created_at: ago(2) }] }); await run(); assert.equal(sent.length, 0, 'an SMS does not open the WhatsApp window')
T = seed({ wa_settings: [...set, { key: 'summary_template_sid', value: 'HX1' }], wa_outbox: [msg(JK, 'whatsapp')] }); await run()
assert.equal(sent[0].ContentSid, 'HX1'); assert.equal(sent[0].Body, undefined)
globalThis.fetch = async () => ({ ok: false, status: 400, json: async () => ({ code: 21610, message: 'blocked' }) })
T = seed({ wa_outbox: [msg(SMS, 'sms')] }); await send(new Request('https://x', { method: 'POST' })); assert.equal(T.wa_outbox[0].status, 'failed'); assert.match(T.wa_outbox[0].error, /21610/)

// ---------- summaries and the 7 AM run ----------
const S = await load('lib/waSummary.js')
assert.equal(S.isRestDay('2026-12-26'), true); assert.equal(S.isRestDay('2026-12-25'), false)
for (const d of ['2026-09-12', '2026-09-21', '2026-10-04', '2027-04-22', '2027-04-29', '2027-06-11']) assert.equal(S.isRestDay(d), true, d)
assert.equal(S.isRestDay('2026-12-06'), false, 'Chanuka is a work day')
assert.equal(S.reportDay('2026-12-27'), '2026-12-25', 'Sunday reports Friday')
const reg = { sales: 1840.4, tickets: 9, new_tires: { sold: 6, sales: 900 }, top_tire_sizes: [{ name: '235/60/17', sold: 4 }], register_loaded_through: '2026-12-24' }
const prof = { new_tires: { tires: 5, profit: 310.2 }, estimated_tires: 0, no_cost: { tires: 1 } }
const r = S.reydelLines(reg, prof, '2026-12-24')
assert.match(r.text, /\*Register:\* \$1,840 on 9 tickets/); assert.match(r.line, /1 tire left out, no Weldon price yet/); assert.doesNotMatch(r.line, /\n|\*/)
const best = (t) => /Best seller:\* (\S+),/.exec(S.reydelLines({ ...reg, top_tire_sizes: t }, prof, '2026-12-24').text)?.[1]
assert.equal(best([{ name: 'A', sold: 2 }, { name: 'B', sold: 4 }]), 'B') // most tires, not most dollars
assert.equal(best([{ name: 'A', sold: 2 }, { name: 'B', sold: 2 }]), undefined) // a tie names nobody
assert.ok(S.reydelLines({ ...reg, tickets: 0 }, prof, '2026-12-19').skip)
assert.ok(S.adarLines([], '2026-12-24').skip, 'stale data is not sent as yesterday')
assert.match(S.gownsLines({ money_in: 100, new_orders: 1, new_orders_total: 900 }, { appointments: [{ customer: 'A', time: '2 PM' }], still_owed: { orders: 2, total: 50 } }, '2026-12-25', '2026-12-27').text, /Money in Friday, Dec 25:\* \$100, 1 new order for \$900/)

const cron = (await load('pages/api/cron/wa-brief.js')).default
const call = async (query = {}) => { let body; await cron({ headers: { authorization: 'Bearer cron' }, query }, { status: () => ({ json: (j) => { body = j } }) }); return body }
const RealDate = Date
const at = (isoNow) => { globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(isoNow) } static now() { return new RealDate(isoNow).getTime() } } }
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith('/functions/v1/wa-send')) return { json: async () => ({ sent: 0 }) }
  const name = JSON.parse(init.body).params.name
  return { ok: true, json: async () => ({ result: { content: [{ text: JSON.stringify(name === 'register_sales' ? reg : prof) }] } }) }
}
const cronSeed = [...people(), { phone_e164: OUT, active: true, channel: 'whatsapp', daily_summary: false, handler: 'books', books_client: 'reydel' }]
at('2026-12-25T12:00:00Z')
T = seed({ wa_authorized_numbers: cronSeed })
await call(); await call()
assert.equal(T.wa_outbox.length, 2, 'only people switched on, once a day')
const smsBody = T.wa_outbox.find((x) => x.channel === 'sms').body
assert.match(smsBody, /^JK No Jokes Financials, daily summary for Thursday, Dec 24\n/); assert.match(smsBody, /Reply STOP to end\.$/); assert.equal(gsm(smsBody), smsBody, 'plain characters only'); assert.ok(smsBody.length <= 459, `${smsBody.length} characters`)
T = seed({ wa_authorized_numbers: cronSeed }); await call({ dry: '1', all: '1' }); assert.equal((T.wa_outbox || []).length, 0, 'dry run queues nothing')
at('2026-12-26T12:00:00Z'); T = seed({ wa_authorized_numbers: cronSeed }); assert.match((await call()).skipped, /Shabbos/)
globalThis.Date = RealDate

// ---------- the live router ----------
if (process.env.WA_ROUTER) {
  globalThis.__asked = []
  await load(process.env.WA_ROUTER, { '^\\./books\\.ts$': 'export const booksReply = async (i) => { globalThis.__asked.push(i); return { text: "*Owed:* $5 — ok" } }' })
  const hook = served
  globalThis.fetch = twilioFake
  const url = 'https://db.example/functions/v1/whatsapp-webhook'
  const text = async (From, Body) => {
    const p = { From, To: '+18005550000', Body, MessageSid: 'SM' + Math.random(), AccountSid: 'AC1', NumMedia: '0' }
    const sig = createHmac('sha1', 'tok').update(url + Object.keys(p).sort().map((x) => x + p[x]).join('')).digest('base64')
    const res = await hook(new Request(url, { method: 'POST', headers: { 'X-Twilio-Signature': sig }, body: new URLSearchParams(p) }))
    return (/<Message>([\s\S]*)<\/Message>/.exec(await res.text()) || [])[1] ?? null
  }
  T = seed({ wa_pending: [{ phone_e164: SMS }] })
  assert.equal(await text(SMS, 'who owes me'), 'Owed: $5 - ok'); assert.equal(globalThis.__asked[0].sms, true)
  assert.equal(await text(`whatsapp:${JK}`, 'who owes me'), '*Owed:* $5 — ok'); assert.equal(globalThis.__asked[1].sms, false)
  assert.equal(await text(SMS, 'Cancel'), null); assert.ok(T.wa_authorized_numbers[1].sms_opted_out_at); assert.equal(T.wa_pending.length, 0)
  assert.equal(await text(SMS, 'START'), null); assert.equal(T.wa_authorized_numbers[1].sms_opted_out_at, null)
  assert.equal(await text(`whatsapp:${JK}`, 'stop'), '*Owed:* $5 — ok', 'WhatsApp is unchanged')
  assert.match(await text(`whatsapp:${JK}`, 'stop the daily summary'), /No more automatic/); assert.ok(T.wa_authorized_numbers[0].summary_paused_at)
  assert.match(await text('+15558887777', 'hi'), /isn't set up/); assert.equal(await text('+15558887777', 'hi'), null, 'strangers get one answer a day')
  assert.equal(T.wa_messages.filter((m) => m.channel === 'sms' && m.phone_e164 === SMS).length, 4)
  assert.equal((await hook(new Request(url, { method: 'POST', body: new URLSearchParams({ From: SMS }) }))).status, 403)
  console.log('live router: ok')
}
globalThis.fetch = realFetch
console.log('waTexting: ok')
