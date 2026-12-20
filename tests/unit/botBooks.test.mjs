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

import { findDuplicates, upcomingTaxDates, brief } from '../../lib/botBooks.js'

describe('morning text', () => {
  it('flags the same vendor and amount within 3 days, not further apart', () => {
    const p = (Id, TxnDate, name, TotalAmt) => ({ Id, TxnDate, TotalAmt, EntityRef: { name } })
    const d = findDuplicates([p('1', '2026-12-01', 'Shell', 42), p('2', '2026-12-02', 'Shell', 42), p('3', '2026-12-09', 'Shell', 42), p('4', '2026-12-02', 'Costco', 42)])
    assert.equal(d.length, 1)
    assert.deepEqual(d[0].ids, ['1', '2'])
  })
  it('shows tax dates inside a week, across the year end', () => {
    assert.deepEqual(upcomingTaxDates('2026-12-20'), [])
    assert.equal(upcomingTaxDates('2027-01-10')[0][0], '2027-01-15')
    assert.equal(upcomingTaxDates('2026-12-28', 20)[0][0], '2027-01-15')
  })
  it('builds the text from QuickBooks rows and survives a failed section', async () => {
    fakeFetch((url) => {
      const u = decodeURIComponent(url)
      if (u.includes('FROM Payment')) return { json: { QueryResponse: { Payment: [{ Id: '1', TotalAmt: 500 }] } } }
      if (u.includes('FROM SalesReceipt')) return { json: { QueryResponse: {} } }
      if (u.includes('FROM Deposit')) return { json: { QueryResponse: {} } }
      if (u.includes('FROM Invoice')) return { json: { QueryResponse: { Invoice: [
        { Id: '7', Balance: 300, DueDate: '2026-12-01', CustomerRef: { name: "Joe's Deli" } },
        { Id: '8', Balance: 200, DueDate: '2027-01-05', CustomerRef: { name: 'Acme' } }] } } }
      if (u.includes('FROM Bill')) return { status: 500, json: {} }
      if (u.includes('FROM Purchase')) return { json: { QueryResponse: {} } }
      if (u.includes('FROM Attachable')) return { json: { QueryResponse: {} } }
      if (u.includes('/reports/ProfitAndLoss')) return { json: { Rows: { Row: [{ Summary: { ColData: [{ value: 'Net Income' }, { value: '1234.50' }] } }] } } }
      return { json: {} }
    })
    const { text } = await brief(conn, { today: '2026-12-20' })
    assert.match(text, /\*In yesterday \(Dec 19\):\* \$500/)
    assert.match(text, /\*Owed to you:\* \$500, \$300 of it late \(Joe's Deli \$300\)/)
    assert.match(text, /\*Profit so far this month:\* \$1,235/)
    assert.doesNotMatch(text, /Bills due/)
  })
})
