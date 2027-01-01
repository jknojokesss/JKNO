// Sample for a one-person personal training business (Tarrow Training, invented).
//
// The trainer this was drawn for pays for a booking app, keeps the money in Google
// Sheets, and has no QuickBooks. So nothing here mentions QuickBooks: the portal is
// where the money is kept. It does the booking too (book, move, cancel, repeat every
// week, reminders, services, time between sessions, late cancels, and a page where
// clients book, move and cancel for themselves), so the app can go.
//
// Trainers sell blocks of sessions, and the question they keep answering is "how
// many do I have left?". The punch card is that answer. Same navy and blue as
// /wickham: blue means tap, orange means it needs her, nothing else uses either.
//
// Every number on every screen is worked out from four lists: sessions, packs,
// payments and costs. Don't type a total in by hand; it will disagree with another
// screen after one tap.
//
// The WhatsApp section on Today is a picture of what it does, not a second place
// to click around in (same as /wickham). Nothing here is connected to anything.
// It opens on the visitor's own date, always at 9:20 in the morning. It used to be pinned to
// one day, and the first question anyone asked was why it said December 30. Everything with a
// date in it is built by setDate() from the day it is given: who trains on which weekday stays
// put, and the story (who owes, whose pack is running out) is the same whatever the day.
import { useCallback, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import SampleHead from '../components/SampleHead'
import DemoFontLinks from '../components/DemoFontLinks'
import DemoLobby from '../components/DemoLobby'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI } from '../lib/demoFonts'

const FIRST = '2026-12-30' // what the server draws, hidden, until the visitor's date is known
const NOW = 560
let TODAY, DAYS, LAST, WEEKS, NEXT, MONTHS12, NOWM, START // all set by setDate()
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const at = (d) => new Date(`${d}T12:00:00Z`)
const plus = (d, n) => new Date(at(d).getTime() + n * 864e5).toISOString().slice(0, 10)
const weekday = (d) => WD[at(d).getUTCDay()]
const short = (d) => `${MON[at(d).getUTCMonth()]} ${at(d).getUTCDate()}`
const dayName = (d) => (d === TODAY ? 'Today' : d === DAYS[1] ? 'Tomorrow' : `${weekday(d)}, ${short(d)}`)
const digits = (x) => (x || '').replace(/\D/g, '').slice(-10)
const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`
const usd = (n) => (n < 0 ? '-$' : '$') + Math.abs(Number(n || 0)).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n || 0)) ? 0 : 2, maximumFractionDigits: 2 })
const first = (c) => c.name.split(' ')[0]
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const add = (list, k) => Math.round(list.reduce((n, x) => n + Number(x[k] || 0), 0) * 100) / 100
const HOW = ['Zelle', 'Card', 'Cash']
const CATS = ['Studio', 'Equipment', 'Supplies', 'Gas', 'Apps', 'Insurance', 'Classes', 'Personal']
const HOURS = { 0: [480, 780], 1: [360, 1200], 2: [360, 1200], 3: [360, 1200], 4: [360, 1200], 5: [420, 720], 6: null }
const order = (list) => [...list].sort((a, b) => (a.day === b.day ? a.t - b.t : a.day < b.day ? -1 : 1))
// Start times still free on a day: inside her hours, not in the past, not on top of another session.
const free = (db, d, len = 60, skip) => {
  const h = db.hours[at(d).getUTCDay()]
  if (!h || db.off.includes(d) || d < TODAY) return []
  // Time between sessions counts on both sides: to pack up after one and to get to the next.
  const busy = [...db.sessions.filter((s) => s.day === d && s.st === 'booked' && s.id !== skip).map((s) => [s.t - db.gap, s.t + s.len + db.gap]), ...db.blocks.filter((b) => b.day === d).map((b) => [b.from, b.to])]
  const out = []
  for (let t = h[0]; t + len <= h[1]; t += 30) if ((d > TODAY || t > NOW) && busy.every(([a, b]) => t + len <= a || t >= b)) out.push(t)
  return out
}
// What she sells. A regular keeps their own price for their usual session, so a new price here only reaches new people.
const SERVICES = [{ id: 'one', name: 'One on one', len: 60, price: 85 }, { id: 'pair', name: 'With a friend', len: 60, price: 120 }, { id: 'half', name: 'Half hour', len: 30, price: 50 }]
const service = (db, id) => db.services.find((v) => v.id === id) || db.services[0]
const priceFor = (db, c, id) => (c && c.svc === id ? c.rate : service(db, id).price)
// A pack only covers the kind of session it was sold for.
const covered = (c, x, s) => x.left > 0 && s.svc === c.svc
const late = (db, s) => db.late > 0 && (at(s.day) - at(TODAY)) / 6e4 + s.t - NOW < db.late * 60
const openDays = (db) => {
  const on = [0, 1, 2, 3, 4, 5, 6].filter((n) => db.hours[n])
  const run = on.length > 2 && on[on.length - 1] - on[0] === on.length - 1
  return on.length === 7 ? 'Every day' : run ? `${WD[on[0]]} to ${WD[on[on.length - 1]]}` : on.map((n) => WD[n].slice(0, 3)).join(', ') || 'Closed all week'
}
const lateRule = (db) => (!db.late ? 'Never charged' : db.lateDo === 'ask' ? `Less than ${db.late} hours ahead, you decide` : `Less than ${db.late} hours ahead is charged`)
// A reminder is only "sent" once its time has passed, and never for a session booked after that.
const reminder = (db, s) => {
  const { when, by } = db.ping
  if (when === 'Off') return ''
  const night = when === 'The night before'
  if (night ? s.day <= TODAY : s.day === TODAY && s.t - 120 <= NOW) return s.added ? 'Booked too late for a reminder.' : `Reminder sent by ${by}.`
  return night ? `Reminder goes out ${s.day === DAYS[1] ? 'tonight' : 'the night before'}.` : `Reminder goes out at ${clock(s.t - 120)}${s.day === TODAY ? ' today' : ''}.`
}
const PRICE = { 10: 750, 5: 400 }

// when: [weekday, minutes]. since: how many months back they started. pays: how, and for how many sessions at a time.
// Pack people: size, how many of the current one are used today, and what was paid on it if not all.
// open: the last sessions they haven't paid for.
const CLIENTS = [
  { id: 'dana', since: 11, pays: 'Zelle', pack: [10, 3], name: 'Dana Whitlock', phone: '(732) 555-0112', rate: 85, when: [[1, 360], [3, 360]], place: 'Studio', note: 'Training for a 10K in March', last: 'Deadlift 3 sets of 8 at 95' },
  { id: 'rina', since: 11, pays: 'Zelle', by: 2, name: 'Rina Castell', phone: '(732) 555-0127', rate: 85, when: [[1, 450], [3, 450]], place: 'Studio', note: 'Likes to start with a long warm-up', last: 'First full push-ups, 3 in a row' },
  { id: 'molly', since: 9, pays: 'Zelle', pack: [10, 9], name: 'Molly Ferris', phone: '(732) 555-0139', rate: 85, when: [[1, 570], [3, 570]], place: 'Studio', note: 'Left knee. No jumping', last: 'Squats 3 sets of 8 at 65. Go up to 70' },
  { id: 'shira', since: 7, pays: 'Card', pack: [10, 8], name: 'Shira Lang', phone: '(732) 555-0144', rate: 85, when: [[3, 660], [0, 630]], place: 'Her home', addr: '18 Alder Court', note: 'Bring the long bands', last: 'Rows felt easy. Use the heavy band' },
  { id: 'josh', since: 10, pays: 'Card', by: 2, open: 3, name: 'Josh Pruett', phone: '(732) 555-0158', rate: 85, when: [[1, 1050], [3, 1050]], place: 'Studio', note: 'Often runs 10 minutes late', last: 'Bench 3 sets of 10 at 115' },
  { id: 'roth', since: 11, pays: 'Card', by: 1, name: 'Ben and Tali Hale', phone: '(732) 555-0163', rate: 120, when: [[3, 1125], [5, 630]], place: 'Studio', note: 'They train together, one price', last: 'Partner circuit, 4 rounds' },
  { id: 'priya', since: 2, pays: 'Card', pack: [10, 9, 400], name: 'Priya Desmond', phone: '(732) 555-0171', rate: 85, when: [[2, 480], [4, 480]], place: 'Studio', note: 'Back at it after a year off', last: 'Plank, one minute' },
  { id: 'gail', since: 11, pays: 'Zelle', by: 2, open: 2, name: 'Gail Brenner', phone: '(732) 555-0185', rate: 85, when: [[2, 600], [4, 600]], place: 'Studio', note: 'Her husband Dov sends the Zelle', last: 'Step-ups with two 10s' },
  { id: 'nate', since: 4, pays: 'Cash', by: 1, open: 1, name: 'Nate Oakes', phone: '(732) 555-0190', rate: 85, when: [[2, 1080], [4, 1080]], place: 'Studio', note: 'Text him the night before', last: 'Pull-ups, 5 then 4 then 3' },
  { id: 'esther', since: 3, pays: 'Cash', pack: [5, 3], name: 'Esther Vance', phone: '(732) 555-0106', rate: 85, when: [[5, 450]], place: 'Studio', note: 'Pays in cash', last: 'Hip work and a long stretch' },
  { id: 'abby', since: 8, pays: 'Zelle', by: 2, name: 'Abby Lindqvist', phone: '(732) 555-0119', rate: 85, when: [[5, 540], [0, 540]], place: 'Studio', note: 'Wants to do a pull-up by summer', last: 'Hung from the bar for 40 seconds' },
].map((c) => ({ svc: c.id === 'roth' ? 'pair' : 'one', ...c }))
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthName = (m) => MONTHS[Number(m.slice(5)) - 1]
const monthYear = (m) => monthName(m) + (m.slice(0, 4) === TODAY.slice(0, 4) ? '' : ` ${m.slice(0, 4)}`)
const back = (m, n) => { const i = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 - n; return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}` }
const inside = (d, when) => when === 'year' || d.slice(0, 7) === when
const lump = (t) => [...t].reduce((h, x) => (h * 31 + x.charCodeAt(0)) % 9973, 7) // the same odd number for the same words, every time
// The health form each client signs before the first session. Nate never sent his back.
const HURT = { molly: 'Left knee, since last spring', priya: 'No, just out of shape' }

// Twelve months of sessions, packs, payments and charges, ending on the day given.
function setDate(today) {
  TODAY = today
  DAYS = [0, 1, 2, 3, 4, 5, 6].map((n) => plus(TODAY, n))
  const sunday = plus(TODAY, -at(TODAY).getUTCDay())
  WEEKS = [0, 1, 2, 3, 4].map((n) => plus(sunday, n * 7)) // the calendar opens five weeks, and weekly sessions are filled in up to the last
  LAST = plus(WEEKS[4], 6)
  NEXT = Array.from({ length: 31 }, (_, i) => plus(TODAY, i)).filter((d) => d <= LAST)
  NOWM = TODAY.slice(0, 7)
  MONTHS12 = Array.from({ length: 12 }, (_, i) => back(NOWM, i))

  let sessions = []; const packs = []; const pays = []; const forms = {}
  CLIENTS.forEach((c) => {
    const mine = []
    for (let d = `${back(NOWM, c.since)}-01`; d <= LAST; d = plus(d, 1)) {
      c.when.forEach(([w, t]) => {
        if (w !== at(d).getUTCDay()) return
        if (d < plus(TODAY, -14) && lump(c.id + d) % 10 === 0) return // now and then somebody skips one
        const over = d < TODAY || (d === TODAY && t + 60 <= NOW)
        mine.push({ id: `${c.id}-${d}`, c: c.id, day: d, t, len: 60, svc: c.svc, price: c.rate, wk: true, st: over ? 'done' : 'booked', charge: false, pack: over && !!c.pack })
      })
    }
    let over = mine.filter((s) => s.st === 'done')
    if (c.pack) {
      // Start a few sessions in, so the pack in use today is exactly as full as it should be.
      const [size, used, paid] = c.pack
      const skip = (((over.length - used) % size) + size) % size
      over = over.slice(skip); mine.splice(0, skip)
      for (let i = 0; i < over.length; i += size) {
        const last = i + size >= over.length
        packs.push({ c: c.id, size, price: PRICE[size], day: over[i].day })
        pays.push({ c: c.id, day: over[i].day, amt: last && paid ? paid : PRICE[size], how: c.pays })
      }
    } else {
      const done = over.slice(0, over.length - (c.open || (c.id === 'rina' ? 1 : 0)))
      for (let i = done.length; i > 0; i -= c.by) { const some = done.slice(Math.max(0, i - c.by), i); pays.push({ c: c.id, day: some[some.length - 1].day, amt: some.length * c.rate, how: c.pays }) }
    }
    if (c.id === 'nate') Object.assign(over[over.length - 1], { st: 'missed', charge: true })
    else forms[c.id] = { day: mine[0].day, hurt: HURT[c.id] || 'No', heart: 'No' }
    sessions.push(...mine)
  })
  // Rina paid this morning, by a message to the bot. Dov's Zelle is his wife's two sessions, and waits for a yes.
  pays.push({ c: 'rina', day: TODAY, amt: 85, how: 'Cash', wa: true }, { c: null, day: plus(TODAY, -1), amt: 170, how: 'Zelle', from: 'Dov Brenner', fits: 'gail' })

  // Bills that come every month, then the odd ones by how many days ago they were.
  const costs = []
  MONTHS12.forEach((m, i) => [['01', `Studio room, ${monthName(m)}`, i > 5 ? 600 : 650, 'Studio'], ['02', 'Trainer insurance', 34, 'Insurance'], ['03', 'Business phone line', 30, 'Apps'], ['14', 'Music for sessions', 11, 'Apps'],
    ...['06', '15', '23'].map((d) => [d, 'Gas', 31 + (lump(m + d) % 1400) / 100, 'Gas'])].forEach(([d, ...x]) => costs.push([`${m}-${d}`, ...x])))
  ;[[3, 'Towels', 36.45, 'Supplies'], [13, 'First aid class', 80, 'Classes'], [21, 'Two kettlebells', 128.5, 'Equipment'], [66, 'Resistance bands', 48.2, 'Supplies'], [97, 'Cleaning supplies', 27.6, 'Supplies'], [128, 'Adjustable bench', 164.99, 'Equipment'], [181, 'Strength workshop', 145, 'Classes'], [214, 'Mats', 96.5, 'Equipment'], [290, 'Dumbbell set', 212, 'Equipment'],
    [2, 'SP ACTIVE GEAR 8841', 64.18, null], [1, 'CORNER MKT 0217', 41.75, null]].forEach(([n, ...x]) => costs.push([plus(TODAY, -n), ...x]))

  // Opens with one cancellation already in, so the alert and the freed time are there to see.
  sessions = order(sessions)
  const gone = sessions.find((s) => s.c === 'abby' && s.day >= plus(TODAY, 2))
  const byDay = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)
  START = {
    news: [{ id: 'n0', c: 'abby', what: 'cancelled', s: `${dayName(gone.day)} at ${clock(gone.t)} is open again. No charge.`, day: gone.day, t: gone.t }],
    clients: CLIENTS, packs, sessions: sessions.filter((s) => s !== gone), forms,
    pays: pays.sort(byDay).map((p, i) => ({ id: `p${i}`, ...p })),
    costs: costs.filter(([d]) => d <= TODAY && d.slice(0, 7) >= MONTHS12[11]).map(([day, what, amt, cat]) => ({ day, what, amt, cat, by: 'card' })).sort(byDay).map((e, i) => ({ id: `e${i}`, ...e })),
    hours: HOURS, off: [], blocks: [], gap: 15, late: 24, lateDo: 'charge', services: SERVICES, ping: { when: 'The night before', by: 'WhatsApp' }, seq: 5000,
  }
}
const cents = (n) => Math.round(n * 100) / 100
const sum = (o) => cents(Object.values(o).reduce((a, b) => a + b, 0))
// Profit and loss for a month, or for the last twelve when when is 'year', from the payments and charges themselves.
// Money counts on the day it moves; personal and unsorted charges stay out, here and in the download.
const profit = (db, when) => {
  const pays = db.pays.filter((p) => inside(p.day, when)); const costs = db.costs.filter((e) => inside(e.day, when))
  const inn = Object.fromEntries(HOW.map((h) => [h, add(pays.filter((p) => p.how === h), 'amt')]))
  const out = Object.fromEntries(CATS.filter((k) => k !== 'Personal').map((k) => [k, add(costs.filter((e) => e.cat === k), 'amt')]))
  return { in: inn, out, came: sum(inn), spent: sum(out), left: cents(sum(inn) - sum(out)) }
}
setDate(FIRST)

// One client's standing. Sessions off a pack are paid for by the pack; the rest are charged one by one.
function standing(db, c) {
  const mine = db.sessions.filter((s) => s.c === c.id)
  const counted = mine.filter((s) => s.st === 'done' || (s.st === 'missed' && s.charge))
  const packs = db.packs.filter((p) => p.c === c.id)
  const used = counted.filter((s) => s.pack).length
  const singles = counted.filter((s) => !s.pack)
  // Payments clear the oldest charge first, so what is left over says exactly which sessions or pack are unpaid.
  const charges = order([...singles.map((s) => ({ day: s.day, t: s.t, amt: s.price, s })), ...packs.map((p) => ({ day: p.day, t: p.day === TODAY ? 1440 : 0, amt: p.price, p }))])
  let money = add(db.pays.filter((p) => p.c === c.id), 'amt')
  const owes = Math.round((add(charges, 'amt') - money) * 100) / 100
  const open = []
  let packOwes = 0
  let packSize = 0
  for (const g of charges) {
    const short1 = Math.round((g.amt - Math.max(0, money)) * 100) / 100
    money -= g.amt
    if (short1 <= 0) continue
    if (g.s) open.push(g.s)
    else { packOwes += short1; packSize = g.p.size }
  }
  const cap = add(packs, 'size')
  // The card in use: the first one that still has a free spot, or the last one when all are full.
  let before = 0
  let card = packs[0]
  for (const p of packs) { card = p; if (used < before + p.size) break; before += p.size }
  if (card && used >= cap) before = cap - card.size
  return { owes, card, punched: card ? used - before : 0, left: cap - used, mine, open, packOwes, packSize, next: mine.find((s) => s.st === 'booked') }
}

// One rule for the whole page: if it can be tapped it has a blue edge and a lighter fill (or is solid blue), and rows that
// open something also get a blue arrow. Anything else is plain text on the background, never blue and never boxed.
const CSS = `
*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}
html body{background:#081627}
.tr{--bg:#081627;--panel:#0E2138;--deep:#050F1C;--ink:#F3F6FB;--mut:#B9C7DA;--line:#22395A;--line2:#34537C;--tap:#2F6FE4;--go:#8DB8FF;--soft:#1C3F6E;--edge:#6FA0EC;--box:#142D4E;--owe:#FFB184;--or:#F5935A;
 color:var(--ink);background:var(--bg);font:400 17px/1.45 ${DEMO_UI};display:flex;flex-direction:column;height:calc(100vh - var(--top,57px));height:calc(100dvh - var(--top,57px));overflow:hidden}
.tr button,.tr input,.tr select,.tr textarea{font:inherit;color:inherit}
.tr button{cursor:pointer;background:none;border:0;text-align:left}
.tr :is(button,a,input,select,textarea):focus-visible{outline:3px solid #8DB8FF;outline-offset:2px}
.tr :is(h1,h2,h3,.tr-nm,.tr-sum){color:var(--ink)}
.tr h1{font-size:30px;font-weight:590;letter-spacing:-.02em;line-height:1.1}
.tr h2{font-size:19px;font-weight:590;letter-spacing:-.01em;line-height:1.25;margin:32px 0 10px;display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.tr p{color:var(--mut)}.tr h1+p{margin-top:6px}
.tr-body{flex:1;min-height:0;display:flex}
.tr-side{display:none}
.tr-main{flex:1;min-width:0;overflow-y:auto;padding:22px 18px 36px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.tr .mobilenav::after{display:none}
.tr .mobilenav{-webkit-mask:none!important;mask:none!important;flex:none;display:grid;grid-template-columns:repeat(5,1fr);background:var(--deep);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.tr .mobilenav button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px 10px;color:var(--mut);position:relative;min-height:60px}
.tr .mobilenav svg{width:24px;height:24px}
.tr .mobilenav .on{color:var(--go);font-weight:590}
.tr .mobilenav .on::before{content:"";position:absolute;top:-1px;left:22%;right:22%;height:3px;background:var(--tap);border-radius:0 0 3px 3px}
.tr .mobilenav i{position:absolute;top:8px;left:calc(50% + 11px);width:9px;height:9px;border-radius:50%;background:var(--or);font-size:0}
.tr .jk-rail nav button i{margin-left:auto;min-width:20px;padding:0 6px;border-radius:10px;background:var(--or);color:#07142A;font:600 12.5px/20px ${DEMO_UI};text-align:center}
/* buttons */
.tr .btn{min-height:48px;border-radius:6px;padding:11px 18px;font-weight:590;line-height:1.25;border:1.5px solid var(--edge);background:var(--soft);color:#fff;text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.tr .btn:hover{background:#28558F}
.tr .btn.w{background:var(--tap);border-color:var(--tap);color:#fff}.tr .btn.w:hover{background:#2660CC}
.tr .btn[disabled]{opacity:.45;cursor:default}
.tr .btn svg{width:20px;height:20px;flex:none}
.tr .grow{flex:1}
.tr-btns{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.tr .link,.tr .tr-tab button,.tr .tr-back{display:inline-block;border:1.5px solid var(--edge);border-radius:6px;background:var(--soft);color:#fff;font-weight:550;padding:8px 14px;min-height:42px}
.tr :is(.link,.tr-tab button,.tr-back):hover{background:#28558F}.tr-list+.link,.tr-tab+.link{margin-top:12px}
/* the pack: marks only, nothing here looks like a button or a checkbox */
.tr-punch{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;margin-top:14px;max-width:420px}
.tr-punch i{height:10px;border-radius:2px;background:#3A4F6C}
.tr-punch i.on{background:#C5D2E4}
.tr-punch i.new{animation:trpunch .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes trpunch{from{transform:scaleX(.1);opacity:0}}
.tr-card{margin-top:20px}
.tr-card p{color:#D3DCE9}
.tr-nm{display:block;font-size:27px;font-weight:590;letter-spacing:-.02em;line-height:1.15;margin:2px 0 6px}
.tr button.tr-nm{font-size:24px;font-weight:590;line-height:1.15;width:100%;min-height:52px;display:flex;justify-content:space-between;align-items:center;margin:8px 0 10px;padding:8px 14px;background:var(--box);border:1.5px solid var(--edge);border-radius:8px}.tr button.tr-nm:hover{background:var(--soft)}.tr button.tr-nm::after{content:"›";color:var(--go);font-size:28px;line-height:1}
.tr-card .left{display:flex;justify-content:space-between;gap:12px;font-weight:590;color:var(--ink);margin-top:14px}
.tr-card .left+.tr-punch{margin-top:10px}
.tr-card .say{margin-top:8px}
/* week */
.tr-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:18px}
.tr-week button{text-align:center;padding:8px 0 7px;border-radius:6px;font-size:14px;color:#D3DCE9;border:1.5px solid var(--edge);background:var(--box);min-height:76px}
.tr-week b{display:block;font-size:20px;font-weight:590;color:var(--ink);line-height:1.25}
.tr-week small{font-size:13px;display:block;min-height:18px}
.tr-week .on,.tr-week .on b{background:var(--tap);color:#fff}.tr-week .on{border-color:#fff}
.tr-weeknav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}
.tr-weeknav b{font-weight:590;font-size:18px}.tr .tr-weeknav .btn{width:48px;padding:0;font-size:24px}
.tr-grid{display:none}
/* rows */
.tr-list{border-top:1px solid var(--line2)}.tr-list>:last-child{border-bottom:1px solid var(--line2)}
.tr-list:has(>button.tr-row,>.tr-who>button.tr-row){background:var(--box);border:1.5px solid var(--edge);border-radius:8px;overflow:hidden}.tr-list:has(>button.tr-row,>.tr-who>button.tr-row)>:last-child{border-bottom:0}
.tr-list:has(>button.tr-row,>.tr-who>button.tr-row)>*+*{border-top:1px solid #47689A!important}
button.tr-row,.tr-who:has(>button.tr-row)>.tr-btns{padding-left:14px!important;padding-right:14px!important}
.tr-list>*+:not(.tr-btns){border-top:1px solid var(--line)!important}
.tr-row{display:grid;grid-template-columns:minmax(0,1fr) auto 12px;gap:1px 12px;width:100%;padding:13px 0;align-items:baseline}
.tr-row.t{grid-template-columns:80px minmax(0,1fr) auto 12px}
.tr-row.flat{grid-template-columns:minmax(0,1fr) auto}
button.tr-row:hover{background:var(--soft)}
.tr-row b{font-weight:590;font-size:18px;overflow-wrap:anywhere}
.tr-row time{white-space:nowrap}
.tr-row em{font-style:normal;white-space:nowrap}
.tr-row small{font-size:15.5px;color:var(--mut);grid-column:1/-2}.tr-row.t small{grid-column:2/-2}.tr-row.flat small{grid-column:1/-1}
button.tr-row::after{content:"›";grid-column:-2/-1;grid-row:1/span 2;align-self:center;color:var(--go);font-size:28px;line-height:1;text-align:right}
.tr-row.past time,.tr-row.past b{color:var(--mut);font-weight:500}
.tr .owe{color:var(--owe);font-weight:590}
.tr-who .tr-btns{padding:0 0 13px;margin:0}.tr-who .btn{min-height:44px;padding:9px 16px}.tr-who:has(>button.tr-row) .btn{background:#28558F}
.tr-who .tr-row{padding-bottom:9px}
.tr-kv{display:flex;justify-content:space-between;gap:16px;padding:11px 0}
.tr-kv span{color:var(--mut)}.tr-kv b{font-weight:590;text-align:right}
.tr-news .tr-who>:first-child{display:block;font-weight:590;font-size:18px;padding:13px 0 0}.tr-news p{padding:2px 0 10px}.tr h1+p+.tr-news{margin-top:20px}
.tr-sum{font-size:22px;font-weight:590!important}
/* profit and loss */
.tr .tr-when{width:auto;padding-right:38px}
.tr-pl .tr-kv{padding:7px 0}.tr-pl h2{margin:22px 0 4px}.tr-head+.tr-cols .tr-pl>h2:first-child{margin-top:0}
.tr-kv.tot{border-top:1px solid var(--line2);padding-top:10px}.tr-kv.tot span{color:var(--ink);font-weight:590}
.tr-pl .net{border-top:3px double #7C93B5;margin-top:18px;padding:12px 0;align-items:baseline;font-size:24px}.tr-pl .net span{color:var(--ink);font-weight:590}
.tr-tab{width:100%;border-collapse:collapse}.tr-tab :is(th,td){text-align:right;padding:10px 0;border-bottom:1px solid var(--line);font-weight:400}.tr-tab thead th{color:var(--mut);font-size:15px;padding:0 0 6px}.tr-tab th:first-child{text-align:left}.tr-tab td:last-child{font-weight:590}.tr .tr-tab button{min-width:58px;min-height:36px;padding:5px 12px;text-align:center}.tr-tab :is(td,tbody th){padding:6px 0}
/* whatsapp, closed off from the portal */
.tr-wa{margin-top:34px;border:1.5px solid #008069;border-radius:8px;overflow:hidden}
.tr .tr-wa h2{margin:0;padding:12px 16px;background:#008069;color:#fff;font-size:18px}
.wa-chat{padding:14px 16px 16px;background:#EFEAE2;color:#111B21;display:flex;flex-direction:column;gap:8px}
.wa-b{position:relative;max-width:90%;width:fit-content;padding:9px 12px 25px;border-radius:9px;border-top-left-radius:0;background:#fff;box-shadow:0 1px 1px rgba(11,20,26,.16);line-height:1.4}
.wa-b.me{margin-left:auto;background:#D9FDD3;border-radius:9px;border-top-right-radius:0;min-width:120px}
.wa-b u{display:block;color:#0A6FA3}.tr button.wa-b{background:#fff;width:100%;max-width:90%}
.wa-t{position:absolute;right:10px;bottom:5px;font-size:13px;line-height:1.2;color:#54656F;white-space:nowrap}
.tr .wa-save{display:block;width:100%;background:var(--soft);padding:13px 16px;border-top:1.5px solid var(--edge)}.tr .wa-save:hover{background:#28558F}
.wa-save small{display:block;font-size:15px;color:var(--mut)}.wa-save strong{display:flex;justify-content:space-between;gap:12px;font-weight:590;font-size:18px}
.wa-save strong span{color:var(--go);font-size:26px;line-height:1}
/* client */
.tr .tr-back{margin-bottom:16px}
.tr-foot{position:sticky;bottom:-36px;margin:26px -18px -36px;padding:12px 18px 14px;background:var(--bg);border-top:1px solid var(--line);display:flex;gap:10px}.tr-foot .btn{flex:1}
.tr .tr-do{display:none}
.tr-chips{display:flex;flex-wrap:wrap;gap:8px;padding:2px 14px 14px}
.tr .chip{background:var(--soft);border:1.5px solid var(--edge);border-radius:6px;padding:9px 16px;min-height:44px;color:#fff;font-weight:550}
.tr .chip:hover{background:#28558F}.tr .chip.on{background:var(--tap);border-color:#fff}
.tr :is(input,select,textarea){width:100%;min-height:50px;border-radius:6px;border:1.5px solid #7F93B0;background:var(--deep);padding:11px 14px;font-size:17px}
.tr textarea{display:block;min-height:128px;resize:vertical;line-height:1.45}
.tr select{appearance:none;background:var(--soft) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%238DB8FF' stroke-width='2'%3E%3Cpath d='M1 1l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center;border-color:var(--edge)}
.tr ::placeholder{color:#94A2B8;opacity:1}
.tr-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}
/* sheet and notice */
.tr-veil{position:fixed;inset:0;z-index:40;background:rgba(3,9,18,.66);display:flex;align-items:flex-end}
.tr-sheet{width:100%;max-height:92dvh;overflow-y:auto;background:#0D2039;border:1px solid #47689A;border-radius:12px 12px 0 0;padding:22px 18px calc(18px + env(safe-area-inset-bottom))}
.tr-sheet h3{font-size:23px;font-weight:590;letter-spacing:-.02em;line-height:1.2}
.tr-sheet h3+p{margin-top:5px}
.tr-sheet label,.tr-lab{display:block;margin-top:16px;color:var(--mut);font-size:16px}
.tr-sheet label>*{margin-top:5px}
/* what a client sees: its own header, so it is never taken for the portal */
.tr-pub{padding:0!important}.tr-pub>p{background:#234A7E;color:#fff;padding:12px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px;position:sticky;top:0;z-index:1}
.tr .tr-pub>p button{color:#fff;font-weight:590;min-height:40px;border:1.5px solid #fff;border-radius:6px;padding:6px 14px}.tr-pub>div{padding:22px 18px 24px}
.tr-offer .link{margin-top:10px}.tr-sheet h3+.tr-pick{margin-top:14px}.tr-sheet select{color:#fff}
.tr-offer{border-top:1px solid var(--line);margin-top:16px}.tr-offer:first-of-type{border:0;margin-top:0}
.tr-part{margin-top:14px;color:var(--mut);font-size:16px}
.tr-times{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px}.tr .tr-times .chip{padding:9px 4px;text-align:center}
.tr-hours{display:grid;grid-template-columns:52px 1fr 1fr;gap:8px 10px;align-items:center;margin-top:14px}
.tr-sign{display:block;width:100%;height:130px;border:1.5px solid #7F93B0;border-radius:6px;touch-action:none;cursor:crosshair;background:var(--deep)}
.tr-signed{display:block;height:70px;max-width:100%}
.tr-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tr-pick{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.tr-pick .chip{flex:1 1 auto;text-align:center;min-height:48px}
.tr-send{display:grid;gap:10px;margin-top:16px}
.tr-note{position:fixed;z-index:50;left:12px;right:12px;bottom:calc(72px + env(safe-area-inset-bottom));background:#F3F6FB;color:#07142A;border-radius:8px;padding:13px 16px;box-shadow:0 12px 40px rgba(0,0,0,.45);display:flex;justify-content:space-between;gap:14px;align-items:center;animation:trin .25s ease-out}
@keyframes trin{from{transform:translateY(14px);opacity:0}}
.tr-body:has(.tr-foot)~.tr-note{bottom:calc(146px + env(safe-area-inset-bottom))}
.tr-note b{display:block;font-weight:590}.tr-note span{font-size:16px;color:#33455F}
.tr .tr-note button{color:#0B3E8F;font-weight:590;min-height:44px;padding:4px 12px;border:1.5px solid #2F6FE4;border-radius:6px}
.tr-note div+div{display:flex;gap:8px;flex:none}
.tr-tag{font-size:15.5px;margin-top:30px}
@media(max-width:380px){.tr-row.t{grid-template-columns:74px minmax(0,1fr) auto 12px}}
@media(min-width:600px){.tr-main{padding:28px 32px 40px}.tr-foot{margin:26px -32px -40px;padding:12px 32px 14px;bottom:-40px}
 .tr-veil{align-items:center;justify-content:center}.tr-sheet{width:480px;border-radius:12px;padding:26px}.tr-note{left:auto;right:20px;width:400px}}
@media(min-width:861px){
 .tr-news .tr-who{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center}.tr-news p{padding-bottom:13px}.tr-news .tr-btns{grid-column:2;grid-row:1/span 2;padding:0}.tr-news .btn{flex:none}
 .tr{font-size:16px}.tr .mobilenav{display:none}
 .tr-side{display:flex;flex-direction:column;width:200px;flex:none;padding:20px 12px;overflow-y:auto}
 .tr-main{padding:30px clamp(24px,4vw,56px) 44px}.tr-main>*{max-width:1080px}
 .tr-foot{display:none}.tr .tr-do{display:inline-flex}
 .tr-week{display:none}.tr .tr-note{bottom:20px}
 .tr-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid #47689A;border-radius:8px;overflow:hidden;margin-top:12px}
 .tr-grid>div{min-height:250px;padding:0 6px 10px}.tr-grid>div+div{border-left:1px solid #2C486E}
 .tr .tr-grid .d{display:block;width:calc(100% + 12px);margin:0 -6px 8px;text-align:center;padding:8px 0;color:#fff;background:var(--soft);border-bottom:1.5px solid var(--edge)}.tr .tr-grid .d:hover{background:#28558F}
 .tr-grid .d b{display:block;font-size:20px;font-weight:590;line-height:1.2}.tr-grid .d.on{background:var(--tap)!important;color:#fff!important}
 .tr .tr-grid .s{display:block;width:100%;background:#2A5C9E;border:1.5px solid #A9CBFF;border-radius:6px;color:#fff;padding:6px 8px;margin-top:6px;font-size:14px;line-height:1.3}
 .tr .tr-grid .s:hover{background:#3469B3}.tr-grid .s b{display:block;font-weight:590;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .tr .tr-grid .s.past{background:transparent;border-color:#5577A8;color:var(--mut)}.tr .tr-grid .s.past:hover{background:var(--box)}.tr-grid em{display:block;text-align:center;font-style:normal;color:var(--mut);padding-top:10px}
}
@media(min-width:1040px){.tr-cols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 48px;align-items:start}.tr-cols>div+div>:first-child{margin-top:18px}.tr-cols>div:first-child>h2:first-child{margin-top:18px}}
@media(prefers-reduced-motion:reduce){.tr *{animation:none!important}}`

const ICON = {
  today: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  calendar: 'M4 6h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
  clients: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.500 2.800-6 6.500-6s6.500 2.500 6.500 6M16 4.500a3.300 3.300 0 0 1 0 6.200M18 14.300c2.200.8 3.500 2.900 3.500 5.700',
  money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
  costs: 'M5 3.500h14v17l-2.300-1.600-2.400 1.600-2.300-1.600-2.300 1.600-2.400-1.600L5 20.500zM8.500 8.500h7M8.500 12.500h7',
}
const TABS = [['today', 'Today'], ['calendar', 'Calendar'], ['clients', 'Clients'], ['money', 'Money'], ['costs', 'Financials']]
const Svg = ({ d }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
const KV = ({ k, v, sum }) => <div className="tr-kv"><span>{k}</span><b className={sum ? 'tr-sum' : ''}>{v}</b></div>
const Punch = ({ size, n, fresh }) => (
  <div className="tr-punch" role="img" aria-label={`${n} of ${size} sessions used`}>
    {Array.from({ length: size }, (_, i) => <i key={i} className={`${i < n ? 'on' : ''}${fresh && i === n - 1 ? ' new' : ''}`}></i>)}
  </div>
)

// The server can't know what day it is for the visitor, so it draws the sample hidden and the browser fills in the date.
export default function Trainer() {
  const [day, setDay] = useState(null)
  useEffect(() => {
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    setDate(today); setDay(today)
  }, [])
  return <Portal key={day || 'first'} ready={!!day} />
}

function Portal({ ready }) {
  const [db, setDb] = useState(START)
  const [tab, setTab] = useState('today')
  const [open, setOpen] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [note, setNote] = useState(null)
  const [day, setDay] = useState(TODAY)
  const [week, setWeek] = useState(0)
  const [find, setFind] = useState('')
  const [all, setAll] = useState({})
  const [when, setWhen] = useState(Number(TODAY.slice(8)) > 7 ? NOWM : MONTHS12[1]) // the first week of a month has too little in it to open on
  const [fresh, setFresh] = useState(null)
  const main = useRef(null)
  const root = useRef(null)

  useEffect(() => { if (main.current) main.current.scrollTop = 0; setAll({}) }, [tab, open])
  useEffect(() => { if (!note || sheet) return undefined; const t = setTimeout(() => setNote(null), 5000); return () => clearTimeout(t) }, [note, sheet])
  // The bar above the sample is a different height on a phone, and not there at all inside another page.
  useEffect(() => {
    const fit = () => { const b = document.querySelector('.m-sample-lobby'); if (root.current) root.current.style.setProperty('--top', `${b ? b.offsetHeight : 0}px`) }
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [])
  // The phone's back button closes what is open instead of leaving the sample.
  const pushed = useRef(false)
  useEffect(() => {
    if ((open || sheet) && !pushed.current) { try { window.history.pushState({ ...window.history.state, tr: 1 }, ''); pushed.current = true } catch (e) { /* framed page */ } }
  }, [open, sheet])
  useEffect(() => {
    const back = () => { if (!pushed.current) return; pushed.current = false; setSheet(null); setOpen(null) }
    const esc = (e) => { if (e.key === 'Escape') setSheet(null) }
    window.addEventListener('popstate', back); window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('popstate', back); window.removeEventListener('keydown', esc) }
  }, [])

  // Every change can be taken back from the notice that confirms it.
  const change = useCallback((next, t, s) => {
    const was = db
    setDb(next)
    setNote({ t, s, undo: () => { setDb(was); setFresh(null) } })
  }, [db])

  const C = (id) => db.clients.find((c) => c.id === id)
  const S = Object.fromEntries(db.clients.map((c) => [c.id, standing(db, c)]))
  const go = (t) => { setOpen(null); setTab(t) }

  /* ── What she can do ── */
  const finish = (sid, { how, text }) => {
    const s = db.sessions.find((x) => x.id === sid); const c = C(s.c); const pack = covered(c, S[c.id], s)
    const pays = !pack && how !== 'Not yet' ? [...db.pays, { id: `p${db.seq}`, c: c.id, day: TODAY, amt: s.price, how }] : db.pays
    setFresh(pack ? c.id : null)
    const left = S[c.id].left - 1
    change({ ...db, seq: db.seq + 1, pays, sessions: db.sessions.map((x) => (x.id === sid ? { ...x, st: 'done', pack, text } : x)), clients: text ? db.clients.map((x) => (x.id === c.id ? { ...x, last: text } : x)) : db.clients },
      `${first(c)} is done`, pack ? (left ? `${plural(left, 'session')} left on the pack` : 'That was the last one on the pack') : how === 'Not yet' ? `${usd(s.price)} added to what’s owed` : `${usd(s.price)} ${how === 'Zelle' ? how : how.toLowerCase()} saved`)
  }
  const missed = (sid, charge) => {
    const s = db.sessions.find((x) => x.id === sid); const c = C(s.c); const pack = charge && covered(c, S[c.id], s)
    change({ ...db, sessions: db.sessions.map((x) => (x.id === sid ? { ...x, st: 'missed', charge, pack } : x)) }, `${first(c)} didn’t come`, !charge ? 'No charge' : pack ? 'One session taken off the pack' : `${usd(s.price)} added to what’s owed`)
  }
  const gotPaid = (cid, { amt, how }) => change({ ...db, seq: db.seq + 1, pays: [...db.pays, { id: `p${db.seq}`, c: cid, day: TODAY, amt, how }] }, `${first(C(cid))} paid ${usd(amt)}`, how)
  const claim = (pid, cid) => { const p = db.pays.find((x) => x.id === pid); change({ ...db, pays: db.pays.map((x) => (x.id === pid ? { ...x, c: cid } : x)) }, `${usd(p.amt)} saved for ${first(C(cid))}`, p.from ? `Zelle from ${p.from}` : p.how) }
  const remind = (cid, way, renew) => change({ ...db, clients: db.clients.map((c) => (c.id === cid ? { ...c, ...(renew ? { asked: way } : { told: way }) } : c)) }, way === 'call' ? `Called ${first(C(cid))}` : `Sent to ${first(C(cid))}`, way === 'call' ? 'Saved on their page' : `By ${way}`)
  const sell = (cid, { size, price, how }) => {
    const pays = how === 'Not yet' ? db.pays : [...db.pays, { id: `p${db.seq}`, c: cid, day: TODAY, amt: price, how }]
    setFresh(null)
    change({ ...db, seq: db.seq + 1, pays, packs: [...db.packs, { c: cid, size, price, day: TODAY }] }, `New ${size}-pack for ${first(C(cid))}`, how === 'Not yet' ? `${usd(price)} added to what’s owed` : `${usd(price)} paid, ${how}`)
  }
  const sort = (eid, cat) => { const e = db.costs.find((x) => x.id === eid); if (!cat) change({ ...db, costs: db.costs.filter((x) => x.id !== eid) }, `${e.what} is deleted`, usd(e.amt)); else change({ ...db, costs: db.costs.map((x) => (x.id === eid ? { ...x, cat } : x)) }, `${usd(e.amt)} is ${cat.toLowerCase()}`, cat === 'Personal' ? 'Left out of the business' : '') }
  const spend = ({ what, amt, cat }) => { if (when !== 'year') setWhen(NOWM); change({ ...db, seq: db.seq + 1, costs: [...db.costs, { id: `e${db.seq}`, day: TODAY, what, amt, cat, by: 'cash' }] }, `${what}, ${usd(amt)}`, `Saved under ${cat.toLowerCase()}`) }
  const fixPay = (pid, { amt, how, drop, receipt }) => {
    const p = db.pays.find((x) => x.id === pid); const who = p.c ? first(C(p.c)) : p.from
    if (drop) return change({ ...db, pays: db.pays.filter((x) => x.id !== pid) }, `${usd(p.amt)} from ${who} is deleted`, '')
    return change({ ...db, pays: db.pays.map((x) => (x.id === pid ? { ...x, amt, how, receipt: receipt || x.receipt } : x)) }, receipt ? `Receipt sent to ${who}` : `${who}’s payment is saved`, `${usd(amt)}, ${how}`)
  }
  const show = (d) => { setDay(d); setWeek(Math.max(0, WEEKS.findIndex((w) => d >= w && d <= plus(w, 6)))) }
  // One booking, or the same time every week up to the end of the calendar. A week that doesn't fit is left out, and why is said.
  const book = ({ c: cid, name, phone, svc, day: d, t, wk, online }) => {
    const v = service(db, svc)
    let c = C(cid) || (digits(phone).length === 10 && db.clients.find((x) => digits(x.phone) === digits(phone)))
    const isNew = !c
    if (!c) c = { id: `c${db.seq}`, name: name.trim(), phone: phone.trim(), rate: v.price, svc: v.id, when: [], place: 'Studio', note: '' }
    const days = [d]
    if (wk) for (let n = plus(d, 7); n <= LAST; n = plus(n, 7)) days.push(n)
    const ok = days.filter((n) => free(db, n, v.len).includes(t))
    const made = ok.map((n, i) => ({ id: `b${db.seq}-${i}`, c: c.id, day: n, t, len: v.len, svc: v.id, price: priceFor(db, c, v.id), st: 'booked', wk: !!wk, online: !!online, added: true }))
    show(d)
    const closed = days.filter((n) => !ok.includes(n) && db.off.includes(n))
    const taken = days.filter((n) => !ok.includes(n) && !db.off.includes(n))
    const news = db.news.filter((n) => n.ask || !made.some((m) => m.day === n.day && m.t === n.t))
    if (online) news.unshift({ id: `n${db.seq}`, c: c.id, what: 'booked online', s: `${dayName(d)} at ${clock(t)}. ${v.name}.` })
    change({ ...db, news, seq: db.seq + 1, clients: isNew ? [...db.clients, c] : db.clients, sessions: order([...db.sessions, ...made]) }, online ? `${c.name} booked online` : `${first(c)} is booked`, `${wk ? `Every ${weekday(d)}` : dayName(d)} at ${clock(t)}${closed.length ? `. Skipped ${closed.map(short).join(', ')}, you’re off` : ''}${taken.length ? `. Skipped ${taken.map(short).join(', ')}, that time is taken` : ''}${!online && c.phone ? '. They get a message' : ''}`)
    return c.id
  }
  const sign = (cid, form) => change({ ...db, forms: { ...db.forms, [cid]: { ...form, day: TODAY } } }, `${first(C(cid))} signed the health form`, 'Saved on their page')
  const same = (a, b) => b.st === 'booked' && b.c === a.c && b.wk && b.t === a.t && b.day >= a.day && at(b.day).getUTCDay() === at(a.day).getUTCDay()
  const move = (sid, { day: d, t }, self) => {
    const s = db.sessions.find((x) => x.id === sid)
    show(d)
    const news = self ? [{ id: `n${db.seq}`, c: s.c, what: 'moved', s: `Now ${dayName(d)} at ${clock(t)}. ${dayName(s.day)} at ${clock(s.t)} is open again.`, day: s.day, t: s.t }, ...db.news] : db.news
    change({ ...db, news, seq: db.seq + 1, sessions: order(db.sessions.map((x) => (x.id === sid ? { ...x, day: d, t, wk: false, added: true, online: self || x.online } : x))) }, `${first(C(s.c))} ${self ? 'moved their session' : 'is moved'}`, `${dayName(d)} at ${clock(t)}${self ? '' : '. They get a message'}`)
  }
  // how: free, charge (a late cancel, kept on the calendar so the charge has something behind it), ask (late, and she decides) or rest (every one from here on).
  const cancel = (sid, how, self) => {
    const s = db.sessions.find((x) => x.id === sid); const c = C(s.c); const pack = how === 'charge' && covered(c, S[c.id], s)
    const sessions = how === 'charge' || how === 'ask' ? db.sessions.map((x) => (x.id === sid ? { ...x, st: 'missed', cx: true, charge: how === 'charge', pack } : x)) : db.sessions.filter((x) => !(how === 'rest' ? same(s, x) : x.id === sid))
    const cost = how === 'charge' ? (pack ? 'One session taken off their pack.' : `Charged ${usd(s.price)}.`) : how === 'ask' ? 'Less than the notice you ask for.' : 'No charge.'
    const news = self ? [{ id: `n${db.seq}`, c: c.id, what: how === 'free' ? 'cancelled' : 'cancelled late', s: `${dayName(s.day)} at ${clock(s.t)} is open again. ${cost}`, day: s.day, t: s.t, ask: how === 'ask' && s.id }, ...db.news] : db.news
    if (self) show(s.day)
    change({ ...db, news, seq: db.seq + 1, sessions }, self ? `${first(c)} cancelled their session` : `${first(c)} is cancelled`, `${how === 'rest' ? `Every ${weekday(s.day)} from ${short(s.day)}` : `${dayName(s.day)} at ${clock(s.t)}`}${how === 'charge' ? (pack ? '. One session taken off the pack' : `. ${usd(s.price)} added to what’s owed`) : self ? '' : '. They get a message'}`)
  }
  const settle = (n, yes) => {
    const s = db.sessions.find((x) => x.id === n.ask); const c = C(n.c); const pack = yes && covered(c, S[c.id], s)
    change({ ...db, news: db.news.filter((x) => x !== n), sessions: db.sessions.map((x) => (x === s ? { ...x, charge: yes, pack } : x)) }, yes ? `${first(c)} is charged` : `${first(c)} isn’t charged`, yes ? (pack ? 'One session taken off the pack' : `${usd(s.price)} added to what’s owed`) : 'You let it go')
  }
  const dayOff = (d, { from, to, clear }) => (from != null
    ? change({ ...db, seq: db.seq + 1, blocks: [...db.blocks, { id: `k${db.seq}`, day: d, from, to }] }, `${dayName(d)}, ${clock(from)} to ${clock(to)} is blocked`, 'Nobody new can book it')
    : change({ ...db, off: [...db.off, d], sessions: clear ? db.sessions.filter((s) => s.day !== d || s.st !== 'booked') : db.sessions }, `${dayName(d)} is closed`, clear ? 'Those sessions are cancelled, and each person gets a message' : 'Nobody new can book it'))
  const join = (f) => {
    const id = `c${db.seq}`
    change({ ...db, seq: db.seq + 1, clients: [...db.clients, { id, name: f.name.trim(), phone: f.phone.trim(), rate: Number(f.rate), svc: 'one', when: [], place: 'Studio', note: f.note.trim() }], packs: f.plan === 'each' ? db.packs : [...db.packs, { c: id, size: Number(f.plan), price: PRICE[f.plan], day: TODAY }] }, `${f.name.trim()} is added`, f.plan === 'each' ? `${usd(f.rate)} a session` : `${f.plan}-pack, ${usd(PRICE[f.plan])} to collect`)
    setOpen(id)
  }

  /* ── Totals, all from the same lists ── */
  const landed = db.pays.filter((p) => !p.c)
  // Money that already came in and fits someone is not chased, it is waiting for a yes.
  const chase = db.clients.filter((c) => S[c.id].owes > 0 && !landed.some((p) => p.fits === c.id)).sort((a, b) => S[b.id].owes - S[a.id].owes)
  const owed = chase.reduce((n, c) => n + S[c.id].owes, 0)
  const low = db.clients.filter((c) => S[c.id].card && S[c.id].left <= 1)
  const lately = db.pays.filter((p) => p.day > plus(TODAY, -30))
  const unsorted = db.costs.filter((e) => !e.cat)
  const todays = db.sessions.filter((s) => s.day === TODAY)
  const left = todays.filter((s) => s.st === 'booked')
  // Nothing more today (or a day off): show the next day she works instead of an empty screen.
  const then = !left.length && db.sessions.find((s) => s.st === 'booked' && s.day > TODAY)
  const coming = then ? db.sessions.filter((s) => s.day === then.day && s.st === 'booked') : left
  const next = coming[0]
  const list = db.sessions.filter((s) => s.day === day)
  const wk = [0, 1, 2, 3, 4, 5, 6].map((n) => plus(WEEKS[week], n))
  const badge = { today: db.news.length, money: landed.length, costs: unsorted.length }

  const openDay = (d) => db.hours[at(d).getUTCDay()] && !db.off.includes(d)

  const why = (c) => {
    const s = S[c.id]
    const what = [s.packOwes ? `Left to pay on the ${s.packSize}-pack` : '', s.open.length ? `${plural(s.open.length, 'session')}, since ${s.open[0].day === TODAY ? 'today' : short(s.open[0].day)}` : ''].filter(Boolean).join(', and ')
    return c.told ? `${what}. ${c.told === 'call' ? 'Called' : 'Reminded'} today` : what
  }
  const state = (s) => {
    const x = S[s.c]; const c = C(s.c)
    const unpaid = x.open.some((o) => o.id === s.id) && !landed.some((p) => p.fits === s.c)
    if (s.st === 'missed') return [s.cx ? 'Cancelled late' : 'Didn’t come', unpaid]
    if (s.st === 'done') return unpaid ? ['Not paid', true] : ['Done']
    return [x.card && s.svc === c.svc ? (x.left > 0 ? `${x.left} left` : 'Used up') : usd(s.price)]
  }
  const tapSession = (s) => (s.st === 'booked' || (s.st === 'missed' && s.charge) ? setSheet({ k: s.st === 'booked' ? 'session' : 'waive', s: s.id, c: s.c }) : setOpen(s.c))
  const SessionRow = ({ s }) => {
    const c = C(s.c); const [r, bad] = state(s)
    return <button type="button" className={`tr-row t${s.st !== 'booked' ? ' past' : ''}`} onClick={() => tapSession(s)}><time>{clock(s.t)}</time><b>{c.name}</b><em className={bad ? 'owe' : ''}>{r}</em>{(() => { const bits = [c.place === 'Studio' ? '' : c.place, s.svc !== 'one' ? service(db, s.svc).name : '', s.online ? 'Booked online' : ''].filter(Boolean); return bits.length > 0 && <small>{bits.join('. ')}</small> })()}</button>
  }
  const Owes = ({ c }) => (
    <div className="tr-who">
      <button type="button" className="tr-row" onClick={() => setOpen(c.id)}><b>{c.name}</b><em className="owe">{usd(S[c.id].owes)}</em><small>{why(c)}</small></button>
      <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'remind', c: c.id })}>Remind</button><button type="button" className="btn" onClick={() => setSheet({ k: 'paid', c: c.id })}>Got paid</button></div>
    </div>
  )
  const PayRow = ({ p, name }) => <button type="button" className="tr-row" onClick={() => setSheet({ k: p.c ? 'pay' : 'whose', p: p.id })}><b>{name || (p.c ? C(p.c).name : p.from)}</b><em>{usd(p.amt)}</em><small>{p.how}, {p.day === TODAY ? 'today' : short(p.day)}{p.c ? '' : '. Whose is it?'}</small></button>
  const Landed = () => landed.map((p) => (
    <div key={p.id} className="tr-list tr-who">
      <div className="tr-row flat"><b>{usd(p.amt)} from {p.from}</b><em>Zelle</em><small>Came in {short(p.day)}. {p.fits && S[p.fits].owes === p.amt ? `${first(C(p.fits))} owes exactly ${usd(p.amt)}.` : ''}</small></div>
      <div className="tr-btns">{p.fits && <button type="button" className="btn w" onClick={() => claim(p.id, p.fits)}>It’s for {first(C(p.fits))}</button>}<button type="button" className="btn" onClick={() => setSheet({ k: 'whose', p: p.id })}>Someone else</button></div>
    </div>
  ))

  /* ── Screens ── */
  const N = next && C(next.c)
  // The picture of the chat reads the same totals, so it can never disagree with the list above it.
  const names = chase.map((c) => `${first(c)} ${usd(S[c.id].owes)}`)
  const said = !names.length ? 'Nobody. Everyone is paid up.' : names.length === 1 ? `Only ${names[0]}. Want me to send a reminder?` : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}. That’s ${usd(owed)}. Want me to remind them?`
  const heard = db.pays.find((p) => p.wa && p.c === 'rina')
  const todayScreen = (
    <>
      <h1>{left.length ? `${plural(left.length, 'session')} left today` : todays.length ? 'You’re done for today' : openDay(TODAY) ? 'Nothing booked today' : 'You’re off today'}</h1>
      <p>{weekday(TODAY)}, {monthName(NOWM)} {at(TODAY).getUTCDate()}</p>
      {db.news.length > 0 && <><div className="tr-list tr-news">{db.news.map((n) => {
        const spot = n.day && free(db, n.day).includes(n.t)
        const a = n.ask && db.sessions.find((x) => x.id === n.ask)
        return <div key={n.id} className="tr-who"><b>{C(n.c).name} {n.what}</b><p>{n.s}</p><div className="tr-btns">{a && <><button type="button" className="btn" onClick={() => settle(n, true)}>{covered(C(n.c), S[n.c], a) ? 'Take one off the pack' : `Charge ${usd(a.price)}`}</button><button type="button" className="btn" onClick={() => settle(n, false)}>Let it go</button></>}{!a && spot && <button type="button" className="btn w" onClick={() => setSheet({ k: 'book', day: n.day, t: n.t })}>Fill the spot</button>}{!a && <button type="button" className="btn" onClick={() => setDb({ ...db, news: db.news.filter((x) => x !== n) })}>OK</button>}</div></div>
      })}</div></>}
      <div className="tr-cols"><div>
        {next && (
          <section className="tr-card">
            <p>Next, {then ? `${then.day === DAYS[1] ? 'tomorrow' : dayName(then.day)}, ` : ''}{clock(next.t)}{N.addr ? `, ${N.addr}` : `, ${N.place.toLowerCase()}`}</p>
            <button type="button" className="tr-nm" onClick={() => setOpen(N.id)}>{N.name}</button>
            {N.note && <p>{N.note}.</p>}
            {N.last && <p>Last time: {N.last}.</p>}
            {S[N.id].card
              ? <><div className="left"><span>{S[N.id].card.size}-pack</span><span>{S[N.id].left > 0 ? `${S[N.id].left} left` : 'Used up'}</span></div><Punch size={S[N.id].card.size} n={S[N.id].punched} /></>
              : <div className="left"><span>{usd(next.price)} a session</span><span>{S[N.id].owes > 0 ? `Owes ${usd(S[N.id].owes)}` : 'All paid up'}</span></div>}
            <div className="tr-btns">
              {!then && <><button type="button" className="btn w grow" onClick={() => setSheet({ k: 'done', s: next.id, c: N.id })}>Session done</button>
              <button type="button" className="btn" onClick={() => setSheet({ k: 'missed', s: next.id, c: N.id })}>Didn’t come</button></>}
              {N.addr && <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(N.addr)}`} target="_blank" rel="noopener noreferrer">Directions</a>}
            </div>
          </section>
        )}
        {coming.length > 1 && <><h2>{then ? `Later ${then.day === DAYS[1] ? 'tomorrow' : weekday(then.day)}` : 'Later today'}</h2><div className="tr-list">{coming.slice(1).map((s) => <SessionRow key={s.id} s={s} />)}</div></>}
        <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'book' })}>Book a session</button><button type="button" className="btn" onClick={() => { show(DAYS[1]); go('calendar') }}>Tomorrow</button></div>
      </div><div>
        {landed.length > 0 && <><h2>A Zelle came in</h2><Landed /></>}
        <h2>Still owed</h2>
        {chase.length ? <div className="tr-list"><button type="button" className="tr-row" onClick={() => go('money')}><b>{chase.length > 3 ? `${chase.length} people` : chase.map(first).join(', ')}</b><em className="owe">{usd(owed)}</em></button></div> : <p>Everybody paid.</p>}
        <section className="tr-wa">
          <h2>By WhatsApp</h2>
          <div className="wa-chat">
            <div className="wa-b me">Rina paid 85 cash<span className="wa-t">8:34 AM</span></div>
            <div className="wa-b">Saved. Rina is all paid up.<span className="wa-t">8:34 AM</span></div>
            <div className="wa-b me">Who still owes me?<span className="wa-t">8:35 AM</span></div>
            <div className="wa-b">{said}<span className="wa-t">8:35 AM</span></div>
          </div>
          <button type="button" className="wa-save" onClick={() => setOpen('rina')}><small>Saved</small><strong>{C('rina').name}{heard ? `, ${usd(heard.amt)} ${heard.how === 'Zelle' ? heard.how : heard.how.toLowerCase()}` : ''}<span aria-hidden="true">›</span></strong></button>
        </section>
      </div></div>
      <p className="tr-tag">A sample. Everything in it is made up.</p>
    </>
  )

  const turn = (n) => { const w = week + n; setWeek(w); setDay(w === 0 ? TODAY : plus(WEEKS[w], 1)) }
  const slots = free(db, day)
  const blocks = db.blocks.filter((b) => b.day === day)
  const waiting = list.filter((s) => s.st === 'booked').length
  const calendarScreen = (
    <>
      <div className="tr-head" style={{ marginBottom: 0 }}><h1>Calendar</h1><button type="button" className="btn w" onClick={() => setSheet({ k: 'book', day })}>Book a session</button></div>
      <div className="tr-weeknav"><button type="button" className="btn" aria-label="Week before" disabled={week === 0} onClick={() => turn(-1)}>‹</button><b>{short(wk[0])} to {short(wk[6])}</b><button type="button" className="btn" aria-label="Week after" disabled={week === WEEKS.length - 1} onClick={() => turn(1)}>›</button></div>
      <div className="tr-week">
        {wk.map((d) => { const n = db.sessions.filter((s) => s.day === d).length; return <button type="button" key={d} aria-pressed={d === day} aria-label={`${weekday(d)} ${short(d)}, ${plural(n, 'session')}`} className={d === day ? 'on' : ''} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)}<b>{at(d).getUTCDate()}</b><small>{n || (openDay(d) ? '0' : 'Off')}</small></button> })}
      </div>
      <div className="tr-grid">
        {wk.map((d) => { const day1 = db.sessions.filter((s) => s.day === d); return <div key={d}><button type="button" className={`d${d === day ? ' on' : ''}`} aria-pressed={d === day} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)}<b>{at(d).getUTCDate()}</b></button>{day1.map((s) => <button type="button" key={s.id} className={`s${s.st !== 'booked' ? ' past' : ''}`} onClick={() => tapSession(s)}>{clock(s.t)}<b>{C(s.c).name}</b></button>)}{db.blocks.filter((b) => b.day === d).map((b) => <em key={b.id}>Blocked {clock(b.from)} to {clock(b.to)}</em>)}{!day1.length && <em>{openDay(d) ? 'Free' : 'Off'}</em>}</div> })}
      </div>
      <div className="tr-cols"><div>
        <h2>{dayName(day)}</h2>
        {list.length || blocks.length ? <div className="tr-list">{[...list.map((s) => [s.t, <SessionRow key={s.id} s={s} />]), ...blocks.map((b) => [b.from, <button type="button" key={b.id} className="tr-row t past" onClick={() => change({ ...db, blocks: db.blocks.filter((x) => x.id !== b.id) }, `${clock(b.from)} to ${clock(b.to)} is open again`, dayName(b.day))}><time>{clock(b.from)}</time><b>Blocked</b><em>Open it</em><small>Until {clock(b.to)}</small></button>])].sort((a, b) => a[0] - b[0]).map((x) => x[1])}</div> : <p>{openDay(day) ? 'Nothing booked.' : 'You’re off.'}</p>}
        {day >= TODAY && openDay(day) && <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'off', day, n: waiting })}>Take time off</button></div>}
        {db.off.includes(day) && <div className="tr-btns"><button type="button" className="btn" onClick={() => change({ ...db, off: db.off.filter((x) => x !== day) }, `${dayName(day)} is open again`, 'People can book it')}>Open this day again</button></div>}
      </div><div>
        <h2>Booking settings</h2>
        <div className="tr-list">
          <button type="button" className="tr-row" onClick={() => setSheet({ k: 'public' })}><b>Your booking page</b><em /><small>See it the way a client does</small></button>
          <button type="button" className="tr-row" onClick={() => setSheet({ k: 'services' })}><b>What you offer</b><em /><small>{db.services.filter((v) => !v.off).map((v) => `${v.name} ${usd(v.price)}`).join(', ')}</small></button>
          <button type="button" className="tr-row" onClick={() => setSheet({ k: 'hours' })}><b>Your hours</b><em /><small>{openDays(db)}{db.gap ? `, ${db.gap} minutes between` : ''}</small></button>
          <button type="button" className="tr-row" onClick={() => setSheet({ k: 'ping' })}><b>Reminders</b><em /><small>{db.ping.when === 'Off' ? 'Off' : `${db.ping.when}, by ${db.ping.by}`}</small></button>
          <button type="button" className="tr-row" onClick={() => setSheet({ k: 'late' })}><b>Late cancels</b><em /><small>{lateRule(db)}</small></button>
        </div>
      </div></div>
    </>
  )

  const q = find.trim().toLowerCase()
  const shown = db.clients.filter((c) => !q || `${c.name} ${c.phone}`.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name))
  const clientsScreen = (
    <>
      <div className="tr-head"><h1>{plural(db.clients.length, 'client')}</h1><button type="button" className="btn" onClick={() => setSheet({ k: 'client' })}>Add a client</button></div>
      <input type="search" aria-label="Find a client" placeholder="Find a client" value={find} onChange={(e) => setFind(e.target.value)} />
      <div style={{ marginTop: 16 }}>
        {shown.length ? <div className="tr-list">{shown.map((c) => {
          const s = S[c.id]; const wait = landed.some((p) => p.fits === c.id)
          return <button type="button" key={c.id} className="tr-row" onClick={() => setOpen(c.id)}><b>{c.name}</b><em className={s.owes > 0 && !wait ? 'owe' : ''}>{wait && s.owes > 0 ? 'Zelle to check' : s.owes > 0 ? `Owes ${usd(s.owes)}` : s.owes < 0 ? `${usd(-s.owes)} ahead` : ''}</em><small>{s.card ? (s.left > 0 ? `${s.left} of ${s.card.size} left. ` : 'Pack used up. ') : ''}{s.next ? `Next ${s.next.day === TODAY ? 'today' : s.next.day === DAYS[1] ? 'tomorrow' : weekday(s.next.day)}` : 'Nothing booked'}{db.forms[c.id] ? '' : '. No health form'}</small></button>
        })}</div> : <p>Nobody by that name. <button type="button" className="link" onClick={() => setSheet({ k: 'client', name: find })}>Add {find.trim()}</button></p>}
      </div>
    </>
  )

  const pays = [...db.pays].sort((a, b) => (a.day === b.day ? Number(b.id.slice(1)) - Number(a.id.slice(1)) : a.day < b.day ? 1 : -1))
  const recent = pays.filter((p) => lately.includes(p))
  const moneyScreen = (
    <>
      <h1>{owed ? `${usd(owed)} still owed` : 'Everybody paid'}</h1>
      <div className="tr-cols"><div>
        {chase.length > 0 && <div className="tr-list" style={{ marginTop: 18 }}>{chase.map((c) => <Owes key={c.id} c={c} />)}</div>}
        {landed.length > 0 && <><h2>Whose Zelle is this?</h2><Landed /></>}
        {low.length > 0 && <><h2>Almost out of sessions</h2><div className="tr-list">{low.map((c) => <div key={c.id} className="tr-who"><button type="button" className="tr-row" onClick={() => setOpen(c.id)}><b>{c.name}</b><em>{S[c.id].left > 0 ? `${S[c.id].left} left` : 'Full'}</em><small>{c.asked ? 'Asked today' : `${S[c.id].card.size}-pack from ${short(S[c.id].card.day)}`}</small></button><div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'remind', c: c.id, renew: true })}>Ask them</button><button type="button" className="btn" onClick={() => setSheet({ k: 'sell', c: c.id })}>New pack</button></div></div>)}</div></>}
      </div><div>
        <h2>Came in, last 30 days <span>{usd(add(lately, 'amt'))}</span></h2>
        <div className="tr-list">{recent.slice(0, all.pays ? 999 : 5).map((p) => <PayRow key={p.id} p={p} />)}</div>
        {!all.pays && recent.length > 5 && <button type="button" className="link" onClick={() => setAll({ ...all, pays: 1 })}>Show all {recent.length}</button>}
      </div></div>
    </>
  )

  const costs = db.costs.filter((e) => e.cat && inside(e.day, when)).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
  const pl = profit(db, when)
  const waits = add(unsorted.filter((e) => inside(e.day, when)), 'amt')
  const costsScreen = (
    <>
      <div className="tr-head"><h1>Financials</h1><select className="tr-when" aria-label="Month" value={when} onChange={(e) => setWhen(e.target.value)}>{MONTHS12.map((m) => <option key={m} value={m}>{monthYear(m)}{m === NOWM ? ' so far' : ''}</option>)}<option value="year">Last 12 months</option></select></div>
      <div className="tr-cols"><div>
        <section className="tr-pl">
          <h2>Money in</h2>
          {HOW.map((h) => <KV key={h} k={h} v={usd(pl.in[h])} />)}
          <div className="tr-kv tot"><span>Total in</span><b>{usd(pl.came)}</b></div>
          <h2>Expenses</h2>
          {Object.entries(pl.out).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([k, n]) => <KV key={k} k={k} v={usd(n)} />)}
          <div className="tr-kv tot"><span>Total expenses</span><b>{usd(pl.spent)}</b></div>
          <div className="tr-kv net"><span>{pl.left < 0 ? 'Loss' : 'Profit'}</span><b>{usd(Math.abs(pl.left))}</b></div>
          <p>Counted on the day the money moved.{waits > 0 ? ` ${usd(waits)} isn’t in yet, see below.` : ''}</p>
        </section>
        {unsorted.length > 0 && <><h2>What were these?</h2><div className="tr-list">{unsorted.map((e) => <button type="button" key={e.id} className="tr-row" onClick={() => setSheet({ k: 'sort', e: e.id })}><b>{e.what}</b><em>{usd(e.amt)}</em><small>{short(e.day)}</small></button>)}</div></>}
      </div><div>
        <h2>By month</h2>
        <table className="tr-tab"><thead><tr><th>Month</th><th>In</th><th>Out</th><th>Profit</th></tr></thead><tbody>{MONTHS12.slice(0, all.months ? 12 : 4).map((m) => { const x = profit(db, m); return <tr key={m}><th><button type="button" onClick={() => { setWhen(m); main.current.scrollTop = 0 }}>{monthName(m).slice(0, 3)}</button></th>{[x.came, x.spent, x.left].map((n, i) => <td key={i}>{usd(Math.round(n))}</td>)}</tr> })}</tbody></table>
        {!all.months && <button type="button" className="link" onClick={() => setAll({ ...all, months: 1 })}>Show all 12</button>}
        <h2>{when === 'year' ? 'Every expense' : `${monthName(when)} expenses`}</h2>
        <div className="tr-list">{costs.slice(0, all.costs ? 999 : 5).map((e) => <button type="button" key={e.id} className="tr-row" onClick={() => setSheet({ k: 'sort', e: e.id })}><b>{e.what}</b><em>{usd(e.amt)}</em><small>{e.cat}, {e.day === TODAY ? 'today' : short(e.day)}{e.by === 'cash' ? ', cash' : ''}</small></button>)}</div>
        {!all.costs && costs.length > 5 && <button type="button" className="link" onClick={() => setAll({ ...all, costs: 1 })}>Show all {costs.length}</button>}
        <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'cost' })}>Add a cash cost</button><button type="button" className="btn" onClick={() => download(db, when)}>Download for your accountant</button></div>
      </div></div>
    </>
  )

  const P = open && C(open)
  const clientScreen = P && (() => {
    const s = S[P.id]
    const now = s.mine.find((x) => x.day === TODAY && x.st === 'booked')
    const wait = landed.find((p) => p.fits === P.id)
    const past = s.mine.filter((x) => x.st !== 'booked').reverse()
    const ahead = s.mine.filter((x) => x.st === 'booked')
    const paid = pays.filter((p) => p.c === P.id)
    const main = now ? ['Session done', { k: 'done', s: now.id, c: P.id }] : s.card && s.left <= 0 ? ['Start a new pack', { k: 'sell', c: P.id }] : ['Got paid', { k: 'paid', c: P.id }]
    return (
      <>
        <button type="button" className="tr-back" onClick={() => setOpen(null)}>‹ {TABS.find((t) => t[0] === tab)[1]}</button>
        <h1>{P.name}</h1>
        <p>{now ? `Today at ${clock(now.t)}` : ahead[0] ? `Next: ${dayName(ahead[0].day)} at ${clock(ahead[0].t)}` : 'Nothing booked yet'}{P.addr ? `, ${P.addr}` : ''}</p>
        <div className="tr-btns">
          <button type="button" className="btn w tr-do" onClick={() => setSheet(main[1])}>{main[0]}</button>
          {main[0] !== 'Got paid' && <button type="button" className="btn" onClick={() => setSheet({ k: 'paid', c: P.id })}>Got paid</button>}
          <button type="button" className="btn" onClick={() => setSheet({ k: 'remind', c: P.id })}>Message</button>
          {P.phone && <a className="btn" href={`tel:${P.phone.replace(/\D/g, '')}`}>Call</a>}
          <button type="button" className="btn" onClick={() => setSheet({ k: 'edit', c: P.id })}>Edit</button>
        </div>
        <div className="tr-cols"><div>
          {s.card ? (
            <section className="tr-card"><div className="left" style={{ marginTop: 0 }}><span>{s.card.size}-pack, from {short(s.card.day)}</span><span>{s.left > 0 ? `${s.left} left` : 'Used up'}</span></div><Punch size={s.card.size} n={s.punched} fresh={fresh === P.id} /></section>
          ) : <button type="button" className="link" onClick={() => setSheet({ k: 'sell', c: P.id })}>Sell {first(P)} a 10-pack</button>}
          <div className="tr-list" style={{ marginTop: 16 }}>
            <div className="tr-kv"><span>{s.owes < 0 ? 'Paid ahead' : 'Owes'}</span><b className={s.owes > 0 && !wait ? 'owe' : ''}>{s.owes === 0 ? 'Nothing' : usd(Math.abs(s.owes))}</b></div>
            {!s.card && <KV k="Price" v={`${usd(P.rate)} a session`} />}
            <KV k="Phone" v={P.phone || 'None'} />
            {P.note && <KV k="Remember" v={P.note} />}
            {P.last && <KV k="Last time" v={P.last} />}
          </div>
          <div className="tr-list" style={{ marginTop: 16 }}>
            <button type="button" className="tr-row" onClick={() => setSheet({ k: 'form', c: P.id })}><b>Health form</b><em className={db.forms[P.id] ? '' : 'owe'}>{db.forms[P.id] ? 'Signed' : 'Not signed'}</em><small>{db.forms[P.id] ? (db.forms[P.id].day === TODAY ? 'Today' : short(db.forms[P.id].day)) : ''}</small></button>
          </div>
          {wait && s.owes > 0 && <><h2>A Zelle came in</h2><Landed /></>}
          <h2>Payments</h2>
          {paid.length ? <div className="tr-list">{paid.slice(0, all.paid ? 999 : 4).map((p) => <button type="button" key={p.id} className="tr-row" onClick={() => setSheet({ k: 'pay', p: p.id })}><b>{usd(p.amt)}</b><em>{p.day === TODAY ? 'Today' : short(p.day)}</em><small>{p.how}{p.from ? ` from ${p.from}` : ''}{p.receipt ? '. Receipt sent' : ''}</small></button>)}</div> : <p>None yet.</p>}
          {!all.paid && paid.length > 4 && <button type="button" className="link" onClick={() => setAll({ ...all, paid: 1 })}>Show all {paid.length}</button>}
        </div><div>
          <h2>Coming up</h2>
          {ahead.length ? <div className="tr-list">{ahead.slice(0, 3).map((x) => <button type="button" key={x.id} className="tr-row" onClick={() => tapSession(x)}><b>{dayName(x.day)}</b><em>{clock(x.t)}</em>{x.wk && <small>Every {weekday(x.day)}</small>}</button>)}</div> : <p>Nothing booked yet.</p>}
          <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'book', c: P.id })}>Book a session</button></div>
          {past.length > 0 && <><h2>Past sessions <span>{past.length}</span></h2><div className="tr-list">{past.slice(0, all.past ? 999 : 6).map((x) => { const [r, bad] = state(x); return <div key={x.id} className="tr-row flat"><b style={{ fontWeight: 500, fontSize: 17 }}>{x.day === TODAY ? 'Today' : `${weekday(x.day)}, ${short(x.day)}`}</b><em className={bad ? 'owe' : ''}>{r}{x.st === 'missed' && x.charge ? (bad ? ', not paid' : ', charged') : ''}</em>{x.text && <small>{x.text}</small>}</div> })}</div></>}
          {!all.past && past.length > 6 && <button type="button" className="link" onClick={() => setAll({ ...all, past: 1 })}>Show all {past.length}</button>}
        </div></div>
        <div className="tr-foot"><button type="button" className="btn w" onClick={() => setSheet(main[1])}>{main[0]}</button></div>
      </>
    )
  })()

  const nav = TABS.map(([id, l]) => ({ id, l, n: badge[id] || 0 }))
  return (
    <>
      <SampleHead title="Tarrow Training | Personal trainer sample" description="Sample for a personal trainer: booking, health forms, who paid and who didn’t, packs of sessions and expenses in one place, on a phone, tablet or computer. Made-up business." path="/tarrow" />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </Head>
      <DemoLobby />
      <div className={`tr ${DEMO_PORTAL_ROOT_CLASS}`} ref={root} style={ready ? undefined : { visibility: 'hidden' }}>
        <div className="tr-body">
          <aside className="tr-side jk-rail">
            <div className="jk-rail-brand"><b>Tarrow Training</b><span>Personal training</span></div>
            <nav>{nav.map((t) => <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)}>{t.l}{t.n > 0 && <i>{t.n}</i>}</button>)}</nav>
          </aside>
          <main className="tr-main" ref={main}>{P ? clientScreen : tab === 'calendar' ? calendarScreen : tab === 'clients' ? clientsScreen : tab === 'money' ? moneyScreen : tab === 'costs' ? costsScreen : todayScreen}</main>
        </div>
        <nav className="mobilenav" aria-label="Screens">{nav.map((t) => <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}><Svg d={ICON[t.id]} />{t.l}{t.n > 0 && <i>{t.n}</i>}</button>)}</nav>
        {note && !sheet && <div className="tr-note" role="status"><div><b>{note.t}</b>{note.s && <span>{note.s}</span>}</div><div><button type="button" onClick={() => { note.undo(); setNote(null) }}>Undo</button><button type="button" onClick={() => setNote(null)}>Close</button></div></div>}
        {sheet && (
          <div className="tr-veil" onClick={(e) => { if (e.target === e.currentTarget) setSheet(null) }}>
            <div className={`tr-sheet${sheet.k === 'public' || (sheet.k === 'form' && !db.forms[sheet.c]) ? ' tr-pub' : ''}`} role="dialog" aria-modal="true">
              <Sheet
                key={sheet.k + (sheet.s || sheet.c || sheet.e || sheet.p || '')} s={sheet} db={db} ses={db.sessions.find((x) => x.id === sheet.s)} to={(k) => setSheet({ ...sheet, k })} see={() => { setSheet(null); setOpen(sheet.c) }} c={sheet.c && C(sheet.c)} x={sheet.c && S[sheet.c]} cost={db.costs.find((e) => e.id === sheet.e)} pay={db.pays.find((p) => p.id === sheet.p)} clients={db.clients} close={() => setSheet(null)}
                done={(v) => {
                  setSheet(null)
                  if (sheet.k === 'done') { finish(sheet.s, v); setOpen(sheet.c) }
                  if (sheet.k === 'book') book(v)
                  if (sheet.k === 'public') {
                    go(v.act ? 'today' : 'calendar')
                    if (v.act === 'move') move(v.sid, v, true)
                    if (v.act === 'cancel') cancel(v.sid, v.how, true)
                    if (v.act) setSheet({ k: 'public', p: 'after', after: v.after })
                    else { const id = book({ ...v, online: true }); if (v.form && !db.forms[id]) setSheet({ k: 'form', c: id }) }
                  }
                  if (sheet.k === 'pay') fixPay(sheet.p, v)
                  if (sheet.k === 'services') change({ ...db, services: v }, 'What you offer is saved', '')
                  if (sheet.k === 'late') change({ ...db, ...v }, 'Late cancels are saved', lateRule({ ...db, ...v }))
                  if (sheet.k === 'edit') change({ ...db, clients: db.clients.map((k) => (k.id === sheet.c ? { ...k, ...v } : k)), sessions: db.sessions.map((x) => (x.c === sheet.c && x.st === 'booked' && x.svc === C(sheet.c).svc ? { ...x, price: v.rate } : x)) }, `${v.name} is saved`, '')
                  if (sheet.k === 'form') sign(sheet.c, v)
                  if (sheet.k === 'move') move(sheet.s, v)
                  if (sheet.k === 'cancel') cancel(sheet.s, v)
                  if (sheet.k === 'off') dayOff(sheet.day, v)
                  if (sheet.k === 'hours') change({ ...db, hours: v.hours, gap: v.gap }, 'Your hours are saved', '')
                  if (sheet.k === 'ping') change({ ...db, ping: v }, 'Reminders are saved', v.when === 'Off' ? 'None go out' : `${v.when}, by ${v.by}`)
                  if (sheet.k === 'waive') change({ ...db, sessions: db.sessions.map((x) => (x.id === sheet.s ? { ...x, charge: false, pack: false } : x)) }, `${first(C(sheet.c))} isn’t charged`, v ? 'The session goes back on the pack' : 'Taken off what’s owed')
                  if (sheet.k === 'missed') missed(sheet.s, v)
                  if (sheet.k === 'paid') gotPaid(sheet.c, v)
                  if (sheet.k === 'whose') claim(sheet.p, v)
                  if (sheet.k === 'remind') remind(sheet.c, v, sheet.renew)
                  if (sheet.k === 'sell') { sell(sheet.c, v); setOpen(sheet.c) }
                  if (sheet.k === 'sort') sort(sheet.e, v)
                  if (sheet.k === 'cost') spend(v)
                  if (sheet.k === 'client') join(v)
                }}
              />
            </div>
          </div>
        )}
      </div>
    </>
  )
}

// What came in and what went out, as one file a bookkeeper can open. Covers the month or year on the screen and adds up
// to the same profit, so charges she hasn't sorted stay out of both.
function download(db, when) {
  const cell = (v) => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`
  const rows = [
    ...db.pays.filter((p) => inside(p.day, when)).map((p) => [p.day, 'Came in', p.c ? db.clients.find((c) => c.id === p.c).name : p.from, p.how, p.amt.toFixed(2)]),
    ...db.costs.filter((e) => inside(e.day, when) && e.cat && e.cat !== 'Personal').map((e) => [e.day, 'Went out', e.what, e.cat, e.amt.toFixed(2)]),
  ].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  const csv = [['Date', 'In or out', 'Who or what', 'How or category', 'Amount'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv' }))
  a.download = `tarrow-${when === 'year' ? 'last-12-months' : `${monthName(when).toLowerCase()}-${when.slice(0, 4)}`}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function message(c, x, renew) {
  const hi = `Hi ${first(c)}, `
  if (renew) return `${hi}${x.left > 0 ? `you have ${plural(x.left, 'session')} left on your pack` : 'your pack is all used up'}. Want to start the next ${x.card.size}? It’s ${usd(x.card.price)}. Zelle, card or cash all work.`
  if (x.owes > 0 && x.packOwes > 0 && x.open.length) return `${hi}${usd(x.packOwes)} is left on your ${x.packSize}-pack, plus ${usd(Math.round((x.owes - x.packOwes) * 100) / 100)} for your last ${x.open.length === 1 ? 'session' : `${x.open.length} sessions`}. Zelle, card or cash all work. Thank you!`
  if (x.owes > 0) return `${hi}${x.open.length ? `${usd(x.owes)} is open for your last ${x.open.length === 1 ? 'session' : `${x.open.length} sessions`}` : `there’s ${usd(x.owes)} left to pay${x.packSize ? ` on your ${x.packSize}-pack` : ''}`}. Zelle, card or cash all work. Thank you!`
  return x.next ? `${hi}see you ${x.next.day === TODAY ? 'today' : x.next.day === DAYS[1] ? 'tomorrow' : weekday(x.next.day)} at ${clock(x.next.t)}!` : hi
}

function Sign({ onSign }) {
  const pad = useRef(null)
  const pen = useRef(false)
  const spot = (e) => { const b = pad.current.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 880, ((e.clientY - b.top) / b.height) * 260] }
  const down = (e) => { const g = pad.current.getContext('2d'); pen.current = true; try { pad.current.setPointerCapture(e.pointerId) } catch (x) { /* the pointer already lifted */ } g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#F3F6FB'; g.beginPath(); g.moveTo(...spot(e)) }
  const draw = (e) => { if (!pen.current) return; const g = pad.current.getContext('2d'); g.lineTo(...spot(e)); g.stroke(); pad.current.dataset.drawn = '1' }
  const up = () => { if (pen.current && pad.current.dataset.drawn) onSign(pad.current.toDataURL('image/png')); pen.current = false }
  return <canvas ref={pad} className="tr-sign" width="880" height="260" aria-label="Signature" onPointerDown={down} onPointerMove={draw} onPointerUp={up} onPointerCancel={up} />
}

// A message a client gets, with the link to their own session.
const Text = ({ children, onTap, at: when }) => <button type="button" className="wa-b" onClick={onTap}>{children}<u>Move or cancel this session</u><span className="wa-t">{when}</span></button>

// Open times, split the way people ask for them.
function Times({ db, day, len, t, skip, pick }) {
  const open = free(db, day, len, skip)
  if (!open.length) return <p style={{ marginTop: 14 }}>Nothing open that day. Try another one.</p>
  return [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]].map(([l, a, b]) => {
    const some = open.filter((m) => m >= a && m < b)
    return some.length > 0 && <div key={l}><div className="tr-part">{l}</div><div className="tr-times">{some.map((m) => <button type="button" key={m} className={`chip${t === m ? ' on' : ''}`} aria-pressed={t === m} onClick={() => pick(m)}>{clock(m)}</button>)}</div></div>
  })
}

function Sheet({ s, db, ses, to, see, c, x, cost, pay, clients, done, close }) {
  const [f, setF] = useState(() => ({
    book: { c: s.c || '', svc: c?.svc || 'one', name: '', phone: '', day: s.day >= TODAY && free(db, s.day).length ? s.day : NEXT.find((d) => free(db, d).length) || TODAY, t: s.t != null && free(db, s.day).includes(s.t) ? s.t : null, wk: false }, move: { day: ses?.day, t: null },
    pay: { amt: pay?.amt, how: pay?.how }, services: { list: db.services }, late: { late: db.late, lateDo: db.lateDo }, off: { how: 'day', from: null, to: null },
    public: { svc: db.services.find((v) => !v.off).id, name: '', phone: '', day: NEXT.slice(1).find((d) => free(db, d).length) || DAYS[1], t: null, step: s.after ? 'after' : s.s ? 'mine' : 1, sid: s.s }, hours: { hours: db.hours, gap: db.gap }, ping: db.ping,
    edit: { rate: c?.rate, name: c?.name, phone: c?.phone, note: c?.note },
    form: { hurt: '', heart: '', sign: null, again: 0 },
    done: { how: 'Not yet', text: '' }, paid: { amt: x?.owes > 0 ? x.owes : c?.rate, how: 'Zelle' }, sell: { size: 10, price: PRICE[10], how: 'Not yet' }, remind: { msg: c ? message(c, x, s.renew) : '' },
    cost: { what: '', amt: '', cat: 'Supplies' }, client: { name: s.name || '', phone: '', rate: 85, plan: 'each', note: '' },
  })[s.k] || {})
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  // A time already picked stays picked when a longer or shorter session still fits there.
  const keep = (svc) => (f.t != null && free(db, f.day, service(db, svc).len).includes(f.t) ? f.t : null)
  const Pick = ({ k, list }) => <div className="tr-pick">{list.map(([v, l]) => <button type="button" key={v} className={`chip${f[k] === v ? ' on' : ''}`} aria-pressed={f[k] === v} onClick={() => setF({ ...f, [k]: v, ...(k === 'size' ? { price: PRICE[v] } : k === 'svc' ? { t: keep(v) } : {}) })}>{l}</button>)}</div>
  const ways = HOW.map((h) => [h, h])
  const Foot = ({ label, ok = true }) => <div className="tr-btns"><button type="button" className="btn" onClick={close}>Cancel</button><button type="submit" className="btn w grow" disabled={!ok}>{label}</button></div>
  const form = (title, sub, body, label, ok, out) => <form onSubmit={(e) => { e.preventDefault(); if (ok) done(out) }}><h3>{title}</h3>{sub && <p>{sub}</p>}{body}{Foot({ label, ok })}</form>
  const amount = (k, l) => <label>{l}<input type="number" inputMode="decimal" min="0" step="any" value={f[k]} onChange={set(k)} placeholder="$" /></label>

  const len = s.k === 'book' || (s.k === 'public' && !f.sid) ? service(db, f.svc).len : (ses || db.sessions.find((v) => v.id === f.sid))?.len || 60
  const skip = ses?.id || f.sid
  const offers = (who) => db.services.filter((v) => !v.off || v.id === who?.svc).map((v) => [v.id, `${v.name}, ${v.len} min, ${usd(priceFor(db, who, v.id))}`])
  const DayPick = ({ label }) => <label>{label}<select value={f.day} onChange={(e) => setF({ ...f, day: e.target.value, t: null })}>{NEXT.filter((d) => d === f.day || free(db, d, len, skip).length).map((d) => <option key={d} value={d}>{dayName(d)}{d <= DAYS[1] ? `, ${short(d)}` : ''}</option>)}</select></label>
  const times = <Times db={db} day={f.day || TODAY} len={len} t={f.t} skip={skip} pick={(t) => setF({ ...f, t })} />

  if (s.k === 'session') {
    const soon = ses.day === TODAY
    return <div><h3>{c.name}</h3><p>{dayName(ses.day)} at {clock(ses.t)}{ses.wk ? `, every ${weekday(ses.day)}` : ''}. {reminder(db, ses)}</p><div className="tr-send">{soon && <><button type="button" className="btn w" onClick={() => to('done')}>Session done</button><button type="button" className="btn" onClick={() => to('missed')}>Didn’t come</button></>}<button type="button" className={`btn${soon ? '' : ' w'}`} onClick={() => to('move')}>Move it</button><button type="button" className="btn" onClick={() => to('cancel')}>Cancel it</button><button type="button" className="btn" onClick={see}>See {first(c)}’s page</button>{c.phone && <button type="button" className="btn" onClick={() => to('gets')}>See what {first(c)} gets</button>}<button type="button" className="btn" onClick={close}>Close</button></div></div>
  }
  if (s.k === 'gets') return <div><h3>What {first(c)} gets</h3><p>The link only opens this session. Tap it.</p><div className="wa-chat" style={{ marginTop: 16, borderRadius: 12 }}><Text onTap={() => to('public')} at="When it’s booked">Hi {first(c)}, you’re booked with Tarrow Training for {weekday(ses.day)}, {short(ses.day)} at {clock(ses.t)}.</Text>{reminder(db, ses) && !reminder(db, ses).startsWith('Booked too late') && <Text onTap={() => to('public')} at={db.ping.when}>Hi {first(c)}, see you {db.ping.when === 'The night before' ? 'tomorrow' : 'today'} at {clock(ses.t)}.</Text>}</div><div className="tr-btns"><button type="button" className="btn grow" onClick={close}>Close</button></div></div>
  if (s.k === 'move') return form(`Move ${first(c)}`, `Now ${dayName(ses.day).toLowerCase() === 'today' ? 'today' : dayName(ses.day)} at ${clock(ses.t)}.${ses.wk ? ' Only this one moves.' : ''}`, <>{DayPick({ label: 'New day' })}{times}</>, 'Move it', f.t != null, f)
  if (s.k === 'cancel') {
    const pricey = late(db, ses)
    return <div><h3>Cancel {first(c)}?</h3><p>{dayName(ses.day)} at {clock(ses.t)}. {pricey ? `That’s less than ${db.late} hours away.` : 'No charge.'} They get a message.</p><div className="tr-send">{pricey && <button type="button" className="btn w" onClick={() => done('charge')}>{covered(c, x, ses) ? 'Cancel, take one off the pack' : `Cancel, charge ${usd(ses.price)}`}</button>}<button type="button" className={`btn${pricey ? '' : ' w'}`} onClick={() => done('free')}>{pricey ? 'Cancel, no charge' : ses.wk ? 'Cancel just this one' : 'Cancel the session'}</button>{ses.wk && <button type="button" className="btn" onClick={() => done('rest')}>Cancel every {weekday(ses.day)} from now on</button>}<button type="button" className="btn" onClick={close}>Keep it</button></div></div>
  }
  if (s.k === 'off') {
    const h = db.hours[at(s.day).getUTCDay()]
    const marks = Array.from({ length: (h[1] - h[0]) / 30 + 1 }, (_, i) => h[0] + i * 30).filter((m) => s.day > TODAY || m >= NOW)
    const from = f.from ?? marks[0]
    const to1 = f.to > from ? f.to : Math.min(from + 120, h[1])
    return <div><h3>Time off</h3><p>{dayName(s.day)}</p>{Pick({ k: 'how', list: [['day', s.day === TODAY ? 'Rest of the day' : 'The whole day'], ['part', 'Part of it']] })}
      {f.how === 'part' ? <><div className="tr-two"><label>From<select value={from} onChange={(e) => setF({ ...f, from: Number(e.target.value) })}>{marks.slice(0, -1).map((m) => <option key={m} value={m}>{clock(m)}</option>)}</select></label><label>Until<select value={to1} onChange={(e) => setF({ ...f, to: Number(e.target.value) })}>{marks.filter((m) => m > from).map((m) => <option key={m} value={m}>{clock(m)}</option>)}</select></label></div><p style={{ marginTop: 12 }}>Sessions already booked stay as they are.</p><div className="tr-send"><button type="button" className="btn w" onClick={() => done({ from, to: to1 })}>Block it</button><button type="button" className="btn" onClick={close}>Never mind</button></div></>
        : <>{s.n > 0 && <p style={{ marginTop: 14 }}>{plural(s.n, 'session')} {s.n === 1 ? 'is' : 'are'} already booked.</p>}<div className="tr-send">{s.n > 0 ? <><button type="button" className="btn w" onClick={() => done({ clear: true })}>Cancel {s.n === 1 ? 'it' : `all ${s.n}`} and tell them</button><button type="button" className="btn" onClick={() => done({})}>Keep {s.n === 1 ? 'it' : 'those'}, take nobody new</button></> : <button type="button" className="btn w" onClick={() => done({})}>Take it off</button>}<button type="button" className="btn" onClick={close}>Never mind</button></div></>}</div>
  }
  if (s.k === 'book') {
    const who = f.c === 'new' ? f.name.trim() : f.c
    return form('Book a session', null, <>
      <label>Who<select value={f.c} onChange={(e) => { const k = clients.find((v) => v.id === e.target.value); setF({ ...f, c: e.target.value, svc: k ? k.svc : f.svc, t: keep(k ? k.svc : f.svc) }) }}><option value="" disabled>Pick a client</option><option value="new">Someone new</option>{[...clients].sort((a, b) => a.name.localeCompare(b.name)).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
      {f.c === 'new' && <div className="tr-two"><label>Name<input value={f.name} onChange={set('name')} autoComplete="off" /></label><label>Phone<input type="tel" value={f.phone} onChange={set('phone')} autoComplete="off" /></label></div>}
      <div className="tr-lab">What kind</div>{Pick({ k: 'svc', list: offers(clients.find((v) => v.id === f.c)) })}{DayPick({ label: 'Day' })}{times}<div className="tr-lab">How often</div>{Pick({ k: 'wk', list: [[false, 'Just once'], [true, `Every ${weekday(f.day)}`]] })}</>, 'Book it', !!who && f.t != null, f)
  }
  if (s.k === 'public') {
    const one = db.sessions.find((v) => v.id === f.sid)
    const me = one ? clients.find((k) => k.id === one.c) : digits(f.phone).length === 10 && clients.find((k) => digits(k.phone) === digits(f.phone))
    const known = me && db.forms[me.id]
    const mine = me ? db.sessions.filter((v) => v.c === me.id && v.st === 'booked').slice(0, 2) : []
    const mx = me && standing(db, me)
    const told = f.step === 3 ? reminder(db, { day: f.day, t: f.t, added: true }) : ''
    const rule = db.late ? `Cancel at least ${db.late} hours ahead, or ${db.lateDo === 'ask' ? 'you may be charged' : 'it’s charged'}.` : ''
    const onCard = one && covered(me, mx, one)
    const soon = one && late(db, one)
    const how = !soon ? 'free' : db.lateDo
    const cost = !one ? '' : how === 'ask' ? `It’s less than ${db.late} hours away, so you may be charged.` : how === 'charge' ? `It’s less than ${db.late} hours away, so ${onCard ? 'it still comes off your pack' : `it’s still ${usd(one.price)}`}.` : onCard ? `No charge. It stays on your pack, with ${mx.left} left.` : 'No charge.'
    const when = one && `${dayName(one.day)} at ${clock(one.t)}`
    const go = (step, more) => setF({ ...f, ...more, step })
    return (
      <><p>What your clients see<button type="button" onClick={close}>Close</button></p><div>
        {f.step === 1 && <><h3>Book with Tarrow Training</h3>{Pick({ k: 'svc', list: offers() })}{DayPick({ label: 'Day' })}{times}<div className="tr-send"><button type="button" className="btn w" disabled={f.t == null} onClick={() => go(2)}>Next</button><button type="button" className="btn" onClick={() => go('find', { phone: f.phone || '(732) 555-0144' })}>Move or cancel a session</button></div></>}
        {f.step === 2 && <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim() && digits(f.phone).length === 10) go(3) }}><h3>{dayName(f.day)} at {clock(f.t)}</h3><p>Who’s coming?</p><label>Your name<input value={f.name} onChange={set('name')} autoComplete="off" /></label><label>Your phone<input type="tel" value={f.phone} onChange={set('phone')} placeholder="(732) 555-0100" autoComplete="off" /></label><div className="tr-btns"><button type="button" className="btn" onClick={() => go(1)}>Back</button><button type="submit" className="btn w grow" disabled={!f.name.trim() || digits(f.phone).length < 10}>Book it</button></div></form>}
        {f.step === 3 && <><h3>You’re booked, {f.name.trim().split(' ')[0]}</h3><p>{dayName(f.day)} at {clock(f.t)}. {me && covered(me, mx, { svc: f.svc }) ? 'It comes off your pack.' : `${usd(priceFor(db, me, f.svc))}.`}</p><p style={{ marginTop: 10 }}>{told.startsWith('Reminder') ? told.replace('Reminder goes out', 'You’ll get a reminder') : ''} Your message has a link to move or cancel. {rule}</p>{!known && <p style={{ marginTop: 10 }}>First time? There’s a short health form to sign before you start.</p>}<div className="tr-send">{!known && <button type="button" className="btn w" onClick={() => done({ ...f, form: true })}>Fill out the health form</button>}<button type="button" className={`btn${known ? ' w' : ''}`} onClick={() => done(f)}>Back to your portal’s calendar</button></div></>}
        {f.step === 'find' && <form onSubmit={(e) => { e.preventDefault(); if (digits(f.phone).length === 10) go('sent') }}><h3>Move or cancel a session</h3><p>Use the link in your message. Can’t find it? We’ll send it again.</p><label>Your phone<input type="tel" value={f.phone} onChange={set('phone')} autoComplete="off" /></label><div className="tr-btns"><button type="button" className="btn" onClick={() => go(1, { t: null })}>Back</button><button type="submit" className="btn w grow" disabled={digits(f.phone).length < 10}>Send my link</button></div></form>}
        {f.step === 'sent' && <><h3>Check your messages</h3><p>If that number has a session booked, the link is on its way.</p>{mine.length > 0 && <div className="wa-chat" style={{ marginTop: 16, borderRadius: 12 }}>{mine.map((v) => <Text key={v.id} at="Now" onTap={() => go('mine', { sid: v.id })}>Hi {first(me)}, here’s your session on {weekday(v.day)}, {short(v.day)} at {clock(v.t)}.</Text>)}</div>}<div className="tr-btns"><button type="button" className="btn grow" onClick={() => go('find')}>Back</button></div></>}
        {f.step === 'mine' && one && <><h3>Hi {first(me)}</h3><p>You’re booked for {when.replace(/^To/, 'to')}. {soon ? `That’s less than ${db.late} hours away, so it can’t be moved.` : rule}</p><div className="tr-send">{!soon && <button type="button" className="btn w" onClick={() => go('shift', { day: one.day, t: null })}>Move it</button>}<button type="button" className="btn" onClick={() => go('sure')}>Cancel it</button><button type="button" className="btn" onClick={close}>Keep it</button></div></>}
        {f.step === 'sure' && one && <><h3>Cancel {when.replace(/^To/, 'to')}?</h3><p>{cost}</p><div className="tr-send"><button type="button" className="btn w" onClick={() => done({ act: 'cancel', sid: one.id, how, after: { t: 'Your session is cancelled', s: `${when}. ${how === 'free' ? cost : how === 'ask' ? 'You’ll hear if there’s a charge.' : onCard ? `It came off your pack, with ${mx.left - 1} left.` : `${usd(one.price)} is due.`}` } })}>Yes, cancel it</button><button type="button" className="btn" onClick={() => go('mine')}>Keep it</button></div></>}
        {f.step === 'after' && <><h3>{s.after.t}</h3><p>{s.after.s}</p><div className="tr-send"><button type="button" className="btn w" onClick={close}>Back to your portal, see the alert</button></div></>}
        {f.step === 'shift' && one && <><h3>Move it to</h3>{DayPick({ label: 'Day' })}{times}<div className="tr-btns"><button type="button" className="btn" onClick={() => go('mine', { t: null })}>Back</button><button type="button" className="btn w grow" disabled={f.t == null} onClick={() => done({ act: 'move', sid: one.id, day: f.day, t: f.t, after: { t: 'Your session is moved', s: `See you ${dayName(f.day)} at ${clock(f.t)}. You get a new message with a new link.` } })}>Move it</button></div></>}
      </div></>
    )
  }
  if (s.k === 'form') {
    const was = db.forms[c.id]
    if (was) return <div><h3>{first(c)}’s health form</h3><p>Signed {was.day === TODAY ? 'today' : short(was.day)}.</p><div className="tr-list" style={{ marginTop: 14 }}><KV k="Injuries or pain" v={was.hurt} /><KV k="Heart trouble or medicine" v={was.heart} /><KV k="Signed by" v={was.sign ? <img className="tr-signed" src={was.sign} alt={`${c.name}’s signature`} /> : c.name} /></div><div className="tr-btns"><button type="button" className="btn grow" onClick={close}>Close</button></div></div>
    return <><p>What {first(c)} sees<button type="button" onClick={close}>Close</button></p><form onSubmit={(e) => { e.preventDefault(); if (f.sign) done({ hurt: f.hurt.trim() || 'No', heart: f.heart.trim() || 'No', sign: f.sign }) }}><div style={{ padding: '22px 18px 24px' }}><h3>Tarrow Training health form</h3><label>Any injuries or pain?<input value={f.hurt} onChange={set('hurt')} placeholder="No" autoComplete="off" /></label><label>Any heart trouble, or medicine I should know about?<input value={f.heart} onChange={set('heart')} placeholder="No" autoComplete="off" /></label><p style={{ marginTop: 16 }}>I’m well enough to exercise, and I understand that training has some risk.</p><div className="tr-lab" style={{ marginBottom: 5 }}>Sign with your finger or mouse</div><Sign key={f.again} onSign={(sign) => setF((x) => ({ ...x, sign }))} /><div className="tr-btns"><button type="button" className="btn" disabled={!f.sign} onClick={() => setF({ ...f, sign: null, again: f.again + 1 })}>Clear</button><button type="submit" className="btn w grow" disabled={!f.sign}>Sign it</button></div></div></form></>
  }
  if (s.k === 'hours') {
    const marks = Array.from({ length: 35 }, (_, i) => 300 + i * 30)
    const setDayHours = (n, v) => setF({ ...f, hours: { ...f.hours, [n]: v } })
    const bad = Object.values(f.hours).some((h) => h && h[1] - h[0] < 60)
    return form('Your hours', null, <><div className="tr-hours">{WD.map((l, n) => <div key={l} style={{ display: 'contents' }}><span>{l.slice(0, 3)}</span><select aria-label={`${l}, from`} value={f.hours[n] ? f.hours[n][0] : ''} onChange={(e) => setDayHours(n, e.target.value ? [Number(e.target.value), f.hours[n] ? f.hours[n][1] : Math.min(1320, Number(e.target.value) + 240)] : null)}><option value="">Off</option>{marks.slice(0, -2).map((m) => <option key={m} value={m}>{clock(m)}</option>)}</select>{f.hours[n] ? <select aria-label={`${l}, until`} value={f.hours[n][1]} onChange={(e) => setDayHours(n, [f.hours[n][0], Number(e.target.value)])}>{marks.map((m) => <option key={m} value={m}>{clock(m)}</option>)}</select> : <span />}</div>)}{bad && <p style={{ gridColumn: '1/-1' }}>The end has to be at least an hour after the start.</p>}</div><div className="tr-lab">Time between sessions</div>{Pick({ k: 'gap', list: [[0, 'None'], [15, '15 min'], [30, '30 min']] })}</>, 'Save it', !bad, f)
  }
  if (s.k === 'ping') return form('Reminders', 'Each client gets one before their session, with a link to move or cancel it.', <>{Pick({ k: 'when', list: ['The night before', 'Two hours before', 'Off'].map((v) => [v, v]) })}{f.when !== 'Off' && <><div className="tr-lab">How</div>{Pick({ k: 'by', list: [['WhatsApp', 'WhatsApp'], ['text', 'Text']] })}</>}</>, 'Save it', true, f)

  if (s.k === 'services') {
    const on = f.list.filter((v) => !v.off)
    const put = (id, more) => setF({ ...f, list: f.list.map((v) => (v.id === id ? { ...v, ...more } : v)) })
    return form('What you offer', 'Regulars keep the price that’s on their page.', <>{on.map((v) => <div key={v.id} className="tr-offer"><label>Name<input value={v.name} onChange={(e) => put(v.id, { name: e.target.value })} autoComplete="off" /></label><div className="tr-two"><label>Minutes<select value={v.len} onChange={(e) => put(v.id, { len: Number(e.target.value) })}>{[30, 45, 60, 75, 90].map((n) => <option key={n} value={n}>{n}</option>)}</select></label><label>Price<input type="number" inputMode="decimal" min="0" step="any" value={v.price} onChange={(e) => put(v.id, { price: e.target.value })} /></label></div>{on.length > 1 && <button type="button" className="link" onClick={() => put(v.id, { off: true })}>Stop offering it</button>}</div>)}<button type="button" className="btn" style={{ marginTop: 16 }} onClick={() => setF({ ...f, list: [...f.list, { id: `v${db.seq}-${f.list.length}`, name: '', len: 60, price: '' }] })}>Add another</button></>, 'Save it', on.every((v) => v.name.trim() && Number(v.price) > 0), f.list.map((v) => (v.off ? { ...db.services.find((o) => o.id === v.id), off: true } : { ...v, name: v.name.trim(), price: Number(v.price) })).filter((v) => v.id))
  }
  if (s.k === 'late') return form('Late cancels', 'They pay for the session, or lose one from their pack.', <>{Pick({ k: 'late', list: [[24, 'Under 24 hours'], [12, 'Under 12 hours'], [0, 'Never charge']] })}{f.late > 0 && <><div className="tr-lab">When someone is late</div>{Pick({ k: 'lateDo', list: [['charge', 'Charge them'], ['ask', 'Ask me each time']] })}</>}</>, 'Save it', true, f)
  if (s.k === 'pay') {
    const who = clients.find((k) => k.id === pay.c)
    const v = { amt: Number(f.amt), how: f.how }
    return <form onSubmit={(e) => { e.preventDefault(); if (v.amt > 0) done(v) }}><h3>{first(who)}’s payment</h3><p>{pay.day === TODAY ? 'Today' : short(pay.day)}{pay.from ? `, from ${pay.from}` : ''}{pay.receipt ? '. Receipt sent' : ''}</p>{amount('amt', 'How much')}<div className="tr-lab">How</div>{Pick({ k: 'how', list: ways })}<div className="tr-send"><button type="submit" className="btn w" disabled={!(v.amt > 0)}>Save it</button>{who.phone && <button type="button" className="btn" disabled={!(v.amt > 0)} onClick={() => done({ ...v, receipt: true })}>Send {first(who)} a receipt</button>}<button type="button" className="btn" onClick={() => to('whose')}>It’s for someone else</button><button type="button" className="btn" onClick={() => done({ drop: true })}>Delete this payment</button><button type="button" className="btn" onClick={close}>Cancel</button></div></form>
  }
  if (s.k === 'done') {
    const pack = covered(c, x, ses)
    return form(`${first(c)} is done`, pack ? `This punches number ${x.punched >= x.card.size ? 1 : x.punched + 1} of ${x.card.size}.` : x.card && x.left <= 0 ? `The pack is used up, so this one is ${usd(ses.price)}. Did you get paid?` : `${usd(ses.price)} for today. Did you get paid?`,
      <>{!pack && Pick({ k: 'how', list: [...ways, ['Not yet', 'Not yet']] })}<label>Anything to remember for next time?<input value={f.text} onChange={set('text')} placeholder="Went up to 70 on squats" autoComplete="off" /></label></>, 'Save it', true, { how: f.how, text: f.text.trim() })
  }
  if (s.k === 'waive') return <div><h3>{first(c)} {ses.cx ? 'cancelled late' : 'didn’t come'}</h3><p>{dayName(ses.day)} at {clock(ses.t)}. {ses.pack ? 'It used one session off the pack.' : `${usd(ses.price)} was charged.`}</p><div className="tr-send"><button type="button" className="btn w" onClick={() => done(!!ses.pack)}>Let it go</button><button type="button" className="btn" onClick={see}>See {first(c)}’s page</button><button type="button" className="btn" onClick={close}>Close</button></div></div>
  if (s.k === 'missed') return <div><h3>{first(c)} didn’t come</h3><p>{covered(c, x, ses) ? 'Does it still use up a session?' : `Do you charge the ${usd(ses.price)}?`}</p><div className="tr-send"><button type="button" className="btn w" onClick={() => done(true)}>{covered(c, x, ses) ? 'Yes, take one off the pack' : `Yes, charge ${usd(ses.price)}`}</button><button type="button" className="btn" onClick={() => done(false)}>No, let it go</button><button type="button" className="btn" onClick={close}>Cancel</button></div></div>
  if (s.k === 'paid') return form(`${first(c)} paid you`, x.owes > 0 ? `Owes ${usd(x.owes)}.` : x.owes < 0 ? `Already ${usd(-x.owes)} ahead.` : 'Owes nothing right now, so this is paid ahead.', <>{amount('amt', 'How much')}<div className="tr-lab">How</div>{Pick({ k: 'how', list: ways })}</>, 'Save it', Number(f.amt) > 0, { amt: Number(f.amt), how: f.how })
  if (s.k === 'sell') return form(`New pack for ${first(c)}`, null, <>{Pick({ k: 'size', list: [[10, '10 sessions'], [5, '5 sessions']] })}{amount('price', 'Price')}<div className="tr-lab">Paid?</div>{Pick({ k: 'how', list: [...ways, ['Not yet', 'Not yet']] })}</>, 'Start the pack', Number(f.price) > 0, { size: f.size, price: Number(f.price), how: f.how })
  if (s.k === 'remind') {
    const ok = f.msg.trim().length > 0 && !!c.phone
    return <div><h3>{x.owes > 0 && !s.renew ? `Remind ${first(c)}` : `Message ${first(c)}`}</h3><p>{c.phone || 'No phone number yet. Add it with Edit on their page.'}</p><label>Your message<textarea value={f.msg} onChange={set('msg')} /></label><div className="tr-send"><button type="button" className="btn w" disabled={!ok} onClick={() => done('WhatsApp')}>Send on WhatsApp</button><button type="button" className="btn" disabled={!ok} onClick={() => done('text')}>Send as a text</button>{c.phone && <a className="btn" href={`tel:${c.phone.replace(/\D/g, '')}`} onClick={() => done('call')}>Call instead</a>}<button type="button" className="btn" onClick={close}>Cancel</button></div></div>
  }
  if (s.k === 'whose') return <div><h3>{usd(pay.amt)}{pay.from ? ` from ${pay.from}` : ` by ${pay.how === 'Zelle' ? pay.how : pay.how.toLowerCase()}`}</h3><p>Who is it for?</p><div className="tr-pick">{clients.map((k) => <button type="button" key={k.id} className="chip" onClick={() => done(k.id)}>{k.name}</button>)}</div><div className="tr-btns"><button type="button" className="btn grow" onClick={close}>Cancel</button></div></div>
  if (s.k === 'sort') return <div><h3>{cost.what}, {usd(cost.amt)}</h3><p>{cost.by === 'cash' ? 'Cash' : 'Business card'}, {short(cost.day)}</p><div className="tr-pick">{CATS.map((k) => <button type="button" key={k} className={`chip${cost.cat === k ? ' on' : ''}`} aria-pressed={cost.cat === k} onClick={() => done(k)}>{k}</button>)}</div><div className="tr-btns">{cost.by === 'cash' && <button type="button" className="btn" onClick={() => done(null)}>Delete it</button>}<button type="button" className="btn grow" onClick={close}>Cancel</button></div></div>
  if (s.k === 'cost') return form('Add a cash cost', null, <><label>What was it<input value={f.what} onChange={set('what')} placeholder="Parking" autoComplete="off" /></label>{amount('amt', 'How much')}<div className="tr-lab">What kind</div>{Pick({ k: 'cat', list: CATS.filter((k) => k !== 'Personal').map((k) => [k, k]) })}</>, 'Save it', f.what.trim() && Number(f.amt) > 0, { what: f.what.trim(), amt: Number(f.amt), cat: f.cat })
  if (s.k === 'edit') return form(`Edit ${first(c)}`, null, <><label>Name<input value={f.name} onChange={set('name')} autoComplete="off" /></label><label>Phone<input type="tel" value={f.phone} onChange={set('phone')} autoComplete="off" /></label>{amount('rate', 'Price for their usual session')}<label>Anything to remember<input value={f.note} onChange={set('note')} autoComplete="off" /></label></>, 'Save it', !!f.name.trim() && Number(f.rate) > 0, { rate: Number(f.rate), name: f.name.trim(), phone: f.phone.trim(), note: f.note.trim() })
  return form('Add a client', null, <><label>Name<input value={f.name} onChange={set('name')} autoComplete="off" /></label><label>Phone<input type="tel" value={f.phone} onChange={set('phone')} autoComplete="off" /></label><div className="tr-lab">How do they pay?</div>{Pick({ k: 'plan', list: [['each', 'Each time'], ['10', `10 for ${usd(PRICE[10])}`], ['5', `5 for ${usd(PRICE[5])}`]] })}{amount('rate', 'Price for one session')}<label>Anything to remember<input value={f.note} onChange={set('note')} placeholder="Bad shoulder" autoComplete="off" /></label></>, 'Add them', f.name.trim() && Number(f.rate) > 0, f)
}
