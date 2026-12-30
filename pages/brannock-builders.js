import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import SampleHead from '../components/SampleHead'
import { isDemoEmbedQuery } from '../lib/demoEmbed'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_UI as ui } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'
import CSS from '../lib/workdayCss'

/* ─── Brannock Builders, general contractor sample ────────────────────────────
   Invented business. UI only; the QuickBooks tab shows what would be in the books.

   It used to be one of the shared samples in public/try.html: bars of work done
   against work billed, and nothing anybody could do in it. Now the office, the
   super and the customer can each work in it: a request becomes a bid, the bid a
   job, subs get lined up and booked, the super reports what happened on site, and
   the draw, the subs' bills and the cash all follow from that.

   Rules:
   1. One list of jobs, one of bills, one of site visits. Every screen reads those.
   2. A job is a list of lines (Framing, Electric). Each has a price to the customer,
      a cost, and how far along it is. The next draw is work done minus work billed.
   3. Extra work becomes a line only once the customer says yes.
   4. A sub's bill can't be marked paid until their signed lien waiver is in.
   5. The super sees no dollar amounts. The customer sees their price, never the cost.
   6. Pinned to Wednesday, December 30, 2026, like the other samples.
   ────────────────────────────────────────────────────────────────────── */

const BIZ = 'Brannock Builders'
const INK = '#F3F6FB', CARD = '#0E2138', BORDER = '#1D3350', MUTED = '#A6B5CA', RED = '#F0A08C'
const RATE = 48 // what an hour of our own crew costs

const fmt = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US')
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0)
const num = (v) => +(parseFloat(String(v).replace(/[$,]/g, '')) || 0).toFixed(2)
const names = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1])

const TODAY = '2026-12-30', HORIZON = '2027-01-26'
const CLOSED = { '2027-01-01': "New Year's Day" }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dshort = (d) => (d ? `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8)}` : '')
const at = (d) => new Date(d + 'T12:00:00Z')
const plus = (d, n) => { const x = at(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const weekday = (d) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][at(d).getUTCDay()]
const dayName = (d) => (d === TODAY ? 'Today' : d === plus(TODAY, 1) ? 'Tomorrow' : `${weekday(d)}, ${dshort(d)}`)
const WEEKS = ['2026-12-28', '2027-01-04', '2027-01-11'].map((m) => [0, 1, 2, 3, 4].map((n) => plus(m, n)))
const OPEN_DAYS = WEEKS.flat().filter((d) => d >= TODAY && !CLOSED[d])
const TIMES = ['7:30 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '1:00 PM', '2:00 PM', '3:00 PM']

const CREW = ['Luis M.', 'Kevin D.', 'Andre W.']
const SUBS = ['Ramos Plumbing', 'Kessel Electric', 'Dunleavy Drywall', 'Two Rivers Tile', 'Corley Heating and Air', 'Pell Roofing']
const SUPPLIERS = ['Ashby Lumber', 'Marlow Cabinets', 'Tri-Town Dumpsters']

/* ─── Where the sample starts ─────────────────────────────────────────── */

const L = (id, name, price, cost, done, sub, agreed) => ({ id, name, price, cost, done, sub, agreed })
const weeks = (line, first, n, who = CREW, hours = 40) => Array.from({ length: n }, (_, i) => ({ id: `${line}${first}${i}`, date: plus(first, i * 7), who, hours, line, week: hours > 10 }))
const inv = (id, date, memo, gross, amount = gross) => ({ id, date, memo, gross, amount })
const pay = (id, date, amount, method) => ({ id, date, amount, method })

const SEED_JOBS = [
  {
    id: 'ok', name: 'Okafor addition', customer: 'Daniel Okafor', address: '27 Linden Ct', status: 'Working on it', hold: 0,
    lines: [
      L('a', 'Foundation', 48000, 36000, 100), L('b', 'Framing', 86000, 65000, 100), L('c', 'Roof and siding', 52000, 39500, 100, 'Pell Roofing', 39500),
      L('d', 'Windows and doors', 38000, 29000, 100), L('e', 'Plumbing', 34000, 26000, 50, 'Ramos Plumbing', 26000), L('f', 'Electric', 31000, 23500, 40, 'Kessel Electric', 23500),
      L('g', 'Drywall', 26000, 19500, 0, 'Dunleavy Drywall', 19500), L('h', 'Trim and doors', 45000, 34000, 0), L('i', 'Floors and paint', 32000, 24000, 0),
      L('j', 'Permits and supervision', 28000, 19000, 60), { ...L('k', 'Move the laundry upstairs', 9400, 6900, 100, 'Ramos Plumbing', 6900), extra: true },
    ],
    changes: [{ id: 'c1', desc: 'Bigger window in the back bedroom', price: 3850, cost: 2700, state: 'sent', date: '2026-12-22' }],
    invoices: [inv('i1', '2026-10-05', 'Deposit', 42000), inv('i2', '2026-11-06', 'Draw 1', 78000), inv('i3', '2026-12-04', 'Draw 2', 90000)],
    payments: [pay('p1', '2026-10-08', 42000, 'Check'), pay('p2', '2026-11-12', 78000, 'Bank transfer'), pay('p3', '2026-12-10', 90000, 'Bank transfer')],
    hours: [...weeks('b', '2026-10-26', 4), ...weeks('j', '2026-11-23', 3, ['Luis M.'])], notes: [],
  },
  {
    id: 'ha', name: 'Harmon kitchen', customer: 'Beth Harmon', address: '8 Orchard Rd', status: 'Working on it', hold: 0,
    lines: [
      L('a', 'Demo', 4200, 3100, 100), L('b', 'Plumbing', 9800, 7300, 100, 'Ramos Plumbing', 7300), L('c', 'Electric', 8600, 6400, 100, 'Kessel Electric', 6400),
      L('d', 'Drywall and paint', 9400, 7000, 100, 'Dunleavy Drywall', 7000), L('e', 'Cabinets', 26000, 20700, 0), L('f', 'Counters', 11400, 8300, 0),
      L('g', 'Tile and floor', 9000, 6500, 0, 'Two Rivers Tile', 6900),
    ],
    changes: [], invoices: [inv('i4', '2026-11-20', 'Deposit', 23500), inv('i5', '2026-12-21', 'Draw 1', 8500)],
    payments: [pay('p4', '2026-11-23', 23500, 'Check')],
    hours: weeks('a', '2026-11-30', 3, ['Kevin D.', 'Andre W.'], 8).map((h, i) => ({ ...h, date: plus('2026-11-30', i) })), notes: [],
  },
  {
    id: 'ma', name: 'Marsh Street office', customer: 'Marsh Street Properties', address: '410 Marsh St, suite 4', status: 'Working on it', hold: 0.1,
    lines: [
      L('a', 'Demo', 14000, 10200, 100), L('b', 'Framing and drywall', 58000, 42000, 70, 'Dunleavy Drywall', 41000), L('c', 'Electric', 46000, 34500, 60, 'Kessel Electric', 34500),
      L('d', 'Plumbing', 24000, 17800, 50, 'Ramos Plumbing', 17800), L('e', 'Heating and air', 38000, 28500, 60, 'Corley Heating and Air', 28500),
      L('f', 'Ceiling and lights', 18000, 13000, 0), L('g', 'Floors and paint', 14000, 10000, 0),
    ],
    changes: [{ id: 'c2', desc: 'Two more outlets in the front office', state: 'price', date: '2026-12-29' }],
    invoices: [inv('i6', '2026-11-24', 'Draw 1', 48000, 43200), inv('i7', '2026-12-18', 'Draw 2', 40000, 36000)],
    payments: [pay('p5', '2026-12-08', 43200, 'Bank transfer')], hours: weeks('a', '2026-11-09', 1), notes: [],
  },
  {
    id: 'pa', name: 'Park deck', customer: 'Steve Park', address: '63 Hollis Ave', status: 'Booked', hold: 0,
    lines: [L('a', 'Footings', 5600, 4200, 0), L('b', 'Framing and decking', 14000, 10400, 0), L('c', 'Rails and stairs', 5000, 3700, 0)],
    changes: [], invoices: [inv('i8', '2026-12-15', 'Deposit', 7400)], payments: [pay('p6', '2026-12-17', 7400, 'Check')], hours: [], notes: [],
  },
  {
    id: 'ga', name: 'Gallo basement', customer: 'Teresa Gallo', address: '19 Fern St', status: 'Bid sent', sent: '2026-12-21', hold: 0,
    lines: [L('a', 'Framing', 14000, 10500, 0), L('b', 'Electric', 10500, 7900, 0), L('c', 'Drywall and paint', 17300, 13000, 0), L('d', 'Bathroom', 15000, 11300, 0), L('e', 'Floor', 8000, 6000, 0)],
    changes: [], invoices: [], payments: [], hours: [], notes: [],
  },
  {
    id: 'ri', name: 'Rinaldi bathroom', customer: 'Joan Rinaldi', address: '5 Mercer Pl', status: 'Done', hold: 0,
    lines: [L('a', 'Demo', 2500, 1800, 100), L('b', 'Plumbing', 9000, 6800, 100, 'Ramos Plumbing', 6800), L('c', 'Tile', 11000, 8000, 100, 'Two Rivers Tile', 8000), L('d', 'Vanity, glass and paint', 9000, 6700, 100)],
    changes: [], invoices: [inv('i9', '2026-11-02', 'Deposit', 9450), inv('i10', '2026-11-25', 'Draw 1', 15750), inv('i11', '2026-12-16', 'Final bill', 6300)],
    payments: [pay('p7', '2026-11-04', 9450, 'Check'), pay('p8', '2026-12-01', 15750, 'Check')], hours: [], notes: [],
  },
]

const B = (id, jobId, line, who, amount, date, due, more) => ({ id, jobId, line, who, amount, date, due, ok: true, waiver: true, paid: due, ...more })
const SEED_BILLS = [
  B('b1', 'ok', 'a', 'Garrity Concrete', 36400, '2026-10-20', '2026-11-04'), B('b2', 'ok', 'b', 'Ashby Lumber', 38900, '2026-10-26', '2026-11-25'),
  B('b3', 'ok', 'c', 'Pell Roofing', 39500, '2026-11-30', '2026-12-15'), B('b4', 'ok', 'd', 'Ashby Lumber', 30350, '2026-11-18', '2026-12-18'),
  B('b5', 'ok', 'j', 'Town permit office', 4100, '2026-10-06', '2026-10-06'), B('b6', 'ok', 'k', 'Ramos Plumbing', 6900, '2026-12-08', '2026-12-22'),
  B('b7', 'ha', 'a', 'Tri-Town Dumpsters', 640, '2026-12-02', '2026-12-16'), B('b8', 'ha', 'b', 'Ramos Plumbing', 7300, '2026-12-09', '2026-12-23'),
  B('b9', 'ha', 'd', 'Dunleavy Drywall', 7000, '2026-12-15', '2026-12-29'), B('b10', 'ha', 'e', 'Marlow Cabinets', 9600, '2026-11-24', '2026-11-24'),
  B('b11', 'ma', 'a', 'Tri-Town Dumpsters', 3800, '2026-11-16', '2026-11-30'), B('b12', 'ma', 'b', 'Dunleavy Drywall', 20500, '2026-12-09', '2026-12-23'),
  B('b13', 'ma', 'c', 'Kessel Electric', 8000, '2026-12-01', '2026-12-15'), B('b14', 'ma', 'd', 'Ramos Plumbing', 8900, '2026-12-10', '2026-12-24'),
  B('b15', 'ri', 'a', 'Tri-Town Dumpsters', 1750, '2026-11-09', '2026-11-23'), B('b16', 'ri', 'b', 'Ramos Plumbing', 6800, '2026-11-20', '2026-12-04'),
  B('b17', 'ri', 'c', 'Two Rivers Tile', 8000, '2026-12-04', '2026-12-18'), B('b18', 'ri', 'd', 'Ashby Lumber', 6250, '2026-12-07', '2026-12-21'),
  B('b20', 'ha', 'e', 'Marlow Cabinets', 9600, '2026-12-29', '2027-01-05', { paid: null }),
  B('b21', 'ha', 'c', 'Kessel Electric', 6400, '2026-12-22', '2027-01-07', { paid: null, waiver: false }),
  B('b22', 'ma', 'e', 'Corley Heating and Air', 17100, '2026-12-28', '2027-01-12', { paid: null }),
  B('b23', 'ok', 'e', 'Ramos Plumbing', 15600, '2026-12-29', '2027-01-08', { paid: null, waiver: false, ok: false }),
  B('b24', 'ma', 'c', 'Kessel Electric', 12700, '2026-12-29', '2027-01-15', { paid: null, waiver: false, ok: false }),
]
const FIXED = [
  ...['2026-12-31', '2027-01-08', '2027-01-15', '2027-01-22'].map((due) => ({ id: 'pr' + due, who: 'Payroll', amount: 7900, due })),
  { id: 'rent', who: 'Office rent', amount: 2900, due: '2027-01-04' }, { id: 'truck', who: 'Truck payments', amount: 1980, due: '2027-01-06' },
  { id: 'ins', who: 'Liability insurance', amount: 3450, due: '2027-01-15' }, { id: 'card', who: 'Credit card', amount: 3240, due: '2027-01-18' },
]
const BANK = 41600

const V = (id, jobId, date, who, line, more) => ({ id, jobId, date, who, line, ...more })
const SEED_VISITS = [
  V('v1', 'ok', '2026-12-28', ['Kessel Electric'], 'f', { state: 'here' }), V('v2', 'ma', '2026-12-28', ['Dunleavy Drywall'], 'b', { state: 'here' }), V('v3', 'ma', '2026-12-29', ['Dunleavy Drywall'], 'b', { state: 'here' }),
  V('v5', 'ok', TODAY, ['Ramos Plumbing'], 'e', { time: '8:00 AM' }),
  V('v6', 'ha', TODAY, ['Luis M.', 'Kevin D.'], 'e'),
  V('v7', 'ma', TODAY, [], 'c', { time: '11:00 AM', inspection: true }), V('v8', 'ma', TODAY, ['Andre W.'], 'f'),
  V('v9', 'ha', '2026-12-31', ['Luis M.', 'Kevin D.'], 'e'), V('v10', 'ok', '2026-12-31', ['Kessel Electric'], 'f', { time: '8:00 AM' }),
  V('v11', 'ok', '2027-01-04', ['Kessel Electric'], 'f', { time: '8:00 AM' }), V('v12', 'ma', '2027-01-04', ['Dunleavy Drywall'], 'b', { time: '7:30 AM' }), V('v13', 'ma', '2027-01-05', ['Dunleavy Drywall'], 'b', { time: '7:30 AM' }),
  V('v14', 'ok', '2027-01-07', [], 'e', { time: '10:00 AM', inspection: true }), V('v15', 'ok', '2027-01-11', ['Dunleavy Drywall'], 'g', { time: '7:30 AM' }), V('v16', 'ok', '2027-01-12', ['Dunleavy Drywall'], 'g', { time: '7:30 AM' }),
  V('v17', 'ha', '2027-01-13', ['Two Rivers Tile'], 'g', { time: '8:00 AM' }),
]
const SEED_LEADS = [
  { id: 'l1', customer: 'Nora Whitfield', job: 'Whitfield kitchen', want: 'New kitchen, and she wants the wall to the den gone', when: 'Called at 7:50 this morning', address: '14 Alder Way', like: 'ha' },
  { id: 'l2', customer: 'Paul Iverson', job: 'Iverson garage', want: 'Turn the garage into an office with a half bath', when: 'Website, last night', address: '231 Bay Rd', like: 'ga' },
]

/* ─── The arithmetic ──────────────────────────────────────────────────── */

const lineOf = (j, id) => j.lines.find((l) => l.id === id) || {}
const lineSpent = (j, l, bills) => sum(bills.filter((b) => b.jobId === j.id && b.line === l.id), (b) => b.amount) + sum(j.hours.filter((h) => h.line === l.id), (h) => h.who.length * h.hours * RATE)
const lineCost = (j, l, bills) => Math.max(l.cost, l.agreed || 0, lineSpent(j, l, bills))
// Once a job is finished: what was spent, plus what a sub agreed on and has not billed yet.
const lineEnd = (j, l, bills) => Math.max(lineSpent(j, l, bills) || l.cost, l.agreed || 0)
function money(j) {
  const price = sum(j.lines, (l) => l.price), done = sum(j.lines, (l) => (l.price * l.done) / 100)
  const gross = sum(j.invoices, (i) => i.gross), sent = sum(j.invoices, (i) => i.amount), paid = sum(j.payments, (p) => p.amount)
  return { price, done, gross, held: gross - sent, paid, open: sent - paid, left: price - gross, pct: price ? Math.round((done / price) * 100) : 0 }
}
// The next draw: work done minus work billed. Where the customer holds 10% back, it comes with the last bill.
function draw(j, done = money(j).done) {
  const m = money(j), gross = Math.max(0, +(done - m.gross).toFixed(2)), last = j.status === 'Done'
  const amount = last ? gross + m.held : +(gross * (1 - j.hold)).toFixed(2)
  return { gross, amount, back: last ? -m.held : gross - amount }
}
const live = (j) => ['Working on it', 'Done'].includes(j.status)
// What a sub has earned on a line and not sent a bill for.
const subsToCome = (jobs, bills) => sum(jobs.filter(live), (j) => sum(j.lines.filter((l) => l.sub), (l) => Math.max(0, (l.agreed * l.done) / 100 - sum(bills.filter((b) => b.jobId === j.id && b.line === l.id && b.who === l.sub), (b) => b.amount))))
const visitTitle = (v, j) => (v.inspection ? `${lineOf(j, v.line).name} inspection` : lineOf(j, v.line).name)

/* ─── Small parts ─────────────────────────────────────────────────────── */

const input = { width: '100%', fontFamily: ui, fontSize: 17, padding: '14px', borderRadius: 5, border: `1px solid ${BORDER}`, background: CARD, color: INK, outline: 'none' }
const Go = ({ children, onClick, disabled, quiet }) => (
  <button disabled={disabled} onClick={onClick} style={{ width: '100%', minHeight: 54, borderRadius: 5, fontWeight: 600, fontSize: 16.5, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.35 : 1, border: `1px solid ${quiet ? '#34537C' : INK}`, background: quiet ? 'transparent' : INK, color: quiet ? INK : '#07142A', marginTop: quiet ? 10 : 0 }}>{children}</button>
)
const F = ({ t, children, note }) => <label style={{ display: 'block', marginBottom: 18 }}><span style={{ display: 'block', fontWeight: 600, fontSize: 17, marginBottom: 8 }}>{t}</span>{children}{note && <small style={{ display: 'block', color: MUTED, fontSize: 15, marginTop: 7 }}>{note}</small>}</label>
const Pick = ({ value, onChange, list, first }) => <select style={input} value={value} onChange={(e) => onChange(e.target.value)}>{first && <option value="">{first}</option>}{list.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>
const Money$ = ({ value, onChange, big }) => <input style={{ ...input, ...(big ? { fontSize: 26, fontWeight: 600 } : {}) }} inputMode="decimal" placeholder="$0" value={value} onChange={(e) => onChange(e.target.value)} />
const KV = ({ k, v, sum: s, children }) => <div className={`kf-kv${s ? ' sum' : ''}`}><span>{k}{children}</span><b>{v}</b></div>
const Act = ({ t, s, b, go, w, name }) => <div className="kf-r act"><span>{name ? <button className="kf-l" onClick={name}>{t}</button> : <b>{t}</b>}{s && <small>{s}</small>}</span>{b && <button className={`kf-b${w ? ' w' : ''}`} onClick={go}>{b}</button>}</div>
// "Somebody else" lets a new name in, so a picker is never a dead end.
function Who({ t, list, value, onChange }) {
  const [typed, setTyped] = useState(false)
  return <F t={t}>{typed ? <input style={input} autoFocus placeholder="Name" value={value} onChange={(e) => onChange(e.target.value)} />
    : <select style={input} value={value} onChange={(e) => { if (e.target.value === '+') { setTyped(true); onChange('') } else onChange(e.target.value) }}><option value="">Pick one</option>{list.map((o) => <option key={o}>{o}</option>)}<option value="+">Somebody else</option></select>}</F>
}
const Step = ({ value, onChange, label }) => (
  <span className="gc-step"><button aria-label={`${label}, less done`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 10))}>−</button><b>{value}%</b><button aria-label={`${label}, more done`} disabled={value >= 100} onClick={() => onChange(Math.min(100, value + 10))}>+</button></span>
)

const MORE = `
.gc-step{display:inline-flex;align-items:center;gap:4px}
.gc-step b{min-width:52px;text-align:center;font-variant-numeric:tabular-nums}
.gc-step button{width:44px;height:44px;border:1px solid #34537C!important;border-radius:5px;background:${CARD}!important;color:${INK};font-size:20px!important;text-align:center!important;cursor:pointer}
.gc-step button:disabled{opacity:.35;cursor:default}
.gc-line{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;padding:9px 0;border-bottom:1px solid ${BORDER}}
.gc-line small{display:block;color:${MUTED};font-size:15px}
.gc-site{margin-bottom:22px}
.gc-site>button{font-weight:600}
.gc-site>small{color:${MUTED};font-size:15px;margin-left:10px}
.gc-site .kf-r{padding:10px 0}
.gc-cost{display:grid;grid-template-columns:minmax(0,1fr) 118px 44px;gap:8px;align-items:center;margin-bottom:8px}
.gc-cost input{padding:11px 12px!important;font-size:16px!important}
.gc-cost button{height:44px;border:0;background:none;color:${MUTED};font-size:20px;cursor:pointer}
.gc-bar{height:6px;border-radius:3px;background:${BORDER};overflow:hidden;margin:12px 0 6px}.gc-bar i{display:block;height:100%;background:#8DB8FF}
.gc-tabs{display:flex;flex-wrap:wrap;gap:4px 20px;margin-bottom:18px}
.gc-tabs button{min-height:42px;color:${MUTED}!important;border-bottom:2px solid transparent!important}.gc-tabs button.on{color:${INK}!important;border-color:#8DB8FF!important}
.kf-due.q{grid-template-columns:62px minmax(0,1fr) auto;padding:10px 0;border-bottom:1px solid ${BORDER}}
.kf-due.q small{display:block}
.kf-day>button.ins{background:none;border:1px solid #34537C}
.kf-day>button em{display:block;font-style:normal;color:${RED}}
@media(min-width:861px){.kf-side{width:232px}}
.kf-side .kf-role button{margin-right:14px}.kf-side .kf-role button:last-child{margin-right:0}
.kf .kf-r[data-lead]{outline-offset:7px;border-radius:3px}
@media(max-width:860px){.gc-site>small{display:block;margin:0}.gc-two .kf-b{flex:1}.kf-due.p{grid-template-columns:62px minmax(0,1fr) auto}.kf-due.p .kf-b{grid-column:2/-1;justify-self:start;margin:6px 0}}
`

const TABS = [['today', 'Today'], ['schedule', 'Schedule'], ['jobs', 'Jobs'], ['money', 'Money'], ['qb', 'QuickBooks']]
const ROLES = [['owner', 'Owner'], ['super', 'Super'], ['customer', 'Customer']]
const TITLE = { bid: 'New bid', draw: 'Next draw', bill: 'Send a bill', pay: 'Record a payment', payer: 'Who paid?', extra: 'Extra work', visit: 'Schedule', sub: 'Line up a sub', cost: 'Enter a bill', check: 'Bill from a sub', hours: 'Log hours', done: 'How far along', note: 'Note for the office', walk: 'Walk the job', pick: 'Which job?' }

/* ─── Page ────────────────────────────────────────────────────────────── */

export default function BrannockBuilders() {
  const router = useRouter()
  const embedded = isDemoEmbedQuery(router.query)
  const [jobs, setJobs] = useState(SEED_JOBS)
  const [bills, setBills] = useState(SEED_BILLS)
  const [visits, setVisits] = useState(SEED_VISITS)
  const [leads, setLeads] = useState(SEED_LEADS)
  const [bank, setBank] = useState(BANK)
  const [toDeposit, setToDeposit] = useState(0)
  const [fixedPaid, setFixedPaid] = useState({})
  const [role, setRole] = useState('owner')
  const [tab, setTab] = useState('today')
  const [jobId, setJobId] = useState(null)
  const [form, setForm] = useState(null) // the panel on the side: { k, jobId, ... }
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
  const say = (t) => { setForm(null); setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(null), 2800) }
  const goTab = (t) => { setTab(t); setJobId(null); setMenu(false); setForm(null); window.scrollTo(0, 0) }
  const openJob = (id) => { setTab('jobs'); setJobId(id); window.scrollTo(0, 0) }
  const signIn = (r) => { setRole(r); goTab('today') }
  const by = (id) => jobs.find((j) => j.id === id)
  const edit = (id, f) => setJobs((all) => all.map((j) => (j.id === id ? { ...j, ...f(j) } : j)))
  const editVisit = (id, more) => setVisits((all) => all.map((v) => (v.id === id ? { ...v, ...more } : v)))

  /* ── cash: one list of what goes out, whichever screen shows it ── */
  const out = [...FIXED.filter((b) => !fixedPaid[b.id]), ...bills.filter((b) => !b.paid)].filter((b) => b.due <= HORIZON).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
  const cash = {
    bank, toDeposit, out, coming: sum(jobs, (j) => money(j).open), ready: sum(jobs.filter(live), (j) => draw(j).amount),
    outTotal: sum(out, (b) => b.amount), subs: subsToCome(jobs, bills),
  }
  cash.left = bank + toDeposit + cash.coming + cash.ready - cash.outTotal - cash.subs

  const act = {
    deposit: () => { setBank((b) => b + toDeposit); setToDeposit(0); say(`${fmt(toDeposit)} is in the bank.`) },
    payBill: (b) => {
      setBank((x) => x - b.amount)
      if (b.jobId) setBills((all) => all.map((x) => (x.id === b.id ? { ...x, paid: TODAY } : x)))
      else setFixedPaid((x) => ({ ...x, [b.id]: TODAY }))
      say(`${b.who}, ${fmt(b.amount)}, is paid.`)
    },
    waiver: (b) => { setBills((all) => all.map((x) => (x.id === b.id ? { ...x, waiver: true } : x))); say(`${b.who}'s signed waiver is in.`) },
    okBill: (b, amount) => { setBills((all) => all.map((x) => (x.id === b.id ? { ...x, ok: true, amount } : x))); say(`${b.who}, ${fmt(amount)}, goes out ${dshort(b.due)}.`) },
    addBill: (b) => { const j = by(b.jobId), sub = lineOf(j, b.line).sub === b.who; setBills((all) => [...all, { ...b, id: uid('b'), date: TODAY, ok: true, waiver: !sub, paid: null }]); say(`${fmt(b.amount)} is on ${j.name}.`) },
    sayYes: (j) => { edit(j.id, () => ({ status: 'Booked' })); say(`${j.name} is booked.`); setForm({ k: 'visit', jobId: j.id }) },
    send: (j, { gross, amount, memo, lines }) => {
      edit(j.id, (x) => ({ lines: lines || x.lines, invoices: [...x.invoices, { id: uid('i'), date: TODAY, memo, gross, amount }] }))
      say(`The bill for ${fmt(amount)} went to ${j.customer}.`)
    },
    paid: (j, amount, method) => {
      edit(j.id, (x) => ({ payments: [...x.payments, { id: uid('p'), date: TODAY, amount, method }] }))
      if (method === 'Check') setToDeposit((x) => x + amount); else setBank((x) => x + amount)
      say(`${fmt(amount)} from ${j.customer} is saved.`)
    },
    extra: (j, c) => {
      const row = { date: TODAY, ...c, id: c.id || uid('c') }
      if (c.state === 'yes') act.agree(j, row)
      else { edit(j.id, (x) => ({ changes: [...x.changes.filter((y) => y.id !== row.id), row] })); say(c.state === 'price' ? 'The office has it.' : `Sent to ${j.customer} to sign.`) }
    },
    agree: (j, c, by) => {
      edit(j.id, (x) => ({ changes: x.changes.filter((y) => y.id !== c.id), lines: [...x.lines, { id: uid('x'), name: c.desc, price: c.price, cost: c.cost, done: 0, extra: true, signed: TODAY }] }))
      say(by ? 'Signed. Brannock has it.' : `${fmt(c.price)} is added to ${j.name}.`)
    },
    sub: (j, line, who, agreed) => { edit(j.id, (x) => ({ lines: x.lines.map((l) => (l.id === line ? { ...l, sub: who, agreed } : l)) })); say(`${who} is on ${lineOf(j, line).name.toLowerCase()} for ${fmt(agreed)}.`) },
    visits: ({ editing, jobId: id, leadId, days, who, line, time, inspection }) => {
      setVisits((all) => [...all.filter((v) => v.id !== editing && !(leadId && v.leadId === leadId)), ...days.map((date) => ({ id: uid('v'), jobId: id, leadId, date, who, line, time, inspection }))])
      say(`On the schedule for ${names(days.map((d) => (d === TODAY ? 'today' : `${weekday(d).slice(0, 3)} ${dshort(d)}`)))}.`)
    },
    drop: (id) => { setVisits((all) => all.filter((v) => v.id !== id)); say('Taken off the schedule.') },
    start: (id) => edit(id, (x) => ({ status: x.status === 'Booked' ? 'Working on it' : x.status })),
    here: (v) => { editVisit(v.id, { state: 'here' }); act.start(v.jobId); say(`${names(v.who)}, on site.`) },
    noShow: (v) => { editVisit(v.id, { state: 'no' }); say('The office knows.') },
    inspect: (v, pass) => { editVisit(v.id, { state: pass ? 'pass' : 'fail' }); say(pass ? 'Passed. The office has it.' : 'The office knows.') },
    hours: (v, hours, who) => { edit(v.jobId, (x) => ({ hours: [...x.hours, { id: uid('h'), date: TODAY, who, hours, line: v.line }], status: x.status === 'Booked' ? 'Working on it' : x.status })); editVisit(v.id, { state: 'here', logged: who.length * hours }); say(`${who.length * hours} hours saved on ${by(v.jobId).name}.`) },
    done: (j, lines) => { edit(j.id, (x) => ({ lines, status: x.status === 'Booked' && lines.some((l) => l.done) ? 'Working on it' : x.status })); say(`${j.name} is up to date.`) },
    note: (j, text) => { edit(j.id, (x) => ({ notes: [{ id: uid('n'), date: TODAY, text, fresh: true }, ...x.notes] })); say('The office has it.') },
    read: (j, id) => edit(j.id, (x) => ({ notes: x.notes.map((y) => (y.id === id ? { ...y, fresh: false } : y)) })),
    finish: (j) => { edit(j.id, (x) => ({ status: 'Done', lines: x.lines.map((l) => ({ ...l, done: 100 })) })); setVisits((all) => all.filter((v) => v.jobId !== j.id || v.date <= TODAY)); say(`${j.name} is finished.`) },
    bid: (b, lead) => {
      const id = uid('job')
      setJobs((all) => [{ id, ...b, status: 'Bid sent', sent: TODAY, changes: [], invoices: [], payments: [], hours: [], notes: [] }, ...all])
      if (lead) { setLeads((all) => all.filter((l) => l.id !== lead.id)); setVisits((all) => all.filter((v) => v.leadId !== lead.id)) }
      say(`The bid for ${fmt(sum(b.lines, (l) => l.price))} is saved.`); openJob(id)
    },
  }

  const job = form && by(form.jobId), page = by(jobId)
  const title = form && (form.k === 'draw' && job.status === 'Done' ? 'Final bill' : TITLE[form.k])
  const all = { jobs, bills, visits, leads, cash, ask, act, by, openJob, role }

  return (
    <>
      <SampleHead title="Brannock Builders | General contractor sample" description="Sample for a general contractor: bids, subs, site days, draws and the cash in one place, tied to QuickBooks. Made-up business." path="/brannock-builders" />
      <Head><meta name="viewport" content="width=device-width, initial-scale=1" /><DemoFontLinks /></Head>
      <style dangerouslySetInnerHTML={{ __html: CSS + MORE }} />
      <DemoLobby />
      <div className={`kf ${DEMO_PORTAL_ROOT_CLASS}${menu ? ' mo' : ''}`}>
        <header className="kf-top">
          <b>{BIZ}{role !== 'owner' && <small>{role === 'super' ? 'Super' : 'Customer'}</small>}</b>
          <button className="kf-b" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        </header>
        <aside className="kf-side">
          <b className="kf-biz">{BIZ}</b>
          <nav className="kf-nav">
            {(role === 'owner' ? TABS : role === 'super' ? [['today', 'My day'], ['schedule', 'Schedule']] : [['today', 'My job']]).map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => goTab(k)}>{t}</button>)}
          </nav>
          <div className="kf-role"><span>Signed in as</span>{ROLES.map(([k, t]) => <button key={k} aria-pressed={role === k} onClick={() => signIn(k)}>{t}</button>)}</div>
        </aside>
        <main className="kf-main">
          {role === 'customer' && <Customer {...all} job={by('ok')} />}
          {role === 'super' && (tab === 'schedule' ? <Schedule {...all} /> : <SuperDay {...all} />)}
          {role === 'owner' && tab === 'today' && <Today {...all} />}
          {role === 'owner' && tab === 'schedule' && <Schedule {...all} />}
          {role === 'owner' && tab === 'jobs' && (page ? <JobPage {...all} job={page} back={() => { setJobId(null); window.scrollTo(0, 0) }} /> : <Jobs {...all} />)}
          {role === 'owner' && tab === 'money' && <Money {...all} />}
          {role === 'owner' && tab === 'qb' && <Books jobs={jobs} bills={bills} fixedPaid={fixedPaid} />}
        </main>
      </div>

      {form && (
        <div className="kf-veil" onClick={(e) => { if (e.target === e.currentTarget) setForm(null) }}>
          <section className="kf-panel" role="dialog" aria-modal="true" aria-label={title} key={form.k + (form.jobId || '')}>
            <header><h2>{title}</h2><button onClick={() => setForm(null)}>Close</button></header>
            {job && <p className="kf-for">{job.name}</p>}
            <Form {...all} form={form} job={job} />
          </section>
        </div>
      )}
      {toast && <div className="kf-toast" role="status">{toast}</div>}
    </>
  )
}

function Form(p) {
  const { form, job, jobs, ask } = p
  if (form.k === 'bid') return <Bid {...p} />
  if (form.k === 'draw') return <Draw {...p} />
  if (form.k === 'bill') return <SetBill {...p} />
  if (form.k === 'pay') return <Pay {...p} />
  if (form.k === 'payer') return <div className="kf-who">{jobs.filter((j) => money(j).open > 0).map((j) => <button key={j.id} onClick={() => ask('pay', { jobId: j.id })}>{j.customer}<small>{fmt(money(j).open)}</small></button>)}</div>
  if (form.k === 'pick') return <div className="kf-who">{jobs.filter((j) => j.status !== 'Bid sent').map((j) => <button key={j.id} onClick={() => ask(form.then, { jobId: j.id })}>{j.name}</button>)}</div>
  if (form.k === 'extra') return <Extra {...p} />
  if (form.k === 'visit' || form.k === 'walk') return <Visit {...p} />
  if (form.k === 'sub') return <LineUp {...p} />
  if (form.k === 'cost') return <Cost {...p} />
  if (form.k === 'check') return <Check {...p} />
  if (form.k === 'hours') return <Hours {...p} />
  if (form.k === 'done') return <Progress {...p} />
  if (form.k === 'note') return <Note job={job} act={p.act} />
  return null
}

/* ─── Today ───────────────────────────────────────────────────────────── */

const SAID = { here: 'On site', no: "Didn't show", pass: 'Passed', fail: "Didn't pass" }
const whoIs = (v) => (v.inspection ? v.time : `${names(v.who)}${v.time ? `, ${v.time}` : ''}`)

function Cash({ cash, ask, act }) {
  return (
    <>
      <div className="kf-big">{fmt(cash.bank)}</div>
      <p style={{ color: MUTED, marginBottom: 12 }}>in the bank</p>
      {cash.toDeposit > 0 && <KV k="To deposit" v={fmt(cash.toDeposit)}> <button className="kf-b" onClick={act.deposit}>Mark deposited</button></KV>}
      <KV k="Sent, coming in" v={fmt(cash.coming)} />
      <KV k="Draws ready to send" v={fmt(cash.ready)} />
      <KV k={`Bills to pay by ${dshort(HORIZON)}`} v={fmt(cash.outTotal)} />
      <KV k="Sub work done, bill not in yet" v={fmt(cash.subs)} />
      <KV k="Leaves you" v={fmt(cash.left)} sum />
      {cash.coming > 0 && <button className="kf-b" style={{ marginTop: 12 }} onClick={() => ask('payer')}>Record a payment</button>}
    </>
  )
}

function Today({ jobs, bills, visits, leads, cash, ask, act, by, openJob }) {
  const [shut, setShut] = useState(true)
  const today = visits.filter((v) => v.jobId && v.date === TODAY)
  const walks = visits.filter((v) => v.leadId && v.date === TODAY)
  const week = sum(cash.out.filter((b) => b.due <= '2027-01-03'), (b) => b.amount)
  const needs = []
  visits.filter((v) => v.jobId && ['no', 'fail'].includes(v.state)).forEach((v) => needs.push({ k: v.id, t: v.inspection ? `${visitTitle(v, by(v.jobId))} didn't pass` : `${names(v.who)} didn't show`, s: by(v.jobId).name, b: 'Pick a new day', go: () => ask('visit', { jobId: v.jobId, visit: v }) }))
  jobs.forEach((j) => j.notes.filter((x) => x.fresh).forEach((x) => needs.push({ k: x.id, t: x.text, s: `Luis, from ${j.name}`, b: 'Got it', go: () => act.read(j, x.id) })))
  jobs.filter(live).forEach((j) => { const d = draw(j); if (d.amount > 0) needs.push({ k: 'd' + j.id, t: `${j.status === 'Done' ? 'Final bill' : 'Next draw'}, ${j.name}`, s: `${fmt(d.amount)}, ${money(j).pct}% done`, b: 'Check it', go: () => ask('draw', { jobId: j.id }) }) })
  bills.filter((b) => !b.ok).forEach((b) => needs.push({ k: b.id, t: `${b.who} sent a bill`, s: `${fmt(b.amount)}, ${by(b.jobId).name}`, b: 'Check it', go: () => ask('check', { jobId: b.jobId, bill: b }) }))
  jobs.forEach((j) => j.changes.forEach((c) => needs.push(c.state === 'price'
    ? { k: c.id, t: c.desc, s: `Extra work, ${j.name}`, b: 'Price it', go: () => ask('extra', { jobId: j.id, change: c }) }
    : { k: c.id, t: c.desc, s: `${fmt(c.price)}, sent to ${j.customer} ${dshort(c.date)}`, b: 'They said yes', go: () => act.agree(j, c) })))
  jobs.filter((j) => j.status === 'Booked' && !visits.some((v) => v.jobId === j.id)).forEach((j) => needs.push({ k: 's' + j.id, t: j.name, s: 'Booked, no day picked', b: 'Pick a day', go: () => ask('visit', { jobId: j.id }) }))
  jobs.filter((j) => j.status === 'Bid sent').forEach((j) => needs.push({ k: 'q' + j.id, t: j.name, s: `Bid of ${fmt(money(j).price)} sent ${dshort(j.sent)}`, b: 'They said yes', go: () => act.sayYes(j) }))
  return (
    <>
      <div className="kf-h"><h1>Wednesday, December 30</h1></div>
      <div className="kf-two">
        <div>
          <h2>On the jobs today</h2>
          {!today.length && <p className="kf-none">Nobody is out today.</p>}
          {jobs.filter((j) => today.some((v) => v.jobId === j.id)).map((j) => (
            <div className="gc-site" key={j.id}>
              <button className="kf-l" onClick={() => openJob(j.id)}>{j.name}</button><small>{j.address}</small>
              {today.filter((v) => v.jobId === j.id).map((v) => (
                <div className="kf-r act" key={v.id}><span>{visitTitle(v, j)}<small>{whoIs(v)}</small></span><span style={{ color: ['no', 'fail'].includes(v.state) ? RED : MUTED }}>{v.logged ? `${v.logged} hours` : SAID[v.state] || ''}</span></div>
              ))}
            </div>
          ))}
          {walks.map((v) => { const l = leads.find((x) => x.id === v.leadId); return l && <Act key={v.id} t={`Walk the job, ${l.customer}`} s={`${v.time}, ${l.address}`} /> })}

          {needs.length > 0 && <h2>Waiting on you</h2>}
          {needs.map((x) => <Act key={x.k} {...x} />)}

          <h2>New requests</h2>
          {!leads.length && <p className="kf-none">Nobody is waiting on a price.</p>}
          {leads.map((l) => {
            const v = visits.find((x) => x.leadId === l.id)
            return (
              <article className="kf-new" key={l.id}>
                <b>{l.customer}</b><p>{l.want}</p><small>{v ? `Walking it ${dayName(v.date).replace(/^To/, 'to')}, ${v.time}` : l.when}</small>
                <div><button className="kf-b w" onClick={() => ask('bid', { lead: l })}>Write the bid</button><button className="kf-b" onClick={() => ask('walk', { lead: l, visit: v })}>{v ? 'Change the day' : 'Walk the job'}</button></div>
              </article>
            )
          })}
        </div>
        <div className="kf-cash">
          <Cash {...{ cash, ask, act }} />
          <button className="kf-fold" aria-expanded={!shut} onClick={() => setShut(!shut)}>Bills to pay<span>{fmt(week)} this week {shut ? '⌄' : '⌃'}</span></button>
          <div className={`kf-bills${shut ? ' shut' : ''}`}><h2>Bills to pay</h2>{cash.out.map((b) => <div className="kf-due" key={b.id}><time>{dshort(b.due)}</time><span>{b.who}</span><b>{fmt(b.amount)}</b></div>)}</div>
        </div>
      </div>
    </>
  )
}

/* ─── Schedule ────────────────────────────────────────────────────────── */

function Schedule({ jobs, visits, leads, ask, by }) {
  const loose = jobs.filter((j) => j.status === 'Booked' && !visits.some((v) => v.jobId === j.id))
  return (
    <>
      <div className="kf-h"><h1>Schedule</h1><div><button className="kf-b w" onClick={() => ask('pick', { then: 'visit' })}>Add to the schedule</button></div></div>
      {loose.map((j) => <div key={j.id} style={{ maxWidth: 620, marginBottom: 26 }}><Act t={j.name} s="Booked, no day picked" b="Pick a day" go={() => ask('visit', { jobId: j.id })} /></div>)}
      {WEEKS.map((w) => (
        <div className="kf-week" key={w[0]}>
          {w.map((d) => {
            const on = visits.filter((v) => v.date === d && (v.leadId ? leads.some((l) => l.id === v.leadId) : by(v.jobId))), past = d < TODAY
            const free = CREW.filter((c) => !on.some((v) => (v.who || []).includes(c)))
            return (
              <div key={d} className={`kf-day${past ? ' past' : ''}${d === TODAY ? ' now' : ''}`}>
                <h3>{d === TODAY ? 'Today' : `${weekday(d).slice(0, 3)} ${dshort(d)}`}</h3>
                {CLOSED[d] && <p>{CLOSED[d]}</p>}
                {on.map((v) => (v.leadId
                  ? <button key={v.id} onClick={() => ask('walk', { lead: leads.find((l) => l.id === v.leadId), visit: v })}><b>Walk the job</b>{leads.find((l) => l.id === v.leadId).customer}, {v.time}</button>
                  : <button key={v.id} className={v.inspection ? 'ins' : ''} disabled={past} onClick={() => ask('visit', { jobId: v.jobId, visit: v })}><b>{by(v.jobId).name}</b>{v.inspection ? `${visitTitle(v, by(v.jobId))}, ${v.time.replace(' ', '\u00a0')}` : v.who.map((c) => (CREW.includes(c) ? c.split(' ')[0] : c)).join(', ')}{['no', 'fail'].includes(v.state) && <em>{SAID[v.state]}</em>}</button>))}
                {!past && !CLOSED[d] && free.length > 0 && <p>{free.length === CREW.length ? 'Our crew is free' : `Free: ${free.map((c) => c.split(' ')[0]).join(', ')}`}</p>}
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}

function Visit({ form, job, jobs, visits, act }) {
  const { visit, lead } = form, again = visit && ['no', 'fail'].includes(visit.state)
  const lines = job ? job.lines.filter((l) => l.done < 100 || (visit && visit.line === l.id)) : []
  const [days, setDays] = useState(visit && !again ? [visit.date] : [])
  const [line, setLine] = useState(visit && visit.line ? visit.line : lines[0] ? lines[0].id : '')
  const [inspection, setInspection] = useState(!!(visit && visit.inspection))
  const [who, setWho] = useState(visit && visit.who ? visit.who : [])
  const [time, setTime] = useState((visit && visit.time) || '8:00 AM')
  const sub = job && lineOf(job, line).sub
  // Our own people can only be on one job a day. A sub can send two crews, so that is only mentioned.
  const elsewhere = (c) => { const v = visits.find((x) => x.jobId && days.includes(x.date) && (x.who || []).includes(c) && !(visit && x.id === visit.id) && x.jobId !== (job || {}).id); return v && (jobs.find((j) => j.id === v.jobId) || {}).name }
  const going = who.filter((c) => !CREW.includes(c) || !elsewhere(c))
  const tap = (d) => setDays((x) => (visit || lead ? [d] : x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()))
  const people = [...new Set([...(sub ? [sub] : []), ...CREW, ...who, ...SUBS])]
  const change = (id) => { setLine(id); const s = lineOf(job, id).sub; setWho(s ? [s] : []) }
  useEffect(() => { if (!visit && sub) setWho([sub]) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const needTime = lead || inspection || going.some((c) => !CREW.includes(c))
  return (
    <div>
      {lead && <p className="kf-for">{lead.customer}, {lead.address}</p>}
      {job && <F t="What's happening?"><Pick value={line} onChange={change} list={lines.map((l) => [l.id, l.name])} /></F>}
      {job && <div className="kf-pick" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 20 }}><button aria-pressed={!inspection} className={inspection ? '' : 'on'} onClick={() => setInspection(false)}>Work</button><button aria-pressed={inspection} className={inspection ? 'on' : ''} onClick={() => setInspection(true)}>Inspection</button></div>}
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>{visit || lead ? 'Which day?' : 'Which days?'}</p>
      {WEEKS.map((w) => <div className="kf-pick" key={w[0]}>{w.map((d) => <button key={d} disabled={!OPEN_DAYS.includes(d)} aria-pressed={days.includes(d)} className={days.includes(d) ? 'on' : ''} onClick={() => tap(d)}>{weekday(d).slice(0, 3)}<br />{dshort(d)}</button>)}</div>)}
      <div style={{ height: 14 }} />
      {job && !inspection && <><p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>Who's going?</p><div className="kf-who">{people.map((c) => { const e = elsewhere(c), own = CREW.includes(c), on = going.includes(c); return <button key={c} disabled={own && !!e} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setWho((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}>{c}{e && <small style={on ? { color: '#34435A' } : undefined}>{own ? '' : 'also at '}{e}</small>}</button> })}</div></>}
      {needTime && <F t="What time?"><Pick value={time} onChange={setTime} list={TIMES} /></F>}
      <Go disabled={!days.length || (job && !inspection && !going.length)} onClick={() => act.visits({ editing: visit && visit.id, jobId: job && job.id, leadId: lead && lead.id, days, who: inspection || lead ? [] : going, line, time: needTime ? time : undefined, inspection: job ? inspection : undefined })}>Save</Go>
      {visit && <Go quiet onClick={() => act.drop(visit.id)}>Take it off the schedule</Go>}
    </div>
  )
}

/* ─── Jobs ────────────────────────────────────────────────────────────── */

function Jobs({ jobs, bills, visits, openJob, ask }) {
  return (
    <>
      <div className="kf-h"><h1>Jobs</h1><div><button className="kf-b w" onClick={() => ask('bid')}>New bid</button></div></div>
      <div style={{ maxWidth: 900 }}>
        {[['Working on it', 'Working on it'], ['Booked', 'Booked'], ['Bid sent', 'Bids out'], ['Done', 'Finished']].map(([st, t]) => {
          const list = jobs.filter((j) => j.status === st)
          return list.length > 0 && (
            <section key={st} style={{ marginBottom: 30 }}><h2 style={{ marginTop: 0 }}>{t}</h2>
              {list.map((j) => {
                const m = money(j), over = sum(j.lines, (l) => Math.max(0, lineCost(j, l, bills) - l.cost)), next = visits.filter((v) => v.jobId === j.id && v.date >= TODAY).map((v) => v.date).sort()[0]
                const keep = m.price - sum(j.lines, (l) => (st === 'Done' ? lineEnd : lineCost)(j, l, bills))
                return (
                  <button key={j.id} className="kf-r" onClick={() => openJob(j.id)} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                    <span><b>{j.name}</b><small>{st === 'Working on it' ? `${m.pct}% done${over ? `, ${fmt(over)} over on cost` : ''}` : st === 'Booked' ? (next ? `Starts ${dayName(next).replace(/^To/, 'to')}` : 'No day picked') : st === 'Bid sent' ? `Sent ${dshort(j.sent)}` : m.open > 0 ? `${fmt(m.open)} coming in` : 'Paid in full'}</small></span>
                    <em>{fmt(m.price)}<small>you keep {fmt(keep)}</small></em>
                  </button>
                )
              })}
            </section>
          )
        })}
      </div>
    </>
  )
}

function JobPage({ job, bills, visits, ask, act, back }) {
  const m = money(job), id = { jobId: job.id }, st = job.status, d = draw(job)
  const spent = sum(job.lines, (l) => lineSpent(job, l, bills)), cost = sum(job.lines, (l) => l.cost), will = sum(job.lines, (l) => (st === 'Done' ? lineEnd : lineCost)(job, l, bills))
  const next = visits.filter((v) => v.jobId === job.id && v.date >= TODAY).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  const log = [
    ...job.notes.map((x) => ({ d: x.date, t: `Luis: ${x.text}`, v: '' })),
    ...job.hours.map((h) => ({ d: h.date, t: `${lineOf(job, h.line).name}: ${names(h.who)}, ${h.hours} hours${h.who.length > 1 ? ' each' : ''}${h.week ? ' that week' : ''}`, v: fmt(h.who.length * h.hours * RATE) })),
    ...bills.filter((b) => b.jobId === job.id).map((b) => ({ d: b.date, t: `${lineOf(job, b.line).name}: bill from ${b.who}${b.paid ? ', paid' : `, due ${dshort(b.due)}`}`, v: fmt(b.amount) })),
    ...job.invoices.map((i) => ({ d: i.date, t: `${i.memo} sent`, v: fmt(i.amount) })),
    ...job.payments.map((p) => ({ d: p.date, t: `They paid, ${p.method.toLowerCase()}`, v: fmt(p.amount) })),
    ...job.lines.filter((l) => l.signed).map((l) => ({ d: l.signed, t: `They signed for: ${l.name}`, v: fmt(l.price) })),
  ].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
  return (
    <>
      <button className="kf-back" onClick={back}>← All jobs</button>
      <h1>{job.name}</h1>
      <p style={{ color: MUTED, marginTop: 5 }}>{job.customer}, {job.address}</p>
      <div className="kf-acts">
        {st === 'Bid sent' ? <button className="kf-b w" onClick={() => act.sayYes(job)}>They said yes</button> : <>
          {d.amount > 0 ? <button className="kf-b w" onClick={() => ask('draw', id)}>{st === 'Done' ? 'Final bill' : 'Next draw'}, {fmt(d.amount)}</button> : m.left > 0 && <button className="kf-b" onClick={() => ask('bill', id)}>Send a bill</button>}
          {m.open > 0 && <button className="kf-b" onClick={() => ask('pay', id)}>Record a payment</button>}
          {st !== 'Done' && <><button className="kf-b" onClick={() => ask('done', id)}>How far along</button><button className="kf-b" onClick={() => ask('sub', id)}>Line up a sub</button><button className="kf-b" onClick={() => ask('visit', id)}>Schedule</button><button className="kf-b" onClick={() => ask('extra', id)}>Extra work</button></>}
          <button className="kf-b" onClick={() => ask('cost', id)}>Enter a bill</button>
          {st === 'Working on it' && <button className="kf-b" onClick={() => act.finish(job)}>Job is finished</button>}
        </>}
      </div>
      <div className="kf-cols">
        <div><h2>The price</h2>
          <KV k="Job price" v={fmt(m.price)} />{st !== 'Bid sent' && <><KV k={`Work done, ${m.pct}%`} v={fmt(m.done)} /><KV k="Billed" v={fmt(m.gross)} />{m.held > 0 && <KV k="Held back until the end" v={fmt(m.held)} />}<KV k="Paid" v={fmt(m.paid)} /><KV k="Coming in" v={fmt(m.open)} sum /></>}
        </div>
        <div><h2>The cost</h2>
          {st !== 'Bid sent' && <KV k="Spent so far" v={fmt(spent)} />}<KV k="Should cost" v={fmt(cost)} />{['Bid sent', 'Booked'].includes(st) && will === cost ? null : st !== 'Done' ? <KV k="Will cost, the way it's going" v={fmt(will)} /> : will > spent && <KV k="Bills still to come" v={fmt(will - spent)} />}<KV k="You keep" v={fmt(m.price - will)} sum />
        </div>
      </div>
      <div style={{ maxWidth: 900 }}>
        <h2>Line by line</h2>
        {job.lines.map((l) => {
          if (st === 'Bid sent') return <div className="kf-r" key={l.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{l.name}</b></span><em>{fmt(l.price)}<small>costs you {fmt(l.cost)}</small></em></div>
          const s = lineSpent(job, l, bills), over = lineCost(job, l, bills) - l.cost
          return <div className="kf-r" key={l.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{l.name}</b><small>{[l.extra && 'Extra work', l.sub ? `${l.sub}, ${fmt(l.agreed)}` : '', `${l.done}% done`].filter(Boolean).join(', ')}</small></span><em>{fmt(s)}<small style={over > 0 ? { color: RED } : undefined}>{over > 0 ? `${fmt(over)} over` : `of ${fmt(l.cost)}`}</small></em></div>
        })}
        {job.changes.length > 0 && <><h2>Extra work, not agreed yet</h2>{job.changes.map((c) => <Act key={c.id} t={c.desc} s={c.state === 'price' ? 'Needs a price' : `${fmt(c.price)}, sent ${dshort(c.date)}`} b={c.state === 'price' ? 'Price it' : 'They said yes'} go={() => (c.state === 'price' ? ask('extra', { ...id, change: c }) : act.agree(job, c))} />)}</>}
        {next.length > 0 && <><h2>On the schedule</h2>{next.map((v) => <button className="kf-r" key={v.id} onClick={() => ask('visit', { ...id, visit: v })}><span><b>{dayName(v.date)}</b><small>{visitTitle(v, job)}, {whoIs(v)}</small></span></button>)}</>}
        {log.length > 0 && <><h2>Everything on this job</h2>{log.map((x, i) => <div className="kf-due" key={i}><time>{dshort(x.d)}</time><span>{x.t}</span><b>{x.v}</b></div>)}</>}
      </div>
    </>
  )
}

/* ─── Bid ─────────────────────────────────────────────────────────────── */

function Bid({ form, jobs, act }) {
  const lead = form.lead || {}
  const copy = (id) => { const j = jobs.find((x) => x.id === id); return j ? j.lines.filter((l) => !l.extra).map((l) => ({ name: l.name, cost: String(l.cost) })) : [{ name: '', cost: '' }] }
  const [customer, setCustomer] = useState(lead.customer || '')
  const [name, setName] = useState(lead.job || '')
  const [address, setAddress] = useState(lead.address || '')
  const [like, setLike] = useState(lead.like || '')
  const [lines, setLines] = useState(copy(lead.like))
  const [mark, setMark] = useState('35')
  const set = (i, more) => setLines((x) => x.map((l, k) => (k === i ? { ...l, ...more } : l)))
  const good = lines.filter((l) => l.name.trim() && num(l.cost) > 0)
  const price = (l) => Math.round((num(l.cost) * (1 + num(mark) / 100)) / 10) * 10
  const cost = sum(good, (l) => num(l.cost)), total = sum(good, price)
  return (
    <div>
      <F t="Who is it for?"><input style={input} value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Name" /></F>
      <F t="Call the job"><input style={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Whitfield kitchen" /></F>
      <F t="Where?"><input style={input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" /></F>
      <F t="Start from an old job"><Pick value={like} onChange={(v) => { setLike(v); setLines(copy(v)) }} first="A blank bid" list={jobs.map((j) => [j.id, j.name])} /></F>
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>What it costs you</p>
      {lines.map((l, i) => <div className="gc-cost" key={i}><input aria-label="Line" style={input} value={l.name} placeholder="Framing" onChange={(e) => set(i, { name: e.target.value })} /><input aria-label={`Cost of ${l.name || 'this line'}`} style={input} inputMode="decimal" value={l.cost} placeholder="$0" onChange={(e) => set(i, { cost: e.target.value })} /><button aria-label={`Take out ${l.name || 'this line'}`} onClick={() => setLines((x) => x.filter((_, k) => k !== i))}>×</button></div>)}
      <button className="kf-b" style={{ background: 'none', color: INK, cursor: 'pointer', margin: '4px 0 20px' }} onClick={() => setLines((x) => [...x, { name: '', cost: '' }])}>Add a line</button>
      <F t="Your markup, %"><input style={input} inputMode="decimal" value={mark} onChange={(e) => setMark(e.target.value)} /></F>
      <KV k="Costs you" v={fmt(cost)} /><KV k="You keep" v={fmt(total - cost)} /><KV k="The bid" v={fmt(total)} sum />
      <div style={{ height: 16 }} />
      <Go disabled={!customer.trim() || !name.trim() || !good.length} onClick={() => act.bid({ customer: customer.trim(), name: name.trim(), address: address.trim() || 'No address yet', hold: 0, lines: good.map((l, i) => ({ id: 'n' + i, name: l.name.trim(), cost: num(l.cost), price: price(l), done: 0 })) }, form.lead)}>Send the bid</Go>
    </div>
  )
}

/* ─── Draws, bills to the customer, payments ──────────────────────────── */

const drawName = (j) => (j.status === 'Done' ? 'Final bill' : `Draw ${j.invoices.filter((i) => i.memo.startsWith('Draw')).length + 1}`)

const rank = (l) => (l.done === 100 ? 2 : l.done ? 0 : 1)

function Draw({ job, act }) {
  const [lines, setLines] = useState(job.lines)
  // What is still moving comes first; the order holds still while somebody taps.
  const [order] = useState(() => [...job.lines].sort((a, b) => rank(a) - rank(b)).map((l) => l.id))
  const m = money(job), done = sum(lines, (l) => (l.price * l.done) / 100), d = draw(job, done)
  return (
    <div>
      <KV k="Work done" v={fmt(done)} /><KV k="Billed already" v={fmt(m.gross)} />
      {d.back > 0 && <KV k="They hold back 10% until the end" v={fmt(d.back)} />}
      {d.back < 0 && <KV k="Held back until now" v={fmt(-d.back)} />}
      <KV k={job.status === 'Done' ? 'Final bill' : 'This draw'} v={fmt(d.amount)} sum />
      <div style={{ height: 16 }} />
      <Go disabled={d.amount <= 0} onClick={() => act.send(job, { gross: d.gross, amount: d.amount, memo: drawName(job), lines })}>Send it to {job.customer}</Go>
      <p style={{ fontWeight: 600, fontSize: 17, margin: '28px 0 4px' }}>How far along</p>
      {order.map((id) => { const i = lines.findIndex((x) => x.id === id), l = lines[i]; return <div className="gc-line" key={l.id}><span>{l.name}<small>{fmt((l.price * l.done) / 100)} of {fmt(l.price)}</small></span>{job.status === 'Done' ? <b>100%</b> : <Step label={l.name} value={l.done} onChange={(v) => setLines((x) => x.map((y, k) => (k === i ? { ...y, done: v } : y)))} />}</div> })}
    </div>
  )
}

function SetBill({ job, act }) {
  const m = money(job), [v, setV] = useState(''), a = num(v), first = !job.invoices.length
  return (
    <div>
      <F t={first ? 'How much is the deposit?' : 'How much are you billing?'} note={a > m.left ? `Only ${fmt(m.left)} of this job is left to bill` : `${fmt(m.left)} of this job is not billed yet`}><Money$ big value={v} onChange={setV} /></F>
      {job.hold > 0 && a > 0 && <KV k="They hold back 10% until the end" v={fmt(a * job.hold)} />}
      <Go disabled={!(a > 0 && a <= m.left)} onClick={() => act.send(job, { gross: a, amount: +(a * (1 - job.hold)).toFixed(2), memo: first ? 'Deposit' : drawName(job) })}>Send the bill</Go>
    </div>
  )
}

function Pay({ job, act }) {
  const m = money(job), [v, setV] = useState(String(m.open)), [how, setHow] = useState('Check'), a = num(v)
  return (
    <div>
      <F t="How much did they pay?" note={a > m.open ? `Only ${fmt(m.open)} is open` : `${fmt(m.open)} is open`}><Money$ big value={v} onChange={setV} /></F>
      <F t="How did it come in?"><Pick value={how} onChange={setHow} list={['Check', 'Bank transfer', 'Credit card']} /></F>
      <Go disabled={!(a > 0 && a <= m.open)} onClick={() => act.paid(job, a, how)}>Save the payment</Go>
    </div>
  )
}

/* ─── Extra work, subs and their bills ────────────────────────────────── */

function Extra({ job, form, act, role }) {
  const c = form.change || {}, boss = role === 'owner'
  const [desc, setDesc] = useState(c.desc || ''), [cost, setCost] = useState(''), [price, setPrice] = useState('')
  const ready = desc.trim() && (!boss || (num(price) > 0 && num(cost) > 0))
  const save = (state) => act.extra(job, { id: c.id, desc: desc.trim(), cost: num(cost), price: num(price), state })
  return (
    <div>
      <F t="What did they ask for?"><input style={input} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Add a light over the sink" /></F>
      {boss ? <>
        <F t="What will it cost you?"><Money$ value={cost} onChange={(v) => { setCost(v); setPrice(String(Math.round(num(v) * 1.35) || '')) }} /></F>
        <F t="What are you charging?"><Money$ big value={price} onChange={setPrice} /></F>
        <Go disabled={!ready} onClick={() => save('sent')}>Send it to them to sign</Go><Go quiet disabled={!ready} onClick={() => save('yes')}>They already said yes</Go>
      </> : <Go disabled={!ready} onClick={() => save('price')}>Send it to the office</Go>}
    </div>
  )
}

function LineUp({ job, act }) {
  const open = job.lines.filter((l) => l.done < 100), [line, setLine] = useState((open.find((l) => !l.sub) || open[0] || {}).id || '')
  const l = lineOf(job, line), [who, setWho] = useState(''), [v, setV] = useState(''), a = num(v)
  if (!open.length) return <p className="kf-none">Every line on this job is done.</p>
  return (
    <div>
      <F t="For what?"><Pick value={line} onChange={setLine} list={open.map((x) => [x.id, x.name])} /></F>
      {l.sub && <p className="kf-for">{l.sub} is on it now, for {fmt(l.agreed)}.</p>}
      <Who t="Who's doing it?" list={SUBS} value={who} onChange={setWho} />
      <F t="Their price" note={a > l.cost ? `${fmt(a - l.cost)} more than the bid has for it` : `The bid has ${fmt(l.cost)} for it`}><Money$ big value={v} onChange={setV} /></F>
      <Go disabled={!who.trim() || !(a > 0)} onClick={() => act.sub(job, line, who.trim(), a)}>Save</Go>
    </div>
  )
}

function Cost({ job, act }) {
  const [who, setWho] = useState(''), [line, setLine] = useState((job.lines.find((l) => l.done < 100) || job.lines[0]).id), [v, setV] = useState(''), [due, setDue] = useState('2027-01-13')
  const mine = [...new Set([...job.lines.filter((l) => l.sub).map((l) => l.sub), ...SUPPLIERS, ...SUBS])]
  const pick = (w) => { setWho(w); const l = job.lines.find((x) => x.sub === w && x.done < 100) || job.lines.find((x) => x.sub === w); if (l) setLine(l.id) }
  return (
    <div>
      <Who t="Who is it from?" list={mine} value={who} onChange={pick} />
      <F t="What for?"><Pick value={line} onChange={setLine} list={job.lines.map((l) => [l.id, l.name])} /></F>
      <F t="How much?"><Money$ big value={v} onChange={setV} /></F>
      <F t="When is it due?"><Pick value={due} onChange={setDue} list={['2026-12-31', '2027-01-06', '2027-01-13', '2027-01-20', '2027-01-26'].map((d) => [d, `${weekday(d)}, ${dshort(d)}`])} /></F>
      <Go disabled={!who.trim() || !(num(v) > 0)} onClick={() => act.addBill({ jobId: job.id, line, who: who.trim(), amount: num(v), due })}>Save the bill</Go>
    </div>
  )
}

// A sub's bill next to what was agreed and how far along the work is.
function Check({ job, form, bills, act }) {
  const b = form.bill, l = lineOf(job, b.line), before = sum(bills.filter((x) => x.jobId === job.id && x.line === b.line && x.who === b.who && x.id !== b.id), (x) => x.amount)
  const earned = ((l.agreed || 0) * l.done) / 100 - before, over = b.amount - earned, [v, setV] = useState(String(b.amount)), a = num(v)
  return (
    <div>
      <KV k={`${b.who} is asking for`} v={fmt(b.amount)} />
      <KV k="You agreed on" v={fmt(l.agreed || 0)} /><KV k={`${l.name} is ${l.done}% done`} v={fmt(((l.agreed || 0) * l.done) / 100)} /><KV k="They billed before" v={fmt(before)} />
      <KV k="Fair to pay now" v={fmt(Math.max(0, earned))} sum />
      <p style={{ margin: '12px 0 20px', color: over > 0 ? RED : MUTED }}>{over > 0 ? `They're asking for ${fmt(over)} more than the work that's done.` : 'The bill matches the work.'}</p>
      {over > 0 && earned > 0 && num(v) !== earned && <button className="kf-b" style={{ background: 'none', color: INK, cursor: 'pointer', marginBottom: 18 }} onClick={() => setV(String(earned))}>Pay {fmt(earned)} instead</button>}
      <F t="Pay them"><Money$ big value={v} onChange={setV} /></F>
      <Go disabled={!(a > 0)} onClick={() => act.okBill(b, a)}>OK, pay it {dshort(b.due)}</Go>
    </div>
  )
}

/* ─── Money ───────────────────────────────────────────────────────────── */

function Money({ jobs, bills, cash, ask, act, by, openJob }) {
  const coming = jobs.filter((j) => money(j).open > 0), ready = jobs.filter((j) => live(j) && draw(j).amount > 0), held = jobs.filter((j) => money(j).held > 0)
  const row = (j, v, b, k) => <div className="kf-r" key={j.id}><span><button className="kf-l" onClick={() => openJob(j.id)}>{j.name}</button><small>{j.customer}</small></span><em>{fmt(v)}</em>{b && <button className="kf-b" onClick={() => ask(k, { jobId: j.id })}>{b}</button>}</div>
  return (
    <>
      <div className="kf-h"><h1>Money</h1><div><button className="kf-b" onClick={() => ask('pick', { then: 'cost' })}>Enter a bill</button></div></div>
      <div className="kf-two">
        <div>
          <h2>Ready to send</h2>{ready.length ? ready.map((j) => row(j, draw(j).amount, 'Check it', 'draw')) : <p className="kf-none">Every bit of work done is billed.</p>}
          <h2>Coming in</h2>{coming.length ? coming.map((j) => row(j, money(j).open, 'They paid', 'pay')) : <p className="kf-none">Nothing is open.</p>}
          {held.length > 0 && <><h2>Held back until the job is finished</h2>{held.map((j) => row(j, money(j).held))}</>}
          <h2>Going out</h2>
          {cash.out.map((b) => (
            <div className="kf-due p" key={b.id}><time>{dshort(b.due)}</time><span>{b.who}{b.jobId && <small style={{ display: 'block' }}>{by(b.jobId).name}{b.ok && !b.waiver ? ', no signed waiver yet' : ''}</small>}</span><b>{fmt(b.amount)}</b>
              {b.jobId && !b.ok ? <button className="kf-b" onClick={() => ask('check', { jobId: b.jobId, bill: b })}>Check it</button> : b.jobId && !b.waiver ? <button className="kf-b" onClick={() => act.waiver(b)}>Waiver is in</button> : <button className="kf-b" onClick={() => act.payBill(b)}>Paid</button>}</div>
          ))}
        </div>
        <div className="kf-cash"><Cash {...{ cash, ask, act }} /></div>
      </div>
    </>
  )
}

/* ─── QuickBooks: what is in the books, from the same lists ───────────── */

function Books({ jobs, bills, fixedPaid }) {
  const [t, setT] = useState('Invoices')
  const nameOf = (id) => (jobs.find((j) => j.id === id) || {}).name
  const rows = {
    Invoices: jobs.flatMap((j) => { let paid = money(j).paid; return j.invoices.map((i) => { const open = Math.max(0, i.amount - paid); paid = Math.max(0, paid - i.amount); return { d: i.date, a: j.customer, b: `${j.name}, ${i.memo.toLowerCase()}`, v: i.amount, s: open ? (open < i.amount ? `${fmt(open)} open` : 'Open') : 'Paid' } }) }),
    Payments: jobs.flatMap((j) => j.payments.map((p) => ({ d: p.date, a: j.customer, b: `${j.name}, ${p.method.toLowerCase()}`, v: p.amount, s: 'Received' }))),
    Bills: bills.map((b) => ({ d: b.date, a: b.who, b: `${nameOf(b.jobId)}, ${lineOf(jobs.find((j) => j.id === b.jobId), b.line).name.toLowerCase()}`, v: b.amount, s: b.paid ? 'Paid' : `Due ${dshort(b.due)}` })),
    Expenses: FIXED.filter((f) => fixedPaid[f.id]).map((f) => ({ d: fixedPaid[f.id], a: f.who, b: 'Paid from checking', v: f.amount, s: 'Paid' })),
    Time: jobs.flatMap((j) => j.hours.map((h) => ({ d: h.date, a: names(h.who), b: `${j.name}, ${lineOf(j, h.line).name.toLowerCase()}`, h: h.who.length * h.hours }))),
    Estimates: jobs.map((j) => ({ d: j.sent || (j.invoices[0] || {}).date || TODAY, a: j.customer, b: j.name, v: sum(j.lines, (l) => l.price), s: j.status === 'Bid sent' ? 'Pending' : 'Accepted' })),
  }
  const list = (rows[t] || []).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))
  return (
    <>
      <div className="kf-h" style={{ marginBottom: 12 }}><h1>QuickBooks</h1></div>
      <div className="gc-tabs">{[...Object.keys(rows), 'Profit by job'].map((k) => <button key={k} className={t === k ? 'on' : ''} aria-pressed={t === k} onClick={() => setT(k)}>{k}</button>)}</div>
      <div style={{ maxWidth: 900 }}>
        {t === 'Profit by job' ? jobs.filter((j) => j.status !== 'Bid sent').map((j) => { const income = sum(j.invoices, (i) => i.gross), spent = sum(j.lines, (l) => lineSpent(j, l, bills)); return <div className="kf-r" key={j.id} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span><b>{j.name}</b><small>{fmt(income)} billed, {fmt(spent)} spent</small></span><em>{fmt(income - spent)}</em></div> })
          : list.length ? list.map((r, i) => <div className="kf-due q" key={i}><time>{dshort(r.d)}</time><span>{r.a}<small>{r.b}</small></span><b style={{ textAlign: 'right' }}>{r.h ? `${r.h} hours` : fmt(r.v)}<small style={{ fontWeight: 400 }}>{r.s}</small></b></div>)
            : <p className="kf-none">Nothing paid yet today.</p>}
      </div>
    </>
  )
}

/* ─── The super's login: the sites, no dollar amounts ─────────────────── */

function SuperDay({ jobs, visits, ask, act }) {
  const today = visits.filter((v) => v.jobId && v.date === TODAY), tom = visits.filter((v) => v.jobId && v.date === plus(TODAY, 1))
  const name = (id) => (jobs.find((j) => j.id === id) || {}).name
  return (
    <div className="kf-crew">
      <div className="kf-h"><h1>Wednesday, December 30</h1></div>
      {!today.length && <p className="kf-none">Nothing on the schedule today.</p>}
      {jobs.filter((j) => today.some((v) => v.jobId === j.id)).map((j) => (
        <article className="kf-new" key={j.id}>
          <b>{j.name}</b><small>{j.address}</small>
          {today.filter((v) => v.jobId === j.id).map((v) => {
            const own = v.who.some((c) => CREW.includes(c)), said = v.logged ? `${v.logged} hours logged` : SAID[v.state]
            return (
              <section key={v.id} style={{ borderTop: `1px solid ${BORDER}`, marginTop: 14, paddingTop: 12 }}>
                <p style={{ fontWeight: 600 }}>{visitTitle(v, j)}</p><small>{whoIs(v)}</small>
                {said ? <p style={{ color: ['no', 'fail'].includes(v.state) ? RED : INK }}>{said}</p> : (
                  <div>{v.inspection ? <><button className="kf-b" onClick={() => act.inspect(v, true)}>Passed</button><button className="kf-b" onClick={() => act.inspect(v, false)}>Didn't pass</button></>
                    : own ? <button className="kf-b" onClick={() => ask('hours', { jobId: j.id, visit: v })}>Log hours</button>
                      : <><button className="kf-b" onClick={() => act.here(v)}>They're here</button><button className="kf-b" onClick={() => act.noShow(v)}>Didn't show</button></>}</div>
                )}
              </section>
            )
          })}
          <section style={{ borderTop: `1px solid ${BORDER}`, marginTop: 14 }}><div><button className="kf-b w" onClick={() => ask('done', { jobId: j.id })}>How far along</button><button className="kf-b" onClick={() => ask('extra', { jobId: j.id })}>They asked for more</button><button className="kf-b" onClick={() => ask('note', { jobId: j.id })}>Write a note</button></div></section>
        </article>
      ))}
      {tom.length > 0 && <><h2>Tomorrow</h2>{tom.map((v) => <Act key={v.id} t={name(v.jobId)} s={`${visitTitle(v, jobs.find((j) => j.id === v.jobId))}, ${whoIs(v)}`} />)}</>}
    </div>
  )
}

function Hours({ form, job, act }) {
  const v = form.visit, [who, setWho] = useState(v.who.filter((c) => CREW.includes(c))), [h, setH] = useState(8)
  return (
    <div>
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>Who worked on {lineOf(job, v.line).name.toLowerCase()}?</p>
      <div className="kf-who">{CREW.map((c) => <button key={c} aria-pressed={who.includes(c)} className={who.includes(c) ? 'on' : ''} onClick={() => setWho((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}>{c}</button>)}</div>
      <p style={{ fontWeight: 600, fontSize: 17, marginBottom: 8 }}>How many hours each?</p>
      <div className="kf-pick" style={{ marginBottom: 22 }}>{[4, 6, 7, 8, 10].map((x) => <button key={x} aria-pressed={h === x} className={h === x ? 'on' : ''} onClick={() => setH(x)}>{x}</button>)}</div>
      <Go disabled={!who.length} onClick={() => act.hours(v, h, who)}>Save {who.length * h} hours</Go>
    </div>
  )
}

function Progress({ job, act }) {
  const [lines, setLines] = useState(job.lines)
  return (
    <div>
      {lines.map((l, i) => <div className="gc-line" key={l.id}><span>{l.name}{l.sub && <small>{l.sub}</small>}</span><Step label={l.name} value={l.done} onChange={(v) => setLines((x) => x.map((y, k) => (k === i ? { ...y, done: v } : y)))} /></div>)}
      <div style={{ height: 18 }} /><Go onClick={() => act.done(job, lines)}>Save</Go>
    </div>
  )
}

function Note({ job, act }) {
  const [t, setT] = useState('')
  return <div><F t="What should the office know?"><textarea style={{ ...input, minHeight: 130, resize: 'vertical' }} value={t} onChange={(e) => setT(e.target.value)} placeholder="Water shutoff is behind the dryer" /></F><Go disabled={!t.trim()} onClick={() => act.note(job, t.trim())}>Send it</Go></div>
}

/* ─── The customer's login: their own job and price, never the cost ───── */

function Customer({ job, visits, act }) {
  const m = money(job), sign = job.changes.filter((c) => c.state === 'sent'), next = visits.filter((v) => v.jobId === job.id && v.date >= TODAY && !['no', 'fail'].includes(v.state)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  let paid = m.paid
  const sent = job.invoices.map((i) => { const open = Math.max(0, i.amount - paid); paid = Math.max(0, paid - i.amount); return { ...i, open } }).reverse()
  return (
    <div className="kf-crew">
      <div className="kf-h" style={{ marginBottom: 8 }}><h1>{job.address}</h1></div>
      <p style={{ color: MUTED }}>{job.customer}</p>
      <div className="gc-bar"><i style={{ width: `${m.pct}%` }} /></div><p>{m.pct}% done</p>
      {sign.length > 0 && <><h2>For you to sign</h2>{sign.map((c) => <article className="kf-new" key={c.id}><p><b style={{ fontSize: 18 }}>{c.desc}</b></p><small>{fmt(c.price)}, added to your price</small><div><button className="kf-b w" onClick={() => act.agree(job, c, true)}>Yes, go ahead</button></div></article>)}</>}
      <h2>Coming up</h2>{next.length ? next.map((v) => <div className="kf-due" key={v.id}><time>{dshort(v.date)}</time><span>{visitTitle(v, job)}</span><b style={{ fontWeight: 400 }}>{v.time || ''}</b></div>) : <p className="kf-none">Nothing booked right now.</p>}
      <h2>The work</h2>{job.lines.map((l) => <KV key={l.id} k={l.name} v={l.done === 100 ? 'Done' : l.done ? `${l.done}%` : 'Not started'} />)}
      <h2>Your bills</h2><KV k="Your price" v={fmt(m.price)} /><KV k="Paid" v={fmt(m.paid)} /><KV k="To pay now" v={fmt(m.open)} />
      <div style={{ height: 10 }} />{sent.map((i) => <div className="kf-due" key={i.id}><time>{dshort(i.date)}</time><span>{i.memo}<small>, {i.open ? `${fmt(i.open)} open` : 'paid'}</small></span><b>{fmt(i.amount)}</b></div>)}
    </div>
  )
}
