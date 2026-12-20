// WhatsApp bookkeeper → QuickBooks guard rails. No network: fetch is faked.
import assert from 'node:assert/strict'
import { describe, it, beforeEach } from 'node:test'
import { checkQuery, flattenReport, create, undo, attach, allowedClients, connect, BOT_TAG } from '../../lib/botBooks.js'

const conn = { env: { apiBase: 'https://qbo.test' }, token: 't', realmId: '123' }
let calls
function fakeFetch(handler) {
  calls = []
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), opts })
    const { status = 200, json = {} } = (await handler(String(url), opts)) || {}
    return { ok: status < 400, status, headers: { get: () => null }, json: async () => json }
  }
}

describe('checkQuery', () => {
  it('allows SELECT on an allowlisted entity and caps results', () => {
    assert.equal(checkQuery('select * from Invoice where Balance > 0'), 'select * from Invoice where Balance > 0 MAXRESULTS 200')
    assert.equal(checkQuery('SELECT * FROM Bill MAXRESULTS 5;'), 'SELECT * FROM Bill MAXRESULTS 5')
  })
  it('refuses anything that is not a plain select', () => {
    assert.throws(() => checkQuery('delete from Invoice'))
    assert.throws(() => checkQuery('select * from Invoice; select * from Bill'))
    assert.throws(() => checkQuery('select * from Preferences'))
    assert.throws(() => checkQuery(''))
  })
})

describe('allowedClients', () => {
  beforeEach(() => { delete process.env.BOT_BOOKS_CLIENTS })
  it('defaults to our own books only', () => { assert.deepEqual(allowedClients(), ['jkno']) })
  it('refuses a client that is not turned on, before touching tokens', async () => {
    await assert.rejects(() => connect('reydel'), /not turned on/)
  })
})

describe('flattenReport', () => {
  it('keeps section headers, rows and totals in order', () => {
    const rep = {
      Columns: { Column: [{ ColTitle: '' }, { ColTitle: 'Total' }] },
      Rows: { Row: [{
        Header: { ColData: [{ value: 'Income' }, { value: '' }] },
        Rows: { Row: [{ ColData: [{ value: 'Sales' }, { value: '1200.00' }] }] },
        Summary: { ColData: [{ value: 'Total Income' }, { value: '1200.00' }] },
      }] },
    }
    assert.deepEqual(flattenReport(rep), ['Income', '  Sales | 1200.00', 'Total Income | 1200.00'])
  })
})

describe('create', () => {
  it('tags the record, sends the requestid, refuses unknown entities', async () => {
    fakeFetch(() => ({ json: { Purchase: { Id: '9', TotalAmt: 42, SyncToken: '0', PrivateNote: `gas ${BOT_TAG}` } } }))
    const out = await create(conn, 'Purchase', { PrivateNote: 'gas', TotalAmt: 42 }, 'wa-abcdef12')
    assert.equal(out.id, '9')
    const sent = JSON.parse(calls[0].opts.body)
    assert.equal(sent.PrivateNote, `gas ${BOT_TAG}`)
    assert.match(calls[0].url, /requestid=wa-abcdef12/)
    await assert.rejects(() => create(conn, 'Transfer', {}, 'wa-abcdef12'), /Can't create/)
    await assert.rejects(() => create(conn, 'Purchase', {}, 'x'), /requestId/)
  })
  it('does not double the tag when the note already has it', async () => {
    fakeFetch(() => ({ json: { Bill: { Id: '1' } } }))
    await create(conn, 'Bill', { PrivateNote: `rent ${BOT_TAG}` }, 'wa-abcdef12')
    assert.equal(JSON.parse(calls[0].opts.body).PrivateNote, `rent ${BOT_TAG}`)
  })
})

describe('undo', () => {
  it('deletes a record the bot created', async () => {
    fakeFetch((url) => url.includes('operation=delete')
      ? { json: { Purchase: { Id: '9', status: 'Deleted' } } }
      : { json: { Purchase: { Id: '9', SyncToken: '3', PrivateNote: `gas ${BOT_TAG}` } } })
    const out = await undo(conn, 'Purchase', '9')
    assert.equal(out.deleted, true)
    assert.deepEqual(JSON.parse(calls[1].opts.body), { Id: '9', SyncToken: '3' })
  })
  it('refuses to delete something a person entered', async () => {
    fakeFetch(() => ({ json: { Purchase: { Id: '9', SyncToken: '3', PrivateNote: 'typed by JK' } } }))
    await assert.rejects(() => undo(conn, 'Purchase', '9'), /wasn't entered from WhatsApp/)
    assert.equal(calls.length, 1)
  })
  it('refuses names and accounts', async () => {
    await assert.rejects(() => undo(conn, 'Vendor', '1'), /Can't undo/)
  })
})

describe('attach', () => {
  it('uploads a photo with the metadata QuickBooks needs', async () => {
    fakeFetch(() => ({ json: { AttachableResponse: [{ Attachable: { Id: '77' } }] } }))
    const out = await attach(conn, { entity: 'Purchase', id: '9', fileName: 'r.jpg', contentType: 'image/jpeg', base64: Buffer.from('jpg').toString('base64') })
    assert.equal(out.attachableId, '77')
    assert.match(calls[0].url, /\/upload\?/)
  })
  it('refuses odd file types', async () => {
    await assert.rejects(() => attach(conn, { entity: 'Purchase', id: '9', contentType: 'text/html', base64: 'eA==' }), /Can't attach/)
  })
})
