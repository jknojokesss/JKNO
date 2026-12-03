import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { buildConsignWhatsAppSummary, buildConsignStoreStatementModel } from '../lib/consignStatement.js'

const fixtures = JSON.parse(
  readFileSync(new URL('./fixtures/jerky-consign-stores.json', import.meta.url), 'utf8'),
)

describe('buildConsignWhatsAppSummary', () => {
  it('matches concise sold-not-paid format', () => {
    const c = {
      store: 'Evergreen Lakewood',
      price: 11.5,
      sent: 477,
      returned: 0,
      paid: 0,
      log: [
        { atIso: '2026-10-01', t: 'Dropped off 477 pieces on 2026-10-01 (drop-off)' },
        { atIso: '2026-11-01', t: 'Counted 372 on shelf (Nov 1)' },
      ],
    }
    const line = buildConsignWhatsAppSummary(c)
    assert.match(line, /Evergreen Lakewood/)
    assert.match(line, /477 dropped/)
    assert.match(line, /372 on shelf/)
    assert.match(line, /105 sold/)
    assert.match(line, /\$1,207\.50 due/)
  })
})

describe('buildConsignStoreStatementModel', () => {
  it('includes drops, balance, and price', () => {
    const m = buildConsignStoreStatementModel(fixtures.stores.evergreen_lakewood, '2026-12-01')
    assert.equal(m.store, fixtures.stores.evergreen_lakewood.store)
    assert.ok(m.drops.length >= 1)
    assert.equal(m.balanceDue, m.bagsSoldUnpaid * m.pricePerBag)
  })
})