// Dental office. The morning is an empty chair to fill, the next patient, and an insurance check that doesn't match.
export default {
  path: '/selby-family-dental', name: 'Selby Family Dental', trade: 'Dental office', closed: [0, 6],
  about: 'Sample for a dental office: an open chair to fill, today’s patients, claims that need an answer, and insurance checks matched to visits. Made-up business.',
  feeds: ['Dentrix', 'Insurance portal', 'QuickBooks', 'Gusto'],
  tabs: [['today', 'Today'], ['schedule', 'Schedule'], ['board', 'Claims', 'claims'], ['money', 'Money'], ['fin', 'Financials']],
  words: { one: 'patient', many: 'patients' }, rowsWord: 'Claims', head: ['# left today', 'The last patient is out'],
  job: { one: 'patient', many: 'patients', done: 'Visit done', missed: 'Didn’t come', book: 'Book a visit', eg: 'Cleaning' },
  crew: { title: 'Chairs', who: 'With', list: [['Dr. Selby', 'Chair 1'], ['Nora', 'Cleanings, chair 2']] },
  add: ['Book a visit', 'book'], src: 'Patients', srcs: ['Insurance', 'Patients'],
  cats: ['Payroll', 'Lab', 'Supplies', 'Rent', 'Equipment', 'Software', 'Insurance', 'Card fees', 'Personal'],
  bank: 57180.44,
  people: [
    { id: 'oakpoint', name: 'Oakpoint Health', payer: true, hide: true, group: 'Insurance', phone: '(800) 555-0140', note: 'Claims line, option 3' },
    { id: 'silverleaf', name: 'Silverleaf Health', payer: true, hide: true, group: 'Insurance', phone: '(800) 555-0155', note: 'Wants the tooth number on every crown' },
    { id: 'pike', name: 'Joan Pike', phone: '(732) 555-0163', note: 'Gets nervous, tell her each step' }, { id: 'shaw', name: 'Derek Shaw', phone: '(848) 555-0169', note: 'Can only come after 1:00' }, { id: 'lily', name: 'Lily Tran', phone: '(732) 555-0173', note: 'New patient, sent by Tess Morgan' }, { id: 'nash', name: 'Carl Nash', phone: '(848) 555-0177', note: 'On a blood thinner, call his doctor first' },
    { id: 'tess', name: 'Tess Morgan', phone: '(732) 555-0106', note: 'Nervous. Likes to hear each step first' }, { id: 'paul', name: 'Paul Hendry', phone: '(732) 555-0113', note: 'On a blood thinner' }, { id: 'imani', name: 'Imani Brooks', phone: '(848) 555-0127', note: 'Waiting for any opening this week' },
    { id: 'cruz', name: 'Leo Cruz', phone: '(848) 555-0134', note: 'Age 9. Mom is Ana' }, { id: 'gwen', name: 'Gwen Salter', phone: '(732) 555-0148', note: 'Crown on the upper left' }, { id: 'omar', name: 'Omar Haddad', phone: '(732) 555-0159', note: 'Prefers early' },
  ],
  jobs: [
    { c: 'gwen', d: 0, t: 600, who: 'Dr. Selby', what: 'Crown seat, upper left', price: 1150, to: 'silverleaf', src: 'Insurance', note: 'The crown came from the lab yesterday and it’s in drawer 2. Put the tooth number, 14, on the claim', last: 'Last time: the temporary came off twice' },
    { c: 'cruz', d: 0, t: 660, who: 'Nora', what: 'Cleaning and x-rays', price: 185, to: 'oakpoint', src: 'Insurance' }, { c: 'paul', d: 0, t: 840, who: 'Dr. Selby', what: 'Filling, lower right', price: 240, pay: 'Card' }, { c: 'tess', d: 0, t: 930, who: 'Nora', what: 'Cleaning', price: 135, pay: 'Card' },
  ],
  rota: [
    [[1, 3, 8], 'pike', 660, 'Cleaning', 135, 'Nora', { pay: 'Card' }], [[1, 4, 7], 'shaw', 840, 'Filling', 240, 'Dr. Selby', { pay: 'Card' }], [[2, 5], 'lily', 540, 'Exam and x-rays', 210, 'Dr. Selby', { pay: 'Card' }], [[3, 5, 6], 'nash', 690, 'Root canal', 980, 'Dr. Selby', { pay: 'Card' }],
    [[1, 6], 'omar', 510, 'Cleaning', 135, 'Nora', { pay: 'Card' }], [[1], 'tess', 600, 'Filling', 240, 'Dr. Selby', { pay: 'Card' }], [[2, 7], 'paul', 600, 'Crown prep', 620, 'Dr. Selby', { to: 'oakpoint', src: 'Insurance' }], [[2], 'cruz', 930, 'Sealants', 160, 'Nora', { to: 'oakpoint', src: 'Insurance' }], [[3, 8], 'gwen', 570, 'Check the crown', 0, 'Dr. Selby'], [[4, 9], 'omar', 540, 'Night guard fitting', 410, 'Dr. Selby', { pay: 'Card' }]],
  rows: [
    { b: 'claims', id: 'nov', st: 'fix', c: 'oakpoint', bill: 'den1', end: 'paid', name: 'Oakpoint, {ago38} visit', what: 'Not approved, the authorization number was missing. Found it: 44718', kv: [['Authorization', '44718'], ['Visit notes', 'Attached'], ['Time left to answer', '28 days']] },
    { b: 'claims', st: 'fix', c: 'silverleaf', bill: 'den2', end: 'paid', name: 'Silverleaf, {ago25} visit', what: 'Wrong code on the crown. The right one is filled in', kv: [['Tooth', '14'], ['Code sent', 'D2750'], ['Code they want', 'D2740']] },
    { b: 'claims', st: 'wait', c: 'silverleaf', bill: 'cl3', end: 'paid', name: 'Silverleaf, 2 visits', what: 'Sent {ago12}' }, { b: 'claims', st: 'wait', c: 'oakpoint', bill: 'cl4', end: 'paid', name: 'Oakpoint, 4 visits', what: 'Sent {ago9}' },
  ],
  boards: { claims: { amt: 'Still open', stages: [{ k: 'fix', l: 'Needs an answer', warn: true, act: 'Send it again', to: 'wait', t: 'is sent', s: 'With the number and the visit notes' }, { k: 'wait', l: 'With the insurance', act: 'It was paid', payBill: true, to: 'paid' }, { k: 'paid', l: 'Paid' }] } },
  alerts: [{ id: 'chair', t: '11:30 with Dr. Selby just opened', s: 'The patient is home sick. Imani Brooks is on the list for any opening and lives ten minutes away.', acts: [{ l: 'Text Imani', t: 'Imani has the 11:30', s: 'Imani said yes. Exam and x-rays, $210', fx: (o, d) => o.job(d, { c: 'imani', day: o.cal.today, t: 690, who: 'Dr. Selby', what: 'Exam and x-rays', price: 210, pay: 'Card' }) }, { l: 'Leave it open', t: 'Left open', s: 'The list is still there' }] }],
  pays: [{ id: 'check', ago: 1, amt: 880, how: 'Insurance check', name: 'Oakpoint Health', src: 'Insurance', wait: true }, { ago: 0, c: 'omar', amt: 60, how: 'Card', src: 'Patients' }],
  match: { h: 'An insurance check came in short', t: '$880 from Oakpoint Health', how: 'Check', s: 'Came in {ago1}. It covers two of the three visits you billed.', lines: [['3 visits billed', 1480], ['Paid', -880]], sum: ['{ago38} visit, not approved', 600], acts: [{ l: 'Save it and send the appeal', t: '$880 saved, and the appeal is sent', s: 'Authorization 44718 and the visit notes went with it', fx: (o, d) => o.row(o.claim(d, 'check', 'oakpoint', 'ok2'), 'nov', { st: 'wait', what: 'Appeal sent today' }) }, { l: 'Just save the check', t: '$880 saved', s: 'The $600 visit stays on the Claims tab', fx: (o, d) => o.claim(d, 'check', 'oakpoint', 'ok2') }] },
  bills: [{ id: 'den1', c: 'oakpoint', what: 'Visit, {ago38}', ago: 38, amt: 600, src: 'Insurance' }, { id: 'ok2', c: 'oakpoint', what: '2 visits', ago: 34, amt: 880, src: 'Insurance' }, { id: 'den2', c: 'silverleaf', what: 'Crown, {ago25}', ago: 25, amt: 550, src: 'Insurance' }, { id: 'cl3', c: 'silverleaf', what: '2 visits', ago: 13, amt: 745, src: 'Insurance' }, { id: 'cl4', c: 'oakpoint', what: '4 visits', ago: 10, amt: 1320, src: 'Insurance' }, { c: 'paul', what: 'Root canal, their part', ago: 20, amt: 480, paid: [[200, 8, 'Card']] }, { c: 'omar', what: 'Exam, their part', ago: 2, amt: 60 }, { c: 'tess', what: 'X-rays', ago: 15, amt: 95 }],
  streams: [
    { src: 'Insurance', cs: ['oakpoint', 'silverleaf'], how: 'Insurance check', every: 2, from: 3, amt: [2000, 3400] }, { src: 'Patients', name: 'Card payments', how: 'Card', every: 1, from: 1, amt: [850, 1560] },
  ],
  regular: [
    { doms: [5, 20], what: 'Payroll, Gusto', amt: [13650, 14410], cat: 'Payroll', by: 'bank' }, { dom: 1, what: 'Rent', amt: [5400], cat: 'Rent', by: 'bank' }, { every: 14, from: 6, what: 'Dental lab', amt: [2250, 3100], cat: 'Lab' }, { every: 7, from: 3, what: 'Supplies', amt: [620, 910], cat: 'Supplies', quiet: true },
    { dom: 12, what: 'X-ray lease', amt: [1240], cat: 'Equipment', by: 'bank' }, { dom: 9, what: 'Dentrix and phones', amt: [684], cat: 'Software' }, { dom: 18, what: 'Malpractice insurance', amt: [890], cat: 'Insurance', by: 'bank' }, { dom: 3, what: 'Card fees', amt: [620, 790], cat: 'Card fees', by: 'bank', quiet: true },
  ],
  odd: [[2, 'AMAZON MKTP 2K4', 86.72, null], [4, 'SHOPRITE 0312', 52.18, null], [41, 'Handpiece repair', 365, 'Equipment'], [95, 'New curing light', 540, 'Equipment']],
  chat: (q) => [[1, 'Omar paid his 60 on the way out', 528], [0, 'Saved. Omar is all paid up.', 528], [1, 'How much is insurance still holding?', 529], [0, `${q.usd(q.owes('oakpoint'))} at Oakpoint and ${q.usd(q.owes('silverleaf'))} at Silverleaf.`, 529]],
  saved: { t: 'Omar Haddad, $60 card', c: 'omar' },
}
