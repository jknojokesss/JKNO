import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildConsignMetrics, buildActivityLedger, recon } from '../lib/consignmentRecon.js'

// every ordering the database could hand back the same rows in
function permutations(a) { if (a.length < 2) return [a]; return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])) }
const visit = (date, createdAt, notes) => notes.map((t) => ({ atIso: date, t, createdAt }))

describe('entries saved in one visit', () => {
  it('a payment in the same visit as a sale pays for that sale', () => {
    const base = [{ atIso: '2026-12-01', t: 'Dropped off 20 pieces on 2026-12-01 (drop-off)', createdAt: '2026-12-01T15:00:00.000Z' }]
    const v = visit('2026-12-10', '2026-12-10T16:00:00.123Z', ['Paid 2026-12-10: $30 for 3 pieces', 'Sold 5 pieces on 2026-12-10'])
    for (const order of permutations(v)) {
      const m = buildConsignMetrics({ price: 10, sent: 20, returned: 0, paid: 30, counted: null, countedDate: '', log: [...order, ...base] })
      assert.equal(m.soldUnpaid, 2, 'sold 5, paid for 3 → 2 unpaid')
      assert.equal(m.sold, 5); assert.equal(m.paidPieces, 3); assert.equal(m.onShelf, 15)
    }
  })

  it('gives one answer no matter what order the rows come back in', () => {
    // the 12/15 test store: sent 20, picked up 2, sold 5, counted 13, paid for 5
    const base = [{ atIso: '2026-12-01', t: 'Dropped off 20 pieces on 2026-12-01 (drop-off)', createdAt: '2026-12-01T15:00:00.000Z' }]
    const v = visit('2026-12-10', '2026-12-10T16:00:00.123Z', [
      'Picked up 2 bags on 2026-12-10', 'Sold 5 pieces on 2026-12-10', 'Counted 13 on shelf (Dec 10)', 'Paid 2026-12-10: $50 for 5 pieces',
    ])
    const seen = new Set()
    for (const order of permutations(v)) {
      for (const log of [[...order, ...base], [...base, ...order]]) {
        const c = { price: 10, sent: 20, returned: 2, paid: 50, counted: 13, countedDate: '2026-12-10', log }
        const r = recon(c)
        seen.add(JSON.stringify([r.expected, r.soldUnpaid, r.variance, r.status, r.paidUnits]))
        assert.equal(buildActivityLedger(c).at(-1).soldUnpaid, r.soldUnpaid, 'the ledger and the summary agree')
      }
    }
    assert.equal(seen.size, 1, 'one answer: ' + [...seen].join(' | '))
    assert.deepEqual(JSON.parse([...seen][0]), [13, 0, 0, 'reconciled', 5], '13 on the shelf, nothing owed, count matches')
  })

  it('leaves entries recorded at different moments in the order they were recorded', () => {
    // paid in the morning, then a new sale reported that evening: the sale is still unpaid
    const c = { price: 10, sent: 20, returned: 0, paid: 30, counted: null, countedDate: '', log: [
      { atIso: '2026-12-01', t: 'Dropped off 20 pieces on 2026-12-01 (drop-off)', createdAt: '2026-12-01T15:00:00.000Z' },
      { atIso: '2026-12-10', t: 'Paid 2026-12-10: $30 for 3 pieces', createdAt: '2026-12-10T14:00:00.000Z' },
      { atIso: '2026-12-10', t: 'Sold 5 pieces on 2026-12-10', createdAt: '2026-12-10T22:00:00.000Z' },
    ] }
    assert.equal(buildConsignMetrics(c).soldUnpaid, 5)
  })
})
