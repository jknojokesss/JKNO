import test from 'node:test'
import assert from 'node:assert/strict'
import { storeDisplayName } from '../lib/jerkyStoreName.js'

test('lowercase words get a capital, everything else is left as typed', () => {
  for (const [typed, shown] of [
    ['Corner market', 'Corner Market'],
    ['corner market', 'Corner Market'],
    ['Bread and Salt', 'Bread and Salt'],
    ['the corner', 'The Corner'],
    ['Zip K', 'Zip K'],
    ['McBride foods', 'McBride Foods'],
    ["Miller's (uptown)", "Miller's (Uptown)"],
    ['Aisle 5 east-side', 'Aisle 5 East-Side'],
    ['ABC Discount', 'ABC Discount'],
    ['', ''],
    [null, ''],
  ]) assert.equal(storeDisplayName(typed), shown)
})
