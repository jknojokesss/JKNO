// Data and math for the grocery-side consignment sample at /rivermill-market.
//
// This is the STORE's side: one grocery holding many brands' goods on
// consignment. (/demo is the other side: one brand tracking many stores.)
// The store, the brands, the people and every number are invented. No brand
// here is in the same trade as a real client.
//
// Everything on screen is computed from each brand's dated entries (`ev`), in
// the order they happened:
//   drop  = the brand left pieces        back = the brand took pieces back
//   count = pieces left on the shelf     pay  = the store paid for pieces
// So a number can never disagree with the activity list under it.

export const AS_OF = '2026-12-15' // Tuesday. Pinned so "late" and "count due" never drift.
export const NOW = '9:40 AM'
export const COUNT_EVERY = 14 // days before a brand is due for a shelf count
export const LOW_SHELF = 6

export const BRANDS = [
  {
    id: 'braid', name: 'Golden Braid Bakery', what: 'Boxed rugelach and honey cake', unit: 'box', aisle: 'Aisle 2, end cap',
    rep: 'Mendy', cost: 6.5, term: 14,
    ev: [
      { d: '2026-11-05', t: 'drop', n: 36, ref: 'Slip 1041' },
      { d: '2026-11-19', t: 'count', n: 14 },
      { d: '2026-11-19', t: 'pay', n: 22, amt: 143, ref: 'Check 2208' },
      { d: '2026-11-19', t: 'drop', n: 30, ref: 'Slip 1077' },
      { d: '2026-12-03', t: 'count', n: 19 },
      { d: '2026-12-03', t: 'back', n: 4, ref: 'Past date' },
      { d: '2026-12-10', t: 'drop', n: 24, ref: 'Slip 1102' },
    ],
  },
  {
    id: 'spoons', name: 'Two Spoons Dips', what: 'Fresh dips, 8 oz', unit: 'tub', aisle: 'Dairy case',
    rep: 'Shira', cost: 4.25, term: 7,
    ev: [
      { d: '2026-11-24', t: 'drop', n: 40, ref: 'Slip 318' },
      { d: '2026-12-01', t: 'count', n: 12 },
      { d: '2026-12-01', t: 'pay', n: 28, amt: 119, ref: 'Cash' },
      { d: '2026-12-01', t: 'drop', n: 40, ref: 'Slip 331' },
      { d: '2026-12-08', t: 'count', n: 21 },
      { d: '2026-12-08', t: 'drop', n: 36, ref: 'Slip 340' },
    ],
  },
  {
    id: 'barrel', name: 'Oak Barrel Pickles', what: 'Half sours and pickled vegetables', unit: 'jar', aisle: 'Aisle 5',
    rep: 'Dovid', cost: 5, term: 30,
    ev: [
      { d: '2026-10-28', t: 'drop', n: 60, ref: 'Slip 77' },
      { d: '2026-11-12', t: 'count', n: 41 },
      { d: '2026-11-26', t: 'count', n: 30 },
    ],
  },
  {
    id: 'table', name: 'Sweet Table', what: 'Chocolate gift boxes', unit: 'box', aisle: 'Front display',
    rep: 'Leah', cost: 11, term: 14,
    ev: [
      { d: '2026-12-01', t: 'drop', n: 24, ref: 'Slip 2210' },
      { d: '2026-12-09', t: 'count', n: 9 },
    ],
  },
  {
    id: 'glow', name: 'Shabbos Glow', what: 'Candles and oil cups', unit: 'pack', aisle: 'Aisle 7',
    rep: 'Yossi', cost: 7.5, term: 30,
    ev: [
      { d: '2026-11-02', t: 'drop', n: 48, ref: 'Slip 560' },
      { d: '2026-11-16', t: 'count', n: 33 },
      { d: '2026-11-30', t: 'count', n: 22 },
      { d: '2026-11-30', t: 'pay', n: 26, amt: 195, ref: 'Check 2215' },
      { d: '2026-12-14', t: 'count', n: 15 },
    ],
  },
  {
    id: 'orchard', name: 'Little Orchard', what: 'Granola, 12 oz bags', unit: 'bag', aisle: 'Aisle 3',
    rep: 'Rivky', cost: 6, term: 14,
    ev: [
      { d: '2026-11-10', t: 'drop', n: 30, ref: 'Slip 12' },
      { d: '2026-11-24', t: 'count', n: 22 },
      { d: '2026-11-24', t: 'pay', n: 8, amt: 48, ref: 'Check 2211' },
    ],
  },
  {
    id: 'aleph', name: 'Aleph Bet Books', what: 'Children’s books, spinner rack', unit: 'book', aisle: 'By register 3',
    rep: 'Chaim', cost: 8, term: 30,
    ev: [
      { d: '2026-10-20', t: 'drop', n: 40, ref: 'Slip 904' },
      { d: '2026-11-17', t: 'count', n: 31 },
      { d: '2026-11-17', t: 'pay', n: 9, amt: 72, ref: 'Check 2206' },
      { d: '2026-12-08', t: 'back', n: 10, ref: 'Slow titles' },
    ],
  },
  {
    id: 'tante', name: 'Tante’s Kitchen', what: 'Frozen kugels', unit: 'kugel', aisle: 'Freezer 4',
    rep: 'Esty', cost: 7, term: 7,
    ev: [
      { d: '2026-12-07', t: 'drop', n: 30, ref: 'Slip 45' },
      { d: '2026-12-14', t: 'count', n: 6 },
    ],
  },
]

const DAY = 86400000
const ms = (iso) => Date.parse(`${iso}T12:00:00Z`)
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY)
export const addDays = (iso, n) => new Date(ms(iso) + n * DAY).toISOString().slice(0, 10)
export const sum = (list, f) => list.reduce((s, x) => s + f(x), 0)

/**
 * Where one brand stands, from its entries alone.
 * sold = received - taken back - left on the shelf. The store owes for sold
 * pieces it has not paid for yet. The bill is due `term` days after the first
 * count that showed unpaid pieces.
 */
export function pos(b) {
  let received = 0, back = 0, paidPcs = 0, paidAmt = 0, shelf = 0
  let lastCount = null, lastIn = null, dueFrom = null
  const rows = b.ev.map((e, i) => {
    const before = shelf
    if (e.t === 'drop') { received += e.n; shelf += e.n; lastIn = e.d }
    if (e.t === 'back') { back += e.n; shelf -= e.n }
    if (e.t === 'count') { shelf = e.n; lastCount = e.d }
    if (e.t === 'pay') { paidPcs += e.n; paidAmt += e.amt }
    const soldSoFar = received - back - shelf
    if (soldSoFar - paidPcs <= 0) dueFrom = null
    else if (e.t === 'count' && !dueFrom) dueFrom = e.d
    return { ...e, i, shelf, soldNow: e.t === 'count' ? before - e.n : 0, owePcs: soldSoFar - paidPcs }
  })
  const sold = received - back - shelf
  const owePcs = sold - paidPcs
  const owe = owePcs * b.cost
  const due = owePcs > 0 && dueFrom ? addDays(dueFrom, b.term) : null
  const lateDays = due ? daysBetween(due, AS_OF) : 0
  const since = lastCount || b.ev[0]?.d || AS_OF
  const countAge = daysBetween(since, AS_OF)
  return {
    received, back, paidPcs, paidAmt, shelf, sold, owePcs, owe, due, lateDays, lastCount, lastIn, countAge, rows,
    late: owePcs > 0 && lateDays > 0,
    dueToday: owePcs > 0 && lateDays === 0 && !!due,
    countDue: countAge > COUNT_EVERY,
    low: shelf <= LOW_SHELF,
  }
}
