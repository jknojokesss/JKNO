// Clothing store. The morning is a best seller running low, pickups and alterations, and the register deposit.
export default {
  path: '/tobins-clothing', name: 'Tobin’s Clothing', trade: 'Clothing store', closed: [0],
  about: 'Sample for a clothing store: what’s running low, pickups and alterations due today, vendor bills, and the register matched to the bank. Made-up business.',
  feeds: ['Shopify POS', 'QuickBooks', 'Ramp', 'Gusto'],
  tabs: [['today', 'Today'], ['stock', 'Stock'], ['board', 'Orders', 'orders'], ['money', 'Money'], ['fin', 'Financials']],
  words: { one: 'customer', many: 'customers' }, rowsWord: 'Orders', head: ['# due today', 'Everything is picked up'],
  job: { one: 'pickup', many: 'pickups', missed: '', book: '', done: '' }, nextFrom: ['orders', 'today'],
  src: 'Special orders', srcs: ['Store sales', 'Online sales', 'Special orders'], stockCat: 'Clothing',
  cats: ['Clothing', 'Payroll', 'Rent', 'Alterations', 'Card fees', 'Shipping', 'Ads', 'Electric and phones', 'Store supplies', 'Personal'],
  bank: 41766.03,
  people: [
    { id: 'harris', name: 'Dennis Harris', phone: '(732) 555-0107', note: 'Left leg a half inch shorter' }, { id: 'lowell', name: 'Lowell School', short: 'Lowell', phone: '(732) 555-0116', how: 'Check', note: 'Orders 40 blazers every year' }, { id: 'noor', name: 'Samira Noor', phone: '(848) 555-0125', note: 'Wants a text, not a call' },
    { id: 'beck', name: 'Aaron Beck', phone: '(848) 555-0132', note: 'Wedding is next week' }, { id: 'belts', name: 'Belt vendor', payer: true, hide: true, phone: '(212) 555-0144', note: 'Ships Tuesdays' }, { id: 'gloves', name: 'Glove vendor', payer: true, hide: true, phone: '(212) 555-0157', note: 'Damaged case, credit promised' },
  ],
  stock: [
    { id: 'belt', name: 'Leather belts', n: 12, low: 40, full: 300, need: 300, cost: 9.25, price: 38, vendor: 'Belt vendor', lead: 8, s: '148 sold last week' }, { id: 'shirt', name: 'Dress shirts', n: 130, low: 40, full: 200, need: 60, cost: 25, price: 59, vendor: 'Shirt vendor', s: 'Slow. Most are still on the back wall', acts: [{ l: 'Mark down to $44', t: 'Dress shirts are $44', s: 'Changed in Shopify, in the store and online' }] },
    { id: 'glove', name: 'Leather gloves', n: 86, low: 20, full: 120, need: 48, cost: 25, price: 54, vendor: 'Glove vendor' }, { id: 'trouser', name: 'Wool trousers', n: 64, low: 30, full: 120, need: 48, cost: 31, price: 89, vendor: 'Trouser vendor', in: { n: 36, d: 1 } }, { id: 'blazer', name: 'Navy blazers', n: 52, low: 20, full: 90, need: 30, cost: 58, price: 149, vendor: 'Suit vendor' },
  ],
  rows: [
    { b: 'orders', id: 'beck1', st: 'today', c: 'beck', d: 0, t: 630, what: 'Suit, jacket taken in', bill: 'bk', end: 'done', note: 'Wedding is next week, so the jacket gets one more try-on before it leaves. Ticket 318, back rail', last: 'Put $150 down. Ask if he still needs the white shirt', tag: '', acts: [{ l: 'Picked up, paid $240', t: 'Aaron Beck is picked up', s: '$240 card saved', fx: (o, d) => o.row(o.pay(d, { c: 'beck', amt: 240, how: 'Card', bill: 'bk' }), 'beck1', { st: 'done' }) }] },
    { b: 'orders', st: 'today', c: 'noor', d: 0, t: 840, what: 'Two skirts, hemmed', amt: null, s: 'Already paid' }, { b: 'orders', st: 'today', c: 'harris', d: 0, t: 990, what: 'Trousers, left leg shorter', amt: null, s: 'Already paid' },
    { b: 'orders', st: 'tailor', name: 'Lowell School', c: 'lowell', d: 2, what: '40 blazers, patches going on', amt: null, s: '26 done' }, { b: 'orders', st: 'vendor', name: 'Glove vendor', c: 'gloves', what: 'Damaged case. Credit promised five weeks ago', amt: 600 },
  ],
  boards: { orders: { amt: 'Left to pay', stages: [{ k: 'today', l: 'Pickups today', act: 'Picked up', to: 'done', t: 'is picked up', s: 'Off the rail' }, { k: 'tailor', l: 'At the tailor', act: 'It’s ready', to: 'today', t: 'is ready', s: 'They got a text', fx: (o, d, r) => o.row(d, r.id, { day: o.cal.today, t: 1020 }) }, { k: 'vendor', l: 'Waiting on a vendor', amt: 'Credit', act: 'Ask again', to: 'asked', t: 'got the photos again', s: 'With the packing slip' }, { k: 'asked', l: 'Asked today', amt: 'Credit' }, { k: 'done', l: 'Picked up' }] } },
  alerts: [{ id: 'belt', t: 'Leather belts are almost gone', s: '12 left, and 148 sold last week. The vendor ships Tuesdays, about 8 working days to your door.', lines: [['On the reorder', '300 belts'], ['At $9.25 each', 2775]], acts: [{ l: 'Send the reorder', t: '300 belts ordered', s: 'Same terms as last time. $2,775 is on your list to pay', fx: (o, d) => o.reorder(d, 'belt', 300) }, { l: 'Not now', t: 'Left as is', s: 'It stays at the top of Stock' }] }],
  pays: [{ id: 'sat', ago: 1, amt: 2847.15, how: 'Shopify payout', name: 'Shopify POS', src: 'Store sales', wait: true }, { ago: 0, c: 'lowell', amt: 1500, how: 'Check', from: 'Lowell School' }],
  match: { h: 'The register and the bank', t: '$2,847.15 came in', how: 'Shopify', s: 'The register sold $2,931.70 on cards. The $84.55 between them is the card fee.', lines: [['Card sales', 2931.7], ['Card fee', -84.55]], sum: ['What came in', 2847.15], acts: [{ l: 'Looks right, save it', t: 'The deposit is matched', s: '$84.55 saved under card fees', fx: (o, d) => o.split(d, 'sat', [{ what: 'Shopify card fee', amt: 84.55, cat: 'Card fees' }]) }] },
  bills: [{ c: 'lowell', what: '40 blazers', ago: 16, amt: 4760 }, { id: 'bk', c: 'beck', what: 'Suit, taken in', ago: 15, amt: 390, paid: [[150, 15, 'Card']] }],
  streams: [{ src: 'Store sales', name: 'Shopify POS', how: 'Shopify payout', every: 1, from: 2, amt: [2150, 3300] }, { src: 'Online sales', name: 'Shopify online', how: 'Shopify payout', every: 3, from: 2, amt: [680, 1240] }, { src: 'Special orders', cs: ['lowell', 'harris', 'noor', 'beck'], how: 'Card', every: 6, from: 4, amt: [220, 690] }],
  regular: [
    { every: 7, from: 3, what: 'Clothing vendors', amt: [9200, 10900], cat: 'Clothing' }, { doms: [5, 20], what: 'Payroll, Gusto', amt: [7480, 7910], cat: 'Payroll', by: 'bank' }, { dom: 1, what: 'Rent', amt: [5800], cat: 'Rent', by: 'bank' }, { every: 7, from: 5, what: 'Tailor', amt: [340, 520], cat: 'Alterations', quiet: true },
    { dom: 28, what: 'Shopify card fees, out of payouts', amt: [1850, 2150], cat: 'Card fees', by: 'payout', quiet: true }, { dom: 15, what: 'Electric and phones', amt: [610, 790], cat: 'Electric and phones', by: 'bank' }, { every: 7, from: 2, what: 'UPS', amt: [110, 190], cat: 'Shipping', quiet: true }, { dom: 10, what: 'Instagram ads', amt: [450], cat: 'Ads' },
  ],
  odd: [[3, 'SQ STEAMER PARTS', 74.9, null], [1, 'TARGET 1182', 61.44, null], [22, 'Hangers and bags', 312, 'Store supplies'], [63, 'Window display', 420, 'Store supplies']],
  chat: (q) => [[1, 'Lowell School dropped off a check for 1500', 540], [0, `Saved. Lowell has ${q.usd(q.owes('lowell'))} left on the blazers.`, 540], [1, 'How many dress shirts do we still have?', 541], [0, `${q.stock('shirt').n}, and they cost you ${q.usd(q.stock('shirt').n * 25)}. Want to mark them down?`, 541]],
  saved: { t: 'Lowell School, $1,500 check', c: 'lowell' },
}
