import assert from 'assert'
import { matchStore, logCheck, checksDue, markCheckDeposited, setStoreProfile, lateStores, payTimeStats, logPaymentNotice, reminderSettings, dailyBrief, todayET, addDays } from '../../lib/jerkyChecks.js'
import { addDirectSale, addExpense, setAdChannel, listAdChannels, listExpenses } from '../../lib/jerkyLedgerTools.js'
import { makeDb } from './fakeDb.mjs'

const T = todayET(), d = (n) => addDays(T, n)
const KV1 = '11111111-1111-4111-8111-111111111111', KV2 = '22222222-2222-4222-8222-222222222222'
const L = (pid, at, note) => ({ id: 'l' + Math.random(), partner_id: pid, at, note, created_at: at + 'T12:00:00Z' })
const seed = () => ({
  consignment_partners: [
    { id: 'nut', store: 'Nutmeg Supermarket', type: 'consignment', price: 5, sent: 100, paid: 100, returned: 0, counted: null },
    { id: 'sup', store: 'Super Stop', type: 'consignment', price: 5, sent: 60, paid: 150, returned: 0, counted: null },
    { id: 'eve', store: 'Evergreen Lakewood', type: 'consignment', price: 5, sent: 30, paid: 0, returned: 0, counted: null },
    { id: 'ok1', store: 'Seasons Lakewood', type: 'consignment', price: 5, sent: 20, paid: 100, returned: 0, counted: null },
    { id: 'kw', store: 'Kosher West', type: 'invoice', price: 0, sent: 0, paid: 0, returned: 0, counted: null },
    { id: KV1, store: 'Kosher village', type: 'consignment', price: 5, sent: 0, paid: 0, returned: 0, counted: null },
    { id: KV2, store: 'Kosher Village', type: 'invoice', price: 0, sent: 0, paid: 0, returned: 0, counted: null },
  ],
  consignment_log: [
    // Nutmeg: dropped 100, paid for 20 ninety days ago, 30 more sold since → owes, usual 60 → late 30
    L('nut', d(-120), `Dropped off 100 pieces on ${d(-120)} (drop-off)`), L('nut', d(-90), `Paid ${d(-90)}: $100 for 20 pieces`), L('nut', d(-10), `Sold 30 pieces on ${d(-10)}`),
    // Super Stop: pays every ~30 days (3 payments), last 50 days ago, sold more since → late by its own pace
    L('sup', d(-140), `Dropped off 60 pieces on ${d(-140)} (drop-off)`), L('sup', d(-110), `Paid ${d(-110)}: $50 for 10 pieces`), L('sup', d(-80), `Paid ${d(-80)}: $50 for 10 pieces`), L('sup', d(-50), `Paid ${d(-50)}: $50 for 10 pieces`), L('sup', d(-5), `Sold 8 pieces on ${d(-5)}`),
    // Evergreen: owes, never paid, no pace → "no pace yet", not accused of being late
    L('eve', d(-40), `Dropped off 30 pieces on ${d(-40)} (drop-off)`), L('eve', d(-3), `Sold 6 pieces on ${d(-3)}`),
    // Seasons: fully paid → never listed
    L('ok1', d(-200), `Dropped off 20 pieces on ${d(-200)} (drop-off)`), L('ok1', d(-100), `Paid ${d(-100)}: $100 for 20 pieces`),
  ],
  store_profiles: [{ partner_id: 'nut', payer_names: ['NM Foods LLC'], usual_days: 60 }, { partner_id: 'kw', payer_names: [], usual_days: 40 }],
  store_invoices: [
    { id: 'i1', partner_id: 'kw', inv_date: d(-30), due_date: d(-1), amount: 900, status: 'unpaid', qb_doc_number: '1041' },   // usual 40 → not late yet
    { id: 'i2', partner_id: 'kw', inv_date: d(-80), due_date: d(-50), amount: 700, status: 'unpaid', qb_doc_number: '1030' },  // late by 40
    { id: 'i3', partner_id: 'kw', inv_date: '2026-10-01', paid_date: '2026-10-31', amount: 1, status: 'paid' },
    { id: 'i4', partner_id: 'kw', inv_date: '2026-05-01', paid_date: '2026-07-08', amount: 1, status: 'paid' },
    { id: 'i5', partner_id: 'kw', inv_date: '2026-11-02', paid_date: '2026-12-01', amount: 1, status: 'paid' },
  ],
  store_checks: [], connector_prefs: [], direct_sales: [], expenses: [], ad_channels: [],
})
let db = makeDb(seed())

// ── finding the store ──
assert.equal((await matchStore(db, 'super stop')).match.id, 'sup')
assert.equal((await matchStore(db, 'nutmeg')).match.id, 'nut', 'one word is enough when only one store fits')
assert.equal((await matchStore(db, 'NM Foods LLC')).match.id, 'nut', 'the name on the check finds the store')
let m = await matchStore(db, 'kosher village'); assert.equal(m.match, null); assert.equal(m.candidates.length, 2, 'two real stores share a name: never guess')
assert.equal((await matchStore(db, 'kosher village', { prefer: 'invoice' })).match.id, KV2)
assert.equal((await matchStore(db, KV1)).match.store, 'Kosher village', 'the id from a needs_choice answer resolves it')
assert.equal((await matchStore(db, 'kosher')).candidates.length, 3)
assert.equal((await matchStore(db, '')).match, null)

// ── who is late (his actual question) ──
let late = await lateStores(db)
const by = Object.fromEntries(late.late.map((l) => [l.store + (l.invoice_number || ''), l]))
assert.ok(by['Nutmeg Supermarket'], 'Nutmeg (consignment, no invoices) is seen'); assert.equal(by['Nutmeg Supermarket'].days_late, 30); assert.equal(by['Nutmeg Supermarket'].amount_owed, 150)
assert.ok(by['Super Stop'] && /own pace/.test(by['Super Stop'].basis)); assert.equal(by['Super Stop'].days_late, 20)
assert.ok(by['Kosher West1030'] && by['Kosher West1030'].days_late === 40); assert.ok(!by['Kosher West1041'], 'inside its usual 40 days')
assert.ok(!late.late.some((l) => l.store === 'Seasons Lakewood'), 'paid-up store is not listed')
assert.ok(!late.late.some((l) => l.store === 'Evergreen Lakewood') && late.no_pace_yet.some((l) => l.store === 'Evergreen Lakewood'), 'no history → not accused, but surfaced')
const pt = await payTimeStats(db)
assert.equal(pt.stores.find((s) => s.store === 'Kosher West').usual_days_observed, 30, 'median of 30, 68, 29')
assert.equal(pt.stores.find((s) => s.store === 'Super Stop').usual_days_observed, 30)

// ── checks ──
assert.ok((await logCheck(db, { store: 'x', amount: 0, check_date: d(1) })).error); assert.ok((await logCheck(db, { store: 'x', amount: 5, check_date: 'tomorrow' })).error)
assert.ok((await logCheck(db, { store: 'kosher village', amount: 10, check_date: d(1) })).needs_choice)
const a = await logCheck(db, { store: 'Nutmeg', amount: 3300, check_date: T }); assert.ok(a.ok && a.store_matched && a.check.store_text === 'Nutmeg Supermarket')
assert.ok((await logCheck(db, { store: 'nutmeg supermarket', amount: 3300, check_date: T })).already_logged, 'same email read twice → one check')
assert.ok((await logCheck(db, { store: 'Nutmeg', amount: 3300, check_date: T, allow_duplicate: true })).ok)
assert.ok((await logCheck(db, { store: 'Mystery Shop', amount: 50, check_date: d(10) })).ok)
assert.equal((await checksDue(db, {})).count, 2); assert.equal((await checksDue(db, { days_ahead: 14 })).count, 3); assert.equal((await checksDue(db, { include_all_held: true })).total, 6650)
late = await lateStores(db); assert.equal(late.late.find((l) => l.store === 'Nutmeg Supermarket').checks_in_drawer, 2, 'late store shows the check already in the drawer')
assert.ok((await markCheckDeposited(db, { id: a.check.id })).ok); assert.ok((await markCheckDeposited(db, { id: a.check.id })).error, 'deposits once')
assert.ok((await markCheckDeposited(db, { id: a.check.id, bounced: true })).ok); assert.equal(db.T.store_checks.find((c) => c.id === a.check.id).status, 'bounced')

// ── profile, notice, reminder, brief ──
assert.ok((await setStoreProfile(db, { store: 'super stop', usual_days: 65, pay_method: 'check', payer_names: ['SS Market Inc'] })).ok)
assert.ok((await setStoreProfile(db, { store: 'super stop', usual_days: 9999 })).error)
assert.equal((await matchStore(db, 'ss market inc')).match.id, 'sup')
assert.ok(!(await lateStores(db)).late.some((l) => l.store === 'Super Stop'), 'with usual 65 days set, 50 days is not late')
const before = JSON.stringify(db.T.store_invoices)
const nz = await logPaymentNotice(db, { store: 'Kosher West', amount: 3300 }); assert.ok(nz.ok && /only a note/.test(nz.reminder))
assert.ok((await logPaymentNotice(db, { store: 'Kosher West', amount: 3300 })).already_logged)
assert.equal(JSON.stringify(db.T.store_invoices), before, 'a notice never marks anything paid')
assert.equal((await reminderSettings(db, {})).daily_email, 'off')
assert.equal((await reminderSettings(db, { on: true }, 'efraim@example.com')).sends_to, 'efraim@example.com', 'defaults to the login he connected with')
assert.ok((await reminderSettings(db, { email: 'nope' })).error); assert.equal((await reminderSettings(db, { on: false })).daily_email, 'off')
{ const fresh = makeDb(seed()); let b0 = await dailyBrief(fresh); assert.equal(b0.daily_email.status, 'not set up'); assert.ok(/offer once/.test(b0.daily_email.offer), 'the brief tells his Claude to offer the morning email')
  await reminderSettings(fresh, { email: 'efraim@example.com' }); b0 = await dailyBrief(fresh); assert.ok(/to efraim@example.com/.test(b0.daily_email.offer))
  await reminderSettings(fresh, { on: true }); b0 = await dailyBrief(fresh); assert.deepEqual(b0.daily_email, { status: 'on', sends_to: 'efraim@example.com' })
  await reminderSettings(fresh, { on: false }); b0 = await dailyBrief(fresh); assert.ok(b0.daily_email.he_declined && !b0.daily_email.offer, 'once he says no, it stops offering') }
const brief = await dailyBrief(db); assert.equal(brief.open_invoices.count, 2); assert.equal(brief.open_invoices.total_owed, 1600); assert.ok(brief.late_stores.length >= 2); assert.ok(brief.consignment_sold_not_paid.total > 0)

// ── sales, expenses, ads ──
assert.ok((await addDirectSale(db, { who: '' })).error); assert.ok((await addDirectSale(db, { who: 'Dovid', units: 0, revenue: 0 })).error)
const s1 = await addDirectSale(db, { who: 'Dovid', source: 'farmers', units: 4, revenue: 40 }); assert.ok(s1.ok && s1.saved.source === 'Farmers market')
assert.ok((await addDirectSale(db, { who: 'dovid', source: 'Farmers market', units: 4, revenue: 40 })).already_recorded)
const before2 = db.T.direct_sales.length + db.T.expenses.length
const badSrc = await addDirectSale(db, { who: 'Dovid', source: 'zzz', units: 1, revenue: 9 }); assert.ok(badSrc.needs_choice && badSrc.candidates.includes('Farmers market'))
const badCat = await addExpense(db, { vendor: 'Corner Shop', amount: 12, category: 'Snacks' }); assert.ok(badCat.needs_choice && badCat.candidates.includes('Ingredients'), 'an unknown category asks; it is not filed as Other')
assert.equal(db.T.direct_sales.length + db.T.expenses.length, before2, 'and nothing is saved until he picks')
assert.equal((await addDirectSale(db, { who: 'Walk-in', units: 1, revenue: 9 })).saved.source, 'Other', 'no source given is still fine')
const e1 = await addExpense(db, { vendor: 'Restaurant Depot', amount: 86.5, category: 'ingredients' }); assert.ok(e1.ok && e1.saved.category === 'Ingredients' && e1.saved.paid_with === 'personal')
assert.ok((await addExpense(db, { vendor: 'restaurant depot', amount: 86.5 })).already_recorded); assert.ok((await addExpense(db, { vendor: 'X', amount: 0 })).error)
assert.equal((await listExpenses(db, {})).total, 86.5)
assert.ok((await setAdChannel(db, { channel: 'Instagram', spend: 100, tracking: 'INSTA10' })).created)
const ad = await setAdChannel(db, { channel: 'instagram', spend: 250, revenue: 900 }); assert.ok(ad.updated && ad.now.spend === 250)
await setAdChannel(db, { channel: 'instagram', spend: 250, revenue: 900 }); assert.equal((await listAdChannels(db)).channels[0].spend, 250, 'repeating a set changes nothing')
assert.equal(db.T.ad_channels.length, 1); assert.ok((await setAdChannel(db, { channel: 'x', spend: -1 })).error)

// ── a broken database is reported, never read as "all clear" ──
const down = makeDb({}, { failAll: true })
for (const fn of [() => lateStores(down), () => payTimeStats(down), () => matchStore(down, 'x'), () => checksDue(down, {}), () => dailyBrief(down), () => logCheck(down, { store: 'a', amount: 1, check_date: T }), () => addExpense(down, { vendor: 'a', amount: 1 })]) await assert.rejects(fn)
console.log('checks, late stores, profiles, reminders, sales/expenses/ads ok')

// ── brief: payment notices waiting for him to confirm ──
{
  const t = todayET()
  const db3 = makeDb({ consignment_partners: [{ id: 'kw', store: 'Kosher West', type: 'consignment', price: 11.5, sent: 0, paid: 0, returned: 0, counted: null, restock: 'good' }, { id: 'nm', store: 'Nutmeg Supermarket', type: 'consignment', price: 11.5, sent: 0, paid: 0, returned: 0, counted: null, restock: 'good' }],
    consignment_log: [
      { id: 'a', partner_id: 'kw', note: 'Payment notice $3,208.50 — came into Chase', at: t, created_at: t + 'T08:00:00Z' },
      { id: 'b', partner_id: 'nm', note: 'Payment notice $908.50 — check deposited', at: t, created_at: t + 'T08:00:01Z' },
      { id: 'c', partner_id: 'nm', note: `Paid ${t}: $908.50 for 79 pieces`, at: t, created_at: t + 'T09:00:00Z' },
    ], store_checks: [], store_profiles: [], store_invoices: [], connector_prefs: [] })
  const b = await dailyBrief(db3, { invoices: [] })
  assert.equal(b.waiting_to_confirm.items.length, 1, 'only the notice with no payment after it')
  assert.equal(b.waiting_to_confirm.items[0].store, 'Kosher West')
  console.log('checks: brief shows notices waiting ok')
}
