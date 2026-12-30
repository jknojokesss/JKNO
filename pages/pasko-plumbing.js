import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import SampleHead from '../components/SampleHead'
import { isDemoEmbedQuery } from '../lib/demoEmbed'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'
import { Act, BORDER, CARD, CLOSED, F, Go, HORIZON, INK, KV, MUTED, Money$, OPEN_DAYS, Pick, RED, TODAY, WEEKS, Who, dayName, dshort, fmt, input, names, num, plus, sum, weekday } from '../components/workdayParts'
import CSS from '../lib/workdayCss'

/* ─── Pasko Plumbing & Heating, plumbing and HVAC sample ──────────────────────
   Invented business. UI only; the QuickBooks tab shows what would be in the books.

   It used to be one of the shared samples in public/try.html: a board of calls to
   look at, with nothing anybody could book, move, write up or bill. Now the phone
   rings here, the call gets a tech and a time, the tech writes it up, and the bill,
   the parts on the van and the cash follow from that.

   Rules:
   1. One list of calls (a no-heat call, a boiler replacement and a plan renewal are
      all calls), one of visits, one of bills. Every screen reads those.
   2. A service call is a service charge, hours and parts. An installation is a price
      the customer said yes to; hours and parts on it are only cost.
   3. A part used on a call comes off that tech's van.
   4. Booking over somebody puts that customer back in "needs a time". Nobody is lost.
   5. The office sees prices, never cost, profit or the bank. The tech sees his own
      calls and what the customer pays, because he collects it.
   6. Pinned to Wednesday, December 30, 2026, like the other samples.
   ────────────────────────────────────────────────────────────────────── */

const BIZ = 'Pasko Plumbing & Heating'
const RATE = 145, OWN = 44 // an hour to the customer, and what it costs us
const FEE = 120, NIGHT = 185
const TECHS = ['Mike', 'Yossi', 'Luis']
const DOES = { Mike: 'Plumbing and heat', Yossi: 'Heat and AC', Luis: 'Drains and plumbing' }
const SLOTS = ['8 to 10', '10 to 12', '12 to 2', '2 to 4']
const DAYTIME = [0, 1, 2, 3], TONIGHT = 4
const SUPPLY = ['Garrison Supply', 'Lowell Heating Supply']
const WRONG = ['No heat', 'No hot water', 'Leak', 'Clogged drain', 'Toilet', 'Faucet or shower', 'Boiler noise', 'AC not cooling', 'Water heater', 'Smell of gas']
const PLANS = [['Boiler plan', 220], ['AC plan', 180], ['Whole-house plan', 360]]
const onCall = (d) => ['Luis', 'Mike', 'Yossi'][Math.max(0, OPEN_DAYS.indexOf(d)) % 3]
const slotName = (s) => (s === 'day' ? 'All day' : s === TONIGHT ? 'Tonight' : SLOTS[s])

/* ─── Where the sample starts ─────────────────────────────────────────── */

const P = (id, name, address, phone, has = [], plan, note) => ({ id, name, address, phone, has: has.map(([what, year]) => ({ what, year })), plan, note })
const SEED_PEOPLE = [
  P('or', 'Elena Ortiz', '18 Fenwick St', '555-0142', [['Gas furnace', 2011]]),
  P('ka', 'Simon Kaplan', '77 Orchard Rd', '555-0118', [['40-gallon gas water heater', 2026]]),
  P('fe', 'Ruth Feld', '204 Maple Ave', '555-0171', [['Gas boiler', 1998]]),
  P('br', 'Tom Brennan', '9 Haddon Ct', '555-0126', [['Gas boiler', 2014], ['Water heater', 2019]], { what: 'Boiler plan', price: 220, renews: '2027-01-08' }),
  P('wh', 'Dana Whelan', '61 Cedar Ln', '555-0109', [['Oil boiler', 2006]]),
  P('mo', 'Luz Moreno', '340 Bay Ave, apt 2', '555-0163'),
  P('ro', 'Aaron Rosen', '12 Tilton Rd', '555-0155', [], null, 'Side door. The dog is friendly.'),
  P('de', 'Joan Delaney', '58 Union St', '555-0137', [['50-gallon gas water heater', 2015]]),
  P('pa', 'Chris Park', '421 Grove St', '555-0180'),
  P('iq', 'Sana Iqbal', '33 Winding Way', '555-0194', [['Gas furnace', 2009]]),
  P('ma', 'Peter Marsh', '150 Hillside Dr', '555-0112', [['Heat pump', 2021]], { what: 'Whole-house plan', price: 360, renews: '2027-01-13' }),
  P('st', 'Miriam Stein', '26 Laurel Pl', '555-0148', [['Gas boiler', 2008]]),
  P('co', 'Greg Cole', '7 Foster St', '555-0121'),
  P('du', 'Dunmore Bakery', '88 Main St', '555-0100', [['Grease trap', 2017]], null, 'Back door, after 9. Ask for Gina.'),
  P('wk', 'Helen Whitlock', '19 Prospect St', '555-0177', [['40-gallon gas water heater', 2012]]),
  P('gu', 'Anil Gupta', '512 Ridge Rd', '555-0166', [['Window units', 2018]]),
  P('ha', 'Beth Halpern', '45 Quincy Ave', '555-0133'),
  P('no', 'Frank Novak', '230 Elm St', '555-0159'),
  P('av', 'Averill Apartments', '600 Lake Ave', '555-0104', [['Three 75-gallon water heaters', 2026]]),
  P('pr', 'Carol Prentiss', '14 Summit Rd', '555-0129', [['Gas boiler', 2003]], { what: 'Boiler plan', price: 220, renews: '2027-01-21', due: true }),
]

const part = (name, q, price, cost) => ({ name, q, price, cost })
const hrs = (date, who, h) => ({ date, who, h })
const inv = (id, date, amount, memo) => ({ id, date, amount, memo })
const got = (id, date, amount, method) => ({ id, date, amount, method })
const C = (id, who, what, status, more) => ({ id, who, what, kind: 'Service', status, hours: [], parts: [], invoices: [], payments: [], ...more })
const SEED_CALLS = [
  C('c1', 'wh', 'No heat', 'New', { came: 'Voicemail, 6:40 this morning', note: 'Went out overnight. Two small kids in the house.' }),
  C('c2', 'mo', 'Faucet or shower', 'New', { came: 'Website, last night', note: 'Shower drips all night. Any day is fine.' }),
  C('c3', 'or', 'No heat', 'Finished', { done: '2026-12-29', fee: FEE, hours: [hrs('2026-12-29', 'Mike', 2)], parts: [part('Ignitor', 1, 85, 31), part('Flame sensor', 1, 55, 14)], did: 'Changed the ignitor and flame sensor. Ran it through three cycles.' }),
  C('c4', 'ka', 'New water heater', 'Finished', { kind: 'Installation', price: 2650, est: { goods: 1150, hours: 5 }, sent: '2026-12-23', done: '2026-12-29', hours: [hrs('2026-12-29', 'Luis', 5)], did: 'New heater is in. Needed a longer vent than planned.' }),
  C('c5', 'fe', 'New boiler', 'Quoted', { kind: 'Installation', price: 9400, est: { goods: 4850, hours: 22 }, sent: '2026-12-26', permit: 'needed' }),
  C('c6', 'gu', 'AC for the upstairs', 'Quoted', { kind: 'Installation', price: 6800, est: { goods: 3300, hours: 18 }, sent: '2026-12-22' }),
  C('c7', 'wk', 'New water heater', 'To price', { kind: 'Installation', came: 'Luis, yesterday', note: 'Hers is 14 years old and rusted at the bottom. Wants a price.' }),
  C('c8', 'ha', 'Bathroom rough-in', 'Booked', { kind: 'Installation', price: 4600, est: { goods: 1240, hours: 24 }, sent: '2026-12-16', ordered: true, invoices: [inv('i8', '2026-12-17', 2300, 'Deposit')], payments: [got('p8', '2026-12-21', 2300, 'Check')] }),
  C('c9', 'ro', 'Leak', 'Booked', { note: 'Under the kitchen sink.' }),
  C('c10', 'de', 'No hot water', 'Booked'), C('c11', 'pa', 'Toilet', 'Booked', { note: 'Keeps running, upstairs bath.' }),
  C('c12', 'iq', 'No heat', 'Booked', { note: "Pilot won't stay lit." }), C('c13', 'br', 'Boiler tune-up', 'Booked', { kind: 'Plan visit' }),
  C('c14', 'ma', 'Thermostat', 'Booked', { note: 'Upstairs reads 10 degrees off.' }), C('c15', 'st', 'Boiler noise', 'Booked', { note: "Banging at night. She's home all week." }),
  C('c16', 'co', 'Clogged drain', 'Booked', { note: 'Kitchen line, second time this year.' }), C('c17', 'du', 'Clogged drain', 'Booked', { note: 'Floor drain by the ovens.' }),
  C('c18', 'av', 'Three new water heaters', 'Billed', { kind: 'Installation', price: 8760, est: { goods: 4300, hours: 20 }, sent: '2026-12-09', done: '2026-12-21', hours: [hrs('2026-12-18', 'Mike', 10), hrs('2026-12-21', 'Luis', 9)], parts: [], invoices: [inv('i18a', '2026-12-10', 4380, 'Deposit'), inv('i18', '2026-12-21', 4380, 'Three new water heaters')], payments: [got('p18', '2026-12-14', 4380, 'Bank transfer')] }),
  C('c19', 'no', 'Bathroom rough-in', 'Billed', { kind: 'Installation', price: 5200, est: { goods: 1500, hours: 26 }, sent: '2026-11-30', done: '2026-12-15', hours: [hrs('2026-12-14', 'Mike', 16), hrs('2026-12-15', 'Luis', 12)], invoices: [inv('i19a', '2026-12-01', 2600, 'Deposit'), inv('i19', '2026-12-15', 2600, 'Bathroom rough-in')], payments: [got('p19', '2026-12-03', 2600, 'Check')] }),
  C('c20', 'du', 'Clogged drain', 'Billed', { done: '2026-12-18', fee: FEE, hours: [hrs('2026-12-18', 'Luis', 6)], parts: [part('Grease line repair kit', 2, 435, 190)], did: 'Cut out and replaced 6 feet of the grease line.', invoices: [inv('i20', '2026-12-18', 1860, 'Clogged drain')] }),
  C('c21', 'pr', 'No heat', 'Billed', { done: '2026-12-22', fee: FEE, hours: [hrs('2026-12-22', 'Yossi', 3)], parts: [part('Circulator pump', 1, 385, 172)], did: 'Changed the circulator.', invoices: [inv('i21', '2026-12-22', 940, 'No heat')] }),
  C('c22', 'st', 'Boiler noise', 'Billed', { done: '2026-11-19', fee: FEE, hours: [hrs('2026-11-19', 'Yossi', 1)], did: 'Bled the radiators. If it comes back, check the expansion tank.', invoices: [inv('i22', '2026-11-19', 265, 'Boiler noise')], payments: [got('p22', '2026-11-19', 265, 'Credit card')] }),
  C('c23', 'co', 'Clogged drain', 'Billed', { done: '2026-08-11', fee: FEE, hours: [hrs('2026-08-11', 'Luis', 1.5)], did: 'Snaked the kitchen line, 30 feet. Grease.', invoices: [inv('i23', '2026-08-11', 338, 'Clogged drain')], payments: [got('p23', '2026-08-11', 338, 'Credit card')] }),
]
const V = (id, call, date, slot, who, state) => ({ id, call, date, slot, who: [].concat(who), state })
const SEED_VISITS = [
  V('v1', 'c3', '2026-12-29', 3, 'Mike', 'done'), V('v2', 'c4', '2026-12-29', 'day', 'Luis', 'done'),
  V('v3', 'c9', TODAY, 0, 'Mike', 'here'), V('v4', 'c10', TODAY, 1, 'Mike'), V('v5', 'c11', TODAY, 3, 'Mike'),
  V('v6', 'c12', TODAY, 0, 'Yossi', 'here'), V('v7', 'c13', TODAY, 1, 'Yossi'), V('v8', 'c14', TODAY, 2, 'Yossi'), V('v9', 'c15', TODAY, 3, 'Yossi'),
  V('v10', 'c16', TODAY, 0, 'Luis', 'way'), V('v11', 'c17', TODAY, 1, 'Luis'),
  V('v12', 'c8', '2027-01-04', 'day', 'Mike'), V('v13', 'c8', '2027-01-05', 'day', 'Mike'),
]

// What is on each van and in the shop. "keep" is how many a van should carry, "low" is when the shop reorders.
const S = (name, price, cost, vans, keep, shop, low, from = SUPPLY[0]) => ({ name, price, cost, vans: { Mike: vans[0], Yossi: vans[1], Luis: vans[2] }, keep, shop, low, from })
const SEED_PARTS = [
  S('Ignitor', 85, 31, [1, 3, 0], [2, 3, 0], 4, 3, SUPPLY[1]), S('Flame sensor', 55, 14, [1, 2, 0], [2, 2, 0], 5, 3, SUPPLY[1]), S('Thermocouple', 48, 11, [2, 2, 1], [2, 2, 1], 3, 3, SUPPLY[1]),
  S('Circulator pump', 385, 172, [1, 1, 0], [1, 1, 0], 1, 2, SUPPLY[1]), S('Expansion tank', 140, 52, [1, 1, 0], [1, 1, 0], 2, 2, SUPPLY[1]), S('Thermostat', 165, 68, [0, 2, 0], [0, 2, 0], 3, 2, SUPPLY[1]),
  S('Water heater gas valve', 210, 96, [1, 0, 1], [1, 0, 1], 0, 1), S('Shutoff valve', 38, 9, [6, 2, 4], [6, 2, 4], 14, 10), S('Supply line', 24, 6, [5, 1, 4], [6, 2, 4], 18, 10),
  S('P-trap kit', 32, 8, [3, 0, 3], [3, 0, 3], 7, 6), S('Toilet fill valve', 42, 12, [2, 0, 2], [3, 0, 3], 6, 6), S('Wax ring', 18, 4, [3, 0, 3], [3, 0, 3], 8, 6), S('Shower cartridge', 78, 29, [2, 0, 1], [2, 0, 1], 2, 3),
]

const SEED_BILLS = [
  { id: 'b1', who: SUPPLY[1], what: 'December parts', amount: 2160, date: '2026-12-22', due: '2027-01-20' },
  { id: 'b2', who: SUPPLY[0], what: 'December parts', amount: 3480, date: '2026-12-18', due: '2027-01-11' },
  { id: 'b3', who: SUPPLY[0], call: 'c4', amount: 1310, date: '2026-12-28', due: '2027-01-15' },
  { id: 'b4', who: SUPPLY[0], call: 'c8', amount: 1240, date: '2026-12-23', due: '2027-01-08' },
  { id: 'b5', who: SUPPLY[0], call: 'c18', amount: 4265, date: '2026-12-16', due: '2026-12-28', paid: '2026-12-28' },
  { id: 'b6', who: SUPPLY[0], call: 'c19', amount: 1540, date: '2026-12-08', due: '2026-12-22', paid: '2026-12-22' },
]
const FIXED = [
  ...['2026-12-31', '2027-01-08', '2027-01-15', '2027-01-22'].map((due) => ({ id: 'pr' + due, who: 'Payroll', amount: 6400, due })),
  { id: 'rent', who: 'Shop rent', amount: 2400, due: '2027-01-04' }, { id: 'van', who: 'Van payments', amount: 1860, due: '2027-01-06' },
  { id: 'ins', who: 'Insurance', amount: 2150, due: '2027-01-15' }, { id: 'fuel', who: 'Fuel card', amount: 1420, due: '2027-01-18' },
]
const BANK = 36900

/* ─── The arithmetic ──────────────────────────────────────────────────── */

const big = (c) => c.kind === 'Installation'
const labor = (c) => sum(c.hours, (h) => h.h)
const goods = (c) => sum(c.parts, (p) => p.q * p.price)
// What the customer pays. A plan covers the visit, so only parts are extra.
const total = (c) => (c.price != null ? c.price : c.kind === 'Plan visit' ? goods(c) : (c.fee || 0) + Math.round(labor(c) * RATE) + goods(c))
const billed = (c) => sum(c.invoices, (i) => i.amount)
const paid = (c) => sum(c.payments, (p) => p.amount)
const open = (c) => billed(c) - paid(c)
const toBill = (c) => Math.max(0, total(c) - billed(c))
const material = (c, bills) => sum(c.parts, (p) => p.q * p.cost) + sum(bills.filter((b) => b.call === c.id), (b) => b.amount)
const cost = (c, bills) => material(c, bills) + labor(c) * OWN
const estimate = (c) => (c.est ? c.est.goods + c.est.hours * OWN : 0)
const last = (name) => (/Bakery|Apartments/.test(name) ? name.split(' ')[0] : name.split(' ').slice(-1)[0])
const order = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.slot === 'day' ? 0 : a.slot) - (b.slot === 'day' ? 0 : b.slot))
const covers = (v, slot) => v.slot === slot || (v.slot === 'day' && slot !== TONIGHT)
const SAID = { way: 'On the way', here: 'There now', done: 'Finished' }
const hoursText = (h) => `${h} ${h === 1 ? 'hour' : 'hours'}`
const lower = (s) => (/^AC/.test(s) ? s : s[0].toLowerCase() + s.slice(1))
const when = (d) => dayName(d).replace(/^To/, 'to')

const time = (d, s) => (d === TODAY && s === TONIGHT ? 'tonight' : `${when(d)}, ${lower(slotName(s))}`)

const MORE = `
.pp-days{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:6px;max-width:640px}
.pp-days button{padding:9px 2px!important;white-space:nowrap;border:1px solid ${BORDER}!important;border-radius:5px;background:${CARD}!important;text-align:center!important;font-size:15px!important;line-height:1.3}
.pp-days button small{display:block;color:${MUTED};font-size:14px}
.pp-days button.on{border-color:${INK}!important}.pp-days button:disabled{opacity:.35;cursor:default}
.pp-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;margin-top:28px}
.pp-board h2{margin:0 0 2px}.pp-board h2+small{color:${MUTED};font-size:15px;display:block;margin-bottom:12px}
.pp-slot{display:grid;grid-template-columns:66px minmax(0,1fr);gap:8px;border-top:1px solid ${BORDER};padding:8px 0;align-items:start}
.pp-slot time{color:${MUTED};font-size:15px;padding-top:9px;white-space:nowrap}
.pp-slot button{width:100%;min-height:62px;border-radius:5px;padding:8px 11px!important;font-size:15px!important;line-height:1.35;color:#C6D1E2!important}
.pp-slot button.full{background:${CARD}!important}.pp-slot button.full:hover{background:#14304F!important}
.pp-slot button b{display:block;color:${INK};font-weight:600}
.pp-slot button.free{border:1px dashed #2B4569!important;color:${MUTED}!important}.pp-slot button.free:hover{color:${INK}!important}
.pp-tech{margin-bottom:22px}.pp-tech>b{font-weight:600}.pp-tech>small{color:${MUTED};font-size:15px;margin-left:10px}
.pp-tech .kf-r{padding:10px 0;grid-template-columns:78px minmax(0,1fr) auto;align-items:start}
.pp-tech .kf-r time{color:${MUTED};white-space:nowrap}
.pp-pick{margin-bottom:14px}.pp-pick p{margin-bottom:6px}.pp-pick p small{color:${MUTED};font-size:15px;margin-left:8px}
.pp-pick>div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.pp-pick button{min-height:56px;padding:5px 2px;border:1px solid ${BORDER};border-radius:5px;background:${CARD};color:${INK};font-size:15px;line-height:1.3;cursor:pointer;text-align:center;overflow:hidden}
.pp-pick button small{display:block;font-size:14px;color:${MUTED};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-pick button.taken{background:none}.pp-pick button.night{grid-column:1/-1;min-height:46px}
.pp-pick button.on{background:${INK};color:#07142A;border-color:${INK}}.pp-pick button.on small{color:#34435A}
.pp-pick button:disabled{opacity:.4;cursor:default}
.pp-part{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;padding:8px 0;border-bottom:1px solid ${BORDER}}
.pp-part small{display:block;color:${MUTED};font-size:15px}
.pp-n{display:inline-flex;align-items:center;gap:4px}.pp-n b{min-width:30px;text-align:center;font-variant-numeric:tabular-nums}
.pp-n button{width:44px;height:44px;border:1px solid #34537C!important;border-radius:5px;background:${CARD}!important;color:${INK};font-size:20px!important;text-align:center!important;cursor:pointer}
.pp-n button:disabled{opacity:.35;cursor:default}
.pp-van{columns:2;column-gap:56px}.pp-van .kf-kv{break-inside:avoid;border-bottom:1px solid ${BORDER};padding:10px 0}
.pp-tabs{display:flex;flex-wrap:wrap;gap:4px 20px;margin-bottom:18px}
.pp-tabs button{min-height:42px;color:${MUTED}!important;border-bottom:2px solid transparent!important}.pp-tabs button.on{color:${INK}!important;border-color:#8DB8FF!important}
.kf-due.q{grid-template-columns:62px minmax(0,1fr) auto;padding:10px 0;border-bottom:1px solid ${BORDER}}.kf-due.q small{display:block}
@media(min-width:861px){.kf-side{width:232px}}
.kf-side .kf-role button{margin-right:14px}.kf-side .kf-role button:last-child{margin-right:0}
.kf .kf-r[data-lead]{outline-offset:7px;border-radius:3px}
@media(max-width:1100px){.pp-board{gap:14px}.pp-slot{grid-template-columns:1fr;gap:2px}.pp-slot time{padding:0}}
@media(max-width:860px){.pp-board{display:block;margin-top:24px}.pp-board>section{margin-bottom:28px}.pp-slot{grid-template-columns:70px minmax(0,1fr);gap:8px}.pp-slot time{padding-top:9px}.pp-slot button{font-size:16px!important}.pp-van{columns:1}.kf-due.p{grid-template-columns:62px minmax(0,1fr) auto}.kf-due.p .kf-b{grid-column:2/-1;justify-self:start;margin:6px 0}}
`

const TABS = [['today', 'Today'], ['schedule', 'Schedule'], ['calls', 'Calls'], ['people', 'Customers'], ['parts', 'Parts'], ['money', 'Money'], ['qb', 'QuickBooks']]
const ROLES = [['owner', 'Owner'], ['office', 'Office'], ['tech', 'Tech']]
const TITLE = { call: 'New call', book: 'Pick a time', days: 'Pick the days', write: 'Write up the call', bill: 'Check the bill', quote: 'Price the job', deposit: 'Ask for a deposit', goods: 'Order what it needs', pay: 'Record a payment', payer: 'Who paid?', bigger: 'They need something bigger', plan: 'Put them on a plan', has: 'What they have', order: 'Order parts', cost: 'Enter a bill' }

/* ─── Page ────────────────────────────────────────────────────────────── */

export default function PaskoPlumbing() {
  const router = useRouter()
  const embedded = isDemoEmbedQuery(router.query)
  const [people, setPeople] = useState(SEED_PEOPLE)
  const [calls, setCalls] = useState(SEED_CALLS)
  const [visits, setVisits] = useState(SEED_VISITS)
  const [parts, setParts] = useState(SEED_PARTS)
  const [orders, setOrders] = useState([])
  const [bills, setBills] = useState(SEED_BILLS)
  const [bank, setBank] = useState(BANK)
  const [toDeposit, setToDeposit] = useState(0)
  const [fixedPaid, setFixedPaid] = useState({})
  const [role, setRole] = useState('owner')
  const [tab, setTab] = useState('today')
  const [page, setPage] = useState(null) // the call or customer that is open
  const [day, setDay] = useState(TODAY)
  const [form, setForm] = useState(null)
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState(null)
  const n = useRef(100), timer = useRef(null)
  const uid = (p) => `${p}${++n.current}`

  useEffect(() => {
    if (!embedded) return undefined
    document.documentElement.classList.add('demo-embed')
    return () => document.documentElement.classList.remove('demo-embed')
  }, [embedded])
  useEffect(() => {
    if (!form) return undefined
    const esc = (e) => { if (e.key === 'Escape') setForm(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [form])

  const ask = (k, more) => setForm({ k, ...more })
  const say = (t, next) => { setForm(next || null); setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), 2800) }
  const goTab = (t) => { setTab(t); setPage(null); setMenu(false); setForm(null); window.scrollTo(0, 0) }
  const show = (t, id) => { setTab(t); setPage(id); window.scrollTo(0, 0) }
  const signIn = (r) => { setRole(r); goTab('today') }
  const by = (id) => calls.find((c) => c.id === id)
  const person = (id) => people.find((p) => p.id === id) || {}
  const edit = (id, f) => setCalls((all) => all.map((c) => (c.id === id ? { ...c, ...f(c) } : c)))
  const editPerson = (id, f) => setPeople((all) => all.map((p) => (p.id === id ? { ...p, ...f(p) } : p)))

  /* ── cash ── */
  const out = [...FIXED.filter((b) => !fixedPaid[b.id]), ...bills.filter((b) => !b.paid)].filter((b) => b.due <= HORIZON).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
  const cash = { bank, toDeposit, out, coming: sum(calls, open), ready: sum(calls.filter((c) => c.status === 'Finished'), toBill), outTotal: sum(out, (b) => b.amount) }
  cash.left = bank + toDeposit + cash.coming + cash.ready - cash.outTotal

  const act = {
    deposit: () => { setBank((b) => b + toDeposit); setToDeposit(0); say(`${fmt(toDeposit)} is in the bank.`) },
    payBill: (b) => {
      setBank((x) => x - b.amount)
      if (FIXED.some((f) => f.id === b.id)) setFixedPaid((x) => ({ ...x, [b.id]: TODAY }))
      else setBills((all) => all.map((x) => (x.id === b.id ? { ...x, paid: TODAY } : x)))
      say(`${b.who}, ${fmt(b.amount)}, is paid.`)
    },
    addBill: (b) => { setBills((all) => [...all, { ...b, id: uid('b'), date: TODAY }]); say(`${b.who}, ${fmt(b.amount)}, is due ${dshort(b.due)}.`) },
    // A new call, with a time or without one. A new name becomes a customer.
    call: ({ who, name, address, phone, what, kind, note }, spot) => {
      let id = who
      if (!id) { id = uid('p'); setPeople((all) => [...all, { id, name, address: address || 'No address yet', phone, has: [] }]) }
      const call = uid('c')
      setCalls((all) => [{ ...C(call, id, what, spot ? 'Booked' : 'New'), kind: kind || 'Service', note, came: 'Called today' }, ...all])
      if (kind === 'Plan visit') editPerson(id, (p) => ({ plan: { ...p.plan, due: false } }))
      if (spot) act.place(call, spot, name || person(id).name)
      else say(`${name || person(id).name} is saved. Needs a time.`)
    },
    // One tech, one time. Whoever was in that spot goes back to "needs a time".
    place: (id, { date, slot, tech, bump }, name) => {
      setVisits((all) => [...all.filter((v) => v.call !== id && !(bump && v.id === bump.id)), V(uid('v'), id, date, slot, tech)])
      setCalls((all) => all.map((c) => (c.id === id ? { ...c, status: 'Booked', moved: false } : bump && c.id === bump.call ? { ...c, status: 'New', moved: true } : c)))
      say(`${name || person(by(id).who).name}: ${tech}, ${time(date, slot)}.`)
    },
    days: (c, days, who) => {
      setVisits((all) => [...all.filter((v) => v.call !== c.id || v.state), ...days.map((d) => V(uid('v'), c.id, d, 'day', who))])
      edit(c.id, () => ({ status: 'Booked' })); say(`${names(who)}, ${names(days.map((d) => (d === TODAY ? 'today' : `${weekday(d).slice(0, 3)} ${dshort(d)}`)))}.`)
    },
    unbook: (c) => { setVisits((all) => all.filter((v) => v.call !== c.id || v.state)); edit(c.id, () => ({ status: 'New' })); say('Off the schedule. Needs a time.') },
    cancel: (c) => { setVisits((all) => all.filter((v) => v.call !== c.id)); setCalls((all) => all.filter((x) => x.id !== c.id)); setPage(null); say(`${person(c.who).name}'s call is canceled.`) },
    state: (v, state) => { setVisits((all) => all.map((x) => (x.id === v.id ? { ...x, state } : x))); say(state === 'way' ? `${person(by(v.call).who).name} got a text that you're on the way.` : 'The office can see you got there.') },
    // Hours and parts from the call. The parts come off that tech's van.
    write: (c, { tech, h, used, extra, did, fee, finished }, visit) => {
      const before = Object.fromEntries((c.van || []).map((p) => [p.name, p.q]))
      setParts((all) => all.map((p) => { const d = (used[p.name] || 0) - (before[p.name] || 0); return d ? { ...p, vans: { ...p.vans, [tech]: p.vans[tech] - d } } : p }))
      const van = parts.filter((p) => used[p.name]).map((p) => part(p.name, used[p.name], p.price, p.cost))
      const redo = c.status === 'Finished'
      const next = { ...c, fee, did, hours: redo || !big(c) ? [hrs(c.done || TODAY, tech, h)] : [...c.hours, hrs(TODAY, tech, h)] }
      const own = extra.filter((x) => x.name.trim() && num(x.price) > 0).map((x) => part(x.name.trim(), 1, num(x.price), num(x.price) / 2))
      next.parts = big(c) && !redo ? [...c.parts, ...van, ...own] : [...van, ...own]
      next.van = finished ? van : []
      if (finished) { next.status = toBill(next) > 0 ? 'Finished' : 'Billed'; next.done = c.done || TODAY }
      edit(c.id, () => next)
      if (visit) setVisits((all) => all.filter((v) => !(finished && v.call === c.id && v.date > TODAY)).map((v) => (v.id === visit.id ? { ...v, state: 'done' } : v)))
      if (finished && big(c)) editPerson(c.who, (p) => ({ has: [...p.has, { what: c.what.replace(/^New /, '').replace(/^./, (x) => x.toUpperCase()), year: 2026 }] }))
      say(!finished ? 'Saved. The job goes on.' : next.status === 'Billed' ? 'Finished. Nothing extra to bill.' : `Finished. ${fmt(toBill(next))} to bill.`)
    },
    bill: (c, amount, memo) => { edit(c.id, (x) => ({ status: x.status === 'Finished' ? 'Billed' : x.status, invoices: [...x.invoices, inv(uid('i'), TODAY, amount, memo || c.what)] })); say(`The bill for ${fmt(amount)} went to ${person(c.who).name}.`) },
    pay: (c, amount, method, atDoor) => {
      edit(c.id, (x) => ({ ...(atDoor ? { status: 'Billed', invoices: [...x.invoices, inv(uid('i'), TODAY, amount, c.what)] } : {}), payments: [...x.payments, got(uid('g'), TODAY, amount, method)] }))
      if (['Check', 'Cash'].includes(method)) setToDeposit((x) => x + amount); else setBank((x) => x + amount)
      say(`${fmt(amount)} from ${person(c.who).name} is saved.`)
    },
    bigger: (c, what, note) => { setCalls((all) => [{ ...C(uid('c'), c.who, what, 'To price'), kind: 'Installation', came: 'Mike, today', note }, ...all]); say('The office has it.') },
    quote: (c, { what, price, est, permit }) => { edit(c.id, () => ({ what, price, est, permit: permit ? 'needed' : undefined, status: 'Quoted', sent: TODAY })); say(`The price, ${fmt(price)}, went to ${person(c.who).name}.`) },
    yes: (c) => { edit(c.id, () => ({ status: 'New' })); say(`${person(c.who).name} said yes.`, { k: 'deposit', call: c.id }) },
    no: (c) => { edit(c.id, () => ({ status: 'Lost' })); say('Moved out of the way.') },
    permit: (c) => { edit(c.id, () => ({ permit: 'in' })); say('The permit is in.') },
    goods: (c, who, amount, due) => { setBills((all) => [...all, { id: uid('b'), who, call: c.id, amount, date: TODAY, due }]); edit(c.id, () => ({ ordered: true })); say(`Ordered from ${who}, ${fmt(amount)}.`) },
    has: (p, what, year) => { editPerson(p.id, (x) => ({ has: [...x.has, { what, year }] })); say('Saved.') },
    plan: (p, what, price) => {
      const from = p.plan && p.plan.renews > TODAY ? p.plan.renews : TODAY, renews = `${+from.slice(0, 4) + 1}${from.slice(4)}`
      editPerson(p.id, (x) => ({ plan: { ...x.plan, what, price, renews, due: x.plan ? x.plan.due : true } }))
      setCalls((all) => [{ ...C(uid('c'), p.id, what, 'Billed'), kind: 'Plan', price, done: TODAY, invoices: [inv(uid('i'), TODAY, price, `${what}, one year`)] }, ...all])
      say(`${p.name} is covered to ${dshort(renews)}, ${renews.slice(0, 4)}. The bill is sent.`)
    },
    fill: (t) => { setParts((all) => all.map((p) => { const k = Math.min(p.shop, Math.max(0, p.keep[TECHS.indexOf(t)] - p.vans[t])); return k ? { ...p, shop: p.shop - k, vans: { ...p.vans, [t]: p.vans[t] + k } } : p })); say(`${t}'s van is filled.`) },
    order: (from, items) => {
      const amount = sum(items, (x) => x.q * x.cost)
      setOrders((all) => [...all, { id: uid('o'), from, items, amount }])
      setBills((all) => [...all, { id: uid('b'), who: from, what: 'Parts order', amount, date: TODAY, due: '2027-01-25' }])
      say(`${fmt(amount)} of parts is on the way.`)
    },
    arrived: (o) => { setParts((all) => all.map((p) => { const x = o.items.find((y) => y.name === p.name); return x ? { ...p, shop: p.shop + x.q } : p })); setOrders((all) => all.filter((x) => x.id !== o.id)); say('The parts are in the shop.') },
  }

  const boss = role === 'owner', call = form && by(form.call), who = form && person(form.person || (call || {}).who)
  const all = { people, calls, visits, parts, orders, bills, cash, ask, act, by, person, show, goTab, boss, role, day, setDay }
  const title = form && (form.k === 'plan' && who.plan ? 'Renew the plan' : form.k === 'write' && big(call) ? 'Write up the job' : TITLE[form.k])

  return (
    <>
      <SampleHead title="Pasko Plumbing & Heating | Plumbing and HVAC sample" description="Sample for a plumbing and heating company: calls, techs, parts, bills and the cash in one place, tied to QuickBooks. Made-up business." path="/pasko-plumbing" />
      <Head><meta name="viewport" content="width=device-width, initial-scale=1" /><DemoFontLinks /></Head>
      <style dangerouslySetInnerHTML={{ __html: CSS + MORE }} />
      <DemoLobby />
      <div className={`kf ${DEMO_PORTAL_ROOT_CLASS}${menu ? ' mo' : ''}`}>
        <header className="kf-top">
          <b>Pasko Plumbing{!boss && <small>{role === 'tech' ? 'Mike' : 'Office'}</small>}</b>
          <button className="kf-b" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        </header>
        <aside className="kf-side">
          <b className="kf-biz">{BIZ}</b>
          <nav className="kf-nav">
            {(boss ? TABS : role === 'office' ? TABS.slice(0, 5) : [['today', 'My day'], ['van', 'My van']]).map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => goTab(k)}>{t}</button>)}
          </nav>
          <div className="kf-role"><span>Signed in as</span>{ROLES.map(([k, t]) => <button key={k} aria-pressed={role === k} onClick={() => signIn(k)}>{t}</button>)}</div>
        </aside>
        <main className="kf-main">
          {role === 'tech' ? (tab === 'van' ? <Van {...all} /> : <TechDay {...all} />) : <>
            {tab === 'today' && <Today {...all} />}
            {tab === 'schedule' && <Schedule {...all} />}
            {tab === 'calls' && (by(page) ? <CallPage {...all} c={by(page)} back={() => goTab('calls')} /> : <Calls {...all} />)}
            {tab === 'people' && (page ? <PersonPage {...all} p={person(page)} back={() => goTab('people')} /> : <People {...all} />)}
            {tab === 'parts' && <Parts {...all} />}
            {boss && tab === 'money' && <Money {...all} />}
            {boss && tab === 'qb' && <Books calls={calls} bills={bills} person={person} fixedPaid={fixedPaid} />}
          </>}
        </main>
      </div>

      {form && (
        <div className="kf-veil" onClick={(e) => { if (e.target === e.currentTarget) setForm(null) }}>
          <section className="kf-panel" role="dialog" aria-modal="true" aria-label={title} key={form.k + (form.call || form.person || '')}>
            <header><h2>{title}</h2><button onClick={() => setForm(null)}>Close</button></header>
            {who.name && form.k !== 'call' && <p className="kf-for">{who.name}{call && call.kind !== 'Plan' ? `, ${lower(call.what)}` : ''}</p>}
            <Form {...all} form={form} c={call} p={who} />
          </section>
        </div>
      )}
      {toast && <div className="kf-toast" role="status">{toast}</div>}
    </>
  )
}

function Form(x) {
  const { form, calls, person, ask } = x
  const K = { call: NewCall, book: Book, days: Days, write: Write, bill: Bill, quote: Quote, deposit: Deposit, goods: Goods, pay: Pay, bigger: Bigger, plan: Plan, has: Has, order: Order, cost: Cost }[form.k]
  if (form.k === 'payer') return <div className="kf-who">{calls.filter((c) => open(c) > 0).map((c) => <button key={c.id} onClick={() => ask('pay', { call: c.id })}>{person(c.who).name}<small>{fmt(open(c))}</small></button>)}</div>
  return K ? <K {...x} /> : null
}

/* ─── Today ───────────────────────────────────────────────────────────── */

function Cash({ cash, ask, act }) {
  return (
    <>
      <div className="kf-big">{fmt(cash.bank)}</div>
      <p style={{ color: MUTED, marginBottom: 12 }}>in the bank</p>
      {cash.toDeposit > 0 && <KV k="To deposit" v={fmt(cash.toDeposit)}> <button className="kf-b" onClick={act.deposit}>Mark deposited</button></KV>}
      <KV k="Billed, coming in" v={fmt(cash.coming)} />
      <KV k="Finished, not billed yet" v={fmt(cash.ready)} />
      <KV k={`Bills to pay by ${dshort(HORIZON)}`} v={fmt(cash.outTotal)} />
      <KV k="Leaves you" v={fmt(cash.left)} sum />
      {cash.coming > 0 && <button className="kf-b" style={{ marginTop: 12 }} onClick={() => ask('payer')}>Record a payment</button>}
    </>
  )
}

const low = (parts, t) => parts.filter((p) => p.vans[t] < p.keep[TECHS.indexOf(t)] && p.shop > 0)

function Today(x) {
  const { calls, people, visits, parts, cash, ask, act, by, person, show, goTab, boss } = x
  const [shut, setShut] = useState(true)
  const week = sum(cash.out.filter((b) => b.due <= '2027-01-03'), (b) => b.amount)
  const fresh = calls.filter((c) => c.status === 'New' && !big(c)), needs = []
  const nm = (c) => person(c.who).name
  calls.filter((c) => c.status === 'Finished').forEach((c) => needs.push({ k: c.id, t: `Bill for ${nm(c)}`, s: `${fmt(toBill(c))}, ${lower(c.what)}`, b: 'Check it', go: () => ask('bill', { call: c.id }) }))
  if (boss) calls.filter((c) => c.status === 'To price').forEach((c) => needs.push({ k: c.id, t: `${c.what}, ${nm(c)}`, s: c.note, b: 'Price it', go: () => ask('quote', { call: c.id }) }))
  calls.filter((c) => big(c) && ['New', 'Booked'].includes(c.status)).forEach((c) => {
    if (c.permit === 'needed') needs.push({ k: 'p' + c.id, t: `Permit, ${lower(c.what)} for ${nm(c)}`, s: 'Not in yet', b: 'Permit is in', go: () => act.permit(c) })
    if (!c.ordered && boss) needs.push({ k: 'o' + c.id, t: `${c.what} for ${nm(c)}`, s: 'Not ordered yet', b: 'Order it', go: () => ask('goods', { call: c.id }) })
    if (c.status === 'New') needs.push({ k: 'd' + c.id, t: `${c.what} for ${nm(c)}`, s: 'No day picked', b: 'Pick the days', go: () => ask('days', { call: c.id }) })
  })
  calls.filter((c) => c.status === 'Quoted').forEach((c) => needs.push({ k: c.id, t: `${c.what}, ${nm(c)}`, s: `${fmt(c.price)}, sent ${dshort(c.sent)}`, b: 'They said yes', go: () => act.yes(c) }))
  people.filter((p) => p.plan && p.plan.renews <= plus(TODAY, 14)).forEach((p) => needs.push({ k: 'r' + p.id, t: `${p.plan.what}, ${p.name}`, s: `${fmt(p.plan.price)} a year, up ${dshort(p.plan.renews)}`, b: 'Renew it', go: () => ask('plan', { person: p.id }) }))
  const lowVans = TECHS.filter((t) => low(parts, t).length)
  if (lowVans.length) needs.push({ k: 'van', t: lowVans.length > 1 ? 'Vans to fill' : `${lowVans[0]}'s van to fill`, s: lowVans.map((t) => `${t}, ${low(parts, t).length} ${low(parts, t).length > 1 ? 'parts' : 'part'}`).join('. '), b: 'See parts', go: () => goTab('parts') })
  return (
    <>
      <div className="kf-h"><h1>Wednesday, December 30</h1><div><button className="kf-b w" onClick={() => ask('call')}>New call</button></div></div>
      <div className={boss ? 'kf-two' : ''} style={boss ? undefined : { maxWidth: 760 }}>
        <div>
          {fresh.length > 0 && <h2 style={{ marginTop: 0 }}>Needs a time</h2>}
          {fresh.map((c) => <NeedsTime key={c.id} {...{ c, person, ask, show }} />)}
          <h2>Out today</h2>
          {TECHS.map((t) => {
            const mine = visits.filter((v) => v.date === TODAY && v.who.includes(t)).sort(order), free = DAYTIME.filter((s) => !mine.some((v) => covers(v, s)))
            return (
              <div className="pp-tech" key={t}>
                <b>{t}</b><small>{[free.length ? `open ${names(free.map((s) => SLOTS[s]))}` : 'full', onCall(TODAY) === t && 'on call tonight'].filter(Boolean).join(', ')}</small>
                {mine.map((v) => { const c = by(v.call); return <div className="kf-r" key={v.id}><time>{slotName(v.slot)}</time><span><button className="kf-l" onClick={() => show('calls', c.id)}>{nm(c)}</button><small>{c.what}, {person(c.who).address}</small></span><span style={{ color: v.state === 'done' ? MUTED : INK }}>{SAID[v.state] || ''}</span></div> })}
              </div>
            )
          })}
          {needs.length > 0 && <h2>Waiting on you</h2>}
          {needs.map((y) => <Act key={y.k} {...y} />)}
        </div>
        {boss && <div className="kf-cash">
          <Cash {...{ cash, ask, act }} />
          <button className="kf-fold" aria-expanded={!shut} onClick={() => setShut(!shut)}>Bills to pay<span>{fmt(week)} this week {shut ? '⌄' : '⌃'}</span></button>
          <div className={`kf-bills${shut ? ' shut' : ''}`}><h2>Bills to pay</h2>{cash.out.map((b) => <div className="kf-due" key={b.id}><time>{dshort(b.due)}</time><span>{b.who}</span><b>{fmt(b.amount)}</b></div>)}</div>
        </div>}
      </div>
    </>
  )
}

function NeedsTime({ c, person, ask, show }) {
  return (
    <article className="kf-new">
      <b>{c.what}, <button className="kf-l" onClick={() => show('people', c.who)}>{person(c.who).name}</button></b>{c.note && <p>{c.note}</p>}<small>{c.moved ? 'Lost the time they had. Call them back.' : c.came}</small>
      <div><button className="kf-b w" onClick={() => ask('book', { call: c.id })}>Pick a time</button><button className="kf-b" onClick={() => show('calls', c.id)}>Open the call</button></div>
    </article>
  )
}

/* ─── Schedule: one day, three techs ──────────────────────────────────── */

function Schedule({ calls, visits, by, person, ask, show, day, setDay }) {
  const loose = calls.filter((c) => c.status === 'New')
  const at = (d, t, s) => visits.find((v) => v.date === d && v.who.includes(t) && covers(v, s))
  const spots = (d) => sum(TECHS, (t) => DAYTIME.filter((s) => !at(d, t, s)).length)
  return (
    <>
      <div className="kf-h"><h1>{dayName(day)}</h1><div><button className="kf-b w" onClick={() => ask('call')}>New call</button></div></div>
      {WEEKS.slice(0, 2).map((w) => <div className="pp-days" key={w[0]}>{w.map((d) => <button key={d} disabled={!OPEN_DAYS.includes(d)} aria-pressed={d === day} className={d === day ? 'on' : ''} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)} {+d.slice(8)}<small>{CLOSED[d] ? 'Closed' : d < TODAY ? '\u00a0' : `${spots(d)} open`}</small></button>)}</div>)}
      {loose.length > 0 && <div style={{ maxWidth: 640, marginTop: 26 }}><h2 style={{ marginTop: 0 }}>Needs a time</h2>{loose.map((c) => <Act key={c.id} t={`${c.what}, ${person(c.who).name}`} s={c.moved ? 'Lost the time they had' : c.note || (big(c) ? 'Said yes to the price' : c.came)} b={big(c) ? 'Pick the days' : 'Pick a time'} go={() => ask(big(c) ? 'days' : 'book', { call: c.id, date: day })} name={() => show('calls', c.id)} />)}</div>}
      <div className="pp-board">
        {TECHS.map((t) => (
          <section key={t}>
            <h2>{t}</h2><small>{DOES[t]}</small>
            {[...DAYTIME, ...(onCall(day) === t ? [TONIGHT] : [])].map((s) => {
              const v = at(day, t, s), c = v && by(v.call)
              if (v && v.slot === 'day' && s) return null
              return (
                <div className="pp-slot" key={s}><time>{v && v.slot === 'day' ? 'All day' : s === TONIGHT ? 'On call' : SLOTS[s]}</time>
                  {c ? <button className="full" onClick={() => show('calls', c.id)}><b>{person(c.who).name}</b>{c.what}{v.state ? `, ${lower(SAID[v.state])}` : ''}</button>
                    : <button className="free" onClick={() => ask('call', { spot: { date: day, slot: s, tech: t } })}>Open</button>}</div>
              )
            })}
          </section>
        ))}
      </div>
    </>
  )
}

// A day, then every tech with what is open. Tapping a taken time says who gets moved.
function TimePick({ spot, setSpot, visits, by, person, date, setDate, skip }) {
  const at = (t, s) => visits.find((v) => v.date === date && v.call !== skip && v.who.includes(t) && covers(v, s))
  const name = (v) => last(person(by(v.call).who).name)
  const on = (t, s) => spot && spot.date === date && spot.tech === t && spot.slot === s
  return (
    <>
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>Which day?</p>
      {WEEKS.slice(0, 2).map((w) => <div className="kf-pick" key={w[0]}>{w.map((d) => <button key={d} disabled={!OPEN_DAYS.includes(d)} aria-pressed={d === date} className={d === date ? 'on' : ''} onClick={() => { setDate(d); setSpot(null) }}>{weekday(d).slice(0, 3)}<br />{dshort(d)}</button>)}</div>)}
      <div style={{ height: 14 }} />
      {TECHS.map((t) => (
        <div className="pp-pick" key={t}><p><b style={{ fontWeight: 600 }}>{t}</b><small>{DOES[t]}</small></p>
          <div>{[...DAYTIME, ...(onCall(date) === t ? [TONIGHT] : [])].map((s) => {
            const v = at(t, s), stuck = v && (v.slot === 'day' || v.state)
            return <button key={s} disabled={!!stuck} aria-pressed={!!on(t, s)} className={`${v ? 'taken' : ''}${s === TONIGHT ? ' night' : ''}${on(t, s) ? ' on' : ''}`} onClick={() => setSpot({ date, slot: s, tech: t, bump: v })}>{s === TONIGHT ? 'On call, after 5' : SLOTS[s]}{(s !== TONIGHT || v) && <small>{v ? name(v) : 'Open'}</small>}</button>
          })}</div></div>
      ))}
      {spot && spot.bump && <p style={{ color: RED, margin: '4px 0 16px' }}>{person(by(spot.bump.call).who).name} has that time. They go back to "needs a time."</p>}
      {spot && spot.slot === TONIGHT && <p style={{ color: MUTED, margin: '4px 0 16px' }}>After 5 the service charge is {fmt(NIGHT)}, not {fmt(FEE)}.</p>}
    </>
  )
}

function NewCall(x) {
  const { form, people, act } = x, from = form.person && people.find((p) => p.id === form.person)
  const [name, setName] = useState(from ? from.name : ''), [address, setAddress] = useState(''), [phone, setPhone] = useState('')
  const [what, setWhat] = useState(form.what || ''), [other, setOther] = useState(''), [note, setNote] = useState('')
  const [spot, setSpot] = useState(form.spot || null), [date, setDate] = useState(form.spot ? form.spot.date : TODAY)
  const q = name.trim().toLowerCase(), known = people.find((p) => p.name.toLowerCase() === q)
  const like = q.length > 1 && !known ? people.filter((p) => `${p.name} ${p.address} ${p.phone}`.toLowerCase().includes(q)).slice(0, 4) : []
  const job = what === '+' ? other.trim() : what, ready = name.trim() && job
  const save = (s) => act.call({ who: known && known.id, name: name.trim(), address: address.trim(), phone: phone.trim(), what: job, kind: form.kind, note: note.trim() }, s)
  return (
    <div>
      <F t="Who's calling?"><input style={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, street or phone" /></F>
      {like.length > 0 && <div className="kf-who" style={{ marginTop: -10 }}>{like.map((p) => <button key={p.id} onClick={() => setName(p.name)}>{p.name}<small>{p.address}</small></button>)}</div>}
      {known ? <p className="kf-for">{[known.address, ...known.has.map((h) => `${h.what}, ${h.year}`), known.plan && known.plan.what].filter(Boolean).join('. ')}.</p>
        : name.trim() && !like.length && <><F t="Address"><input style={input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" /></F><F t="Phone"><input style={input} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" /></F></>}
      <F t="What's wrong?"><Pick value={what} onChange={setWhat} first="Pick one" list={[...(form.what ? [form.what] : []), ...WRONG, ['+', 'Something else']]} /></F>
      {what === '+' && <F t="What is it?"><input style={input} value={other} onChange={(e) => setOther(e.target.value)} placeholder="Outdoor spigot" /></F>}
      <F t="Anything the tech should know?"><input style={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Side door, water is off" /></F>
      <TimePick {...x} {...{ spot, setSpot, date, setDate }} />
      <Go disabled={!ready || !spot} onClick={() => save(spot)}>Book it</Go>
      <Go quiet disabled={!ready} onClick={() => save(null)}>Save it, no time yet</Go>
    </div>
  )
}

function Book(x) {
  const { form, c, visits, act } = x, now = visits.find((v) => v.call === c.id && !v.state)
  const [date, setDate] = useState(form.date || (now ? now.date : TODAY)), [spot, setSpot] = useState(null)
  return (
    <div>
      {now && <p className="kf-for">Now: {now.who[0]}, {time(now.date, now.slot)}</p>}
      {c.note && <p style={{ marginBottom: 18 }}>{c.note}</p>}
      <TimePick {...x} {...{ spot, setSpot, date, setDate }} skip={c.id} />
      <Go disabled={!spot} onClick={() => act.place(c.id, spot)}>{now ? 'Move it' : 'Book it'}</Go>
      {now && <Go quiet onClick={() => act.unbook(c)}>Take it off the schedule</Go>}
    </div>
  )
}

function Days({ c, visits, act }) {
  const mine = visits.filter((v) => v.call === c.id && !v.state)
  const [days, setDays] = useState(mine.map((v) => v.date)), [who, setWho] = useState(mine.length ? mine[0].who : [])
  const busy = (t) => days.find((d) => visits.some((v) => v.date === d && v.call !== c.id && v.slot !== TONIGHT && v.who.includes(t)))
  const going = who.filter((t) => !busy(t))
  return (
    <div>
      {c.est && <p className="kf-for">Priced at {hoursText(c.est.hours)} of work</p>}
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>Which days?</p>
      {WEEKS.map((w) => <div className="kf-pick" key={w[0]}>{w.map((d) => <button key={d} disabled={!OPEN_DAYS.includes(d)} aria-pressed={days.includes(d)} className={days.includes(d) ? 'on' : ''} onClick={() => setDays((l) => (l.includes(d) ? l.filter((y) => y !== d) : [...l, d].sort()))}>{weekday(d).slice(0, 3)}<br />{dshort(d)}</button>)}</div>)}
      <p style={{ fontWeight: 600, fontSize: 17, margin: '20px 0 8px' }}>Who's going?</p>
      <div className="kf-who">{TECHS.map((t) => { const b = busy(t), on = going.includes(t); return <button key={t} disabled={!!b} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setWho((l) => (l.includes(t) ? l.filter((y) => y !== t) : [...l, t]))}>{t}{b ? <small>has calls {when(b)}</small> : ''}</button> })}</div>
      <Go disabled={!days.length || !going.length} onClick={() => act.days(c, days, going)}>Save</Go>
      {mine.length > 0 && <Go quiet onClick={() => act.unbook(c)}>Take it off the schedule</Go>}
    </div>
  )
}

/* ─── Calls ───────────────────────────────────────────────────────────── */

function Calls({ calls, visits, bills, person, ask, show, boss }) {
  const next = (c) => visits.filter((v) => v.call === c.id && !v.state).sort(order)[0] || visits.filter((v) => v.call === c.id).sort(order)[0]
  const list = [['Needs a time', 'New'], ['Finished, not billed', 'Finished'], ['Needs a price', 'To price'], ['Prices out', 'Quoted'], ['Booked', 'Booked'], ['Billed', 'Billed'], ['Said no', 'Lost']]
  const line = (c) => { const v = next(c); return c.status === 'Booked' && v ? `${names(v.who)}, ${time(v.date, v.slot)}` : c.status === 'Quoted' ? `Sent ${dshort(c.sent)}` : c.status === 'Billed' ? (open(c) > 0 ? `${fmt(open(c))} coming in` : total(c) ? 'Paid' : 'Covered by their plan') : c.status === 'Finished' ? `${names([...new Set(c.hours.map((h) => h.who))])}, ${when(c.done)}` : c.note || c.came || '' }
  return (
    <>
      <div className="kf-h"><h1>Calls</h1><div><button className="kf-b w" onClick={() => ask('call')}>New call</button></div></div>
      <div style={{ maxWidth: 900 }}>
        {list.map(([t, st]) => { const l = calls.filter((c) => c.status === st); return l.length > 0 && (
          <section key={st} style={{ marginBottom: 30 }}><h2 style={{ marginTop: 0 }}>{t}</h2>
            {(st === 'Booked' ? [...l].sort((a, b) => order(next(a), next(b))) : st === 'Billed' ? [...l].sort((a, b) => (a.done < b.done ? 1 : -1)) : l).map((c) => (
              <button key={c.id} className="kf-r" onClick={() => show('calls', c.id)} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                <span><b>{person(c.who).name}</b><small>{c.what}{line(c) ? `. ${line(c)}` : ''}</small></span>
                {total(c) > 0 && c.status !== 'To price' && <em>{fmt(total(c))}{boss && ['Finished', 'Billed'].includes(st) && c.kind !== 'Plan' && <small>you keep {fmt(total(c) - cost(c, bills))}</small>}</em>}
              </button>
            ))}
          </section>
        ) })}
      </div>
    </>
  )
}

function CallPage({ c, calls, visits, bills, person, ask, act, show, boss, back }) {
  const p = person(c.who), id = { call: c.id }, st = c.status, mine = visits.filter((v) => v.call === c.id).sort(order), next = mine.filter((v) => !v.state || v.state !== 'done')
  const running = next.find((v) => v.date === TODAY), written = ['Finished', 'Billed'].includes(st) && c.kind !== 'Plan'
  const before = calls.filter((x) => x.who === c.who && x.id !== c.id && x.did && ['Finished', 'Billed'].includes(x.status))
  const log = [
    ...c.hours.map((h) => ({ d: h.date, t: `${h.who}, ${hoursText(h.h)}`, v: '' })), ...(boss ? bills.filter((b) => b.call === c.id).map((b) => ({ d: b.date, t: `Bill from ${b.who}${b.paid ? ', paid' : `, due ${dshort(b.due)}`}`, v: fmt(b.amount) })) : []),
    ...(c.sent ? [{ d: c.sent, t: 'Price sent', v: fmt(c.price) }] : []), ...c.invoices.map((i) => ({ d: i.date, t: `${i.memo === 'Deposit' ? 'Deposit bill' : 'Bill'} sent`, v: fmt(i.amount) })), ...c.payments.map((x) => ({ d: x.date, t: `They paid, ${x.method.toLowerCase()}`, v: fmt(x.amount) })),
  ].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
  return (
    <>
      <button className="kf-back" onClick={back}>← All calls</button>
      <h1>{c.what}</h1>
      <p style={{ color: MUTED, marginTop: 5 }}><button className="kf-l" style={{ color: INK }} onClick={() => show('people', p.id)}>{p.name}</button>, {p.address}{p.phone ? `, ${p.phone}` : ''}</p>
      {c.note && <p style={{ marginTop: 10 }}>{c.note}</p>}{p.note && <p style={{ marginTop: 4 }}>{p.note}</p>}
      <div className="kf-acts">
        {st === 'New' && <button className="kf-b w" onClick={() => ask(big(c) ? 'days' : 'book', id)}>{big(c) ? 'Pick the days' : 'Pick a time'}</button>}
        {running && <button className="kf-b w" onClick={() => ask('write', { ...id, visit: running })}>Write it up</button>}
        {st === 'Booked' && next.length > 0 && !(running && running.state) && <button className="kf-b" onClick={() => ask(big(c) ? 'days' : 'book', id)}>{big(c) ? 'Change the days' : 'Move it'}</button>}
        {st === 'To price' && boss && <button className="kf-b w" onClick={() => ask('quote', id)}>Price it</button>}
        {st === 'Quoted' && <><button className="kf-b w" onClick={() => act.yes(c)}>They said yes</button><button className="kf-b" onClick={() => act.no(c)}>They said no</button></>}
        {st === 'Finished' && <><button className="kf-b w" onClick={() => ask('bill', id)}>Check the bill, {fmt(toBill(c))}</button>{!big(c) && <button className="kf-b" onClick={() => ask('write', id)}>Change it</button>}</>}
        {big(c) && ['New', 'Booked'].includes(st) && <>{boss && !c.ordered && <button className="kf-b" onClick={() => ask('goods', id)}>Order what it needs</button>}{c.permit === 'needed' && <button className="kf-b" onClick={() => act.permit(c)}>Permit is in</button>}{!c.invoices.length && <button className="kf-b" onClick={() => ask('deposit', id)}>Ask for a deposit</button>}</>}
        {open(c) > 0 && <button className="kf-b" onClick={() => ask('pay', id)}>Record a payment</button>}
        {['New', 'Booked'].includes(st) && !c.invoices.length && !next.some((v) => v.state) && <button className="kf-b" onClick={() => act.cancel(c)}>Cancel the call</button>}
      </div>
      <div style={{ maxWidth: 900 }}>
        {next.length > 0 && <div style={{ marginBottom: 30 }}><h2 style={{ marginTop: 0 }}>On the schedule</h2>{next.map((v) => <div className="kf-r" key={v.id}><span><b>{dayName(v.date)}, {lower(slotName(v.slot))}</b><small>{names(v.who)}{v.state ? `, ${lower(SAID[v.state])}` : ''}</small></span></div>)}</div>}
        {(written || c.price != null) && <div className="kf-cols">
          <div><h2>What they pay</h2>{c.price != null ? <KV k="Price" v={fmt(c.price)} /> : <><Lines c={c} /><KV k="Total" v={fmt(total(c))} sum /></>}{paid(c) > 0 && <KV k="Paid" v={fmt(paid(c))} />}{open(c) > 0 && <KV k="Coming in" v={fmt(open(c))} />}</div>
          {boss && c.kind !== 'Plan' && <div><h2>What it costs you</h2>{written ? <><KV k={big(c) ? 'Equipment and parts' : 'Parts'} v={fmt(material(c, bills))} /><KV k={`Pay, ${hoursText(labor(c))}`} v={fmt(labor(c) * OWN)} /><KV k="You keep" v={fmt(total(c) - cost(c, bills))} sum />{c.est && cost(c, bills) > estimate(c) && <p style={{ color: RED, marginTop: 6 }}>{fmt(cost(c, bills) - estimate(c))} more than you priced it at.</p>}</>
            : <><KV k="Equipment and parts" v={fmt(c.est.goods)} /><KV k={`Pay, ${hoursText(c.est.hours)}`} v={fmt(c.est.hours * OWN)} /><KV k="You keep" v={fmt(c.price - estimate(c))} sum /></>}</div>}
        </div>}
        {c.did && <><h2>What was done</h2><p>{c.did}</p></>}
        {before.length > 0 && <><h2>Last time there</h2>{before.map((x) => <button className="kf-r" key={x.id} onClick={() => show('calls', x.id)}><span><b>{x.what}, {dshort(x.done)}</b><small>{x.did}</small></span></button>)}</>}
        {log.length > 0 && <><h2>Everything on this call</h2>{log.map((x, i) => <div className="kf-due" key={i}><time>{dshort(x.d)}</time><span>{x.t}</span><b>{x.v}</b></div>)}</>}
      </div>
    </>
  )
}

function Lines({ c }) {
  if (c.price != null) return <KV k={c.kind === 'Plan' ? 'One year' : 'Price they said yes to'.slice(0, c.status === 'Quoted' ? 5 : undefined)} v={fmt(c.price)} />
  return <>{c.kind === 'Plan visit' ? <KV k="Visit, covered by their plan" v="$0" /> : <><KV k="Service call" v={fmt(c.fee || 0)} /><KV k={`Labor, ${hoursText(labor(c))}`} v={fmt(labor(c) * RATE)} /></>}{c.parts.map((p) => <KV key={p.name} k={p.q > 1 ? `${p.name}, ${p.q}` : p.name} v={fmt(p.q * p.price)} />)}</>
}

/* ─── Writing it up, billing, getting paid ────────────────────────────── */

const Count = ({ v, max, set, label }) => <span className="pp-n"><button aria-label={`${label}, one less`} disabled={v <= 0} onClick={() => set(v - 1)}>−</button><b>{v}</b><button aria-label={`${label}, one more`} disabled={v >= max} onClick={() => set(v + 1)}>+</button></span>

function Write({ c, form, parts, visits, act }) {
  const v = form.visit || visits.filter((x) => x.call === c.id).sort(order).slice(-1)[0], redo = c.status === 'Finished'
  const had = redo ? c.van || c.parts.filter((p) => parts.some((q) => q.name === p.name)) : []
  const tech = v.who.includes('Mike') ? 'Mike' : v.who[0]
  const [h, setH] = useState(redo ? labor(c) : big(c) ? 8 : 1), [used, setUsed] = useState(Object.fromEntries(had.map((p) => [p.name, p.q])))
  const [extra, setExtra] = useState(redo ? c.parts.filter((p) => !had.some((q) => q.name === p.name)).map((p) => ({ name: p.name, price: String(p.price * p.q) })) : []), [did, setDid] = useState(c.did || '')
  const fee = c.kind === 'Plan visit' || big(c) ? 0 : v.slot === TONIGHT ? NIGHT : FEE
  const van = parts.filter((p) => p.vans[tech] > 0 || used[p.name])
  const now = { ...c, fee, hours: [hrs(TODAY, tech, h)], parts: [...van.filter((p) => used[p.name]).map((p) => part(p.name, used[p.name], p.price, p.cost)), ...extra.filter((x) => num(x.price) > 0).map((x) => part(x.name, 1, num(x.price), 0))] }
  const save = (finished) => act.write(redo ? { ...c, van: had } : c, { tech, h, used, extra, did: did.trim(), fee, finished }, redo ? null : v)
  const opts = big(c) ? [4, 6, 7, 8, 10] : [0.5, 1, 1.5, 2, 3]
  return (
    <div>
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>How many hours{big(c) ? ' today' : ''}?</p>
      <div className="kf-pick" style={{ marginBottom: 22 }}>{[...new Set([...opts, h])].sort((a, b) => a - b).slice(-5).map((x) => <button key={x} aria-pressed={h === x} className={h === x ? 'on' : ''} onClick={() => setH(x)}>{x}</button>)}</div>
      <F t="What did you do?"><textarea style={{ ...input, minHeight: 84, resize: 'vertical' }} value={did} onChange={(e) => setDid(e.target.value)} placeholder="Changed the trap and both supply lines" /></F>
      {!big(c) && <div style={{ marginBottom: 18 }}><KV k={fee ? 'Service call' : 'Visit, covered by their plan'} v={fmt(fee)} />{fee > 0 && <KV k={`Labor, ${hoursText(h)}`} v={fmt(h * RATE)} />}<KV k="Parts" v={fmt(goods(now))} /><KV k="They pay" v={fmt(total(now))} sum /></div>}
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 2 }}>Parts from {tech}'s van</p>
      {van.map((p) => <div className="pp-part" key={p.name}><span>{p.name}<small>{p.vans[tech] + ((had.find((q) => q.name === p.name) || {}).q || 0)} on the van{big(c) ? '' : `, ${fmt(p.price)}`}</small></span><Count label={p.name} v={used[p.name] || 0} max={p.vans[tech] + ((had.find((q) => q.name === p.name) || {}).q || 0)} set={(q) => setUsed((x) => ({ ...x, [p.name]: q }))} /></div>)}
      {extra.map((x, i) => <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 110px', gap: 8, marginTop: 10 }}><input aria-label="Part" style={input} placeholder="Part" value={x.name} onChange={(e) => setExtra((l) => l.map((y, k) => (k === i ? { ...y, name: e.target.value } : y)))} /><input aria-label="What they pay for it" style={input} inputMode="decimal" placeholder="$0" value={x.price} onChange={(e) => setExtra((l) => l.map((y, k) => (k === i ? { ...y, price: e.target.value } : y)))} /></div>)}
      <button className="kf-b" style={{ background: 'none', color: INK, cursor: 'pointer', margin: '14px 0 22px' }} onClick={() => setExtra((l) => [...l, { name: '', price: '' }])}>Something not on the van</button>
      <Go disabled={!did.trim()} onClick={() => save(true)}>{redo ? 'Save' : big(c) ? 'The job is finished' : `Finish, ${fmt(total(now))}`}</Go>
      {big(c) && !redo && <Go quiet onClick={() => save(false)}>Save today, more to do</Go>}
    </div>
  )
}

function Bill({ c, bills, act, ask, boss }) {
  const over = c.est ? cost(c, bills) - estimate(c) : 0
  return (
    <div>
      <Lines c={c} />
      {billed(c) > 0 && <KV k="Billed already" v={fmt(billed(c))} />}
      <KV k="The bill" v={fmt(toBill(c))} sum />
      {c.did && <p style={{ margin: '14px 0 18px' }}>{c.did}</p>}
      {boss && <div style={{ margin: '4px 0 18px', borderTop: `1px solid ${BORDER}`, paddingTop: 8 }}><KV k="It cost you" v={fmt(cost(c, bills))} /><KV k="You keep" v={fmt(total(c) - cost(c, bills))} />{over > 0 && <p style={{ color: RED, marginTop: 6 }}>{fmt(over)} more than you priced it at.</p>}</div>}
      <Go onClick={() => act.bill(c, toBill(c))}>Send the bill</Go>
      {!big(c) && <Go quiet onClick={() => ask('write', { call: c.id })}>Change something</Go>}
    </div>
  )
}

function Pay({ c, form, act }) {
  const due = form.door ? toBill(c) : open(c), [v, setV] = useState(String(due)), [how, setHow] = useState(form.door ? 'Credit card' : 'Check'), a = num(v)
  return (
    <div>
      {form.door ? <><Lines c={c} /><KV k="They pay" v={fmt(due)} sum /><div style={{ height: 16 }} /></> : <F t="How much did they pay?" note={a > due ? `Only ${fmt(due)} is open` : `${fmt(due)} is open`}><Money$ big value={v} onChange={setV} /></F>}
      <F t="How did they pay?"><Pick value={how} onChange={setHow} list={['Check', 'Credit card', 'Cash', 'Bank transfer']} /></F>
      <Go disabled={!(a > 0 && a <= due)} onClick={() => act.pay(c, form.door ? due : a, how, form.door)}>Save the payment</Go>
    </div>
  )
}

/* ─── Bigger jobs: a price, a deposit, what to order ──────────────────── */

function Quote({ c, act, person }) {
  const heater = /water heater/i.test(c.what)
  const [what, setWhat] = useState(c.what), [g, setG] = useState(heater ? '1180' : ''), [h, setH] = useState(heater ? '5' : ''), [mark, setMark] = useState('90'), [permit, setPermit] = useState(false)
  const own = num(g) + num(h) * OWN, price = Math.round((own * (1 + num(mark) / 100)) / 10) * 10
  const old = person(c.who).has || []
  return (
    <div>
      {c.note && <p style={{ marginBottom: 14 }}>{c.note}</p>}
      {old.length > 0 && <p className="kf-for">There now: {names(old.map((x) => `${lower(x.what)}, ${x.year}`))}</p>}
      <F t="What are you putting in?"><input style={input} value={what} onChange={(e) => setWhat(e.target.value)} /></F>
      <F t="Equipment and parts cost you"><Money$ value={g} onChange={setG} /></F>
      <F t="Hours of work"><input style={input} inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} /></F>
      <F t="Your markup, %"><input style={input} inputMode="decimal" value={mark} onChange={(e) => setMark(e.target.value)} /></F>
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>Needs a permit?</p>
      <div className="kf-pick" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 20 }}><button aria-pressed={permit} className={permit ? 'on' : ''} onClick={() => setPermit(true)}>Yes</button><button aria-pressed={!permit} className={permit ? '' : 'on'} onClick={() => setPermit(false)}>No</button></div>
      <KV k="Costs you, with pay" v={fmt(own)} /><KV k="You keep" v={fmt(price - own)} /><KV k="The price" v={fmt(price)} sum />
      <div style={{ height: 16 }} />
      <Go disabled={!what.trim() || !(num(g) > 0) || !(num(h) > 0)} onClick={() => act.quote(c, { what: what.trim(), price, est: { goods: num(g), hours: num(h) }, permit })}>Send the price</Go>
    </div>
  )
}

function Deposit({ c, act }) {
  const [v, setV] = useState(String(Math.round(c.price / 2))), a = num(v)
  return <div><F t="How much up front?" note={a > c.price ? `The whole job is ${fmt(c.price)}` : `Half of ${fmt(c.price)} is ${fmt(c.price / 2)}`}><Money$ big value={v} onChange={setV} /></F><Go disabled={!(a > 0 && a <= c.price)} onClick={() => act.bill(c, a, 'Deposit')}>Send the deposit bill</Go></div>
}

const DUE = ['2026-12-31', '2027-01-08', '2027-01-15', '2027-01-22', '2027-01-26'].map((d) => [d, `${weekday(d)}, ${dshort(d)}`])

function Goods({ c, act }) {
  const [who, setWho] = useState(''), [v, setV] = useState(String(c.est.goods)), [due, setDue] = useState('2027-01-22'), a = num(v)
  return (
    <div>
      <Who t="From who?" list={SUPPLY} value={who} onChange={setWho} />
      <F t="How much is it?" note={a > c.est.goods ? `${fmt(a - c.est.goods)} more than you priced it at` : `You priced it at ${fmt(c.est.goods)}`}><Money$ big value={v} onChange={setV} /></F>
      <F t="When is it due?"><Pick value={due} onChange={setDue} list={DUE} /></F>
      <Go disabled={!who.trim() || !(a > 0)} onClick={() => act.goods(c, who.trim(), a, due)}>Order it</Go>
    </div>
  )
}

function Cost({ act }) {
  const [who, setWho] = useState(''), [v, setV] = useState(''), [due, setDue] = useState('2027-01-15')
  return <div><Who t="Who is it from?" list={SUPPLY} value={who} onChange={setWho} /><F t="How much?"><Money$ big value={v} onChange={setV} /></F><F t="When is it due?"><Pick value={due} onChange={setDue} list={DUE} /></F><Go disabled={!who.trim() || !(num(v) > 0)} onClick={() => act.addBill({ who: who.trim(), amount: num(v), due })}>Save the bill</Go></div>
}

/* ─── Customers and plans ─────────────────────────────────────────────── */

function People({ people, calls, ask, show }) {
  const [q, setQ] = useState(''), owed = (p) => sum(calls.filter((c) => c.who === p.id), open)
  const list = people.filter((p) => `${p.name} ${p.address} ${p.phone} ${p.has.map((h) => h.what).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => (last(a.name) < last(b.name) ? -1 : 1))
  const due = people.filter((p) => p.plan && p.plan.due), soon = people.filter((p) => p.plan && p.plan.renews <= HORIZON)
  return (
    <>
      <div className="kf-h"><h1>Customers</h1></div>
      <div style={{ maxWidth: 900 }}>
        {(due.length > 0 || soon.length > 0) && <h2 style={{ marginTop: 0 }}>Plans</h2>}
        {due.map((p) => <Act key={'d' + p.id} t={p.name} name={() => show('people', p.id)} s={`${p.plan.what}, winter visit not booked`} b="Book the visit" go={() => ask('call', { person: p.id, what: p.plan.what === 'AC plan' ? 'AC tune-up' : 'Boiler tune-up', kind: 'Plan visit' })} />)}
        {soon.map((p) => <Act key={'s' + p.id} t={p.name} name={() => show('people', p.id)} s={`${p.plan.what}, ${fmt(p.plan.price)} a year, up ${dshort(p.plan.renews)}`} b="Renew it" go={() => ask('plan', { person: p.id })} />)}
        <h2>Everybody</h2>
        <input style={{ ...input, marginBottom: 8 }} aria-label="Find a customer" placeholder="Name, street, phone or what they have" value={q} onChange={(e) => setQ(e.target.value)} />
        {list.map((p) => <button className="kf-r" key={p.id} onClick={() => show('people', p.id)} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{p.name}</b><small>{[p.address, ...p.has.map((h) => `${lower(h.what)}, ${h.year}`)].join('. ')}</small></span>{owed(p) > 0 && <em>{fmt(owed(p))}<small>coming in</small></em>}</button>)}
        {!list.length && <p className="kf-none">Nobody by that name yet.</p>}
      </div>
    </>
  )
}

function PersonPage({ p, calls, visits, ask, show, back }) {
  const mine = calls.filter((c) => c.who === p.id), at = (c) => c.done || (visits.filter((v) => v.call === c.id).sort(order)[0] || {}).date || c.sent || TODAY
  return (
    <>
      <button className="kf-back" onClick={back}>← All customers</button>
      <h1>{p.name}</h1><p style={{ color: MUTED, marginTop: 5 }}>{p.address}{p.phone ? `, ${p.phone}` : ''}</p>{p.note && <p style={{ marginTop: 10 }}>{p.note}</p>}
      <div className="kf-acts"><button className="kf-b w" onClick={() => ask('call', { person: p.id })}>New call</button><button className="kf-b" onClick={() => ask('plan', { person: p.id })}>{p.plan ? 'Renew the plan' : 'Put them on a plan'}</button><button className="kf-b" onClick={() => ask('has', { person: p.id })}>Add what they have</button></div>
      <div className="kf-cols">
        <div><h2>In the house</h2>{p.has.length ? p.has.map((h, i) => <KV key={i} k={h.what} v={h.year} />) : <p className="kf-none">Nothing written down yet.</p>}</div>
        <div><h2>Plan</h2>{p.plan ? <><KV k={p.plan.what} v={`${fmt(p.plan.price)} a year`} /><KV k="Covered to" v={`${dshort(p.plan.renews)}, ${p.plan.renews.slice(0, 4)}`} /></> : <p className="kf-none">Not on a plan.</p>}</div>
      </div>
      <div style={{ maxWidth: 900 }}><h2>Every call</h2>
        {mine.length ? [...mine].sort((a, b) => (at(a) < at(b) ? 1 : -1)).map((c) => <button className="kf-r" key={c.id} onClick={() => show('calls', c.id)} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{c.what}, {dshort(at(c))}</b><small>{c.did || c.note || { New: 'Needs a time', Quoted: 'Price sent', 'To price': 'Needs a price', Booked: 'Booked' }[c.status] || ''}</small></span>{total(c) > 0 && <em>{fmt(total(c))}<small>{open(c) > 0 ? `${fmt(open(c))} open` : c.status === 'Billed' ? 'paid' : ''}</small></em>}</button>) : <p className="kf-none">No calls yet.</p>}
      </div>
    </>
  )
}

function Plan({ p, act }) {
  const [what, setWhat] = useState(p.plan ? p.plan.what : PLANS[0][0]), [v, setV] = useState(String(p.plan ? p.plan.price : PLANS[0][1]))
  return (
    <div>
      {p.plan && <p className="kf-for">Covered to {dshort(p.plan.renews)}</p>}
      <F t="Which plan?"><Pick value={what} onChange={(w) => { setWhat(w); setV(String(PLANS.find((x) => x[0] === w)[1])) }} list={PLANS.map((x) => x[0])} /></F>
      <F t="Price for the year"><Money$ big value={v} onChange={setV} /></F>
      <Go disabled={!(num(v) > 0)} onClick={() => act.plan(p, what, num(v))}>{p.plan ? 'Renew it and send the bill' : 'Start it and send the bill'}</Go>
    </div>
  )
}

function Has({ p, act }) {
  const [what, setWhat] = useState(''), [year, setYear] = useState('')
  return <div><F t="What is it?"><input style={input} value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Gas boiler" /></F><F t="What year is it?"><input style={input} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2014" /></F><Go disabled={!what.trim() || !/^\d{4}$/.test(year)} onClick={() => act.has(p, what.trim(), +year)}>Save</Go></div>
}

function Bigger({ c, act }) {
  const [what, setWhat] = useState(''), [other, setOther] = useState(''), [note, setNote] = useState(''), w = what === '+' ? other.trim() : what
  return (
    <div>
      <F t="What do they need?"><Pick value={what} onChange={setWhat} first="Pick one" list={['New water heater', 'New boiler', 'New furnace', 'New AC', 'Drain line replaced', ['+', 'Something else']]} /></F>
      {what === '+' && <F t="What is it?"><input style={input} value={other} onChange={(e) => setOther(e.target.value)} placeholder="New main shutoff" /></F>}
      <F t="What did you see?"><textarea style={{ ...input, minHeight: 110, resize: 'vertical' }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tank is rusted through at the bottom" /></F>
      <Go disabled={!w || !note.trim()} onClick={() => act.bigger(c, w, note.trim())}>Send it to the office</Go>
    </div>
  )
}

/* ─── Parts: the shop and three vans ──────────────────────────────────── */

const short = (parts, orders) => parts.filter((p) => p.shop < p.low && !orders.some((o) => o.items.some((x) => x.name === p.name)))

function Parts({ parts, orders, ask, act, boss }) {
  const need = short(parts, orders)
  return (
    <>
      <div className="kf-h"><h1>Parts</h1><div><button className="kf-b" onClick={() => ask('order')}>Order parts</button></div></div>
      <div style={{ maxWidth: 900 }}>
        <h2 style={{ marginTop: 0 }}>Vans to fill</h2>
        {TECHS.map((t) => { const l = low(parts, t); return l.length > 0 && <Act key={t} t={t} s={names(l.map((p) => `${Math.min(p.shop, p.keep[TECHS.indexOf(t)] - p.vans[t])} ${lower(p.name)}`))} b="It's on the van" go={() => act.fill(t)} /> })}
        {!TECHS.some((t) => low(parts, t).length) && <p className="kf-none">Every van has what it should.</p>}
        {(need.length > 0 || orders.length > 0) && <h2>To order</h2>}
        {SUPPLY.map((s) => { const l = need.filter((p) => p.from === s); return l.length > 0 && <Act key={s} t={s} s={names(l.map((p, i) => (i ? lower(p.name) : p.name)))} b="Order" go={() => ask('order', { from: s })} /> })}
        {orders.map((o) => <Act key={o.id} t={`On the way from ${o.from}`} s={`${names(o.items.map((x) => `${x.q} ${lower(x.name)}`))}${boss ? `, ${fmt(o.amount)}` : ''}`} b="It's here" go={() => act.arrived(o)} />)}
        <h2>Everything</h2>
        {parts.map((p) => <div className="kf-r" key={p.name} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{p.name}</b><small>{names(TECHS.filter((t) => p.vans[t]).map((t) => `${t} ${p.vans[t]}`)) || 'None on the vans'}</small></span><em style={p.shop < p.low ? { color: RED } : undefined}>{p.shop}<small>in the shop</small></em></div>)}
      </div>
    </>
  )
}

function Order({ form, parts, orders, act, boss }) {
  const need = short(parts, orders), [from, setFrom] = useState(form.from || (need[0] || parts[0]).from)
  const start = (s) => Object.fromEntries(need.filter((p) => p.from === s).map((p) => [p.name, p.low * 2 - p.shop]))
  const [q, setQ] = useState(start(from)), items = parts.filter((p) => p.from === from && q[p.name] > 0).map((p) => ({ name: p.name, q: q[p.name], cost: p.cost }))
  return (
    <div>
      <F t="From who?"><Pick value={from} onChange={(s) => { setFrom(s); setQ(start(s)) }} list={SUPPLY} /></F>
      {parts.filter((p) => p.from === from).map((p) => <div className="pp-part" key={p.name}><span>{p.name}<small>{p.shop} in the shop{boss ? `, ${fmt(p.cost)} each` : ''}</small></span><Count label={p.name} v={q[p.name] || 0} max={99} set={(v) => setQ((x) => ({ ...x, [p.name]: v }))} /></div>)}
      <div style={{ height: 14 }} />{boss && <KV k="The order" v={fmt(sum(items, (x) => x.q * x.cost))} sum />}<div style={{ height: 14 }} />
      <Go disabled={!items.length} onClick={() => act.order(from, items)}>Send the order</Go>
    </div>
  )
}

/* ─── Money ───────────────────────────────────────────────────────────── */

function Money({ calls, bills, cash, ask, act, by, person, show }) {
  const ready = calls.filter((c) => c.status === 'Finished'), coming = calls.filter((c) => open(c) > 0)
  const row = (c, v, b, k) => <div className="kf-r" key={c.id}><span><button className="kf-l" onClick={() => show('calls', c.id)}>{person(c.who).name}</button><small>{c.what}{k === 'pay' ? `, billed ${dshort(c.invoices[c.invoices.length - 1].date)}` : ''}</small></span><em>{fmt(v)}</em><button className="kf-b" onClick={() => ask(k, { call: c.id })}>{b}</button></div>
  return (
    <>
      <div className="kf-h"><h1>Money</h1><div><button className="kf-b" onClick={() => ask('cost')}>Enter a bill</button></div></div>
      <div className="kf-two">
        <div>
          <h2>Finished, not billed yet</h2>{ready.length ? ready.map((c) => row(c, toBill(c), 'Check it', 'bill')) : <p className="kf-none">Every finished call is billed.</p>}
          <h2>Coming in</h2>{coming.length ? coming.map((c) => row(c, open(c), 'They paid', 'pay')) : <p className="kf-none">Nothing is open.</p>}
          <h2>Going out</h2>
          {cash.out.map((b) => <div className="kf-due p" key={b.id}><time>{dshort(b.due)}</time><span>{b.who}{(b.call || b.what) && <small style={{ display: 'block' }}>{b.call ? `${by(b.call).what}, ${person(by(b.call).who).name}` : b.what}</small>}</span><b>{fmt(b.amount)}</b><button className="kf-b" onClick={() => act.payBill(b)}>Paid</button></div>)}
        </div>
        <div className="kf-cash"><Cash {...{ cash, ask, act }} /></div>
      </div>
    </>
  )
}

/* ─── QuickBooks: what is in the books, from the same lists ───────────── */

function Books({ calls, bills, person, fixedPaid }) {
  const [t, setT] = useState('Invoices'), nm = (c) => person(c.who).name
  const rows = {
    Invoices: calls.flatMap((c) => { let p = paid(c); return c.invoices.map((i) => { const o = Math.max(0, i.amount - p); p = Math.max(0, p - i.amount); return { d: i.date, a: nm(c), b: i.memo === 'Deposit' ? `${c.what}, deposit` : i.memo, v: i.amount, s: o ? (o < i.amount ? `${fmt(o)} open` : 'Open') : 'Paid' } }) }),
    Payments: calls.flatMap((c) => c.payments.map((p) => ({ d: p.date, a: nm(c), b: `${c.what}, ${p.method.toLowerCase()}`, v: p.amount, s: 'Received' }))),
    Bills: bills.map((b) => { const c = calls.find((x) => x.id === b.call); return { d: b.date, a: b.who, b: c ? `${c.what}, ${nm(c)}` : b.what || 'Bill', v: b.amount, s: b.paid ? 'Paid' : `Due ${dshort(b.due)}` } }),
    Expenses: FIXED.filter((f) => fixedPaid[f.id]).map((f) => ({ d: fixedPaid[f.id], a: f.who, b: 'Paid from checking', v: f.amount, s: 'Paid' })),
    Estimates: calls.filter((c) => big(c) && c.price != null).map((c) => ({ d: c.sent || (c.invoices[0] || {}).date || c.done || TODAY, a: nm(c), b: c.what, v: c.price, s: c.status === 'Quoted' ? 'Pending' : c.status === 'Lost' ? 'Declined' : 'Accepted' })),
  }
  const list = (rows[t] || []).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
  const done = calls.filter((c) => ['Finished', 'Billed'].includes(c.status) && c.kind !== 'Plan' && total(c) > 0)
  return (
    <>
      <div className="kf-h" style={{ marginBottom: 12 }}><h1>QuickBooks</h1></div>
      <div className="pp-tabs">{[...Object.keys(rows), 'Profit by call'].map((k) => <button key={k} className={t === k ? 'on' : ''} aria-pressed={t === k} onClick={() => setT(k)}>{k}</button>)}</div>
      <div style={{ maxWidth: 900 }}>
        {t === 'Profit by call' ? done.map((c) => <div className="kf-r" key={c.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{c.what}, {nm(c)}</b><small>{fmt(total(c))} price, {fmt(cost(c, bills))} cost</small></span><em>{fmt(total(c) - cost(c, bills))}</em></div>)
          : list.length ? list.map((r, i) => <div className="kf-due q" key={i}><time>{dshort(r.d)}</time><span>{r.a}<small>{r.b}</small></span><b style={{ textAlign: 'right' }}>{fmt(r.v)}<small style={{ fontWeight: 400 }}>{r.s}</small></b></div>)
            : <p className="kf-none">Nothing paid yet today.</p>}
      </div>
    </>
  )
}

/* ─── The tech's login: Mike's own calls and his van, never cost ──────── */

function TechDay({ calls, visits, person, by, ask, act }) {
  const mine = visits.filter((v) => v.who.includes('Mike')).sort(order), today = mine.filter((v) => v.date === TODAY), next = mine.filter((v) => v.date > TODAY)
  return (
    <div className="kf-crew">
      <div className="kf-h"><h1>Wednesday, December 30</h1></div>
      {!today.length && <p className="kf-none">Nothing on your day yet.</p>}
      {today.map((v) => {
        const c = by(v.call), p = person(c.who), before = calls.find((x) => x.who === c.who && x.id !== c.id && x.did)
        return (
          <article className="kf-new" key={v.id}>
            <small>{slotName(v.slot)}{v.state ? `, ${lower(SAID[v.state])}` : ''}</small>
            <b style={{ display: 'block', fontSize: 21 }}>{c.what}</b><p>{p.name}, {p.address}</p>
            {v.state === 'done' ? <p style={{ color: MUTED }}>{c.did}</p> : <>{[c.note, p.note, p.has.length && `They have: ${names(p.has.map((h) => `${lower(h.what)}, ${h.year}`))}`, before && `Last time: ${before.did}`].filter(Boolean).map((t) => <small key={t} style={{ marginTop: 4 }}>{t}</small>)}</>}
            <div>
              {!v.state && <button className="kf-b w" onClick={() => act.state(v, 'way')}>On my way</button>}
              {v.state === 'way' && <button className="kf-b w" onClick={() => act.state(v, 'here')}>I'm here</button>}
              {v.state === 'here' && <button className="kf-b w" onClick={() => ask('write', { call: c.id, visit: v })}>Finish the call</button>}
              {v.state === 'done' && c.status === 'Finished' && <button className="kf-b w" onClick={() => ask('pay', { call: c.id, door: true })}>They paid me, {fmt(toBill(c))}</button>}
              {['here', 'done'].includes(v.state) && <button className="kf-b" onClick={() => ask('bigger', { call: c.id })}>They need something bigger</button>}
            </div>
          </article>
        )
      })}
      {next.length > 0 && <><h2>Coming up</h2>{next.map((v) => { const c = by(v.call); return <Act key={v.id} t={`${c.what}, ${person(c.who).name}`} s={`${dayName(v.date)}, ${lower(slotName(v.slot))}, ${person(c.who).address}`} /> })}</>}
    </div>
  )
}

function Van({ parts }) {
  return <><div className="kf-h"><h1>My van</h1></div><div className="pp-van" style={{ maxWidth: 820 }}>{parts.filter((p) => p.keep[0]).map((p) => <KV key={p.name} k={p.name} v={<span style={{ color: p.vans.Mike < p.keep[0] ? RED : INK }}>{p.vans.Mike} of {p.keep[0]}</span>} />)}</div></>
}
