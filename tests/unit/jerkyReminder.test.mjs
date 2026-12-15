import assert from 'assert'
import { composeReminder } from '../../lib/jerkyReminder.js'
import { todayET, addDays } from '../../lib/jerkyChecks.js'
import { makeDb } from './fakeDb.mjs'
const T = todayET(), d = (n) => addDays(T, n)
const base = { consignment_partners: [{ id: 'kw', store: 'Kosher West', type: 'invoice' }], consignment_log: [], store_profiles: [], store_invoices: [], store_checks: [], connector_prefs: [] }
// nothing to say
let r = await composeReminder(makeDb(base), { invoices: [] }); assert.ok(r.empty); assert.ok(/nothing needs attention/.test(r.subject))
// a check due today and an overdue invoice
const db = makeDb({ ...base, store_checks: [{ id: 'c1', partner_id: 'kw', store_text: 'Kosher West', amount: 3300, check_date: T, status: 'held', notes: '' }] })
const inv = [{ row_id: 'r1', partner_id: 'kw', customer: 'Kosher West', date: d(-60), due: d(-30), paid_date: null, total: 425.5, balance: 87, status: 'unpaid', number: '1356' }]
r = await composeReminder(db, { invoices: inv }); assert.ok(!r.empty); assert.equal(r.checks, 1); assert.equal(r.late, 1)
assert.ok(/1 check to deposit today/.test(r.subject)); assert.ok(/Kosher West — \$3,300\.00/.test(r.text)); assert.ok(/#1356 — \$87\.00 owed, 30 days past invoice due date \(check in the drawer/.test(r.text), r.text)
// QuickBooks down: says so, still lists the check
r = await composeReminder(db, { invoicesError: true }); assert.ok(/could not be reached/.test(r.text)); assert.equal(r.checks, 1)
console.log('reminder email: empty day, check + overdue invoice (open balance), QuickBooks outage ok')
