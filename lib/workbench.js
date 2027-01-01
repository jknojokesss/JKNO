// The numbers behind the daily samples that share components/Workbench.js.
//
// Each sample is one config in lib/workbench/. This file turns it into lists (jobs, rows, bills, payments, costs, stock)
// for the day the visitor opens it, and every figure on every tab is worked out from those lists here. Don't type a total
// into a config: these samples used to have totals typed per screen, and the screens disagreed.
//
// Dates: one anchor day per sample, the visitor's own date, always 9:30 in the morning. Configs never name a date. They say
// "the next working day" (d: 1) or "about 20 days back" (ago: 20), and text uses the tokens in fill() below, so Today,
// Tomorrow and "Monday, Jan 4" always come from the same place.
//
// Money counts on the day it moves. A bill that is not paid yet is not income, and a charge nobody has sorted is not an
// expense yet; the page says so next to the profit.
export const NOW = 570
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const at = (d) => new Date(`${d}T12:00:00Z`)
export const plus = (d, n) => new Date(at(d).getTime() + n * 864e5).toISOString().slice(0, 10)
export const weekday = (d) => WD[at(d).getUTCDay()]
export const dom = (d) => at(d).getUTCDate()
export const short = (d) => `${MON[at(d).getUTCMonth()]} ${dom(d)}`
export const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`
export const cents = (n) => Math.round(n * 100) / 100
export const usd = (n) => { const x = cents(Number(n || 0)); return (x < 0 ? '-$' : '$') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 }) }
export const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many || `${one}s`}`
export const add = (list, k = 'amt') => cents(list.reduce((n, x) => n + Number(x[k] || 0), 0))
export const first = (c) => c.short || c.name.split(' ')[0]
export const monthName = (m) => MONTHS[Number(m.slice(5, 7)) - 1]
const back = (m, n) => { const i = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 - n; return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}` }
// The same odd number for the same words, every time. The last two lines matter: without them two days in a row came out cents apart.
const lump = (t) => {
  let h = [...t].reduce((n, x) => Math.imul(n ^ x.charCodeAt(0), 16777619), 2166136261)
  h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}
const between = (key, lo, hi) => (hi == null || hi === lo ? lo : cents(lo + (lump(key) % Math.round((hi - lo) * 100 + 1)) / 100))
export const inside = (d, when) => when === 'year' || d.slice(0, 7) === when
const byDay = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)
export const jobOrder = (a, b) => byDay(a, b) || a.t - b.t

// The calendar for one sample, from the day it is opened.
export function calendar(today, closed = []) {
  const isOpen = (d) => d === today || !closed.includes(at(d).getUTCDay()) // opened on a weekend, today still has its day's work in it
  const ahead = [today]
  for (let d = plus(today, 1); ahead.length < 24; d = plus(d, 1)) if (isOpen(d)) ahead.push(d)
  const ago = (n) => { let d = plus(today, -n); while (d !== today && !isOpen(d)) d = plus(d, -1); return d }
  const next = (wd) => ahead.slice(1).find((d) => at(d).getUTCDay() === wd)
  const workday = (d) => plus(d, [1, 0, 0, 0, 0, 0, 2][at(d).getUTCDay()])
  const now = today.slice(0, 7)
  const months = Array.from({ length: 12 }, (_, i) => back(now, i))
  const name = (d) => (d === today ? 'Today' : d === plus(today, 1) ? 'Tomorrow' : `${weekday(d)}, ${short(d)}`)
  const low = (d) => (d === today || d === plus(today, 1) ? name(d).toLowerCase() : name(d))
  const date = (d) => (d === today ? 'today' : short(d))
  // {d1} tomorrow or "Monday, Jan 4"; {D1} the same at the start of a sentence; {w4} the next Thursday; {ago9} "Dec 23"; {m0} {m1} this month, last month.
  const fill = (s) => s.replace(/\{(d|D|w|ago|m)(\d+)\}/g, (_, k, n) => (k === 'd' ? low(ahead[n]) : k === 'D' ? name(ahead[n]) : k === 'w' ? low(next(Number(n))) : k === 'ago' ? short(ago(Number(n))) : monthName(back(now, Number(n)))))
  return { today, ahead, ago, next, months, now, name, low, date, fill, isOpen, workday }
}
const deep = (x, f) => (typeof x === 'string' ? f(x) : Array.isArray(x) ? x.map((y) => deep(y, f)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deep(v, f)])) : x)

// Everything in the sample on the morning it is opened.
export function open(config, today) {
  const cal = calendar(today, config.closed)
  const biz = deep(config, cal.fill)
  const when = (x) => (x.w != null ? cal.next(x.w) : cal.ahead[x.d || 0])
  const from = `${cal.months[11]}-01`
  const pays = []; const costs = []; const dues = []

  // Regular money in. Each line is a source, how often it lands and between what amounts.
  ;(biz.streams || []).forEach((s, i) => {
    const put = (d, n) => { if (d >= from && d < today) { const c = s.cs ? s.cs[n % s.cs.length] : s.c; const amt = between(`${i}${s.src}${d}`, ...s.amt); pays.push({ day: d, amt: c ? Math.round(amt) : amt, how: s.how, src: s.src, c, name: s.name }) } }
    if (s.dom) cal.months.forEach((m, n) => put(`${m}-${String(s.dom).padStart(2, '0')}`, n))
    else for (let k = s.from || 1, n = 0; k < 370; k += s.every, n++) { 
      const d = plus(today, -k)
      // A weekly payout that would fall on a closed day lands the working day before. One that comes every few days just skips it.
      if (s.every % 7 === 0) put(cal.ago(k), n)
      else if (cal.isOpen(d)) put(d, n)
    }
  })
  // Regular costs, and from the same lines the ones that come due in the next two weeks.
  const soon = plus(today, 14)
  ;(biz.regular || []).forEach((r, i) => {
    // Banks are shut on the weekend: what would leave then leaves on Friday, or on Monday if Friday is already behind us.
    const put = (day) => {
      const w = r.by === 'bank' ? at(day).getUTCDay() : 1; const early = plus(day, w === 6 ? -1 : w === 0 ? -2 : 0)
      const d = day >= today && early < today ? plus(early, 3) : early
      const x = { day: d, what: r.what, amt: between(`${i}${r.what}${d}`, ...r.amt), cat: r.cat }
      if (d < today && d >= from) costs.push({ ...x, by: r.by || 'card' })
      else if (d >= today && d <= soon && !r.quiet) dues.push(x)
    }
    const on = r.doms || (r.dom ? [r.dom] : null)
    if (on) [back(cal.now, -1), ...cal.months].forEach((m) => on.forEach((n) => put(`${m}-${String(n).padStart(2, '0')}`)))
    else for (let k = r.from - r.every * Math.ceil((r.from + 14) / r.every); k < 370; k += r.every) put(plus(today, -k))
  })
  ;(biz.odd || []).forEach(([n, what, amt, cat, id]) => costs.push({ day: cal.ago(n), what, amt, cat: cat || null, by: 'card', id }))
  ;(biz.dues || []).forEach((x) => dues.push({ ...x, day: when(x) }))

  const bills = (biz.bills || []).map((b, i) => {
    const day = cal.ago(b.ago); const id = b.id || `b${i}`
    let left = b.amt
    ;(b.paid || []).forEach(([amt, ago, how]) => { left = cents(left - amt); pays.push({ day: cal.ago(ago), amt, how, src: b.src || biz.src, c: b.c, al: [[id, amt]] }) })
    return { id, c: b.c, what: b.what, day, amt: b.amt, left, src: b.src || biz.src }
  }).sort(byDay)
  ;(biz.pays || []).forEach((p) => pays.push({ src: biz.src, fixed: p.ago === 0, ...p, day: cal.ago(p.ago) }))
  // A payment the owner already saved this morning or earlier: it came off that person's oldest bill.
  pays.filter((p) => p.c && !p.al && !p.wait && p.fixed).forEach((p) => {
    let rest = p.amt; p.al = []
    bills.filter((b) => b.c === p.c && b.left > 0).forEach((b) => { const n = Math.min(b.left, rest); if (n) { b.left = cents(b.left - n); rest = cents(rest - n); p.al.push([b.id, n]) } })
  })
  pays.forEach((p) => { if (biz.own && p.src !== 'Fees') p.own = cents(p.amt * biz.own) })
  // Money sent out that comes back (a funder's advances). Kept beside the expenses, never in them.
  const sent = []
  if (biz.fundings) for (let k = biz.fundings.from; k < 370; k += biz.fundings.every) { const d = cal.ago(k); if (d >= from) sent.push({ day: d, amt: Math.round(between(`f${d}`, ...biz.fundings.amt) / 1000) * 1000 }) }

  const jobs = [...(biz.jobs || []), ...(biz.rota || []).flatMap(([days, c, t, what, price, who, more]) => days.map((d) => ({ d, c, t, what, price, who, ...more })))]
    .map((j, i) => ({ id: `j${i}`, st: 'booked', ...j, day: when(j) })).sort(jobOrder)
  const rows = (biz.rows || []).map((r, i) => ({ id: `r${i}`, ...r, day: r.d != null || r.w != null ? when(r) : undefined }))
  const stock = (biz.stock || []).map((s) => ({ ...s, in: s.in && { ...s.in, day: when(s.in) } }))
  // Every delivery on its way has its bill on the list to pay.
  stock.forEach((s) => { if (s.in) { s.in.due = `in-${s.id}`; dues.push({ id: s.in.due, what: `${s.vendor}, ${s.name.toLowerCase()}`, amt: cents(s.in.n * s.cost), cat: biz.stockCat, day: cal.workday(plus(s.in.day, 9)) }) } })
  const id = (p) => (x, i) => ({ ...x, id: x.id || `${p}${i}` })
  const db = {
    people: biz.people || [], jobs, rows, stock, seats: biz.seats || [], bills,
    pays: pays.sort(byDay).map(id('p')), costs: costs.sort(byDay).map(id('e')), dues: dues.sort(byDay).map(id('q')),
    sent, bank: biz.bank, alerts: biz.alerts || [], match: biz.match || null, seq: 5000,
  }
  return { biz, cal, db }
}

/* ── Reading the lists ── */
export const owes = (db, c) => add(db.bills.filter((b) => b.c === c), 'left')
export const toCome = (db) => add(db.bills, 'left')
export const toPay = (db, until) => add(db.dues.filter((q) => !until || q.day <= until))
export const free = (db, s) => s.n - db.rows.filter((r) => r.hold !== false && r.items && !r.gone).reduce((n, r) => n + r.items.filter((x) => x[0] === s.id).reduce((a, x) => a + x[1], 0), 0)
const priceOf = (db, id) => db.stock.find((s) => s.id === id).price
// A row's money: what is left on its bill, the cost it stands for, what its items come to, or its own amount.
export const rowAmt = (db, r) => {
  if (r.bill) { const b = db.bills.find((x) => x.id === r.bill); return b ? b.left : 0 }
  if (r.due) { const q = db.dues.find((x) => x.id === r.due); return q ? q.amt : r.amt }
  if (r.items && r.amt == null) return cents(r.items.reduce((n, [id, k]) => n + k * priceOf(db, id), 0))
  return r.amt
}
// A row tied to a bill or a cost is finished when that is paid, wherever it was paid from.
export const rowStage = (db, r) => (r.bill && r.end && !db.bills.some((b) => b.id === r.bill && b.left > 0) ? r.end : r.due && r.end && !db.dues.some((q) => q.id === r.due) ? r.end : r.st)
// Money in by source, costs by kind. Unsorted and personal charges stay out of both.
export function profit(db, biz, when) {
  const pays = db.pays.filter((p) => inside(p.day, when)); const costs = db.costs.filter((e) => inside(e.day, when))
  const inn = Object.fromEntries(biz.srcs.map((k) => [k, add(pays.filter((p) => p.src === k))]))
  const out = Object.fromEntries(biz.cats.filter((k) => k !== 'Personal').map((k) => [k, add(costs.filter((e) => e.cat === k))]))
  const own = add(pays, 'own')
  const came = cents(Object.values(inn).reduce((a, b) => a + b, 0) - own); const spent = cents(Object.values(out).reduce((a, b) => a + b, 0))
  return { in: inn, out, own, came, spent, left: cents(came - spent) }
}

// What a config's own sentences may read, so a number said in words is the number on the screen.
export function look(biz, cal, db) {
  return {
    db, biz, cal, usd, plural, C: (id) => db.people.find((c) => c.id === id), owes: (c) => owes(db, c), toCome: toCome(db), toPay: toPay(db, plus(cal.today, 14)),
    profit: (m) => profit(db, biz, cal.months[m]), month: (m) => monthName(cal.months[m]), row: (id) => rowAmt(db, db.rows.find((r) => r.id === id)),
    stock: (id) => { const s = db.stock.find((x) => x.id === id); return { ...s, free: free(db, s) } },
  }
}
export const tell = (x, q) => (typeof x === 'function' ? q.cal.fill(x(q)) : x)

/* ── Changing them. Each takes the lists and gives back new ones, so a change can be taken back whole. ── */
const edit = (list, id, more) => list.map((x) => (x.id === id ? { ...x, ...more } : x))
// Puts a payment on the oldest bill first (or the one named), and says which bills it went to.
function apply(db, c, amt, bill) {
  let rest = amt; const al = []
  const mine = db.bills.filter((b) => b.c === c && b.left > 0).sort((a, b) => (a.id === bill ? -1 : b.id === bill ? 1 : byDay(a, b)))
  const took = Object.fromEntries(mine.map((b) => { const n = Math.min(b.left, rest); rest = cents(rest - n); if (n) al.push([b.id, n]); return [b.id, n] }))
  return [db.bills.map((b) => (took[b.id] ? { ...b, left: cents(b.left - took[b.id]) } : b)), al]
}
export function makeOps(biz, cal) {
  const o = {
    cal,
    fund: (db, { c, amt, back }) => ({ ...db, seq: db.seq + 1, bank: cents(db.bank - amt), sent: [...db.sent, { day: cal.today, c, amt }], bills: [...db.bills, { id: `b${db.seq}`, c, what: `Advance of ${usd(amt)}`, amt: back, left: back, day: cal.today, src: biz.src }] }),
    pay: (db, { c, amt, how, src, bill, name }) => {
      const [bills, al] = c ? apply(db, c, amt, bill) : [db.bills, []]
      const from = src || (al[0] && db.bills.find((b) => b.id === al[0][0]).src) || biz.src
      return { ...db, seq: db.seq + 1, bills, bank: cents(db.bank + amt), pays: [...db.pays, { id: `p${db.seq}`, c, name, amt, how, src: from, day: cal.today, al, ...(biz.own ? { own: cents(amt * biz.own) } : {}) }] }
    },
    // Money that is already in the bank: say whose it is. The bank does not move.
    claim: (db, id, c, bill) => { const p = db.pays.find((x) => x.id === id); const [bills, al] = apply(db, c, p.amt, bill); return { ...db, bills, pays: edit(db.pays, id, { c, al, from: p.name, wait: false }) } },
    unpay: (db, id) => {
      const p = db.pays.find((x) => x.id === id); const put = Object.fromEntries(p.al || [])
      return { ...db, bank: cents(db.bank - p.amt), pays: db.pays.filter((x) => x.id !== id), bills: db.bills.map((b) => (put[b.id] ? { ...b, left: cents(b.left + put[b.id]) } : b)) }
    },
    bill: (db, { c, what, amt, src, id }) => ({ ...db, seq: db.seq + 1, bills: [...db.bills, { id: id || `b${db.seq}`, c, what, amt, left: amt, day: cal.today, src: src || biz.src }] }),
    // What they will not be paid is taken off the bill, and was never counted as income.
    writeOff: (db, id, n) => ({ ...db, bills: db.bills.map((b) => (b.id === id ? { ...b, amt: cents(b.amt - n), left: cents(b.left - n) } : b)) }),
    cost: (db, { what, amt, cat, by }) => ({ ...db, seq: db.seq + 1, bank: cents(db.bank - amt), costs: [...db.costs, { id: `e${db.seq}`, what, amt, cat, by: by || 'bank', day: cal.today }] }),
    // A payout that came in with fees already taken out: the sale goes up, the fees show as costs, the bank stays where it is.
    split: (db, id, parts) => {
      const p = db.pays.find((x) => x.id === id); const more = add(parts)
      return { ...db, seq: db.seq + parts.length, pays: edit(db.pays, id, { amt: cents(p.amt + more), wait: false, took: more }), costs: [...db.costs, ...parts.map((x, i) => ({ id: `e${db.seq + i}`, day: p.day, by: 'payout', ...x }))] }
    },
    sort: (db, id, cat) => ({ ...db, costs: edit(db.costs, id, { cat }) }),
    due: (db, x) => ({ ...db, seq: db.seq + 1, dues: [...db.dues, { id: `q${db.seq}`, ...x }].sort(byDay) }),
    dueEdit: (db, id, more) => ({ ...db, dues: edit(db.dues, id, more).filter((q) => q.amt > 0) }),
    payDue: (db, id) => { const q = db.dues.find((x) => x.id === id); return q ? { ...o.cost(db, q), dues: db.dues.filter((x) => x.id !== id) } : db },
    row: (db, id, more) => ({ ...db, rows: edit(db.rows, id, more) }),
    addRow: (db, r) => ({ ...db, seq: db.seq + 1, rows: [{ id: `r${db.seq}`, ...r }, ...db.rows] }),
    job: (db, j) => ({ ...db, seq: db.seq + 1, jobs: [...db.jobs, { id: `j${db.seq}`, st: 'booked', ...j }].sort(jobOrder) }),
    jobEdit: (db, id, more) => ({ ...db, jobs: edit(db.jobs, id, more).sort(jobOrder) }),
    dropJob: (db, id) => ({ ...db, jobs: db.jobs.filter((j) => j.id !== id) }),
    person: (db, p) => ({ ...db, seq: db.seq + 1, people: [...db.people, { id: `c${db.seq}`, ...p }] }),
    personEdit: (db, id, more) => ({ ...db, people: edit(db.people, id, more) }),
    use: (db, id, n = 1) => ({ ...db, people: db.people.map((c) => (c.id === id && c.meter ? { ...c, meter: { ...c.meter, used: c.meter.used + n } } : c)) }),
    stock: (db, id, n) => ({ ...db, stock: db.stock.map((s) => (s.id === id ? { ...s, n: s.n + n } : s)) }),
    // Order more: it shows as coming in, and its cost joins the bills to pay.
    reorder: (db, id, n) => {
      const s = db.stock.find((x) => x.id === id); const d = cal.ahead[s.lead || 5]
      const next = o.due(db, { what: s.vendor, amt: cents(n * s.cost), cat: biz.stockCat, day: cal.workday(plus(d, 14)), for: id })
      return { ...next, stock: edit(next.stock, id, { in: { n, day: d, due: next.dues.find((q) => q.for === id && q.id === `q${db.seq}`).id } }) }
    },
    // Count a delivery in. Fewer pieces than billed takes the missing ones off that supplier's bill.
    countIn: (db, id, n) => {
      const s = db.stock.find((x) => x.id === id); const q = db.dues.find((x) => x.id === s.in.due)
      const next = n < s.in.n && q ? o.dueEdit(db, q.id, { amt: cents(q.amt - (s.in.n - n) * s.cost) }) : db
      return { ...next, stock: edit(next.stock, id, { n: s.n + n, in: null }) }
    },
    // An order goes out: pieces leave the shelf, never more than are there, and what went out is what is billed.
    ship: (db, id, to, bill) => {
      const r = db.rows.find((x) => x.id === id)
      const sent = r.items.map(([k, n]) => [k, Math.min(n, Math.max(0, db.stock.find((s) => s.id === k).n))]).filter((x) => x[1] > 0)
      let next = { ...db, rows: edit(db.rows, id, { st: to, items: sent, gone: true }) }
      sent.forEach(([k, n]) => { next = o.stock(next, k, -n) })
      const amt = rowAmt(next, next.rows.find((x) => x.id === id))
      return bill ? o.bill(next, { c: r.c, what: `Order, ${sent.reduce((n, x) => n + x[1], 0)} ${biz.unit || 'cases'}`, amt, src: r.src }) : next
    },
    // A seat goes to the first child waiting, with the deposit on the family's account.
    seat: (db, id) => {
      const k = db.seats.find((x) => x.id === id); const [kid, ...rest] = k.wait
      const c = kid.c || `c${db.seq}`
      const people = db.people.some((p) => p.id === c) ? db.people : [...db.people, { id: c, name: kid.family, short: kid.family, phone: kid.phone, note: `${kid.name}, ${k.name}`, last: '' }]
      return o.bill({ ...db, people, seats: edit(db.seats, id, { kids: k.kids + 1, wait: rest }) }, { c, what: `Deposit, ${k.name}`, amt: biz.deposit })
    },
    alertDone: (db, id) => ({ ...db, alerts: db.alerts.filter((a) => a.id !== id) }),
    matchDone: (db) => ({ ...db, match: null }),
  }
  return o
}
