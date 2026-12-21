// Riverlight Hall & Catering — sample data for /riverlight-hall.
//
// Everything here is invented: the hall, the families, the suppliers and every
// number. It is not modeled on any real hall. Never rename this to a real
// business (see CLAUDE.md: no real prospect or client names on a public demo).
//
// The sample is pinned to one day so "tonight" and "late" never drift. The week
// was picked on purpose: Dec 13-19, 2026 has no fast day or Yom Tov in it, and
// nothing is booked on Sunday Dec 20 (10 Teves). If you move AS_OF, check the
// Jewish calendar first. This page gets sent to hall owners who will notice a
// wedding on the wrong night before they notice anything else.
//
// The story the numbers are built to tell:
//   - tonight's wedding still owes $6,300 that was due a week ago
//   - Thursday's wedding owes $11,750, a school still owes for a dinner in November
//   - two events served more plates than were booked and nobody billed them
//   - one November wedding kept 9% while the others keep 35-40%
//   - one supplier bill is past due

export const AS_OF = '2026-12-15'
export const WEEK_START = '2026-12-13'
export const WEEK_END = '2026-12-19'
export const BIZ = 'Riverlight Hall & Catering'

export const ROOMS = { ball: 'Main Ballroom', terrace: 'Terrace Room', off: 'Off-site' }

const W = 'Wedding'
const BM = 'Bar mitzvah'
const V = 'Vort'
const SB = 'Sheva brachos'
const K = 'Kiddush'
const D = 'Dinner'

// guests = the count the family booked and was charged for.
// served = plates that actually went out (finished events only).
// pay = money received. due = date the balance is due.
// costs = food, staff, rentals, other, from supplier bills filed under the event.
export const EVENTS = [
  { id: 'e01', date: '2026-11-22', kind: W, name: 'Klein–Roth', room: 'ball', guests: 400, served: 400, pp: 64, menu: 'Classic wedding dinner', due: '2026-11-15',
    pay: [['2026-06-09', 5000, 'Check'], ['2026-11-12', 20600, 'Check']], costs: [8960, 4860, 1540, 620] },
  { id: 'e02', date: '2026-11-23', kind: BM, name: 'Gross', room: 'ball', guests: 240, served: 238, pp: 52, menu: 'Bar mitzvah dinner', due: '2026-11-16',
    pay: [['2026-08-03', 2500, 'Card'], ['2026-11-15', 9980, 'Zelle']], costs: [4240, 2380, 720, 260] },
  { id: 'e03', date: '2026-11-24', kind: D, name: 'Boys’ school annual dinner', org: true, room: 'ball', guests: 350, served: 344, pp: 48, menu: 'Dinner, buffet stations', due: '2026-12-08',
    pay: [['2026-11-02', 8400, 'Check']], costs: [5710, 3420, 1180, 540],
    reminders: [['2026-12-09', 'Reminder sent to the school office'], ['2026-12-14', 'Second reminder sent']] },
  { id: 'e04', date: '2026-11-25', kind: W, name: 'Fischer–Hirsch', room: 'ball', guests: 460, served: 498, pp: 52, menu: 'Classic wedding dinner', due: '2026-11-18',
    pay: [['2026-07-14', 5000, 'Check'], ['2026-11-17', 18920, 'Check']], costs: [10890, 7160, 2210, 1480],
    why: ['Booked at $52 a plate. Your other weddings this season are $60 to $68.', '38 more plates went out than were booked, and they were never billed.', 'The night ran two hours over, so wait staff and kitchen went into overtime.'] },
  { id: 'e05', date: '2026-11-29', kind: W, name: 'Mandel–Berger', room: 'ball', guests: 380, served: 376, pp: 68, extras: [['Viennese table', 2400]], menu: 'Premium wedding dinner', due: '2026-11-22',
    pay: [['2026-05-20', 5000, 'Check'], ['2026-11-20', 23240, 'Check']], costs: [9720, 4640, 1460, 880] },
  { id: 'e06', date: '2026-11-30', kind: V, name: 'Lieber', room: 'terrace', guests: 130, served: 130, pp: 34, menu: 'Vort buffet', due: '2026-11-30',
    pay: [['2026-11-18', 1000, 'Zelle'], ['2026-11-30', 3420, 'Card']], costs: [1390, 640, 180, 60] },
  { id: 'e07', date: '2026-12-01', kind: W, name: 'Pollak–Winkler', room: 'ball', guests: 420, served: 418, pp: 62, menu: 'Classic wedding dinner', due: '2026-11-24',
    pay: [['2026-06-30', 5000, 'Check'], ['2026-11-23', 21040, 'Check']], costs: [9240, 4980, 1520, 700] },
  { id: 'e08', date: '2026-12-03', kind: W, name: 'Halpern–Sofer', room: 'ball', guests: 500, served: 500, pp: 60, menu: 'Classic wedding dinner', due: '2026-11-26',
    pay: [['2026-07-01', 5000, 'Check'], ['2026-11-25', 25000, 'Check']], costs: [10950, 5900, 1880, 860] },
  { id: 'e09', date: '2026-12-05', kind: K, name: 'Neuman', room: 'off', guests: 200, served: 200, pp: 21, menu: 'Shabbos kiddush, delivered Friday', due: '2026-12-03',
    pay: [['2026-11-24', 1000, 'Zelle'], ['2026-12-03', 3200, 'Zelle']], costs: [1510, 420, 0, 90] },
  { id: 'e10', date: '2026-12-06', kind: D, name: 'Chesed fund Chanukah event', org: true, room: 'ball', guests: 300, served: 291, pp: 44, menu: 'Chanukah dinner, buffet stations', due: '2026-12-20',
    pay: [['2026-11-16', 6600, 'Check']], costs: [4480, 2760, 940, 410] },
  { id: 'e11', date: '2026-12-07', kind: W, name: 'Krauss–Blau', room: 'ball', guests: 440, served: 440, pp: 64, menu: 'Classic wedding dinner', due: '2026-11-30',
    pay: [['2026-06-22', 5000, 'Check'], ['2026-11-30', 23160, 'Check']], costs: [9990, 5180, 1610, 720] },
  { id: 'e12', date: '2026-12-08', kind: BM, name: 'Engel', room: 'ball', guests: 220, served: 220, pp: 54, menu: 'Bar mitzvah dinner', due: '2026-12-01',
    pay: [['2026-09-08', 2500, 'Card'], ['2026-12-01', 9380, 'Check']], costs: [4090, 2240, 690, 230] },
  { id: 'e13', date: '2026-12-09', kind: W, name: 'Brenner–Hecht', room: 'ball', guests: 360, served: 355, pp: 66, menu: 'Premium wedding dinner', due: '2026-12-02',
    pay: [['2026-07-27', 5000, 'Check'], ['2026-12-01', 18760, 'Check']], costs: [8410, 4420, 1390, 640] },
  { id: 'e14', date: '2026-12-10', kind: SB, name: 'Weinberg', room: 'terrace', guests: 70, served: 70, pp: 46, menu: 'Sheva brachos dinner', due: '2026-12-10',
    pay: [['2026-12-02', 500, 'Zelle'], ['2026-12-10', 2720, 'Card']], costs: [1180, 520, 140, 40] },
  { id: 'e15', date: '2026-12-13', kind: W, name: 'Weiss–Brody', room: 'ball', guests: 440, served: 436, pp: 64, menu: 'Classic wedding dinner', due: '2026-12-06',
    pay: [['2026-06-15', 5000, 'Check'], ['2026-12-04', 23160, 'Check']], costs: [9870, 5240, 1640, 700] },
  { id: 'e16', date: '2026-12-13', kind: 'Bris', name: 'Singer', room: 'terrace', time: '9:00 AM', guests: 90, served: 90, pp: 28, menu: 'Bris breakfast', due: '2026-12-13',
    pay: [['2026-12-08', 500, 'Zelle'], ['2026-12-13', 2020, 'Card']], costs: [860, 380, 90, 30] },
  { id: 'e17', date: '2026-12-14', kind: BM, name: 'Stern', room: 'ball', guests: 260, served: 284, pp: 54, menu: 'Bar mitzvah dinner', due: '2026-12-07',
    pay: [['2026-09-21', 2500, 'Card'], ['2026-12-07', 11540, 'Check']], costs: [5190, 2620, 790, 250] },

  // ---- today and the rest of this week ----
  { id: 'e18', date: '2026-12-15', kind: W, name: 'Rosen–Adler', room: 'ball', time: 'Chuppah 6:30 PM', guests: 420, pp: 68, extras: [['Viennese table', 2520]], menu: 'Premium wedding dinner', due: '2026-12-08', contact: 'Mrs. Rosen',
    pay: [['2026-08-18', 5000, 'Check'], ['2026-11-17', 19780, 'Check']], costs: [10120, 0, 1580, 0],
    reminders: [['2026-12-06', 'Reminder sent on WhatsApp'], ['2026-12-10', 'Second reminder sent on WhatsApp']] },
  { id: 'e19', date: '2026-12-15', kind: SB, name: 'Kahn', room: 'terrace', time: '7:30 PM', guests: 60, pp: 46, menu: 'Sheva brachos dinner', due: '2026-12-15',
    pay: [['2026-12-07', 500, 'Zelle'], ['2026-12-14', 2260, 'Zelle']], costs: [940, 0, 0, 0] },
  { id: 'e20', date: '2026-12-16', kind: W, name: 'Feldman–Kaplan', room: 'ball', time: 'Chuppah 6:15 PM', guests: 380, pp: 64, menu: 'Classic wedding dinner', due: '2026-12-09',
    pay: [['2026-07-06', 5000, 'Check'], ['2026-12-08', 19320, 'Check']], costs: [8480, 0, 1410, 0] },
  { id: 'e21', date: '2026-12-17', kind: W, name: 'Levine–Goldberg', room: 'ball', time: 'Chuppah 6:30 PM', guests: 500, pp: 66, extras: [['Carving station', 2750]], menu: 'Premium wedding dinner', due: '2026-12-10', contact: 'Mrs. Goldberg',
    pay: [['2026-07-20', 5000, 'Check'], ['2026-11-19', 19000, 'Check']], costs: [9940, 0, 1860, 0],
    reminders: [['2026-12-08', 'Reminder sent on WhatsApp'], ['2026-12-13', 'Second reminder sent on WhatsApp']] },
  { id: 'e22', date: '2026-12-17', kind: V, name: 'Schreiber', room: 'terrace', time: '8:00 PM', guests: 120, pp: 34, menu: 'Vort buffet', due: '2026-12-17',
    pay: [['2026-12-09', 1000, 'Zelle']], costs: [0, 0, 0, 0] },
  { id: 'e23', date: '2026-12-19', kind: K, name: 'Baum', room: 'off', time: 'Delivered Friday', guests: 180, pp: 21, menu: 'Shabbos kiddush', due: '2026-12-17',
    pay: [['2026-12-08', 1000, 'Zelle']], costs: [0, 0, 0, 0] },
  { id: 'e24', date: '2026-12-19', kind: SB, name: 'Zucker', room: 'terrace', time: 'Shabbos meals', guests: 70, pp: 58, menu: 'Shabbos sheva brachos, two meals', due: '2026-12-17',
    pay: [['2026-12-03', 1000, 'Zelle'], ['2026-12-14', 3060, 'Check']], costs: [0, 0, 0, 0] },

  // ---- booked ahead ----
  { id: 'e25', date: '2026-12-21', kind: W, name: 'Ehrlich–Dunner', room: 'ball', time: 'Chuppah 6:30 PM', guests: 400, pp: 64, menu: 'Classic wedding dinner', due: '2026-12-14',
    pay: [['2026-08-10', 5000, 'Check'], ['2026-11-30', 10000, 'Check']], costs: [0, 0, 0, 0],
    reminders: [['2026-12-12', 'Reminder sent on WhatsApp']] },
  { id: 'e26', date: '2026-12-22', kind: D, name: 'Girls’ school dinner', org: true, room: 'ball', time: '7:00 PM', guests: 380, pp: 48, menu: 'Dinner, buffet stations', due: '2027-01-05',
    pay: [['2026-11-23', 9120, 'Check']], costs: [0, 0, 0, 0] },
  { id: 'e27', date: '2026-12-23', kind: W, name: 'Gelber–Tauber', room: 'ball', time: 'Chuppah 6:15 PM', guests: 460, pp: 62, menu: 'Classic wedding dinner', due: '2026-12-16',
    pay: [['2026-08-24', 5000, 'Check'], ['2026-12-01', 9000, 'Check']], costs: [0, 0, 0, 0] },
  { id: 'e28', date: '2026-12-24', kind: BM, name: 'Fried', room: 'ball', time: '6:30 PM', guests: 250, pp: 54, menu: 'Bar mitzvah dinner', due: '2026-12-17',
    pay: [['2026-10-05', 2500, 'Card'], ['2026-12-02', 4000, 'Zelle']], costs: [0, 0, 0, 0] },
  { id: 'e35', date: '2026-12-26', kind: K, name: 'Wolf', room: 'off', time: 'Delivered Friday', guests: 150, pp: 21, menu: 'Shabbos kiddush', due: '2026-12-24',
    pay: [['2026-12-10', 500, 'Zelle']], costs: [0, 0, 0, 0] },
  { id: 'e29', date: '2026-12-27', kind: W, name: 'Stein–Horowitz', room: 'ball', time: 'Chuppah 6:30 PM', guests: 420, pp: 68, menu: 'Premium wedding dinner', due: '2026-12-20',
    pay: [['2026-09-01', 5000, 'Check']], costs: [0, 0, 0, 0] },
  { id: 'e30', date: '2026-12-28', kind: W, name: 'Perl–Rubin', room: 'ball', time: 'Chuppah 6:15 PM', guests: 360, pp: 64, menu: 'Classic wedding dinner', due: '2026-12-21',
    pay: [['2026-09-14', 5000, 'Check']], costs: [0, 0, 0, 0] },
  { id: 'e31', date: '2026-12-29', kind: V, name: 'Glick', room: 'terrace', time: '8:00 PM', guests: 140, pp: 34, menu: 'Vort buffet', due: '2026-12-29',
    pay: [['2026-12-11', 1000, 'Zelle']], costs: [0, 0, 0, 0] },
  { id: 'e32', date: '2026-12-30', kind: W, name: 'Braun–Teitel', room: 'ball', time: 'Chuppah 6:30 PM', guests: 480, pp: 62, menu: 'Classic wedding dinner', due: '2026-12-23',
    pay: [['2026-09-29', 5000, 'Check']], costs: [0, 0, 0, 0] },
  { id: 'e33', date: '2026-12-31', kind: BM, name: 'Lerner', room: 'ball', time: '6:30 PM', guests: 230, pp: 54, menu: 'Bar mitzvah dinner', due: '2026-12-24',
    pay: [['2026-10-19', 3000, 'Card']], costs: [0, 0, 0, 0] },
  { id: 'e34', date: '2027-01-03', kind: W, name: 'Unger–Frankel', room: 'ball', time: 'Chuppah 6:30 PM', guests: 440, pp: 64, menu: 'Classic wedding dinner', due: '2026-12-27',
    pay: [['2026-10-12', 5000, 'Check']], costs: [0, 0, 0, 0] },
]

// Supplier bills as they sit in QuickBooks, each tied to the events it was for.
export const BILLS = [
  { id: 'b8', vendor: 'Halsted Meats', what: 'Meat and poultry', inv: '4419', amount: 5730.1, due: '2026-12-09', events: ['e11', 'e13'], via: 'Email' },
  { id: 'b5', vendor: 'Tri-County Wait Staff', what: 'Waiters, week of Dec 6', inv: 'W-1206', amount: 7960, due: '2026-12-15', events: ['e11', 'e12', 'e13', 'e14'], via: 'Email' },
  { id: 'b2', vendor: 'Halsted Meats', what: 'Meat and poultry', inv: '4452', amount: 6214.75, due: '2026-12-16', events: ['e15', 'e17'], via: 'Email' },
  { id: 'b3', vendor: 'Greenrow Produce', what: 'Produce', inv: '8830', amount: 1947.2, due: '2026-12-17', events: ['e15', 'e17', 'e18'], via: 'WhatsApp photo' },
  { id: 'b4', vendor: 'Bluewater Fish', what: 'Fish', inv: '2291', amount: 2480, due: '2026-12-18', events: ['e18', 'e20'], via: 'WhatsApp photo' },
  { id: 'b6', vendor: 'Crisp Linen Rental', what: 'Linens and chair covers', inv: '1177', amount: 3128.5, due: '2026-12-19', events: ['e15', 'e17', 'e18'], via: 'Email' },
  { id: 'b1', vendor: 'Halsted Meats', what: 'Meat and poultry', inv: '4471', amount: 3862.4, due: '2026-12-22', events: ['e21'], via: 'WhatsApp photo', fresh: true },
  { id: 'b10', vendor: 'Tri-County Wait Staff', what: 'Waiters, week of Dec 13', inv: 'W-1213', amount: 8240, due: '2026-12-22', events: ['e15', 'e17', 'e18', 'e20', 'e21'], via: 'Email' },
  { id: 'b7', vendor: 'Oven Door Bakery', what: 'Challah, rolls and desserts', inv: '606', amount: 1385, due: '2026-12-24', events: ['e18', 'e21'], via: 'WhatsApp photo' },
  { id: 'b9', vendor: 'Shoreline Paper & Supply', what: 'Paper goods', inv: '3310', amount: 842.6, due: '2026-12-28', events: [], via: 'Email' },
]

/* ---------- math, shared by every screen and the WhatsApp answers ---------- */

export const byId = (id) => EVENTS.find((e) => e.id === id)
export const extrasTotal = (e) => (e.extras || []).reduce((s, x) => s + x[1], 0)
export const total = (e) => e.guests * e.pp + extrasTotal(e)
export const paid = (e) => e.pay.reduce((s, p) => s + p[1], 0)
export const balance = (e) => total(e) - paid(e)
export const isDone = (e) => e.date < AS_OF
export const isToday = (e) => e.date === AS_OF
export const costTotal = (e) => e.costs.reduce((s, c) => s + c, 0)
export const kept = (e) => total(e) - costTotal(e)
export const keptPct = (e) => (kept(e) / total(e)) * 100
export const extraPlates = (e) => (e.served && e.served > e.guests ? e.served - e.guests : 0)
export const unbilled = (e) => extraPlates(e) * e.pp
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)
export const daysLate = (e) => (balance(e) > 0 && e.due < AS_OF ? daysBetween(e.due, AS_OF) : 0)
export const inWeek = (iso) => iso >= WEEK_START && iso <= WEEK_END
export const title = (e) => (e.org ? e.name : `${e.name} ${e.kind.toLowerCase()}`)
export const sum = (rows, fn) => rows.reduce((s, r) => s + fn(r), 0)
