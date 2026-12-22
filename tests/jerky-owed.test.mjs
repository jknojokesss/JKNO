import test from 'node:test'
import assert from 'node:assert/strict'
import { owedByStore } from '../lib/jerkyOwed.js'

const T = '2026-12-21'
const inv = (o) => ({ status: 'unpaid', partner_id: null, store: null, customer: 'X', due: null, balance: 0, ...o })

test('groups a store, counts only what is left, and measures lateness from the oldest due date', () => {
  const r = owedByStore([
    inv({ partner_id: 'c', store: 'Corner Store', balance: 300, due: '2027-01-09' }),
    inv({ partner_id: 'c', store: 'Corner Store', balance: 100, due: '2026-11-08' }),
    inv({ partner_id: 'c', store: 'Corner Store', balance: 50, due: '2026-04-12' }),
  ], T)
  assert.deepEqual(r, { total: 450, overdue: 150, stores: [{ key: 'c', store: 'Corner Store', owed: 450, overdue: 150, invoices: 3, days_late: 253, next_due: '2027-01-09' }] })
})

test('late stores come first, then the biggest balance', () => {
  const r = owedByStore([
    inv({ customer: 'Big, not due', balance: 5000, due: '2027-01-06' }),
    inv({ customer: 'Small, not due', balance: 600, due: '2027-01-01' }),
    inv({ customer: 'Late', balance: 20, due: '2026-05-01' }),
    inv({ customer: 'Later', balance: 120.5, due: '2026-02-27' }),
  ], T)
  assert.deepEqual(r.stores.map((s) => s.store), ['Later', 'Late', 'Big, not due', 'Small, not due'])
  assert.equal(r.total, 5740.5)
  assert.equal(r.overdue, 140.5)
})

test('due today is not late; no due date is not late; paid invoices are ignored', () => {
  const r = owedByStore([
    inv({ customer: 'A', balance: 10, due: T }),
    inv({ customer: 'B', balance: 5 }),
    inv({ customer: 'C', balance: 0, status: 'paid', due: '2026-01-01' }),
  ], T)
  assert.equal(r.overdue, 0)
  assert.deepEqual(r.stores.map((s) => s.store), ['A', 'B'])
})

test('nobody owes anything', () => {
  assert.deepEqual(owedByStore([], T), { total: 0, overdue: 0, stores: [] })
})
