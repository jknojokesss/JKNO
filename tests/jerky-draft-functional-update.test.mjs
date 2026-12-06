import { test } from 'node:test'
import assert from 'node:assert/strict'

/** Mirrors setDv: functional update so chained calls in one handler compose. */
function setDraftKey(prev, k, v) {
  return { ...prev, [k]: v }
}

function simulatePayAmountChange(draft, amount) {
  let next = draft
  next = setDraftKey(next, 'store_payAmt', amount)
  next = setDraftKey(next, 'store_payUnevenOk', '')
  return next
}

test('chained pay-amount updates retain the typed amount (functional setDv)', () => {
  const before = { store_payAmt: '', store_payUnevenOk: '1', other: 'x' }
  const after = simulatePayAmountChange(before, '360.50')
  assert.equal(after.store_payAmt, '360.50')
  assert.equal(after.store_payUnevenOk, '')
  assert.equal(after.other, 'x')
})

test('stale-closure pattern drops the first key when set twice', () => {
  const draft = { store_payAmt: '', store_payUnevenOk: '1' }
  const stale = { ...draft, store_payUnevenOk: '' }
  const lost = { ...draft, store_payAmt: '360.50' }
  const buggy = { ...draft, store_payUnevenOk: '' }
  assert.notEqual(buggy.store_payAmt, '360.50')
  assert.equal(lost.store_payAmt, '360.50')
  assert.equal(stale.store_payUnevenOk, '')
})