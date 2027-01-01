// Private school and preschool. The morning is a parent asking about a seat, a tour, and a check with no family name on it.
export default {
  path: '/arden-street-school', name: 'Arden Street School', trade: 'Private school and preschool', closed: [0, 6],
  about: 'Sample for a private school: open seats class by class, tours, tuition by family, checks matched to the right family, and the cash. Made-up business.',
  feeds: ['FACTS', 'Bank deposits', 'QuickBooks', 'Gusto'],
  tabs: [['today', 'Today'], ['seats', 'Classes'], ['people', 'Families'], ['money', 'Tuition'], ['fin', 'Financials']],
  words: { one: 'family', many: 'families' }, head: ['# today', 'No more visits today'],
  job: { one: 'visit', many: 'visits', done: 'They came', missed: 'Didn’t come', book: 'Book a tour', list: 'Tours and meetings', eg: 'Tour, kindergarten', noPrice: true },
  add: ['Book a tour', 'book'], deposit: 500, src: 'Tuition', srcs: ['Tuition', 'After-school', 'Deposits and fees'],
  gain: ['Left over', 'Short'],
  cats: ['Teachers and staff', 'Rent', 'Food', 'Busing', 'Class supplies', 'Insurance', 'Heat and electric', 'Software', 'Repairs', 'Not ours'],
  bank: 128450.3,
  people: [
    { id: 'klein', name: 'Klein family', short: 'The Kleins', phone: '(732) 555-0102', note: 'Twins, Ben and Ella, turning 4' }, { id: 'levi', name: 'Levi family', short: 'The Levis', phone: '(732) 555-0111', kv: [['Child', 'Noah, kindergarten'], ['Tuition', '$1,050 a month']], note: 'Grandfather, Harold Stein, pays by check' },
    { id: 'weiss', name: 'Weiss family', short: 'The Weisses', phone: '(848) 555-0120', kv: [['Children', 'Two, first and second grade'], ['Tuition', '$2,220 a month']], note: 'Asked to split payments, 1st and 15th' }, { id: 'gold', name: 'Gold family', short: 'The Golds', phone: '(732) 555-0131', kv: [['Child', 'Mia, Pre-K'], ['Tuition', '$980 a month']], note: 'Scholarship, $710 for the year' },
    { id: 'harper', name: 'Harper family', short: 'The Harpers', phone: '(848) 555-0139', kv: [['Child', 'Jonah, first grade'], ['Tuition', '$1,110 a month']], note: 'Nut allergy, pen is in the office' }, { id: 'diaz', name: 'Diaz family', short: 'The Diazes', phone: '(732) 555-0144', kv: [['Child', 'Lucia, toddlers'], ['Tuition', '$1,180 a month']], note: 'Pickup is always Grandma' },
    { id: 'chen', name: 'Chen family', short: 'The Chens', phone: '(848) 555-0153', note: 'Moving here in the spring, two kids' },
  ],
  seats: [
    { id: 'tod', name: 'Toddlers', who: 'Ms. Rivera', seats: 12, kids: 12, wait: [{ name: 'Theo', family: 'Park family', phone: '(732) 555-0166' }] }, { id: 'prek', name: 'Pre-K', who: 'Ms. Abbott', seats: 22, kids: 20, wait: [{ name: 'Ben', family: 'Klein family', c: 'klein' }, { name: 'Ella', family: 'Klein family', c: 'klein' }] },
    { id: 'kg', name: 'Kindergarten', who: 'Mr. Doyle', seats: 24, kids: 23, wait: [{ name: 'Iris', family: 'Novak family', phone: '(848) 555-0171' }, { name: 'Sam', family: 'Ellis family', phone: '(732) 555-0179' }] }, { id: 'g1', name: 'First grade', who: 'Ms. Lang', seats: 24, kids: 22, wait: [] }, { id: 'g2', name: 'Second grade', who: 'Ms. Ortega', seats: 24, kids: 21, wait: [] },
  ],
  jobs: [
    { c: 'klein', d: 0, t: 600, what: 'Tour, Pre-K, both parents', price: 0, place: 'front office', note: 'Twins, turning 4, and they’d want the same class. Show them the garden door, the mom asked about outside time', last: 'They’ve seen two other schools. Ask what was missing there' },
    { c: 'weiss', d: 0, t: 690, what: 'Talk about splitting the payments', price: 0 }, { c: 'chen', d: 0, t: 840, what: 'Call about spring seats', price: 0 }, { c: 'gold', d: 1, t: 570, what: 'Meet Ms. Abbott', price: 0 }, { c: 'chen', d: 4, t: 630, what: 'Tour, first grade and Pre-K', price: 0 }, { c: 'harper', d: 2, t: 900, what: 'Go over the allergy plan', price: 0 },
  ],
  alerts: [{ id: 'sub', t: 'Ms. Lang can’t teach {d1}', s: 'First grade needs somebody. Joan Petty covered last time and she’s free.', acts: [{ l: 'Text Joan', t: 'Joan has first grade {d1}', s: 'She said yes. $165 for the day is on your list to pay', fx: (o, d) => o.due(d, { what: 'Joan Petty, one day', amt: 165, cat: 'Teachers and staff', day: o.cal.ahead[3] }) }, { l: 'I’ll cover it', t: 'You have first grade {d1}', s: 'Nobody was texted' }] }],
  pays: [{ id: 'stein', ago: 1, amt: 1050, how: 'Check', name: 'Harold Stein', wait: true }, { ago: 0, c: 'harper', amt: 1110, how: 'Check' }],
  match: { h: 'A check with no family on it', t: '$1,050 from Harold Stein', how: 'Check', s: 'Came in {ago1}. Nobody here is named Stein, but the Levis owe exactly $1,050, and he’s Noah’s grandfather.', acts: [{ l: 'It’s for the Levis', t: '$1,050 saved for the Levi family', s: 'Check from Harold Stein. They’re paid up', fx: (o, d) => o.claim(d, 'stein', 'levi') }] },
  bills: [{ c: 'levi', what: 'Tuition, {m0}', ago: 6, amt: 1050 }, { c: 'weiss', what: 'Tuition, {m1}', ago: 34, amt: 2220, paid: [[1110, 15, 'Check']] }, { c: 'weiss', what: 'Tuition, {m0}', ago: 6, amt: 2220 }, { c: 'gold', what: 'Tuition, {m0}', ago: 6, amt: 980, paid: [[710, 3, 'Scholarship']] }, { c: 'harper', what: 'Tuition, {m0}', ago: 6, amt: 1110 }, { c: 'diaz', what: 'Tuition, {m0}', ago: 6, amt: 1180, paid: [[590, 4, 'Card']] }],
  streams: [{ src: 'Tuition', name: 'FACTS tuition', how: 'FACTS payout', every: 7, from: 5, amt: [22800, 26400] }, { src: 'Tuition', cs: ['levi', 'weiss', 'harper', 'diaz', 'gold'], how: 'Check', every: 7, from: 9, amt: [980, 2220] }, { src: 'After-school', name: 'After-school', how: 'Card', every: 7, from: 2, amt: [1150, 1620] }, { src: 'Deposits and fees', name: 'New family deposits', how: 'Check', every: 21, from: 12, amt: [500, 1500] }],
  regular: [
    { doms: [5, 20], what: 'Payroll, Gusto', amt: [33800, 35320], cat: 'Teachers and staff', by: 'bank' }, { dom: 1, what: 'Building rent', amt: [14500], cat: 'Rent', by: 'bank' }, { every: 7, from: 3, what: 'Lunch and snacks', amt: [980, 1320], cat: 'Food', quiet: true }, { dom: 12, what: 'Bus company', amt: [1850], cat: 'Busing', by: 'bank' },
    { dom: 16, what: 'Insurance', amt: [1980], cat: 'Insurance', by: 'bank' }, { dom: 14, what: 'Heat and electric', amt: [1350, 2250], cat: 'Heat and electric', by: 'bank' }, { dom: 8, what: 'FACTS and phones', amt: [540], cat: 'Software' }, { every: 14, from: 6, what: 'Class supplies', amt: [310, 620], cat: 'Class supplies', quiet: true },
  ],
  odd: [[2, 'LAKESHORE LRNG', 218.4, null], [4, 'COSTCO 0319', 163.77, null], [31, 'Door lock, back hall', 285, 'Repairs'], [85, 'Sink in Pre-K', 410, 'Repairs']],
  chat: (q) => [[1, 'The Harpers dropped off their tuition check, 1110', 515], [0, `Saved. The Harpers are ${q.owes('harper') ? `${q.usd(q.owes('harper'))} short` : 'all paid up'}.`, 515], [1, 'Any seats left in Pre-K?', 516], [0, (() => { const k = q.db.seats.find((x) => x.id === 'prek'); const n = k.seats - k.kids; return n ? `${n} of ${k.seats}. ${k.wait.length ? 'The Klein twins are first in line.' : 'Nobody is waiting.'}` : `No, all ${k.seats} are taken.` })(), 516]],
  saved: { t: 'Harper family, $1,110 check', c: 'harper' },
}
