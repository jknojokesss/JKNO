// The daily workbench shared by sixteen samples (/etta-home-goods, /pasko-plumbing, /drucker-wholesale and the rest; the
// list is lib/workbench/). Built after /tarrow: five tabs, Today first, and everything on Today is something the owner
// does, not something to read. They used to be one report page in public/try.html with ten tabs of charts.
//
// What a trade needs differs, so a config picks its tabs from a few kinds of screen: schedule, board (orders, claims,
// deals), people, stock, seats, money and financials. The words, the people and the day's story are the config's. The
// arithmetic is lib/workbench.js and nothing here adds up a total of its own.
//
// The WhatsApp section on Today is a picture of what it does, not a second place to click around in (same as /tarrow).
import { useCallback, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import SampleHead from './SampleHead'
import DemoFontLinks from './DemoFontLinks'
import DemoLobby from './DemoLobby'
import { DEMO_PORTAL_ROOT_CLASS } from '../lib/demoFonts'
import { WORKBENCH_CSS } from '../lib/workbenchCss'
import { NOW, add, cents, clock, dom, first, free, inside, look, makeOps, monthName, open as openSample, owes, plural, plus, profit, rowAmt, rowStage, short, tell, toCome, toPay, usd, weekday } from '../lib/workbench'

const FIRST = '2026-12-30' // what the server draws, hidden, until the visitor's date is known
const HOW = ['Zelle', 'Card', 'Check', 'Cash']
const ICON = {
  today: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  schedule: 'M4 6h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.500 2.800-6 6.500-6s6.500 2.500 6.500 6M16 4.500a3.300 3.300 0 0 1 0 6.200M18 14.300c2.200.8 3.500 2.900 3.500 5.700',
  board: 'M5 4.500h14v16H5zM9 3v3M15 3v3M8.500 11h7M8.500 15h7',
  stock: 'M3.500 8 12 3.500 20.500 8v8L12 20.500 3.500 16zM3.500 8l8.500 4.500L20.500 8M12 12.500v8',
  seats: 'M4 20V9l8-5 8 5v11zM9.500 20v-6h5v6',
  money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
  fin: 'M5 3.500h14v17l-2.300-1.600-2.400 1.600-2.300-1.600-2.300 1.600-2.400-1.600L5 20.500zM8.500 8.500h7M8.500 12.500h7',
}
const Svg = ({ d }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
const KV = ({ k, v, cls = '' }) => <div className={`tr-kv ${cls}`}><span>{k}</span><b>{v}</b></div>
const Lines = ({ list, sum }) => <div className="tr-lines">{list.map(([k, v]) => <KV key={k} k={k} v={typeof v === 'number' ? usd(v) : v} />)}{sum && <KV k={sum[0]} v={usd(sum[1])} cls="sum" />}</div>
const Meter = ({ m }) => <><div className="left"><span>{m.label}</span><span>{m.size - m.used > 0 ? `${m.size - m.used} left` : 'Used up'}</span></div><div className="tr-punch" role="img" aria-label={`${m.used} of ${m.size} used`}>{Array.from({ length: m.size }, (_, i) => <i key={i} className={i < m.used ? 'on' : ''} />)}</div></>
const lowerHow = (h) => (h === 'Zelle' ? h : h.toLowerCase())
const sentence = (s) => (/[.?!]$/.test(s) ? s : `${s}.`)

// The server can't know what day it is for the visitor, so it draws the sample hidden and the browser fills in the date.
export default function Workbench({ config }) {
  const [day, setDay] = useState(null)
  useEffect(() => { const d = new Date(); setDay(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`) }, [])
  return <Portal key={day || 'first'} ready={!!day} config={config} today={day || FIRST} />
}

function Portal({ ready, config, today }) {
  const [{ biz, cal, db: START }] = useState(() => openSample(config, today))
  const [db, setDb] = useState(START)
  const TABS = biz.tabs.map(([type, l, key], i) => ({ type, l, key, id: i }))
  const [tab, setTab] = useState(0)
  const [open, setOpen] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [note, setNote] = useState(null)
  const [day, setDay] = useState(today)
  const [week, setWeek] = useState(0)
  const [find, setFind] = useState('')
  const [all, setAll] = useState({})
  const [floor, setFloor] = useState(false) // the second login some samples have, with no money on it
  const [when, setWhen] = useState(dom(today) > 7 ? cal.now : cal.months[1]) // the first week of a month has too little in it to open on
  const main = useRef(null)
  const root = useRef(null)
  const o = makeOps(biz, cal)
  const W = biz.words
  const soon = plus(today, 14)

  useEffect(() => { if (main.current) main.current.scrollTop = 0; setAll({}) }, [tab, open])
  useEffect(() => { if (!note || sheet) return undefined; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t) }, [note, sheet])
  // The bar above the sample is a different height on a phone, and not there at all inside another page.
  useEffect(() => {
    const fit = () => { const b = document.querySelector('.m-sample-lobby'); if (root.current) root.current.style.setProperty('--top', `${b ? b.offsetHeight : 0}px`) }
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [])
  // The phone's back button closes what is open instead of leaving the sample.
  const pushed = useRef(false)
  useEffect(() => { if ((open || sheet) && !pushed.current) { try { window.history.pushState({ ...window.history.state, tr: 1 }, ''); pushed.current = true } catch (e) { /* framed page */ } } }, [open, sheet])
  useEffect(() => {
    const back = () => { if (!pushed.current) return; pushed.current = false; setSheet(null); setOpen(null) }
    const esc = (e) => { if (e.key === 'Escape') setSheet(null) }
    window.addEventListener('popstate', back); window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('popstate', back); window.removeEventListener('keydown', esc) }
  }, [])

  // Every change can be taken back from the notice that confirms it.
  const change = useCallback((next, t, s) => { const was = db; setDb(next); setSheet(null); setNote({ t, s, undo: () => setDb(was) }) }, [db])
  const C = (id) => db.people.find((c) => c.id === id)
  const named = (x) => x.name || (x.c && C(x.c).name) || ''
  const q = look(biz, cal, db)
  const say = (x) => tell(x, q)
  const go = (i) => { setOpen(null); setTab(i) }
  const toType = (type) => go(TABS.find((t) => t.type === type).id)

  // A button from a config: changes the lists, or opens a sheet to finish in.
  const act = (a, after) => () => {
    if (a.sheet) return setSheet({ ...a.sheet, t: a.t, s: a.s, after: (d) => (after ? after(a.fx ? a.fx(o, d) : d) : a.fx ? a.fx(o, d) : d) })
    const next = a.fx ? a.fx(o, db) : db
    return change(after ? after(next) : next, say(a.t), say(a.s))
  }
  const Acts = ({ list, after }) => <div className="tr-btns">{list.map((a, i) => <button type="button" key={a.l} className={`btn${i === 0 ? ' w' : ''}`} onClick={act(a, after)}>{a.l}</button>)}</div>

  /* ── What's booked ── */
  const finishJob = (j) => {
    let next = o.jobEdit(db, j.id, { st: 'done' })
    if (j.meter) next = o.use(next, j.c)
    if (!j.price) next = j.also ? j.also(o, next, j) : next
    const to = j.to || j.c
    if (j.price && j.also) next = j.also(o, next, j)
    if (!j.price) return change(next, `${named(j)} is done`, j.after || '')
    if (j.pay) { const id = `x${next.seq}`; next = o.pay(o.bill(next, { id, c: j.c, what: j.what, amt: j.price, src: j.src }), { c: j.c, amt: j.price, how: j.pay, bill: id }); return change(next, `${named(j)} is done`, `${usd(j.price)} ${lowerHow(j.pay)} saved`) }
    return change(o.bill(next, { c: to, what: j.what, amt: j.price, src: j.src }), `${named(j)} is done`, j.to ? `${usd(j.price)} goes on the bill to ${C(to).name}` : `The ${usd(j.price)} bill is sent`)
  }
  const missJob = (j) => change(o.jobEdit(db, j.id, { st: 'missed' }), `${named(j)}: ${biz.job.missed.toLowerCase()}`, 'No charge')

  /* ── Rows on a board ── */
  const stages = (key) => biz.boards[key].stages
  const stageOf = (r) => stages(r.b).find((s) => s.k === rowStage(db, r))
  const runStage = (r, s) => {
    if (s.ship) { const next = o.ship(db, r.id, s.to, s.bill); const sent = rowAmt(next, next.rows.find((x) => x.id === r.id)); return change(next, `${named(r)} ${s.t}`, s.bill && !floor ? `${usd(sent)} added to what’s coming in` : s.s) }
    if (s.pay || s.payBill) return setSheet({ k: 'paid', c: r.c, bill: r.bill, r: r.id, to: s.to })
    let next = o.row(db, r.id, { st: s.to })
    if (s.payDue) next = o.payDue(next, r.due)
    if (s.fx) next = s.fx(o, next, r)
    return change(next, `${named(r)} ${s.t}`, say(s.s) || (s.payDue ? `${usd(rowAmt(db, r))} paid` : ''))
  }
  const rowSmall = (r) => [r.items && !r.what ? r.items.map(([id, n]) => { const k = db.stock.find((x) => x.id === id); return `${n} ${k.name.toLowerCase()}` }).join(', ') : r.what, r.day && !r.t ? cal.name(r.day) : '', r.s].filter(Boolean).map(sentence).join(' ')
  const lack = (r) => (r.items && !r.gone ? r.items.filter(([id, n]) => db.stock.find((x) => x.id === id).n < n).map(([id]) => { const k = db.stock.find((x) => x.id === id); return `Only ${k.n} ${k.name.toLowerCase()} on the shelf.` }).join(' ') : '')
  const amtOf = (r) => { const n = rowAmt(db, r); return n == null || floor ? r.tag || '' : usd(n) }
  const Row = ({ r, time }) => {
    const s = stageOf(r); const acts = r.acts && r.st === s.k ? r.acts : null
    return (
      <div className="tr-who">
        <button type="button" className={`tr-row${time ? ' t' : ''}`} onClick={() => setSheet({ k: 'row', r: r.id })}>{time && <time>{clock(r.t)}</time>}<b>{named(r)}</b><em className={s.warn ? 'owe' : ''}>{amtOf(r)}</em>{(rowSmall(r) || lack(r)) && <small>{rowSmall(r)} {lack(r)}</small>}</button>
        {(s.act || acts) && <div className="tr-btns">{acts ? acts.map((a) => <button type="button" key={a.l} className="btn" onClick={act(a)}>{a.l}</button>) : <button type="button" className="btn" onClick={() => runStage(r, s)}>{s.act}</button>}</div>}
      </div>
    )
  }

  /* ── Today ── */
  const nextRow = biz.nextFrom
  const jobsToday = db.jobs.filter((j) => j.day === today && j.st === 'booked')
  const line = nextRow ? db.rows.filter((r) => r.b === nextRow[0] && r.t != null && r.day === today && rowStage(db, r) === nextRow[1]).sort((a, b) => a.t - b.t) : jobsToday
  const then = !line.length && !nextRow && db.jobs.find((j) => j.st === 'booked' && j.day > today)
  const coming = then ? db.jobs.filter((j) => j.day === then.day && j.st === 'booked') : line
  const next = coming[0]
  const NC = next && next.c && C(next.c)
  const money = next && (nextRow ? rowAmt(db, next) : next.price)
  const nstage = nextRow && next && stageOf(next)
  const bubbles = biz.chat(q).map(([me, text, t]) => [me, cal.fill(text), t])
  const Job = ({ j }) => <button type="button" className={`tr-row t${j.st !== 'booked' ? ' past' : ''}`} onClick={() => setSheet({ k: 'job', j: j.id })}><time>{clock(j.t)}</time><b>{named(j)}</b><em>{j.st === 'done' ? 'Done' : j.st === 'missed' ? biz.job.missed : j.price ? usd(j.price) : ''}</em><small>{[j.what, j.who].filter(Boolean).join('. ')}</small></button>
  // Called, not rendered as a component: a component defined in here is a new one on every draw, and would lose its outline.
  const Match = () => db.match && (
    <div className="tr-list tr-who" data-match="">
      <div className="tr-row flat"><b>{say(db.match.t)}</b><em>{db.match.how}</em><small>{say(db.match.s)}</small></div>
      {db.match.lines && <div style={{ paddingBottom: 12 }}><Lines list={db.match.lines} sum={db.match.sum} /></div>}
      <div className="tr-btns">{db.match.acts.map((a, i) => <button type="button" key={a.l} className={`btn${i === 0 ? ' w' : ''}`} onClick={act(a, a.keep ? null : (d) => o.matchDone(d))}>{a.l}</button>)}</div>
    </div>
  )
  const todayScreen = (
    <>
      <h1>{line.length ? biz.head[0].replace('#', plural(line.length, biz.job.one, biz.job.many)) : biz.head[1]}</h1>
      <p>{weekday(today)}, {monthName(today)} {dom(today)}</p>
      {db.alerts.length > 0 && <div className="tr-list tr-news">{db.alerts.map((a) => <div key={a.id} className="tr-who" data-alert=""><b>{say(a.t)}</b><p>{say(a.s)}</p>{a.lines && <Lines list={a.lines} sum={a.sum} />}<Acts list={a.acts} after={(d) => o.alertDone(d, a.id)} /></div>)}</div>}
      <div className="tr-cols"><div>
        {next && (
          <section className="tr-card" data-next="">
            <p>{biz.nextWord || 'Next,'} {then ? `${cal.low(then.day)}, ` : ''}{clock(next.t)}{next.place ? `, ${next.place}` : ''}</p>
            {NC && !next.name ? <button type="button" className="tr-nm" onClick={() => setOpen(NC.id)}>{NC.name}</button> : <span className="tr-nm">{named(next)}</span>}
            <p>{[next.what, next.who].filter(Boolean).map(sentence).join(' ')}</p>
            {(next.note || (NC && NC.note)) && <p>{sentence(next.note || NC.note)}</p>}
            {(next.last || (NC && NC.last)) && <p>{sentence(next.last || `Last time: ${NC.last}`)}</p>}
            {next.items && <Lines list={next.items.map(([id, n]) => { const s = db.stock.find((x) => x.id === id); return [`${n} ${s.name.toLowerCase()}`, n * s.price] })} sum={['Order', money]} />}
            {next.lines && <Lines list={next.lines} sum={[next.sum || 'Bill', money]} />}
            {NC && NC.meter && <Meter m={NC.meter} />}
            {!next.lines && !next.items && (money || (NC && !nextRow)) ? <div className="left"><span>{money ? usd(money) : ''}</span><span>{NC && !nextRow && !next.to ? (owes(db, NC.id) > 0 ? `${usd(owes(db, NC.id))} open` : 'All paid up') : next.to ? `Billed to ${C(next.to).name}` : next.tag || ''}</span></div> : null}
            {!then && <div className="tr-btns">
              {nextRow ? (next.acts ? next.acts.map((a, i) => <button type="button" key={a.l} className={`btn${i === 0 ? ' w grow' : ''}`} onClick={act(a)}>{a.l}</button>) : <button type="button" className="btn w grow" onClick={() => runStage(next, nstage)}>{nstage.act}</button>) : <><button type="button" className="btn w grow" onClick={() => finishJob(next)}>{next.done || biz.job.done}</button><button type="button" className="btn" onClick={() => missJob(next)}>{biz.job.missed}</button></>}
              {(next.addr || (NC && NC.addr && biz.visits)) && <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(next.addr || NC.addr)}`} target="_blank" rel="noopener noreferrer">Directions</a>}
            </div>}
          </section>
        )}
        {coming.length > 1 && <><h2>{then ? `Later ${cal.low(then.day)}` : 'Later today'}</h2><div className="tr-list">{coming.slice(1).map((x) => (nextRow ? <Row key={x.id} r={x} time /> : <Job key={x.id} j={x} />))}</div></>}
        <div className="tr-btns">{biz.add && <button type="button" className="btn" onClick={() => setSheet({ k: biz.add[1] })}>{biz.add[0]}</button>}{TABS.some((t) => t.type === 'schedule') && <button type="button" className="btn" onClick={() => { setDay(cal.ahead[1]); setWeek(0); toType('schedule') }}>{cal.name(cal.ahead[1]).split(',')[0]}</button>}</div>
      </div><div>
        {db.match && <><h2>{db.match.h}</h2>{Match()}</>}
        <h2>Money</h2>
        <div className="tr-list"><button type="button" className="tr-row" onClick={() => toType('money')}><b>In the bank</b><em>{usd(db.bank)}</em><small>{usd(toCome(db))} still to come in. {usd(toPay(db, soon))} to pay by {short(soon)}.</small></button></div>
        <section className="tr-wa">
          <h2>By WhatsApp</h2>
          <div className="wa-chat">{bubbles.map(([me, text, t]) => <div key={text} className={`wa-b${me ? ' me' : ''}`}>{text}<span className="wa-t">{clock(t)}</span></div>)}</div>
          <button type="button" className="wa-save" onClick={() => (biz.saved.c ? setOpen(biz.saved.c) : toType(biz.saved.tab))}><small>Saved</small><strong>{say(biz.saved.t)}<span aria-hidden="true">›</span></strong></button>
        </section>
      </div></div>
      <p className="tr-tag">{biz.feeds.length > 1 ? `Pulls from ${biz.feeds.slice(0, -1).join(', ')} and ${biz.feeds[biz.feeds.length - 1]}. ` : ''}A sample. Everything in it is made up.</p>
    </>
  )

  /* ── Schedule ── */
  const days = Array.from({ length: 7 }, (_, n) => plus(today, week * 7 + n))
  const list = db.jobs.filter((j) => j.day === day)
  const turn = (n) => { const w = week + n; setWeek(w); setDay(Array.from({ length: 7 }, (_, i) => plus(today, w * 7 + i)).find(cal.isOpen)) }
  const scheduleScreen = (t) => (
    <>
      <div className="tr-head" style={{ marginBottom: 0 }}><h1>{t.l}</h1><button type="button" className="btn w" onClick={() => setSheet({ k: 'book', day })}>{biz.job.book}</button></div>
      <div className="tr-weeknav"><button type="button" className="btn" aria-label="Week before" disabled={week === 0} onClick={() => turn(-1)}>‹</button><b>{short(days[0])} to {short(days[6])}</b><button type="button" className="btn" aria-label="Week after" disabled={week === 1} onClick={() => turn(1)}>›</button></div>
      <div className="tr-week">{days.map((d) => { const n = db.jobs.filter((j) => j.day === d).length; return <button type="button" key={d} aria-pressed={d === day} aria-label={`${weekday(d)} ${short(d)}, ${plural(n, biz.job.one, biz.job.many)}`} className={d === day ? 'on' : ''} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)}<b>{dom(d)}</b><small>{n || (cal.isOpen(d) ? '0' : 'Off')}</small></button> })}</div>
      <div className="tr-grid">{days.map((d) => { const mine = db.jobs.filter((j) => j.day === d); return <div key={d}><button type="button" className={`d${d === day ? ' on' : ''}`} aria-pressed={d === day} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)}<b>{dom(d)}</b></button>{mine.map((j) => <button type="button" key={j.id} className={`s${j.st !== 'booked' ? ' past' : ''}`} onClick={() => setSheet({ k: 'job', j: j.id })}>{clock(j.t)}<b>{named(j)}</b></button>)}{!mine.length && <em>{cal.isOpen(d) ? 'Free' : 'Off'}</em>}</div> })}</div>
      <div className="tr-cols"><div>
        <h2>{cal.name(day)}</h2>
        {list.length ? <div className="tr-list">{list.map((j) => <Job key={j.id} j={j} />)}</div> : <p>{cal.isOpen(day) ? 'Nothing booked.' : 'Closed.'}</p>}
      </div><div>
        {biz.crew && <><h2>{biz.crew.title}</h2><div className="tr-list">{biz.crew.list.map(([name, what]) => { const n = list.filter((j) => j.who === name && j.st === 'booked').length; return <div key={name} className="tr-row flat"><b>{name}</b><em>{n ? plural(n, biz.job.one, biz.job.many) : cal.isOpen(day) ? 'Open' : 'Off'}</em><small>{what}</small></div> })}</div></>}
      </div></div>
    </>
  )

  /* ── Boards ── */
  const boardScreen = (t) => {
    const B = biz.boards[t.key]; const mine = db.rows.filter((r) => r.b === t.key)
    const groups = B.stages.map((s) => [s, mine.filter((r) => rowStage(db, r) === s.k).sort((a, b) => (a.day || '') < (b.day || '') ? -1 : (a.day || '') > (b.day || '') ? 1 : (a.t || 0) - (b.t || 0))]).filter((x) => x[1].length)
    const half = Math.ceil(groups.length / 2)
    const Group = ([s, rows]) => <div key={s.k}><h2>{s.l}{s.total && !floor && <span>{usd(cents(rows.reduce((n, r) => n + (rowAmt(db, r) || 0), 0)))}</span>}</h2><div className="tr-list">{rows.map((r) => <Row key={r.id} r={r} />)}</div></div>
    return (
      <>
        <div className="tr-head"><h1>{t.l}</h1>{B.add && <button type="button" className="btn w" onClick={() => setSheet({ k: B.add[1], b: t.key })}>{B.add[0]}</button>}</div>
        {B.say && <p>{say(B.say)}</p>}
        {biz.floor && <div className="tr-btns" style={{ marginTop: 0 }}><button type="button" className="btn" onClick={() => setFloor(!floor)}>{floor ? biz.floor[1] : biz.floor[0]}</button></div>}
        <div className="tr-cols"><div>{groups.slice(0, half).map(Group)}</div><div>{groups.slice(half).map(Group)}</div></div>
      </>
    )
  }

  /* ── Stock ── */
  const stockScreen = (t) => {
    const due = db.stock.filter((s) => s.in).sort((a, b) => (a.in.day < b.in.day ? -1 : 1))
    const rank = (s) => free(db, s) / s.low
    return (
      <>
        <div className="tr-head"><h1>{t.l}</h1></div>
        <div className="tr-cols"><div>
          <h2>On the shelf</h2>
          <div className="tr-list">{[...db.stock].sort((a, b) => rank(a) - rank(b)).map((s) => { const n = free(db, s); const lo = n <= s.low; return <div key={s.id} className="tr-who"><div className="tr-row flat"><b>{s.name}</b><em className={lo ? 'owe' : ''}>{n < 0 ? `${-n} short` : `${n.toLocaleString('en-US')} ${s.unit || 'left'}`}</em><small>{[s.n !== n ? `${s.n - n} more on orders` : '', s.in ? `${s.in.n} coming in ${cal.low(s.in.day)}` : '', s.s].filter(Boolean).map(sentence).join(' ')}</small></div><div className={`tr-bar${lo ? ' lo' : ''}`}><i style={{ width: `${Math.max(0, Math.min(100, (n / s.full) * 100))}%` }} /></div>{lo && !s.in && <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'reorder', i: s.id })}>Order {s.need}</button></div>}{s.acts && <div className="tr-btns">{s.acts.map((a) => <button type="button" key={a.l} className="btn" onClick={act(a)}>{a.l}</button>)}</div>}</div> })}</div>
        </div><div>
          <h2>Coming in</h2>
          {due.length ? <div className="tr-list">{due.map((s) => <div key={s.id} className="tr-who"><div className="tr-row flat"><b>{s.in.n} {s.name.toLowerCase()}</b><em>{floor ? '' : usd(s.in.n * s.cost)}</em><small>{s.vendor}, {cal.low(s.in.day)}</small></div><div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'count', i: s.id })}>Count it in</button></div></div>)}</div> : <p>Nothing on the way.</p>}
        </div></div>
      </>
    )
  }

  /* ── Classes ── */
  const seatsScreen = (t) => {
    const kids = add(db.seats, 'kids'); const seats = add(db.seats, 'seats')
    return (
      <>
        <h1>{kids} of {seats} seats filled</h1>
        <div className="tr-cols"><div>
          <div className="tr-list" style={{ marginTop: 18 }}>{db.seats.map((k) => { const n = k.seats - k.kids; return <div key={k.id} className="tr-who" data-seat=""><div className="tr-row flat"><b>{k.name}</b><em>{n ? `${n} open` : 'Full'}</em><small>{k.kids} of {k.seats}, {k.who}. {k.wait.length ? `Waiting: ${k.wait.map((x) => `${x.name} ${x.family.split(' ')[0]}`).join(', ')}.` : 'Nobody waiting.'}</small></div><div className="tr-bar"><i style={{ width: `${(k.kids / k.seats) * 100}%` }} /></div>{n > 0 && k.wait.length > 0 && <div className="tr-btns"><button type="button" className="btn" onClick={() => change(o.seat(db, k.id), `${k.wait[0].name} has a seat in ${k.name}`, `${usd(biz.deposit)} deposit added for the ${k.wait[0].family}`)}>Give {k.wait[0].name} the seat</button></div>}</div> })}</div>
        </div><div>
          <h2>{biz.job.list}</h2>
          <div className="tr-list">{db.jobs.map((j) => <button type="button" key={j.id} className={`tr-row${j.st !== 'booked' ? ' past' : ''}`} onClick={() => setSheet({ k: 'job', j: j.id })}><b>{named(j)}</b><em>{j.st === 'done' ? 'Done' : j.st === 'missed' ? biz.job.missed : clock(j.t)}</em><small>{cal.name(j.day)}. {j.what}</small></button>)}</div>
          <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'book' })}>{biz.job.book}</button></div>
        </div></div>
      </>
    )
  }

  /* ── People ── */
  const needle = find.trim().toLowerCase()
  const shown = db.people.filter((c) => !c.hide && (!needle || `${c.name} ${c.phone || ''} ${c.group || ''}`.toLowerCase().includes(needle))).sort((a, b) => a.name.localeCompare(b.name))
  const nextOf = (c) => db.jobs.find((j) => j.c === c.id && j.st === 'booked')
  const peopleScreen = () => (
    <>
      <div className="tr-head"><h1>{plural(db.people.filter((c) => !c.hide).length, W.one, W.many)}</h1><button type="button" className="btn" onClick={() => setSheet({ k: 'person' })}>Add one</button></div>
      <input type="search" aria-label={`Find a ${W.one}`} placeholder={`Find a ${W.one}`} value={find} onChange={(e) => setFind(e.target.value)} />
      <div style={{ marginTop: 16 }}>{shown.length ? <div className="tr-list">{shown.map((c) => { const n = owes(db, c.id); const j = nextOf(c); return <button type="button" key={c.id} className="tr-row" onClick={() => setOpen(c.id)}><b>{c.name}</b><em>{n > 0 ? `${usd(n)} open` : ''}</em><small>{[c.meter ? `${c.meter.size - c.meter.used} of ${c.meter.size} left` : '', j ? `Next ${cal.low(j.day)}` : '', c.group].filter(Boolean).map(sentence).join(' ')}</small></button> })}</div> : <p>Nobody by that name.</p>}</div>
    </>
  )

  /* ── Money ── */
  const pays = [...db.pays].sort((a, b) => (a.day === b.day ? Number(b.id.replace(/\D/g, '') || 0) - Number(a.id.replace(/\D/g, '') || 0) : a.day < b.day ? 1 : -1))
  const recent = pays.filter((p) => p.day > plus(today, -30))
  const open1 = db.people.map((c) => [c, owes(db, c.id)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1])
  const why = (c) => { const mine = db.bills.filter((b) => b.c === c.id && b.left > 0); const t = mine.length === 1 ? `${mine[0].what}, ${cal.date(mine[0].day)}` : `${mine.length} open, oldest ${cal.date(mine[0].day)}`; return c.told ? `${t}. ${c.told === 'call' ? 'Called' : 'Wrote'} today` : t }
  const near = db.dues.filter((x) => x.day <= soon)
  const Due = (x) => <div key={x.id} className="tr-who"><div className="tr-row flat"><b>{x.what}</b><em>{usd(x.amt)}</em><small>{cal.name(x.day)}</small></div><div className="tr-btns"><button type="button" className="btn" onClick={() => change(o.payDue(db, x.id), `${x.what}: paid`, `${usd(x.amt)}, under ${x.cat.toLowerCase()}`)}>Mark it paid</button></div></div>
  const moneyScreen = (t) => (
    <>
      <h1>{t.l}</h1>
      <div className="tr-cols"><div>
        <div className="tr-list" style={{ marginTop: 18 }} data-cash="">
          <KV k="In the bank" v={usd(db.bank)} /><KV k="Still to come in" v={usd(toCome(db))} /><KV k={`To pay by ${short(soon)}`} v={usd(toPay(db, soon))} /><KV k="After all of that" v={usd(cents(db.bank + toCome(db) - toPay(db, soon)))} cls="tot" />
        </div>
        {db.match && <><h2>{db.match.h}</h2>{Match()}</>}
        <h2>Still to come in <span>{usd(toCome(db))}</span></h2>
        {open1.length ? <div className="tr-list" data-owed="">{open1.slice(0, all.owed ? 99 : 6).map(([c, n]) => <div key={c.id} className="tr-who"><button type="button" className="tr-row" onClick={() => setOpen(c.id)}><b>{c.name}</b><em>{usd(n)}</em><small>{why(c)}</small></button><div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'msg', c: c.id })}>Write to them</button><button type="button" className="btn" onClick={() => setSheet({ k: 'paid', c: c.id })}>Got paid</button></div></div>)}</div> : <p>Everybody paid.</p>}
        {!all.owed && open1.length > 6 && <button type="button" className="link" onClick={() => setAll({ ...all, owed: 1 })}>Show all {open1.length}</button>}
      </div><div>
        <h2>To pay by {short(soon)} <span>{usd(toPay(db, soon))}</span></h2>
        {near.length ? <div className="tr-list" data-dues="">{near.slice(0, all.dues ? 99 : 5).map(Due)}</div> : <p>Nothing due.</p>}
        {!all.dues && near.length > 5 && <button type="button" className="link" onClick={() => setAll({ ...all, dues: 1 })}>Show all {near.length}</button>}
        {db.dues.length > near.length && <><h2>After that <span>{usd(cents(toPay(db) - toPay(db, soon)))}</span></h2><div className="tr-list">{db.dues.filter((x) => x.day > soon).map(Due)}</div></>}
        <h2>Came in, last 30 days <span>{usd(add(recent))}</span></h2>
        <div className="tr-list" data-in="">{recent.slice(0, all.pays ? 999 : 5).map((p) => <button type="button" key={p.id} className="tr-row" onClick={() => setSheet({ k: 'pay', p: p.id })}><b>{p.c ? C(p.c).name : p.name || p.src}</b><em>{usd(p.amt)}</em><small>{p.how}, {cal.date(p.day)}{p.wait ? '. Needs a look' : ''}</small></button>)}</div>
        {!all.pays && recent.length > 5 && <button type="button" className="link" onClick={() => setAll({ ...all, pays: 1 })}>Show all {recent.length}</button>}
      </div></div>
    </>
  )

  /* ── Financials ── */
  const unsorted = db.costs.filter((e) => !e.cat)
  const costs = db.costs.filter((e) => e.cat && inside(e.day, when)).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
  const pl = profit(db, biz, when)
  const waits = add(unsorted.filter((e) => inside(e.day, when)))
  const year = (m) => `${monthName(m)}${m.slice(0, 4) === today.slice(0, 4) ? '' : ` ${m.slice(0, 4)}`}`
  const year12 = profit(db, biz, 'year')
  const gain = biz.gain || ['Profit', 'Loss']
  const shownMonths = cal.months.slice(0, all.months ? 12 : 4)
  const big = year12.came >= 1e6 // three columns of numbers this long don't fit a phone side by side
  const finScreen = () => (
    <>
      <div className="tr-head"><h1>Financials</h1><select className="tr-when" aria-label="Month" value={when} onChange={(e) => setWhen(e.target.value)}>{cal.months.map((m) => <option key={m} value={m}>{year(m)}{m === cal.now ? ' so far' : ''}</option>)}<option value="year">Last 12 months</option></select></div>
      <div className="tr-cols"><div>
        <section className="tr-pl" data-pl="">
          <h2>Money in</h2>
          {biz.srcs.filter((k) => pl.in[k] || biz.srcs.length < 3).map((k) => <KV key={k} k={k} v={usd(pl.in[k])} />)}
          {biz.own && <KV k={biz.ownWord} v={usd(-pl.own)} />}
          <div className="tr-kv tot"><span>{biz.own ? 'What you earned' : 'Total in'}</span><b>{usd(pl.came)}</b></div>
          <h2>Expenses</h2>
          {Object.entries(pl.out).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([k, n]) => <KV key={k} k={k} v={usd(n)} />)}
          <div className="tr-kv tot"><span>Total expenses</span><b>{usd(pl.spent)}</b></div>
          <div className="tr-kv net"><span>{pl.left < 0 ? gain[1] : gain[0]}</span><b>{usd(Math.abs(pl.left))}</b></div>
          <p>Counted on the day the money moved.{waits > 0 ? ` ${usd(waits)} isn’t in yet, see below.` : ''}{biz.outWord ? ` ${usd(add(db.sent.filter((x) => inside(x.day, when))))} ${biz.outWord}` : ''}</p>
        </section>
        {unsorted.length > 0 && <><h2>What were these? <span>{usd(add(unsorted))}</span></h2><div className="tr-list" data-unsorted="">{unsorted.map((e) => <button type="button" key={e.id} className="tr-row" onClick={() => setSheet({ k: 'sort', e: e.id })}><b>{e.what}</b><em>{usd(e.amt)}</em><small>{short(e.day)}</small></button>)}</div></>}
      </div><div>
        <h2>By month</h2>
        {big
          ? <div className="tr-list">{[...shownMonths.map((m) => [m, profit(db, biz, m)]), ...(all.months ? [['year', year12]] : [])].map(([m, x]) => <button type="button" key={m} className="tr-row" data-month="" onClick={() => { setWhen(m); main.current.scrollTop = 0 }}><b>{m === 'year' ? 'All 12 months' : monthName(m)}</b><em>{usd(x.left)}</em><small>In {usd(x.came)}, out {usd(x.spent)}</small></button>)}</div>
          :         <table className="tr-tab"><thead><tr><th>Month</th><th>In</th><th>Out</th><th>{gain[0]}</th></tr></thead><tbody>{shownMonths.map((m) => { const x = profit(db, biz, m); return <tr key={m}><th><button type="button" onClick={() => { setWhen(m); main.current.scrollTop = 0 }}>{monthName(m).slice(0, 3)}</button></th>{[x.came, x.spent, x.left].map((n, i) => <td key={i}>{usd(n)}</td>)}</tr> })}</tbody>{all.months && <tfoot><tr><th>Total</th>{[year12.came, year12.spent, year12.left].map((n, i) => <td key={i}>{usd(n)}</td>)}</tr></tfoot>}</table>}
        {!all.months && <button type="button" className="link" onClick={() => setAll({ ...all, months: 1 })}>Show all 12</button>}
        <h2>{when === 'year' ? 'Every expense' : `${monthName(when)} expenses`}</h2>
        {costs.length ? <div className="tr-list">{costs.slice(0, all.costs ? 999 : 5).map((e) => <button type="button" key={e.id} className="tr-row" onClick={() => setSheet({ k: 'sort', e: e.id })}><b>{e.what}</b><em>{usd(e.amt)}</em><small>{e.cat}, {cal.date(e.day)}{e.by === 'cash' ? ', cash' : ''}</small></button>)}</div> : <p>Nothing yet.</p>}
        {!all.costs && costs.length > 5 && <button type="button" className="link" onClick={() => setAll({ ...all, costs: 1 })}>Show all {costs.length}</button>}
        <div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'cost' })}>Add a cost</button><button type="button" className="btn" onClick={() => download(db, biz, cal, when)}>Download for your accountant</button></div>
      </div></div>
    </>
  )

  /* ── One person's page ── */
  const P = open && C(open)
  const personScreen = P && (() => {
    const n = owes(db, P.id); const bills = db.bills.filter((b) => b.c === P.id && b.left > 0)
    const jobs = db.jobs.filter((j) => j.c === P.id); const ahead = jobs.filter((j) => j.st === 'booked'); const rows = db.rows.filter((r) => r.c === P.id)
    const paid = pays.filter((p) => p.c === P.id)
    const main1 = n > 0 ? ['Got paid', { k: 'paid', c: P.id }] : biz.job.book && !P.payer ? [biz.job.book, { k: 'book', c: P.id }] : ['Message', { k: 'msg', c: P.id }]
    return (
      <>
        <button type="button" className="tr-back" onClick={() => setOpen(null)}>‹ {TABS[tab].l}</button>
        <h1>{P.name}</h1>
        <p>{[ahead[0] ? `Next: ${cal.low(ahead[0].day)} at ${clock(ahead[0].t)}` : '', P.addr].filter(Boolean).join(', ') || P.group || ''}</p>
        <div className="tr-btns">
          <button type="button" className="btn w tr-do" onClick={() => setSheet(main1[1])}>{main1[0]}</button>
          {main1[0] !== 'Message' && <button type="button" className="btn" onClick={() => setSheet({ k: 'msg', c: P.id })}>Message</button>}
          {P.phone && <a className="btn" href={`tel:${P.phone.replace(/\D/g, '')}`}>Call</a>}
          <button type="button" className="btn" onClick={() => setSheet({ k: 'edit', c: P.id })}>Edit</button>
        </div>
        <div className="tr-cols"><div>
          {P.meter && <section className="tr-card"><Meter m={P.meter} /></section>}
          <div className="tr-list" style={{ marginTop: 16 }}>
            <KV k="Open" v={n ? usd(n) : 'Nothing'} />
            {(P.kv || []).map(([k, v]) => <KV key={k} k={k} v={v} />)}
            {P.phone && <KV k="Phone" v={P.phone} />}
            {P.note && <KV k="Remember" v={P.note} />}
            {P.last && <KV k="Last time" v={P.last} />}
          </div>
          {bills.length > 0 && <><h2>Open bills <span>{usd(n)}</span></h2><div className="tr-list">{bills.map((b) => <div key={b.id} className="tr-row flat"><b style={{ fontWeight: 500, fontSize: 17 }}>{b.what}</b><em>{usd(b.left)}</em><small>{cal.date(b.day) === 'today' ? 'Today' : short(b.day)}{b.left !== b.amt ? `. ${usd(cents(b.amt - b.left))} of ${usd(b.amt)} paid` : ''}</small></div>)}</div></>}
        </div><div>
          {rows.length > 0 && <><h2>{biz.rowsWord || 'Work'}</h2><div className="tr-list">{rows.map((r) => <button type="button" key={r.id} className="tr-row" onClick={() => setSheet({ k: 'row', r: r.id })}><b>{stageOf(r).l}</b><em>{amtOf(r)}</em><small>{rowSmall(r)}</small></button>)}</div></>}
          {biz.job.book && !P.payer && <><h2>Coming up</h2>{ahead.length ? <div className="tr-list">{ahead.slice(0, 4).map((j) => <button type="button" key={j.id} className="tr-row" onClick={() => setSheet({ k: 'job', j: j.id })}><b>{cal.name(j.day)}</b><em>{clock(j.t)}</em><small>{j.what}</small></button>)}</div> : <p>Nothing booked.</p>}<div className="tr-btns"><button type="button" className="btn" onClick={() => setSheet({ k: 'book', c: P.id })}>{biz.job.book}</button></div></>}
          <h2>Payments</h2>
          {paid.length ? <div className="tr-list">{paid.slice(0, all.paid ? 999 : 4).map((p) => <button type="button" key={p.id} className="tr-row" onClick={() => setSheet({ k: 'pay', p: p.id })}><b>{usd(p.amt)}</b><em>{p.day === today ? 'Today' : short(p.day)}</em><small>{p.how}{p.from ? ` from ${p.from}` : ''}</small></button>)}</div> : <p>None in the last 12 months.</p>}
          {!all.paid && paid.length > 4 && <button type="button" className="link" onClick={() => setAll({ ...all, paid: 1 })}>Show all {paid.length}</button>}
        </div></div>
        <div className="tr-foot"><button type="button" className="btn w" onClick={() => setSheet(main1[1])}>{main1[0]}</button></div>
      </>
    )
  })()

  const badge = { today: db.alerts.length, money: db.match ? 1 : 0, fin: unsorted.length }
  const nav = TABS.filter((t) => !floor || ['board', 'stock'].includes(t.type)).map((t) => ({ ...t, n: badge[t.type] || 0 }))
  const T = TABS[tab]
  const screen = { today: () => todayScreen, schedule: scheduleScreen, board: boardScreen, stock: stockScreen, seats: seatsScreen, people: peopleScreen, money: moneyScreen, fin: finScreen }[T.type]
  return (
    <>
      <SampleHead title={`${biz.name} | ${biz.trade} sample`} description={biz.about} path={biz.path} />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        <style dangerouslySetInnerHTML={{ __html: WORKBENCH_CSS }} />
      </Head>
      <DemoLobby />
      <div className={`tr ${DEMO_PORTAL_ROOT_CLASS}`} ref={root} style={ready ? undefined : { visibility: 'hidden' }} data-ready={ready ? '' : undefined}>
        <div className="tr-body">
          <aside className="tr-side jk-rail">
            <div className="jk-rail-brand"><b>{biz.name}</b><span>{biz.trade}</span></div>
            <nav>{nav.map((t) => <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)}>{t.l}{t.n > 0 && <i>{t.n}</i>}</button>)}</nav>
            <div className="tr-feed"><span>Feeding this portal</span>{biz.feeds.map((f) => <em key={f}>{f}</em>)}</div>
          </aside>
          <main className="tr-main" ref={main}>{P ? personScreen : screen(T)}</main>
        </div>
        <nav className="mobilenav" style={{ gridTemplateColumns: `repeat(${nav.length},1fr)` }} aria-label="Screens">{nav.map((t) => <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}><Svg d={ICON[t.type]} />{t.l}{t.n > 0 && <i>{t.n}</i>}</button>)}</nav>
        {note && !sheet && <div className="tr-note" role="status"><div><b>{note.t}</b>{note.s && <span>{note.s}</span>}</div><div><button type="button" onClick={() => { note.undo(); setNote(null) }}>Undo</button><button type="button" onClick={() => setNote(null)}>Close</button></div></div>}
        {sheet && <div className="tr-veil" onClick={(e) => { if (e.target === e.currentTarget) setSheet(null) }}><div className="tr-sheet" role="dialog" aria-modal="true">
          <Sheet key={sheet.k + (sheet.c || sheet.r || sheet.j || sheet.e || sheet.p || sheet.i || '')} {...{ s: sheet, db, o, biz, cal, C, named, say, change, setSheet, setOpen, finishJob, missJob, runStage, stageOf, act, amtOf, floor }} />
        </div></div>}
      </div>
    </>
  )
}

// What came in and what went out, as one file a bookkeeper can open. Adds up to the same profit as the screen.
function download(db, biz, cal, when) {
  const cell = (v) => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`
  const rows = [
    ...db.pays.filter((p) => inside(p.day, when)).map((p) => [p.day, 'Came in', p.c ? db.people.find((c) => c.id === p.c).name : p.name || p.src, p.src, (p.amt - (p.own || 0)).toFixed(2)]),
    ...db.costs.filter((e) => inside(e.day, when) && e.cat && e.cat !== 'Personal').map((e) => [e.day, 'Went out', e.what, e.cat, e.amt.toFixed(2)]),
  ].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  const csv = [['Date', 'In or out', 'Who or what', 'Kind', 'Amount'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv' }))
  a.download = `${biz.path.slice(1)}-${when === 'year' ? 'last-12-months' : when}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function Sheet({ s, db, o, biz, cal, C, named, say, change, setSheet, setOpen, finishJob, missJob, runStage, stageOf, act, amtOf, floor }) {
  const c = s.c && C(s.c); const row = s.r && db.rows.find((r) => r.id === s.r); const j = s.j && db.jobs.find((x) => x.id === s.j)
  const pay = s.p && db.pays.find((p) => p.id === s.p); const cost = s.e && db.costs.find((e) => e.id === s.e); const item = s.i && db.stock.find((x) => x.id === s.i)
  const due = c ? owes(db, c.id) : 0
  const bill = s.bill && db.bills.find((b) => b.id === s.bill)
  const crew = biz.crew ? biz.crew.list.map((x) => x[0]) : []
  const firstPerson = (db.people.find((p) => !p.hide && !p.payer) || {}).id
  const openDays = cal.ahead.filter((d) => d <= plus(cal.today, 13))
  const [f, setF] = useState(() => ({
    msg: { msg: s.msg ? say(s.msg) : c ? `Hi ${first(c)}, ${due > 0 ? `here is where things stand: ${usd(due)} is open. Reply here with any questions. Thank you!` : nextLine(db, cal, c)}` : '' },
    paid: { amt: bill ? bill.left : due || '', how: c && c.how ? c.how : 'Check' },
    book: { c: s.c || firstPerson || '', name: '', what: '', day: s.day && cal.isOpen(s.day) ? s.day : cal.ahead[1], t: 600, price: '', who: crew[0] || '' },
    move: { day: j && j.day, t: j && j.t },
    order: { c: firstPerson, items: row && row.items ? Object.fromEntries(row.items) : {} },
    reorder: { n: item && item.need }, count: { n: item && item.in && item.in.n },
    cost: { what: '', amt: '', cat: biz.cats[0], by: 'card' }, person: { name: '', phone: '', note: '' }, edit: { name: c && c.name, phone: c && c.phone, note: c && c.note },
    row: {},
  })[s.k] || {})
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const close = () => setSheet(null)
  const Pick = (k, list) => <div className="tr-pick">{list.map((v) => <button type="button" key={v} className={`chip${f[k] === v ? ' on' : ''}`} aria-pressed={f[k] === v} onClick={() => setF({ ...f, [k]: v })}>{v}</button>)}</div>
  const form = (title, sub, body, label, ok, out) => <form onSubmit={(e) => { e.preventDefault(); if (ok) out() }}><h3>{title}</h3>{sub && <p>{sub}</p>}{body}<div className="tr-btns"><button type="button" className="btn" onClick={close}>Cancel</button><button type="submit" className="btn w grow" disabled={!ok}>{label}</button></div></form>
  const num = (k, l, more) => <label>{l}<input type="number" inputMode="decimal" min="0" step="any" value={f[k]} onChange={set(k)} placeholder="$" {...more} /></label>
  const text = (k, l, more) => <label>{l}<input value={f[k] || ''} onChange={set(k)} autoComplete="off" {...more} /></label>
  const dayTime = <div className="tr-two"><label>Day<select value={f.day} onChange={set('day')}>{openDays.map((d) => <option key={d} value={d}>{cal.name(d)}</option>)}</select></label><label>Time<select value={f.t} onChange={(e) => setF({ ...f, t: Number(e.target.value) })}>{Array.from({ length: 27 }, (_, i) => 420 + i * 30).concat(Number.isInteger(f.t / 30) ? [] : [f.t]).sort((a, b) => a - b).filter((m) => f.day > cal.today || m > NOW).map((m) => <option key={m} value={m}>{clock(m)}</option>)}</select></label></div>
  const timeOk = f.day > cal.today || f.t > NOW

  if (s.k === 'msg') {
    const ok = f.msg.trim().length > 0
    const send = (way) => { let next = o.personEdit(db, c.id, { told: way }); if (s.after) next = s.after(next); change(next, say(s.t) || (way === 'call' ? `Called ${first(c)}` : `Sent to ${first(c)}`), say(s.s) || (way === 'call' ? 'Saved on their page' : `By ${way}`)) }
    return <div><h3>{s.title || `Message ${c.name}`}</h3><p>{c.phone || 'No phone number yet. Add it with Edit on their page.'}</p><label>Your message<textarea value={f.msg} onChange={set('msg')} /></label><div className="tr-send">{(c.payer ? ['email'] : ['WhatsApp', 'text']).map((way, i) => <button type="button" key={way} className={`btn${i ? '' : ' w'}`} disabled={!ok} onClick={() => send(way)}>{way === 'WhatsApp' ? 'Send on WhatsApp' : way === 'text' ? 'Send as a text' : 'Send it'}</button>)}{c.phone && <a className="btn" href={`tel:${c.phone.replace(/\D/g, '')}`} onClick={() => send('call')}>Call instead</a>}<button type="button" className="btn" onClick={close}>Cancel</button></div></div>
  }
  if (s.k === 'paid') return form(`${c.name} paid you`, `${usd(bill ? bill.left : due)} is open.`, <>{num('amt', 'How much')}<div className="tr-lab">How</div>{Pick('how', HOW)}</>, 'Save it', Number(f.amt) > 0, () => { const amt = cents(Number(f.amt)); let next = o.pay(db, { c: c.id, amt, how: f.how, bill: s.bill }); if (s.to && s.r) next = o.row(next, s.r, { st: next.bills.some((b) => b.id === s.bill && b.left > 0) ? row.st : s.to }); const rest = owes(next, c.id); change(next, `${c.name} paid ${usd(amt)}`, rest > 0 ? `${usd(rest)} still open` : 'All paid up') })
  if (s.k === 'pay') return <div><h3>{usd(pay.amt)} from {pay.c ? C(pay.c).name : pay.name || pay.src}</h3><p>{pay.how}, {cal.date(pay.day)}. Counted under {pay.src.toLowerCase()}.</p>{(pay.al || []).length > 0 && <Lines list={pay.al.map(([id, n]) => [db.bills.find((b) => b.id === id).what, n])} />}<div className="tr-send">{pay.day === cal.today && <button type="button" className="btn" onClick={() => change(o.unpay(db, pay.id), `${usd(pay.amt)} is taken out`, 'The bill is open again')}>Delete this payment</button>}{pay.c && <button type="button" className="btn" onClick={() => { close(); setOpen(pay.c) }}>See {C(pay.c).name}</button>}<button type="button" className="btn" onClick={close}>Close</button></div></div>
  if (s.k === 'book') {
    const who = f.c === 'new' ? null : C(f.c)
    return form(biz.job.book, null, <><label>Who<select value={f.c} onChange={set('c')}>{db.people.filter((p) => !p.hide && !p.payer).sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}<option value="new">Somebody new</option></select></label>{f.c === 'new' && text('name', 'Name')}{text('what', 'What for', { placeholder: biz.job.eg })}{dayTime}{crew.length > 0 && <label>{biz.crew.who}<select value={f.who} onChange={set('who')}>{crew.map((n) => <option key={n}>{n}</option>)}</select></label>}{!biz.job.noPrice && num('price', 'Price, if you know it')}</>, 'Book it', f.what.trim() && timeOk && (who || f.name.trim()), () => { let next = db; let id = f.c; if (!who) { id = `c${db.seq}`; next = o.person(db, { name: f.name.trim(), note: '' }) } const clash = f.who && next.jobs.some((x) => x.day === f.day && x.t === f.t && x.who === f.who && x.st === 'booked'); next = o.job(next, { c: id, what: f.what.trim(), day: f.day, t: f.t, who: f.who, price: Number(f.price) || 0 }); change(next, `${who ? who.name : f.name.trim()} is booked`, `${cal.name(f.day)} at ${clock(f.t)}${clash ? `. ${f.who} already has something then` : ''}`) })
  }
  if (s.k === 'move') return form(`Move ${named(j)}`, `Now ${cal.low(j.day)} at ${clock(j.t)}.`, dayTime, 'Move it', timeOk, () => change(o.jobEdit(db, j.id, { day: f.day, t: f.t }), `${named(j)} is moved`, `${cal.name(f.day)} at ${clock(f.t)}`))
  if (s.k === 'job') {
    const live = j.st === 'booked'; const soon = live && j.day === cal.today
    return <div><h3>{named(j)}</h3><p>{cal.name(j.day)} at {clock(j.t)}{j.who ? `, ${j.who}` : ''}. {sentence(j.what)}</p>{j.lines && <Lines list={j.lines} sum={['Bill', j.price]} />}{j.note && <p style={{ marginTop: 10 }}>{sentence(j.note)}</p>}<div className="tr-send">{soon && <><button type="button" className="btn w" onClick={() => finishJob(j)}>{j.done || biz.job.done}</button><button type="button" className="btn" onClick={() => missJob(j)}>{biz.job.missed}</button></>}{live && <><button type="button" className={`btn${soon ? '' : ' w'}`} onClick={() => setSheet({ k: 'move', j: j.id })}>Move it</button><button type="button" className="btn" onClick={() => change(o.dropJob(db, j.id), `${named(j)} is cancelled`, `${cal.name(j.day)} at ${clock(j.t)} is open`)}>Cancel it</button></>}{j.c && <button type="button" className="btn" onClick={() => { close(); setOpen(j.c) }}>See {C(j.c).name}</button>}<button type="button" className="btn" onClick={close}>Close</button></div></div>
  }
  if (s.k === 'row') {
    const st = stageOf(row); const acts = row.acts && row.st === st.k ? row.acts : null
    return <div><h3>{named(row)}</h3><p>{st.l}{row.day ? `, ${cal.low(row.day)}${row.t ? ` at ${clock(row.t)}` : ''}` : ''}. {row.what ? sentence(row.what) : ''} {row.s ? sentence(row.s) : ''}</p>
      {row.items && <Lines list={row.items.map(([id, n]) => { const k = db.stock.find((x) => x.id === id); return [`${n} ${k.name.toLowerCase()}`, floor ? `${k.n} on the shelf` : n * k.price] })} sum={floor ? null : ['Order', rowAmt(db, row)]} />}
      {row.lines && <Lines list={row.lines} sum={row.sum && [row.sum, rowAmt(db, row)]} />}{row.kv && <Lines list={row.kv} />}{row.note && <p style={{ marginTop: 10 }}>{sentence(row.note)}</p>}
      {!row.items && !row.lines && amtOf(row) && <Lines list={[[st.amt || biz.boards[row.b].amt || 'Amount', amtOf(row)]]} />}
      <div className="tr-send">{acts ? acts.map((a, i) => <button type="button" key={a.l} className={`btn${i ? '' : ' w'}`} onClick={act(a)}>{a.l}</button>) : st.act && <button type="button" className="btn w" onClick={() => runStage(row, st)}>{st.act}</button>}{row.items && !row.gone && <button type="button" className="btn" onClick={() => setSheet({ k: 'order', r: row.id })}>Change it</button>}{row.c && !floor && <button type="button" className="btn" onClick={() => { close(); setOpen(row.c) }}>See {C(row.c).name}</button>}<button type="button" className="btn" onClick={close}>Close</button></div></div>
  }
  if (s.k === 'order') {
    const items = Object.entries(f.items).map(([id, n]) => [id, Math.floor(Number(n) || 0)]).filter((x) => x[1] > 0)
    const sum = cents(items.reduce((n, [id, k]) => n + k * db.stock.find((x) => x.id === id).price, 0))
    return form(row ? `Change ${named(row)}` : 'New order', null, <>{!row && <label>Who<select value={f.c} onChange={set('c')}>{db.people.filter((p) => !p.hide && !p.payer).sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}<div className="tr-qty">{db.stock.map((k) => <div key={k.id} style={{ display: 'contents' }}><span>{k.name}<small>{k.n} on the shelf{floor ? '' : `, ${usd(k.price)} each`}</small></span><input type="number" inputMode="numeric" min="0" aria-label={k.name} value={f.items[k.id] || ''} placeholder="0" onChange={(e) => setF({ ...f, items: { ...f.items, [k.id]: e.target.value } })} /></div>)}</div>{!floor && <Lines list={[]} sum={['Order', sum]} />}</>, 'Save it', items.length > 0, () => (row ? change(o.row(db, row.id, { items }), `${named(row)} is changed`, floor ? '' : usd(sum)) : change(o.addRow(db, { b: s.b || biz.nextFrom[0], c: f.c, items, st: biz.nextFrom[1], day: cal.today, t: 900, s: 'Entered just now' }), `${C(f.c).name} is in`, `${floor ? '' : `${usd(sum)}, `}ready to pack`)))
  }
  if (s.k === 'reorder') return form(`Order ${item.name.toLowerCase()}`, `From ${item.vendor}. ${usd(item.cost)} each.`, <>{num('n', 'How many', { placeholder: '0', step: 1 })}<Lines list={[]} sum={['Comes to', cents((Number(f.n) || 0) * item.cost)]} /></>, 'Send the order', Number(f.n) >= 1, () => { const n = Math.floor(Number(f.n)); change(o.reorder(db, item.id, n), `${n} ${item.name.toLowerCase()} ordered`, `Here about ${cal.low(cal.ahead[item.lead || 5])}`) })
  if (s.k === 'count') return form(`Count in ${item.name.toLowerCase()}`, `${item.in.n} on the way from ${item.vendor}.`, num('n', 'How many came', { placeholder: '0', step: 1 }), 'Save the count', f.n !== '' && Number(f.n) >= 0 && Number(f.n) <= item.in.n, () => { const n = Math.floor(Number(f.n)); const gone = item.in.n - n; change(o.countIn(db, item.id, n), `${n} ${item.name.toLowerCase()} on the shelf`, gone && !floor ? `${usd(gone * item.cost)} off the supplier’s bill, ${gone} short` : gone ? `${gone} short, the office knows` : 'Matches the bill') })
  if (s.k === 'sort') return <div><h3>{cost.what}, {usd(cost.amt)}</h3><p>{cost.by === 'cash' ? 'Cash' : cost.by === 'bank' ? 'Paid from the bank' : cost.by === 'payout' ? 'Taken out of a payout' : 'Business card'}, {short(cost.day)}</p><div className="tr-pick">{biz.cats.map((k) => <button type="button" key={k} className={`chip${cost.cat === k ? ' on' : ''}`} aria-pressed={cost.cat === k} onClick={() => change(o.sort(db, cost.id, k), `${usd(cost.amt)} is ${k.toLowerCase()}`, k === 'Personal' ? 'Left out of the business' : '')}>{k}</button>)}</div><div className="tr-btns"><button type="button" className="btn grow" onClick={close}>Cancel</button></div></div>
  if (s.k === 'cost') return form('Add a cost', null, <>{text('what', 'What was it', { placeholder: 'Parking' })}{num('amt', 'How much')}<div className="tr-lab">Paid by</div>{Pick('by', ['card', 'cash', 'bank'])}<div className="tr-lab">What kind</div>{Pick('cat', biz.cats.filter((k) => k !== 'Personal'))}</>, 'Save it', f.what.trim() && Number(f.amt) > 0, () => change(o.cost(db, { what: f.what.trim(), amt: cents(Number(f.amt)), cat: f.cat, by: f.by }), `${f.what.trim()}, ${usd(Number(f.amt))}`, `Saved under ${f.cat.toLowerCase()}`))
  if (s.k === 'edit') return form(`Edit ${c.name}`, null, <>{text('name', 'Name')}{text('phone', 'Phone', { type: 'tel' })}{text('note', 'Anything to remember')}</>, 'Save it', !!(f.name || '').trim(), () => change(o.personEdit(db, c.id, { name: f.name.trim(), phone: (f.phone || '').trim(), note: (f.note || '').trim() }), `${f.name.trim()} is saved`, ''))
  return form(`Add a ${biz.words.one}`, null, <>{text('name', 'Name')}{text('phone', 'Phone', { type: 'tel' })}{text('note', 'Anything to remember')}</>, 'Add them', !!f.name.trim(), () => { change(o.person(db, { name: f.name.trim(), phone: f.phone.trim(), note: f.note.trim() }), `${f.name.trim()} is added`, ''); setOpen(`c${db.seq}`) })
}
const nextLine = (db, cal, c) => { const j = db.jobs.find((x) => x.c === c.id && x.st === 'booked'); return j ? `see you ${cal.low(j.day)} at ${clock(j.t)}.` : '' }
