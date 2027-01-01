// Hair salon. The morning is an open chair this afternoon, the next client's color formula, and the tip line on a card payout.
export default {
  path: '/salon-214', name: 'Salon 214', trade: 'Hair salon', closed: [0, 1],
  about: 'Sample for a hair salon: who’s in each chair, open time to fill, color notes, no-shows, and the card payout matched with the tips taken out. Made-up business.',
  feeds: ['Square', 'Booking app', 'QuickBooks', 'Gusto'],
  tabs: [['today', 'Today'], ['schedule', 'Book'], ['people', 'Clients'], ['money', 'Money'], ['fin', 'Financials']],
  words: { one: 'client', many: 'clients' }, head: ['# left today', 'The last client is out'],
  job: { one: 'client', many: 'clients', done: 'Done, paid by card', missed: 'Didn’t come', book: 'Book a client', eg: 'Cut and color' },
  crew: { title: 'Chairs', who: 'With', list: [['Maya', 'Cuts and balayage'], ['Dani', 'Cuts and blowouts'], ['Rosa', 'Color']] },
  add: ['Book a client', 'book'], src: 'Services', srcs: ['Services', 'Products', 'Missed visits'],
  cats: ['Payroll', 'Color and supplies', 'Products to sell', 'Rent', 'Card fees', 'Tips paid out', 'Software', 'Insurance', 'Laundry', 'Personal'],
  bank: 19284.57,
  people: [
    { id: 'blum', name: 'Tara Blum', phone: '(732) 555-0165', note: 'Cut every 5 weeks, likes the early spot' }, { id: 'ford', name: 'Nadia Ford', phone: '(848) 555-0170', note: 'Balayage twice a year' }, { id: 'voss', name: 'Ellen Voss', phone: '(732) 555-0174', note: 'Roots, brings her own book' }, { id: 'nair', name: 'Priya Nair', phone: '(848) 555-0178', note: 'Highlights, keep them fine' }, { id: 'lane', name: 'Cora Lane', phone: '(732) 555-0183', note: 'Blowout before every trip' }, { id: 'hunt', name: 'Dana Hunt', phone: '(848) 555-0187', note: 'Color, allergic to nickel clips' },
    { id: 'march', name: 'Lena Marchetti', phone: '(732) 555-0105', note: 'Color every 6 weeks, last in 7 weeks ago', last: '6N with a little 7G at the front, 35 minutes' }, { id: 'barros', name: 'Carol Barros', phone: '(732) 555-0114', note: 'Balayage, likes it cool, never gold', last: 'Toner 9V, 12 minutes' }, { id: 'osei', name: 'Grace Osei', phone: '(848) 555-0122', note: 'Blowout every other week', last: 'Round brush, no oil at the roots' },
    { id: 'rivera', name: 'Joy Rivera', phone: '(732) 555-0133', note: 'Sensitive scalp, patch test every time', last: '5N all over, 30 minutes' }, { id: 'lind', name: 'Kate Lindgren', phone: '(848) 555-0141', note: 'Missed two visits this year', last: 'Trim, half an inch' }, { id: 'quinn', name: 'Beth Quinn', phone: '(732) 555-0152', note: 'Growing out a short cut', last: 'Shaped the back only' }, { id: 'shah', name: 'Mira Shah', phone: '(848) 555-0160', note: 'Gray coverage, in a hurry before work', last: '4N and 5N, half and half' },
  ],
  jobs: [
    { c: 'rivera', d: 0, t: 600, who: 'Rosa', what: 'Color and cut', price: 165, pay: 'Card', note: 'Patch test first, behind the left ear. The bowl with her name on it is for her, no ammonia', last: 'Last time: 5N all over, 30 minutes, and she wanted it a touch darker' },
    { c: 'quinn', d: 0, t: 660, who: 'Maya', what: 'Cut', price: 70, pay: 'Card' }, { c: 'osei', d: 0, t: 720, who: 'Dani', what: 'Blowout', price: 55, pay: 'Card' }, { c: 'barros', d: 0, t: 930, who: 'Maya', what: 'Balayage', price: 240, pay: 'Card' },
  ],
  rota: [
    [[1, 5, 8], 'blum', 630, 'Cut', 70, 'Maya', { pay: 'Card' }], [[1, 4, 7], 'ford', 780, 'Balayage', 240, 'Maya', { pay: 'Card' }], [[2, 6], 'voss', 570, 'Roots', 110, 'Rosa', { pay: 'Card' }], [[2, 5], 'nair', 900, 'Highlights', 185, 'Rosa', { pay: 'Card' }], [[3, 4, 7], 'lane', 720, 'Blowout', 55, 'Dani', { pay: 'Card' }], [[3, 8], 'hunt', 870, 'Color', 150, 'Rosa', { pay: 'Card' }],
    [[1, 6], 'shah', 540, 'Color', 120, 'Rosa', { pay: 'Card' }], [[1, 5], 'quinn', 660, 'Cut and blowout', 105, 'Dani', { pay: 'Card' }], [[2, 7], 'osei', 690, 'Blowout', 55, 'Dani', { pay: 'Card' }], [[2], 'lind', 780, 'Cut', 70, 'Maya', { pay: 'Card' }], [[3, 8], 'barros', 600, 'Toner and trim', 110, 'Maya', { pay: 'Card' }], [[4], 'rivera', 840, 'Treatment', 65, 'Rosa', { pay: 'Card' }]],
  alerts: [{ id: 'rosa', t: 'Rosa’s 2:00 just cancelled', s: 'Lena Marchetti is due for color and hasn’t booked. She was last in 7 weeks ago and likes Rosa.', acts: [{ l: 'Text Lena', t: 'Lena has the 2:00 with Rosa', s: 'She said yes. Color, $150', fx: (o, d) => o.job(d, { c: 'march', day: o.cal.today, t: 840, who: 'Rosa', what: 'Color', price: 150, pay: 'Card' }) }, { l: 'Leave it open', t: 'Left open', s: 'Rosa has two hours' }] }],
  pays: [{ id: 'sq', ago: 1, amt: 1129.4, how: 'Square payout', name: 'Square', src: 'Services', wait: true }, { ago: 0, c: 'shah', amt: 120, how: 'Card' }],
  match: { h: 'Yesterday’s Square payout', t: '$1,129.40 came in', how: 'Square', s: 'The book says $1,163.20 in visits. The $33.80 between them is Square’s fee. Tips went straight to the chairs.', lines: [['Visits', 1163.2], ['Square’s fee', -33.8]], sum: ['What came in', 1129.4], acts: [{ l: 'Looks right, save it', t: 'The payout is matched', s: '$33.80 saved under card fees', fx: (o, d) => o.split(d, 'sq', [{ what: 'Square fee', amt: 33.8, cat: 'Card fees' }]) }] },
  bills: [{ c: 'lind', what: 'Missed visit, {ago1}', ago: 1, amt: 35, src: 'Missed visits' }, { c: 'shah', what: 'Color, this morning', ago: 0, amt: 120 }, { c: 'barros', what: 'Balayage, second half', ago: 18, amt: 120 }, { c: 'quinn', what: 'Shampoo set', ago: 11, amt: 48, src: 'Products' }],
  streams: [{ src: 'Services', name: 'Square', how: 'Square payout', every: 1, from: 2, amt: [980, 1460] }, { src: 'Products', name: 'Square, products', how: 'Square payout', every: 4, from: 3, amt: [160, 340] }, { src: 'Missed visits', name: 'Missed visit fees', how: 'Card', every: 11, from: 8, amt: [35] }],
  regular: [
    { doms: [5, 20], what: 'Payroll, Gusto', amt: [7260, 7750], cat: 'Payroll', by: 'bank' }, { dom: 1, what: 'Rent', amt: [3200], cat: 'Rent', by: 'bank' }, { every: 14, from: 5, what: 'Color supplier', amt: [690, 980], cat: 'Color and supplies' }, { dom: 9, what: 'Shampoo and products', amt: [420, 680], cat: 'Products to sell' },
    { dom: 28, what: 'Square fees, out of payouts', amt: [640, 760], cat: 'Card fees', by: 'payout', quiet: true }, { dom: 12, what: 'Booking app and phone', amt: [168], cat: 'Software' }, { dom: 17, what: 'Insurance', amt: [210], cat: 'Insurance', by: 'bank' }, { every: 7, from: 4, what: 'Towels', amt: [62, 78], cat: 'Laundry', quiet: true },
  ],
  odd: [[2, 'SALLY BEAUTY 3318', 58.24, null], [3, 'DUNKIN 7740', 23.15, null], [27, 'New dryer', 219, 'Color and supplies'], [68, 'Chair repair', 145, 'Color and supplies']],
  chat: (q) => [[1, 'Mira Shah is done, 120 on the card', 561], [0, 'Saved. Mira is all paid up, and she’s booked again for {d1}.', 561], [1, 'Who’s due for color and hasn’t booked?', 562], [0, 'Lena Marchetti, 7 weeks. She likes afternoons with Rosa.', 562]],
  saved: { t: 'Mira Shah, $120 card', c: 'shah' },
}
