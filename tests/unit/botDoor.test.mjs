// The books door must accept any real service-role key of this project (the
// edge runtime and Vercel hold different ones) and nobody else.
import assert from 'node:assert/strict'
import { isServiceKey } from '../../pages/api/bot/books.js'

const key = 'legacy-service-key-0123456789abcdef0123456789'
const url = 'https://example.supabase.co'
const other = 'sb_secret_other-valid-key-0123456789abcdef'
const anon = 'anon-key-0123456789abcdef0123456789abcdef'
let calls = 0
const fetchImpl = async (u, o) => {
  calls++
  assert.equal(u, 'https://example.supabase.co/rest/v1/qbo_connections?select=client_slug&limit=1')
  const b = o.headers.apikey
  assert.equal(o.headers.Authorization, `Bearer ${b}`)
  if (b === other) return { ok: true, json: async () => [{ client_slug: 'jkno' }] }
  if (b === anon) return { ok: true, json: async () => [] } // RLS hides every row from anon
  return { ok: false, json: async () => ({ message: 'Invalid API key' }) }
}
const o = { key, url, fetchImpl, now: 1000 }

assert.equal(await isServiceKey(key, o), true, 'our own copy')
assert.equal(calls, 0, 'exact match needs no network')
assert.equal(await isServiceKey(other, o), true, 'another valid service key')
assert.equal(await isServiceKey(other, o), true)
assert.equal(calls, 1, 'proven key is remembered')
assert.equal(await isServiceKey(other, { ...o, now: 1000 + 11 * 60000 }), true)
assert.equal(calls, 2, 'and re-checked after ten minutes')
assert.equal(await isServiceKey(anon, o), false, 'anon key reads nothing, refused')
assert.equal(await isServiceKey('garbage-garbage-garbage-garbage-garbage', o), false)
assert.equal(await isServiceKey('', o), false)
assert.equal(await isServiceKey('short', o), false)
assert.equal(await isServiceKey(other, { ...o, key: '' , now: 5e9}), false, 'no key configured = closed')
assert.equal(await isServiceKey(other, { ...o, now: 9e9, fetchImpl: async () => { throw new Error('down') } }), false, 'error = closed')
assert.equal(await isServiceKey(other, { ...o, now: 9e9, fetchImpl: async () => ({ ok: true, json: async () => ({ client_slug: 'x' }) }) }), false, 'not a list = closed')
console.log('botDoor: ok')
