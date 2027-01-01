// Funds small businesses and collects a share back. Money sent out is not an expense and most of each payment is their own
// money coming home, so Financials counts only the part they earned. Every advance here is paid back at 1.35.
export default {
  path: '/calloway-funding', name: 'Calloway Funding', trade: 'Business funding', closed: [0, 6],
  about: 'Sample for a business funder: deals ready to fund, payoff letters, payments that didn’t go through, deposits matched to the right merchant, and what was really earned. Made-up business.',
  feeds: ['Orgmeter', 'Bank deposits', 'QuickBooks', 'Gmail'],
  tabs: [['today', 'Today'], ['board', 'Deals', 'deals'], ['people', 'Merchants'], ['money', 'Payments'], ['fin', 'Financials']],
  words: { one: 'merchant', many: 'merchants' }, rowsWord: 'Deals', head: ['# to fund today', 'Nothing left to fund today'],
  job: { one: 'deal', many: 'deals', missed: '', book: '', done: '' }, nextFrom: ['deals', 'fund'],
  src: 'Merchant payments', srcs: ['Merchant payments', 'Fees'], own: 1 / 1.35, ownWord: 'Your own money coming back', outWord: 'went out to merchants. That isn’t an expense, it comes back in the payments.',
  cats: ['Broker pay', 'Staff', 'Payments that failed for good', 'Lawyers', 'Office rent', 'Software', 'Credit checks', 'Bank fees', 'Personal'],
  bank: 312480.25,
  people: [
    { id: 'brindle', name: 'Brindle Pizza', short: 'Brindle', phone: '(732) 555-0101', kv: [['Funded', '$25,000'], ['To pay back', '$33,750']], note: 'Selling the shop, closing is today' }, { id: 'quarr', name: 'Quarrington Auto Body', short: 'Quarrington', phone: '(732) 555-0110', kv: [['Funded', '$20,000'], ['To pay back', '$27,000'], ['Each payment', '$410']], note: 'Bank account changed last week' },
    { id: 'marston', name: 'Marston Deli', short: 'Marston', phone: '(848) 555-0119', kv: [['Funded', '$30,000'], ['To pay back', '$40,500'], ['Each payment', '$800']], note: 'Two locations, two bank accounts' }, { id: 'tervane', name: 'Tervane Flooring', short: 'Tervane', phone: '(848) 555-0128', kv: [['Funded', '$75,000'], ['To pay back', '$101,250']], note: 'Busy in the spring' },
    { id: 'quill', name: 'Quillbite Catering', short: 'Quillbite', phone: '(732) 555-0137', kv: [['Asked for', '$40,000']], note: 'Broker is Alex' }, { id: 'fenn', name: 'Fennick Dental Lab', short: 'Fennick', phone: '(732) 555-0146', kv: [['Asked for', '$70,000']], note: 'Broker is Sam' },
  ],
  rows: [
    { b: 'deals', id: 'quill1', st: 'fund', c: 'quill', d: 0, t: 660, amt: 40000, what: 'Contract is signed, $54,000 to pay back', note: 'The voided check says First Shore Bank, but the statements say Union. Call the owner and read back the last four digits before you send', last: 'The wire has to go by 11:00 to land today', lines: [['To the merchant', 40000]], sum: 'Wire', acts: [{ l: 'Checked, send the $40,000', t: '$40,000 is on the way to Quillbite', s: '$54,000 to pay back, $600 a day. Alex’s $3,200 is on your list to pay', fx: (o, d) => o.due(o.row(o.fund(d, { c: 'quill', amt: 40000, back: 54000 }), 'quill1', { st: 'done' }), { what: 'Alex, broker on Quillbite', amt: 3200, cat: 'Broker pay', day: o.cal.ahead[4] }) }] },
    { b: 'deals', st: 'check', c: 'fenn', amt: 70000, what: 'Three months of bank statements are in. One month is missing page 4' }, { b: 'deals', st: 'renew', c: 'marston', amt: 15000, what: 'Asked for $15,000 more. 60% paid back' },
    { b: 'deals', st: 'missed', c: 'quarr', amt: 1230, what: 'Three payments of $410 came back. The bank account changed' },
  ],
  boards: { deals: { stages: [{ k: 'fund', l: 'Ready to fund' }, { k: 'missed', l: 'Payments that didn’t go through', warn: true, act: 'Ask for the new account', to: 'asked', t: 'got a message', s: 'With a link to add the new account' }, { k: 'check', l: 'Checking the papers', act: 'Ask for page 4', to: 'asked', t: 'was asked for page 4', s: 'The broker got a copy' }, { k: 'renew', l: 'Ready for more', act: 'Send an offer', to: 'asked', t: 'has an offer', s: 'Good for five days' }, { k: 'asked', l: 'Waiting to hear back' }, { k: 'done', l: 'Funded today' }] } },
  alerts: [{ id: 'pay', t: 'Brindle Pizza needs a payoff letter by 11:00', s: 'They’re selling the shop today and the buyer’s lawyer is waiting for the number.', lines: [['To pay back', 33750], ['Paid so far', -22280]], sum: ['Payoff', 11470], acts: [{ l: 'Send the letter', t: 'The payoff letter is sent', s: '$11,470, good through the end of today' }, { l: 'I’ll call them', t: 'Left open', s: 'The number is $11,470' }] }],
  pays: [{ id: 'dep', ago: 1, amt: 1600, how: 'Deposit', name: 'MD Foods LLC', wait: true }, { ago: 0, c: 'tervane', amt: 2250, how: 'Check' }],
  match: { h: 'A deposit with no deal on it', t: '$1,600 from MD Foods LLC', how: 'Deposit', s: 'Came in {ago1}. Marston Deli’s second store banks under MD Foods, and $1,600 is exactly two of their $800 payments.', acts: [{ l: 'It’s Marston’s', t: '$1,600 saved for Marston Deli', s: 'Two payments. MD Foods will go to Marston from now on', fx: (o, d) => o.claim(d, 'dep', 'marston') }] },
  bills: [{ c: 'brindle', what: 'Advance of $25,000', ago: 105, amt: 33750, paid: [[15000, 75, 'Daily payments'], [4960, 40, 'Daily payments'], [2320, 9, 'Daily payments']] }, { c: 'quarr', what: 'Advance of $20,000', ago: 60, amt: 27000, paid: [[9840, 20, 'Daily payments']] }, { c: 'marston', what: 'Advance of $30,000', ago: 95, amt: 40500, paid: [[16000, 50, 'Daily payments'], [8300, 12, 'Daily payments']] }, { c: 'tervane', what: 'Advance of $75,000', ago: 22, amt: 101250, paid: [[11250, 6, 'Daily payments']] }],
  streams: [{ src: 'Merchant payments', name: 'Daily payments', how: 'Bank debit', every: 1, from: 2, amt: [7400, 10200] }, { src: 'Fees', name: 'Setup fees', how: 'Bank debit', every: 9, from: 7, amt: [395, 595], own: 0 }],
  fundings: { every: 8, from: 5, amt: [20000, 62000] },
  regular: [
    { every: 7, from: 3, what: 'Broker pay', amt: [3900, 5850], cat: 'Broker pay', by: 'bank' }, { doms: [5, 20], what: 'Payroll, Gusto', amt: [7370, 7690], cat: 'Staff', by: 'bank' }, { dom: 1, what: 'Office rent', amt: [2400], cat: 'Office rent', by: 'bank' }, { dom: 24, what: 'Closed merchants', amt: [2600, 5400], cat: 'Payments that failed for good', by: 'bank', quiet: true },
    { dom: 13, what: 'Orgmeter and phones', amt: [940], cat: 'Software' }, { dom: 16, what: 'Lawyer', amt: [750, 1400], cat: 'Lawyers', by: 'bank' }, { dom: 9, what: 'Credit checks', amt: [210, 390], cat: 'Credit checks' }, { dom: 28, what: 'Bank fees', amt: [180, 260], cat: 'Bank fees', by: 'bank', quiet: true },
  ],
  odd: [[2, 'LEXISNEXIS RISK', 189, null], [3, 'DELTA AIR 0067', 318.4, null], [45, 'Collections lawyer', 850, 'Lawyers']],
  chat: (q) => [[1, 'Tervane sent a check for 2250', 503], [0, `Saved. Tervane has ${q.usd(q.owes('tervane'))} left to pay back.`, 503], [1, 'What’s the payoff on Brindle?', 504], [0, `${q.usd(q.owes('brindle'))}. They’ve paid ${q.usd(33750 - q.owes('brindle'))} of $33,750. The letter is ready.`, 504]],
  saved: { t: 'Tervane Flooring, $2,250 check', c: 'tervane' },
}
