import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { dropsSincePaidMonth, buildConsignMetrics } from '../lib/consignmentRecon.js'

const L = (atIso, t, createdAt = '') => ({ atIso, t, createdAt })
const drop = (d, n) => L(d, `Dropped off ${n} pieces on ${d} (drop-off)`)
const store = (log) => ({ price: 10, log })

const pay = (d, n, forMonth) => L(d, `Paid ${d}: $${n * 10}.00 for ${n} pieces${forMonth ? ` · for ${forMonth}` : ''}`)
const at = (log, today = '2026-12-29') => dropsSincePaidMonth(store(log), today)

describe('put in since the month paid for', () => {
  it('a December payment for November starts the count over on December 1', () => {
    const r = at([drop('2026-11-05', 60), drop('2026-12-02', 20), pay('2026-12-15', 40, '2026-11'), drop('2026-12-20', 30)])
    assert.deepEqual(r, { paidThrough: '2026-11', assumed: false, lastPayDate: '2026-12-15', since: '2026-12-01', sincePieces: 50, unpaid: 70, olderUnpaid: 20, thisMonth: 50 })
  })
  it('a payment with no month saved counts as the month before it', () => {
    const r = at([drop('2026-11-01', 50), pay('2026-12-07', 30), drop('2026-12-07', 5), drop('2026-12-29', 20)])
    assert.equal(r.since, '2026-12-01')
    assert.equal(r.assumed, true)
    assert.equal(r.sincePieces, 25)
    assert.equal(r.olderUnpaid, 20)
  })
  it('year end: a January payment for December starts over January 1', () => {
    const r = at([drop('2026-12-05', 10), pay('2027-01-08', 10), drop('2027-01-09', 7)], '2027-01-10')
    assert.equal(r.paidThrough, '2026-12')
    assert.equal(r.since, '2027-01-01')
    assert.equal(r.sincePieces, 7)
    assert.equal(r.olderUnpaid, 0)
  })
  it('a late check for an older month does not move the count back', () => {
    const r = at([drop('2026-10-05', 90), pay('2026-12-07', 10, '2026-11'), pay('2026-12-20', 10, '2026-10'), drop('2026-12-21', 8)])
    assert.equal(r.since, '2026-12-01')
    assert.equal(r.sincePieces, 8)
    assert.equal(r.lastPayDate, '2026-12-20')
  })
  it('never paid, and no activity at all', () => {
    const r = at([drop('2026-12-01', 50)])
    assert.equal(r.since, '')
    assert.equal(r.sincePieces, 50)
    assert.equal(r.olderUnpaid, 0)
    assert.equal(at([]).sincePieces, 0)
  })
  it('works for shipped stores', () => {
    assert.equal(at([L('2026-12-10', 'Shipped 12 pieces on 2026-12-10 (shipment)'), pay('2026-12-08', 5), drop('2026-11-20', 9)]).sincePieces, 12)
  })
})

describe('sold by year', () => {
  it('a January payment for December counts as December', () => {
    const c = store([drop('2026-11-05', 100), L('2026-12-10', 'Sold 15 pieces on 2026-12-10'), L('2027-01-10', 'Paid 2027-01-10: $400.00 for 40 pieces · for 2026-12')])
    const m = buildConsignMetrics(c)
    assert.deepEqual(m.soldByYear, { 2026: 40 })
    assert.equal(m.sold, 40)
  })
})
