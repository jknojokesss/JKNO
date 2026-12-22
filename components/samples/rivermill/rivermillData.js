// Data and math for the shared consignment sample at /rivermill-market.
//
// One record, two sides. A grocery holds many brands' goods on consignment;
// the store sees every brand, each brand sees only its own goods. (/demo is an
// older, brand-only sample.) The store, the brands, the people and every
// number are invented. No brand here is in the same trade as a real client.
//
// Everything on screen is computed from each brand's dated entries (`ev`), in
// the order they happened:
//   drop  = pieces the brand left (once the store confirmed them)
//   back  = pieces the brand took back
//   reg   = pieces the store's register rang up
//   count = a shelf check: pieces actually there
//   pay   = the store paid the brand for pieces
// Sold comes from the register, so nobody has to count to know what is owed.
// A shelf check only finds what is MISSING: what the register says should be
// there, minus what is there. Missing pieces are shown to both sides and are
// not added to what the store owes; whose loss that is, is their deal.

export const AS_OF = '2026-12-15' // Tuesday. Pinned so "late" and "check due" never drift.
export const NOW = '9:40 AM'
export const CHECK_EVERY = 21 // days before a brand is due for a shelf check
export const LOW_DAYS = 3 // "running low" = this many days of stock left, at the register's pace
export const STORE = 'Rivermill Market'

const e = (md, t, n, x) => ({ d: `2026-${md}`, t, n, ...(typeof x === 'string' ? { ref: x } : x) })
const paid = (md, n, amt, ref) => e(md, 'pay', n, { amt, ref })

const BASE = [
  {
    id: 'braid', name: 'Golden Braid Bakery', what: 'Boxed rugelach and honey cake', item: 'Rugelach box', unit: 'box', aisle: 'Aisle 2, end cap',
    rep: 'Mendy', cost: 6.5, term: 14,
    ev: [
      e('11-05', 'drop', 36, 'Slip 1041'), e('11-12', 'reg', 12), e('11-19', 'reg', 10),
      e('11-19', 'count', 14), paid('11-19', 22, 143, 'Check 2208'), e('11-19', 'drop', 30, 'Slip 1077'),
      e('11-26', 'reg', 13), e('12-03', 'reg', 11), e('12-03', 'count', 19), paid('12-03', 24, 156, 'Check 2219'),
      e('12-03', 'back', 4, 'Past date'), e('12-10', 'reg', 9), e('12-10', 'drop', 24, 'Slip 1102'), e('12-14', 'reg', 8),
    ],
  },
  {
    id: 'spoons', name: 'Two Spoons Dips', what: 'Fresh dips, 8 oz', item: 'Dip, 8 oz', unit: 'tub', aisle: 'Dairy case',
    rep: 'Shira', cost: 4.25, term: 7,
    ev: [
      e('11-24', 'drop', 40, 'Slip 318'), e('12-01', 'reg', 27), e('12-01', 'count', 12), paid('12-01', 27, 114.75, 'Cash'),
      e('12-01', 'drop', 40, 'Slip 331'), e('12-08', 'reg', 30), e('12-08', 'drop', 36, 'Slip 340'), e('12-14', 'reg', 26),
    ],
  },
  {
    id: 'barrel', name: 'Oak Barrel Pickles', what: 'Half sours and pickled vegetables', item: 'Half sours, 32 oz', unit: 'jar', aisle: 'Aisle 5',
    rep: 'Dovid', cost: 5, term: 21,
    ev: [
      e('10-28', 'drop', 60, 'Slip 77'), e('11-04', 'reg', 6), e('11-11', 'reg', 7), paid('11-11', 13, 65, 'Check 2203'),
      e('11-18', 'reg', 6), e('11-25', 'reg', 5), e('11-26', 'count', 34), e('12-02', 'reg', 4), e('12-09', 'reg', 4), e('12-14', 'reg', 3),
    ],
  },
  {
    id: 'table', name: 'Sweet Table', what: 'Chocolate gift boxes', item: 'Chocolate gift box', unit: 'box', aisle: 'Front display',
    rep: 'Leah', cost: 11, term: 14,
    ev: [e('12-01', 'drop', 24, 'Slip 2210'), e('12-08', 'reg', 9), e('12-14', 'reg', 6)],
  },
  {
    id: 'glow', name: 'Shabbos Glow', what: 'Candles and oil cups', item: 'Oil cups, 44 pack', unit: 'pack', aisle: 'Aisle 7',
    rep: 'Yossi', cost: 7.5, term: 30,
    ev: [
      e('11-02', 'drop', 48, 'Slip 560'), e('11-09', 'reg', 8), e('11-16', 'reg', 7), e('11-23', 'reg', 6), e('11-30', 'reg', 5),
      e('11-30', 'count', 22), paid('11-30', 26, 195, 'Check 2215'), e('12-07', 'reg', 4), e('12-14', 'reg', 3),
    ],
  },
  {
    id: 'orchard', name: 'Little Orchard', what: 'Granola, 12 oz bags', item: 'Granola, 12 oz', unit: 'bag', aisle: 'Aisle 3',
    rep: 'Rivky', cost: 6, term: 21,
    ev: [
      e('11-10', 'drop', 30, 'Slip 12'), e('11-17', 'reg', 5), e('11-24', 'reg', 3), e('11-24', 'count', 22), paid('11-24', 8, 48, 'Check 2211'),
      e('12-01', 'reg', 3), e('12-08', 'reg', 2), e('12-14', 'reg', 2),
    ],
  },
  {
    id: 'aleph', name: 'Aleph Bet Books', what: 'Children’s books, spinner rack', item: 'Picture book', unit: 'book', aisle: 'By register 3',
    rep: 'Chaim', cost: 8, term: 30, unlinked: true,
    ev: [
      e('10-20', 'drop', 40, 'Slip 904'), e('11-03', 'reg', 4), e('11-17', 'reg', 5), e('11-17', 'count', 31), paid('11-17', 9, 72, 'Check 2206'),
      e('12-08', 'back', 10, 'Slow titles'), e('12-14', 'reg', 2),
    ],
  },
  {
    id: 'tante', name: 'Tante’s Kitchen', what: 'Frozen kugels', item: 'Potato kugel', unit: 'kugel', aisle: 'Freezer 4',
    rep: 'Esty', cost: 7, term: 7,
    ev: [e('12-07', 'drop', 30, 'Slip 45'), e('12-10', 'reg', 11), e('12-14', 'reg', 13)],
  },
]

// This morning at the registers, oldest first.
export const TODAY_RINGS = [
  ['8:12 AM', 'spoons', 2, 1], ['8:31 AM', 'braid', 1, 2], ['8:47 AM', 'tante', 1, 1], ['9:02 AM', 'spoons', 1, 3],
  ['9:10 AM', 'barrel', 1, 2], ['9:18 AM', 'braid', 2, 1], ['9:24 AM', 'table', 1, 3], ['9:29 AM', 'tante', 1, 2], ['9:36 AM', 'spoons', 2, 1],
].map(([at, brand, n, lane]) => ({ at, brand, n, lane }))

export const BRANDS = BASE.map((b) => ({
  ...b,
  ev: [...b.ev, ...TODAY_RINGS.filter((r) => r.brand === b.id).map((r) => ({ d: AS_OF, t: 'reg', n: r.n, at: r.at, lane: r.lane }))],
}))

// A drop-off the brand sent from its side that the store has not confirmed yet.
export const PENDING = [{ id: 'p1', brand: 'tante', n: 36, at: '8:55 AM' }]

// What the register rings next when "Ring up a sale" is tapped.
export const NEXT_RINGS = ['barrel', 'spoons', 'tante', 'braid', 'table', 'spoons', 'glow', 'orchard']

// The brand's other stores. Only Rivermill is worked out live in this sample;
// these are fixed, in pieces, and priced at the brand's own price.
export const OTHER_STORES = [
  { name: 'Pinebrook Grocery', shelf: 41, week: 11, owePcs: 18, due: 'Due Dec 19', late: false },
  { name: 'Elm Street Market', shelf: 12, week: 9, owePcs: 27, due: 'Late 4 days', late: true },
  { name: 'Corner Pantry', shelf: 26, week: 5, owePcs: 0, due: 'Paid up', late: false },
]

const DAY = 86400000
const ms = (iso) => Date.parse(`${iso}T12:00:00Z`)
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY)
export const addDays = (iso, n) => new Date(ms(iso) + n * DAY).toISOString().slice(0, 10)
export const sum = (list, f) => list.reduce((s, x) => s + f(x), 0)

/**
 * Where one brand stands at this store, from its entries alone. Both sides
 * read this same function, which is the whole point of the sample.
 * The bill is due `term` days after the first sale that is not paid for.
 */
export function pos(b) {
  let received = 0, back = 0, sold = 0, missing = 0, paidPcs = 0, paidAmt = 0, shelf = 0
  let lastCount = null, dueFrom = null, twoWeeks = 0, week = 0, today = 0
  const rows = b.ev.map((ev, i) => {
    let miss = 0
    if (ev.t === 'drop') { received += ev.n; shelf += ev.n }
    if (ev.t === 'back') { back += ev.n; shelf -= ev.n }
    if (ev.t === 'reg') {
      sold += ev.n; shelf -= ev.n
      const age = daysBetween(ev.d, AS_OF)
      if (age < 14) twoWeeks += ev.n
      if (age < 7) week += ev.n
      if (age === 0) today += ev.n
    }
    if (ev.t === 'count') { miss = shelf - ev.n; missing += miss; shelf = ev.n; lastCount = ev.d }
    if (ev.t === 'pay') { paidPcs += ev.n; paidAmt += ev.amt }
    if (sold - paidPcs <= 0) dueFrom = null
    else if (!dueFrom) dueFrom = ev.d
    return { ...ev, i, shelf, miss }
  })
  const owePcs = sold - paidPcs
  const owe = owePcs * b.cost
  const due = owePcs > 0 && dueFrom ? addDays(dueFrom, b.term) : null
  const lateDays = due ? daysBetween(due, AS_OF) : 0
  const checkAge = daysBetween(lastCount || b.ev[0]?.d || AS_OF, AS_OF)
  const perDay = twoWeeks / 14
  const daysLeft = perDay > 0 ? Math.floor(shelf / perDay) : null
  return {
    received, back, sold, missing, paidPcs, paidAmt, shelf, owePcs, owe, due, lateDays, lastCount, checkAge, rows,
    week, today, daysLeft,
    late: owePcs > 0 && lateDays > 0,
    dueToday: owePcs > 0 && lateDays === 0 && !!due,
    checkDue: checkAge >= CHECK_EVERY,
    low: daysLeft !== null && daysLeft <= LOW_DAYS,
  }
}
