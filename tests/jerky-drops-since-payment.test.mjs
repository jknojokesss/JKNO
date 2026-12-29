import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { dropsSincePayment, buildConsignMetrics } from '../lib/consignmentRecon.js'

const L = (atIso, t, createdAt = '') => ({ atIso, t, createdAt })
const drop = (d, n) => L(d, `Dropped off ${n} pieces on ${d} (drop-off)`)
const store = (log) => ({ price: 10, log })

describe('dropped off since last payment', () => {
  it('counts only drop-offs after the payment date, and this month separately', () => {
    const c = store([drop('2026-11-05', 60), drop('2026-12-02', 20), L('2026-12-15', 'Paid 2026-12-15: $400.00 for 40 pieces · for 2026-11'), drop('2026-12-20', 30)])
    assert.deepEqual(dropsSincePayment(c, '2026-12-29'), { lastPayDate: '2026-12-15', lastPayForMonth: '2026-11', sincePaid: 30, thisMonth: 50 })
    assert.equal(dropsSincePayment(c, '2027-01-02').thisMonth, 0)
  })
  it('a drop-off on the payment day counts as after it', () => {
    const c = store([drop('2026-12-01', 50), drop('2026-12-15', 25), L('2026-12-15', 'Paid 2026-12-15: $100.00 for 10 pieces')])
    assert.equal(dropsSincePayment(c, '2026-12-29').sincePaid, 25)
  })
  it('never paid, and no activity at all', () => {
    assert.deepEqual(dropsSincePayment(store([drop('2026-12-01', 50)]), '2026-12-29'), { lastPayDate: '', lastPayForMonth: null, sincePaid: 50, thisMonth: 50 })
    assert.equal(dropsSincePayment(store([]), '2026-12-29').sincePaid, 0)
  })
  it('uses the latest payment whatever order rows arrive in, and works for shipped stores', () => {
    const c = store([L('2026-12-10', 'Shipped 12 pieces on 2026-12-10 (shipment)'), L('2026-12-08', 'Paid 2026-12-08: $50.00 for 5 pieces'), L('2026-11-08', 'Paid 2026-11-08: $50.00 for 5 pieces'), drop('2026-11-20', 9)])
    assert.equal(dropsSincePayment(c, '2026-12-29').sincePaid, 12)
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
