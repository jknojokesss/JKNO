// Sample consignment tracker shared by a grocery and its brands, at /lipkins-market.
//
// One record, two sides. The store sees every brand on its shelves; a brand
// sees only its own goods, at every store that linked it. Sales come in from
// the store's register, so nobody counts to know what sold. A shelf check is
// only there to find what is missing. A drop-off is entered by the brand and
// confirmed by the store, so both agree on it the day it happens.
//
// "Looking as" at the top switches sides over the SAME state: confirm a
// drop-off as the store and the brand's numbers have already moved.
//
// Invented store, brands and numbers (see rivermillData.js). Never model this
// on a real client's names or trade.
//
// Tomato (#F0A08C) is the one loud color. It means "money or shelf needs a
// person": a late bill, a drop-off to confirm, missing pieces, a shelf almost
// empty. It also marks the active screen. Don't spend it on decoration.

import { useEffect, useMemo, useRef, useState } from 'react'
import Head from 'next/head'
import SampleHead from '../../SampleHead'
import { useRouter } from 'next/router'
import SampleJkLogoLink from '../SampleJkLogoLink'
import { isDemoEmbedQuery } from '../../../lib/demoEmbed'
import { CONTACT_PHONE } from '../../../lib/marketing'
import {
  AS_OF, NOW, STORE, BRANDS, PENDING, TODAY_RINGS, NEXT_RINGS, OTHER_STORES, pos, sum, addDays,
} from './rivermillData'

const WHATSAPP_URL = 'https://wa.me/19175898455'
const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Instrument+Sans:wght@400;500;600;700&display=swap'

const NAV = [
  { id: 'brands', label: 'Brands' },
  { id: 'register', label: 'Register' },
  { id: 'check', label: 'Shelf check' },
  { id: 'owe', label: 'To pay brands' },
  { id: 'whatsapp', label: 'WhatsApp' },
]

/* ---------- formatting ---------- */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const $ = (n) => usd.format(n)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const mdAbs = (iso) => `${MON[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`
const md = (iso) => (iso === AS_OF ? 'Today' : mdAbs(iso))
const units = (n, b) => `${n} ${n === 1 ? b.unit : b.unit === 'box' ? 'boxes' : `${b.unit}s`}`
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

const dueWord = (p) => {
  if (p.owePcs <= 0) return { text: 'Paid up', tone: 'ok' }
  if (p.late) return { text: `Due ${days(p.lateDays)} ago`, tone: 'hot' }
  if (p.dueToday) return { text: 'Due today', tone: 'hot' }
  return { text: `Due ${md(p.due)}`, tone: '' }
}
const pace = (p) => (p.daysLeft === null ? 'Not selling yet' : p.daysLeft === 0 ? 'Out today at this pace' : p.daysLeft > 45 ? 'Plenty on the shelf' : `About ${days(p.daysLeft)} of stock left`)

// One line per entry. `me` is who is reading: the store or the brand.
const what = (ev, b, me) => {
  if (ev.t === 'drop') return me === 'brand' ? `You dropped off ${units(ev.n, b)}` : `${b.name} dropped off ${units(ev.n, b)}`
  if (ev.t === 'back') return me === 'brand' ? `You took back ${units(ev.n, b)}` : `${b.name} took back ${units(ev.n, b)}`
  if (ev.t === 'reg') return `Register rang up ${units(ev.n, b)}`
  if (ev.t === 'count') return `Shelf check: ${units(ev.n, b)} there`
  return me === 'brand' ? `${STORE} paid you ${$(ev.amt)} for ${units(ev.n, b)}` : `Paid ${$(ev.amt)} for ${units(ev.n, b)}`
}
const note = (ev, b) => {
  if (ev.t === 'count') return ev.miss > 0 ? `${units(ev.miss, b)} to recount` : 'All there'
  if (ev.t === 'reg') return ev.at ? `${ev.at}, register ${ev.lane}` : 'Week’s sales'
  if (ev.t === 'drop') return ev.ref ? `${ev.ref}. Confirmed by the store` : 'Confirmed by the store'
  return ev.ref || ''
}

/* ---------- small pieces ---------- */

function PageHead({ title, lede }) {
  return (
    <header className="rm-head">
      <h1>{title}</h1>
      {lede ? <p>{lede}</p> : null}
    </header>
  )
}

function Stat({ label, value, note: sub, tone, onClick }) {
  const El = onClick ? 'button' : 'div'
  return (
    <El type={onClick ? 'button' : undefined} className="rm-stat" onClick={onClick}>
      <span className="rm-stat__label">{label}</span>
      <span className={`rm-stat__value`}>{value}</span>
      <span className="rm-stat__note">{sub}</span>
    </El>
  )
}

function Tag({ children, tone }) {
  return <span className={`rm-tag${tone ? ` rm-tag--${tone}` : ''}`}>{children}</span>
}

const digits = (v) => v.replace(/[^\d]/g, '')

function Activity({ b, p, me }) {
  return (
    <div className="rm-log">
      <div className="rm-log__row rm-log__row--head"><span>Date</span><span>What happened</span><span>On shelf</span></div>
      {[...p.rows].reverse().map((ev) => (
        <div key={ev.i} className="rm-log__row">
          <span>{md(ev.d)}</span>
          <span>
            {what(ev, b, me)}
            {note(ev, b) ? <small className={ev.t === 'count' && ev.miss > 0 ? 'rm-hot' : ''}>{note(ev, b)}</small> : null}
          </span>
          <span>{ev.shelf}</span>
        </div>
      ))}
    </div>
  )
}

/** A drop-off the brand sent, waiting for the store to say "got it". */
function Confirm({ pd, b, confirm }) {
  const [n, setN] = useState(String(pd.n))
  return (
    <div className="rm-confirm">
      <div>
        <b>{b.name} says it dropped off {units(pd.n, b)}</b>
        <small>Sent from their side today at {pd.at}. Count the delivery and confirm. Both of you keep the same number.</small>
      </div>
      <div className="rm-confirm__act">
        <input type="number" inputMode="numeric" min="0" aria-label="Pieces received" value={n} onChange={(ev) => setN(digits(ev.target.value))} />
        <button type="button" className="rm-btn rm-btn--hot" disabled={n === '' || Number(n) === 0} onClick={() => confirm(pd.id, Number(n))}>
          {Number(n) === pd.n ? `Got it, ${pd.n}` : `We got ${n || 0}`}
        </button>
      </div>
    </div>
  )
}

/* ---------- store: Brands ---------- */

function BrandsTab({ list, pending, links, open, go, confirm, invite }) {
  const owing = list.filter((x) => x.p.owePcs > 0)
  const hot = list.filter((x) => x.p.late || x.p.dueToday)
  const low = list.filter((x) => x.p.low && !pending.some((pd) => pd.brand === x.b.id))
  const missing = sum(list, (x) => x.p.missing)

  return (
    <>
      <PageHead title="Every brand on your shelves" lede="The register says what sold. Each brand sees the same numbers you do, so the count is settled before anyone asks." />
      <div className="rm-stats">
        <Stat label="Sold today" value={sum(list, (x) => x.p.today)} note="Straight from the register" onClick={() => go('register')} />
        <Stat label="To pay brands" value={$(sum(list, (x) => x.p.owe))} note={`${owing.length} of ${list.length} brands`} onClick={() => go('owe')} />
        <Stat label="To pay next" value={$(sum(hot, (x) => x.p.owe))} note={hot.length ? hot.map((x) => x.b.name).join(', ') : 'Nothing waiting'} onClick={() => go('owe')} />
        <Stat label="Pieces to recount" value={missing} note={`${$(sum(list, (x) => x.p.missing * x.b.cost))} found at shelf checks`} onClick={() => go('check')} />
      </div>

      {pending.map((pd) => <Confirm key={pd.id} pd={pd} b={list.find((x) => x.b.id === pd.brand).b} confirm={confirm} />)}
      {low.length ? (
        <div className="rm-alert">
          <b>Running low:</b> {low.map((x) => `${x.b.name} (${x.p.shelf} left)`).join(', ')}. The brand sees it too.
        </div>
      ) : null}

      <div className="rm-cards">
        {list.map(({ b, p }) => {
          const d = dueWord(p)
          const link = links[b.id]
          return (
            <article key={b.id} className="rm-card">
              <button type="button" className="rm-card__top" onClick={() => open(b.id)}>
                <span>
                  <b>{b.name}</b>
                  <small>{b.what} · {b.aisle}</small>
                </span>
                {p.low ? <Tag tone="hot">Running low</Tag> : p.checkDue ? <Tag>Check due</Tag> : null}
              </button>
              <dl className="rm-nums">
                <div><dt>Received</dt><dd>{p.received}</dd></div>
                <div><dt>Sold</dt><dd>{p.sold}</dd></div>
                {p.back > 0 ? <div><dt>Sent back</dt><dd>{p.back}</dd></div> : null}
                <div><dt>On shelf</dt><dd>{p.shelf}</dd></div>
                <div><dt>To recount</dt><dd className={p.missing > 0 ? '' : 'rm-dim'}>{p.missing}</dd></div>
              </dl>
              <div className="rm-card__owe">
                <span>
                  <b className={d.tone === 'hot' ? 'rm-hot' : ''}>{p.owePcs > 0 ? $(p.owe) : 'Paid up'}</b>
                  <small>{p.owePcs > 0 ? `for ${units(p.owePcs, b)} · ${d.text}` : `${units(p.paidPcs, b)} paid for`}</small>
                </span>
                <button type="button" className="rm-btn rm-btn--ghost" onClick={() => open(b.id)}>Open</button>
              </div>
              <div className={`rm-card__link${link === 'on' ? ' on' : ''}`}>
                {link === 'on' ? <span>Linked. {b.rep} sees these numbers.</span> : null}
                {link === 'sent' ? <span>Invite sent to {b.rep}. Waiting for them to open it.</span> : null}
                {link === 'none' ? (
                  <>
                    <span>Not linked yet.</span>
                    <button type="button" className="rm-link" onClick={() => invite(b.id)}>Send {b.rep} the link</button>
                  </>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

/* ---------- store: Register ---------- */

function RegisterTab({ list, rings, ring }) {
  const byId = Object.fromEntries(list.map((x) => [x.b.id, x]))
  const sellers = list.filter((x) => x.p.week > 0).sort((a, z) => z.p.week - a.p.week)
  return (
    <>
      <PageHead title="The register does the counting" lede="Every consignment item that scans goes to its brand on its own. Nobody writes anything down, and the brand sees the sale the moment it happens." />
      <div className="rm-two">
        <section>
          <div className="rm-secthead">
            <h2 className="rm-h2">Today at the registers</h2>
            <button type="button" className="rm-btn" onClick={ring}>Ring up a sale</button>
          </div>
          <div className="rm-panel">
            <div className="rm-ring rm-ring--head"><span>Time</span><span>Item</span><span>Brand</span><span>Qty</span><span>Shelf now</span></div>
            {[...rings].reverse().map((r, i) => {
              const { b } = byId[r.brand]
              return (
                <div key={rings.length - i} className={`rm-ring${r.fresh ? ' rm-ring--new' : ''}`}>
                  <span>{r.at}</span><span>{b.item}<small>Register {r.lane}</small></span><span>{b.name}</span><span>{r.n}</span><span>{r.shelf}</span>
                </div>
              )
            })}
          </div>
        </section>
        <section>
          <h2 className="rm-h2">Last 7 days</h2>
          <div className="rm-panel">
            {sellers.map(({ b, p }) => (
              <div key={b.id} className="rm-week">
                <span><b>{b.name}</b><small className={p.low ? 'rm-hot' : ''}>{pace(p)}</small></span>
                <span><b>{p.week}</b><small>sold</small></span>
                <span><b>{p.shelf}</b><small>on shelf</small></span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

/* ---------- store: Shelf check ---------- */

function CheckRow({ b, p, add }) {
  const [n, setN] = useState('')
  const [done, setDone] = useState(null)
  const tooMany = n !== '' && Number(n) > p.shelf && !done
  const save = () => {
    const miss = p.shelf - Number(n)
    add(b.id, { t: 'count', n: Number(n) })
    setDone({ n: Number(n), miss })
    setN('')
  }
  return (
    <div className="rm-countrow">
      <div className="rm-countrow__who">
        <b>{b.name}</b>
        <small>{b.aisle} · {!p.lastCount ? 'not checked yet' : `last checked ${p.lastCount === AS_OF ? 'today' : mdAbs(p.lastCount)}`}</small>
      </div>
      <div className="rm-countrow__exp">
        <span>Register says</span>
        <b>{p.shelf}</b>
      </div>
      {done ? (
        <div className={`rm-countrow__done${done.miss > 0 ? ' rm-hot' : ''}`}>
          <b>{done.n} there.</b> {done.miss > 0 ? `${units(done.miss, b)} missing, ${$(done.miss * b.cost)}. ${b.name} sees it too.` : 'All there.'}
          <button type="button" className="rm-link" onClick={() => setDone(null)}>Check again</button>
        </div>
      ) : (
        <div className="rm-countrow__in">
          <input type="number" inputMode="numeric" min="0" placeholder="There" aria-label={`${b.name}: pieces on the shelf`} value={n} onChange={(ev) => setN(digits(ev.target.value))} />
          <button type="button" className="rm-btn" disabled={n === '' || tooMany} onClick={save}>Save</button>
          {tooMany ? <small className="rm-hot">More than the register says. Is there a drop-off waiting to be confirmed?</small> : null}
        </div>
      )}
    </div>
  )
}

function CheckTab({ list, add }) {
  const sorted = [...list].sort((a, z) => z.p.checkAge - a.p.checkAge)
  const due = sorted.filter((x) => x.p.checkDue)
  return (
    <>
      <PageHead title="A quick check, once in a while" lede="You don’t count to find out what sold. The register knows. A check only shows what went missing: stolen, broken, or never rung up." />
      {due.length ? <div className="rm-alert"><b>Not checked in 3 weeks:</b> {due.map((x) => x.b.name).join(', ')}. They are first on the list.</div> : null}
      <div className="rm-panel">
        {sorted.map(({ b, p }) => <CheckRow key={b.id} b={b} p={p} add={add} />)}
      </div>
    </>
  )
}

/* ---------- store: What we owe ---------- */

function OweTab({ list, add, open }) {
  const [paying, setPaying] = useState(null)
  const [ref, setRef] = useState('')
  const owing = list.filter((x) => x.p.owePcs > 0).sort((a, z) => a.p.due.localeCompare(z.p.due))
  const paidRows = list
    .flatMap(({ b }) => b.ev.filter((ev) => ev.t === 'pay').map((ev) => ({ ...ev, b })))
    .sort((a, z) => z.d.localeCompare(a.d))
  const pay = ({ b, p }) => {
    add(b.id, { t: 'pay', n: p.owePcs, amt: p.owe, ref: ref.trim() ? `Check ${ref.trim().replace(/^check\s*/i, '')}` : 'Check' })
    setPaying(null)
    setRef('')
  }
  return (
    <>
      <PageHead title="What to pay, brand by brand" lede="Only for pieces the register sold. Nobody gets paid for what is still on the shelf, and the brand is looking at the same total." />
      <div className="rm-panel">
        <div className="rm-row rm-row--head"><span>Brand</span><span>Sold, not paid</span><span>To pay</span><span>Due</span><span /></div>
        {owing.map((x) => {
          const { b, p } = x
          const d = dueWord(p)
          return (
            <div key={b.id} className="rm-row">
              <span><button type="button" className="rm-link rm-link--name" onClick={() => open(b.id)}>{b.name}</button><small>{$(b.cost)} a {b.unit}</small></span>
              <span>{units(p.owePcs, b)}</span>
              <span><b>{$(p.owe)}</b></span>
              <span className={d.tone === 'hot' ? 'rm-hot' : ''}>{d.text}</span>
              <span className="rm-row__act">
                {paying === b.id ? (
                  <>
                    <input type="text" placeholder="Check no." aria-label="Check number" value={ref} autoFocus onChange={(ev) => setRef(ev.target.value)} />
                    <button type="button" className="rm-btn" onClick={() => pay(x)}>Save</button>
                  </>
                ) : (
                  <button type="button" className="rm-btn rm-btn--ghost" onClick={() => { setPaying(b.id); setRef('') }}>Mark paid</button>
                )}
              </span>
            </div>
          )
        })}
        {owing.length === 0 ? <p className="rm-empty">Every brand is paid up.</p> : (
          <div className="rm-row rm-row--total"><span>Total</span><span>{sum(owing, (x) => x.p.owePcs)} pieces</span><span><b>{$(sum(owing, (x) => x.p.owe))}</b></span><span /><span /></div>
        )}
      </div>

      <h2 className="rm-h2">Paid</h2>
      <div className="rm-panel">
        {paidRows.map((ev, i) => (
          <div key={i} className="rm-row rm-row--paid">
            <span>{ev.b.name}</span><span>{units(ev.n, ev.b)}</span><span>{$(ev.amt)}</span><span>{md(ev.d)}</span><span>{ev.ref}</span>
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------- store: WhatsApp ---------- */

function Ticks() {
  return (
    <svg viewBox="0 0 16 11" aria-hidden="true" className="rm-ticks">
      <path d="M1 6l3.2 3.3L11 1.5M6.5 8l1.3 1.3L15 1.5" fill="none" stroke="#8DB8FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// What the manager or a stock clerk would text. Each answer is worked out from
// the brands as they stand right now, and "Yes" saves a real entry.
const ASKS = [
  {
    id: 'drop', brand: 'tante', q: () => 'Did Tante’s Kitchen deliver?',
    ok: (b, p, s) => s.pending.some((pd) => pd.brand === 'tante'),
    a: (b, p, s) => {
      const pd = s.pending.find((x) => x.brand === 'tante')
      return `${b.name} says it dropped off ${units(pd.n, b)} at ${pd.at}. ${p.shelf} were on the shelf, so that makes ${p.shelf + pd.n}. Confirm the ${pd.n}?`
    },
    yes: (b, p, s) => { const pd = s.pending.find((x) => x.brand === 'tante'); s.confirm(pd.id, pd.n) },
    done: (b) => `Confirmed. ${b.rep} at ${b.name} sees it on their side now.`,
  },
  {
    id: 'check', brand: 'orchard', q: () => 'Little Orchard, 13 on the shelf',
    ok: (b, p) => p.shelf > 13,
    a: (b, p) => `${b.name}: the register says ${p.shelf} should be there. You counted 13, so ${units(p.shelf - 13, b)} are missing. Save the check?`,
    yes: (b, p, s) => s.add(b.id, { t: 'count', n: 13 }),
    done: (b) => `Saved. ${b.name} sees the same count. What you owe did not change: that is only what the register sold.`,
  },
  {
    id: 'owe', q: () => 'What do we pay this week?',
    ok: () => true,
    a: (b, p, s) => {
      const soon = s.list.filter((x) => x.p.owePcs > 0 && x.p.due <= addDays(AS_OF, 7)).sort((a, z) => a.p.due.localeCompare(z.p.due))
      if (!soon.length) return 'Nothing is due in the next 7 days.'
      return `${soon.map((x) => `${x.b.name}: ${$(x.p.owe)}, ${dueWord(x.p).text.replace(/^(Due|Late)/, (w) => w.toLowerCase())}`).join('\n')}\nTotal ${$(sum(soon, (x) => x.p.owe))}.`
    },
  },
  {
    id: 'pay', brand: 'barrel', q: (b, p) => `Paid Oak Barrel ${$(p.owe)}, check 2231`,
    ok: (b, p) => p.owePcs > 0,
    a: (b, p) => `That covers all ${units(p.owePcs, b)} the register sold for ${b.name}. Mark it paid?`,
    yes: (b, p, s) => s.add(b.id, { t: 'pay', n: p.owePcs, amt: p.owe, ref: 'Check 2231' }),
    done: (b) => `Saved. ${b.name} is paid up, and ${b.rep} can see the check number.`,
  },
  {
    id: 'low', q: () => 'What is running low?',
    ok: () => true,
    a: (b, p, s) => {
      const low = s.list.filter((x) => x.p.daysLeft !== null && x.p.daysLeft <= 7).sort((a, z) => a.p.daysLeft - z.p.daysLeft)
      if (!low.length) return 'Nothing. Every brand has more than a week on the shelf.'
      return low.map((x) => `${x.b.name}: ${x.p.shelf} on the shelf, ${pace(x.p).toLowerCase()}`).join('\n')
    },
  },
]

function WhatsAppTab({ list, pending, add, confirm }) {
  const [msgs, setMsgs] = useState([{ from: 'bot', body: 'Good morning. Ask me what to pay or what is running low, or text me a shelf check.', time: NOW }])
  const [asked, setAsked] = useState([])
  const [follow, setFollow] = useState(null)
  const [typing, setTyping] = useState(false)
  const scroller = useRef(null)
  const timer = useRef(null)
  const minute = useRef(40)
  const s = { list, pending, add, confirm }
  const find = (id) => list.find((x) => x.b.id === id) || { b: null, p: null }

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs, typing])

  const push = (mine, reply, after) => {
    minute.current += 1
    const time = `9:${String(minute.current).padStart(2, '0')} AM`
    setMsgs((m) => [...m, { from: 'me', body: mine, time }])
    setFollow(null)
    setTyping(true)
    timer.current = window.setTimeout(() => {
      setMsgs((m) => [...m, { from: 'bot', body: reply, time }])
      setTyping(false)
      if (after) after()
    }, 900)
  }
  const ask = (item) => {
    if (typing) return
    const { b, p } = find(item.brand)
    setAsked((a) => [...a, item.id])
    push(item.q(b, p), item.a(b, p, s), () => { if (item.yes) setFollow(item) })
  }
  const yes = (item) => {
    if (typing) return
    const { b, p } = find(item.brand)
    item.yes(b, p, s)
    push('Yes', item.done(b))
  }
  const left = ASKS.filter((q) => !asked.includes(q.id) && q.ok(find(q.brand).b, find(q.brand).p, s))

  return (
    <>
      <PageHead title="Or do it all from WhatsApp" lede="No login and nothing to learn. Whoever is in the aisle texts, and the screens you just saw update. Tap a message and watch." />
      <div className="rm-wa">
        <div className="rm-phone">
          <div className="rm-phone__bar">
            <span className="rm-phone__av">L</span>
            <span><b>Lipkin’s consignment</b><small>Your store’s assistant</small></span>
          </div>
          <div className="rm-phone__msgs" ref={scroller} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`rm-bubble rm-bubble--${m.from}`}>
                <span>{m.body}</span>
                <span className="rm-bubble__t">{m.time}{m.from === 'me' ? <Ticks /> : null}</span>
              </div>
            ))}
            {typing ? <div className="rm-bubble rm-bubble--bot rm-typing" aria-label="Typing"><i /><i /><i /></div> : null}
          </div>
        </div>

        <div className="rm-wa__ask">
          <h2>{follow ? 'It asked before saving' : left.length ? 'Text it something' : 'That is the whole list'}</h2>
          <div className="rm-asks">
            {follow ? <button type="button" className="rm-ask rm-ask--yes" disabled={typing} onClick={() => yes(follow)}>Reply “Yes”</button> : null}
            {!follow && left.map((q) => <button key={q.id} type="button" className="rm-ask" disabled={typing} onClick={() => ask(q)}>{q.q(find(q.brand).b, find(q.brand).p)}</button>)}
          </div>
          <dl className="rm-points">
            <div><dt>The register already knows</dt><dd>What sold comes in on its own. You only text the odd thing: a delivery, a check, a payment.</dd></div>
            <div><dt>It asks before it saves</dt><dd>Nothing changes until you reply yes.</dd></div>
            <div><dt>The brand sees it too</dt><dd>Reply yes, then look as the brand. Their side has already changed.</dd></div>
            <div><dt>Brands can text as well</dt><dd>A brand asks what you owe them and gets the same number you see.</dd></div>
          </dl>
        </div>
      </div>
      <Cta />
    </>
  )
}

function Cta() {
  return (
    <section className="rm-cta">
      <div>
        <h2>This store is made up. Yours would run on your own register, your own brands and your own shelves.</h2>
        <p>I connect it to your register, load your brands and prices, and send each brand its link.</p>
      </div>
      <div className="rm-cta__act">
        <a className="rm-btn rm-btn--wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message Jonathan on WhatsApp</a>
        <span>{CONTACT_PHONE}</span>
      </div>
    </section>
  )
}

/* ---------- store: side sheet for one brand ---------- */

const FORMS = [
  { t: 'drop', label: 'Drop-off', field: 'Pieces received', save: 'Save drop-off' },
  { t: 'back', label: 'They took back', field: 'Pieces taken back', save: 'Save pickup' },
  { t: 'count', label: 'Shelf check', field: 'Pieces on the shelf', save: 'Save check' },
]

function Sheet({ b, p, link, add, invite, onClose }) {
  const [form, setForm] = useState(null)
  const [n, setN] = useState('')
  const f = FORMS.find((x) => x.t === form)
  const num = Number(n)
  const bad = n === '' || (form !== 'drop' && num > p.shelf) || (form !== 'count' && num === 0)
  const d = dueWord(p)

  useEffect(() => {
    const onKey = (ev) => { if (ev.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = () => {
    add(b.id, { t: form, n: num, ref: form === 'drop' ? 'Entered by the store' : undefined })
    setForm(null)
    setN('')
  }

  return (
    <div className="rm-sheetwrap" onClick={onClose}>
      <aside className="rm-sheet" role="dialog" aria-label={b.name} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className="rm-sheet__x" onClick={onClose} aria-label="Close">Close</button>
        <h2>{b.name}</h2>
        <p className="rm-sheet__sub">{b.what} · {b.aisle} · {$(b.cost)} a {b.unit} · pays within {b.term} days of a sale</p>
        <p className={`rm-linked${link === 'on' ? ' on' : ''}`}>
          {link === 'on' ? `Linked. ${b.rep} at ${b.name} is looking at this same record.` : null}
          {link === 'sent' ? `Invite sent to ${b.rep}. Once they open it, they see this same record.` : null}
          {link === 'none' ? <>Not linked yet. <button type="button" className="rm-link" onClick={() => invite(b.id)}>Send {b.rep} the link</button></> : null}
        </p>

        <dl className="rm-nums rm-nums--sheet">
          <div><dt>Received</dt><dd>{p.received}</dd></div>
          <div><dt>Sold</dt><dd>{p.sold}</dd></div>
          {p.back > 0 ? <div><dt>Sent back</dt><dd>{p.back}</dd></div> : null}
                <div><dt>On shelf</dt><dd>{p.shelf}</dd></div>
          <div><dt>To recount</dt><dd className={p.missing > 0 ? '' : 'rm-dim'}>{p.missing}</dd></div>
        </dl>
        <p className="rm-sheet__owe">
          {p.owePcs > 0
            ? <>To pay: <b className={d.tone === 'hot' ? 'rm-hot' : ''}>{$(p.owe)}</b> for {units(p.owePcs, b)}. {d.text}.</>
            : <>Paid up. {units(p.paidPcs, b)} paid for, {$(p.paidAmt)}.</>}
          {' '}{pace(p)}.{p.back ? ` They took back ${units(p.back, b)}.` : ''}
        </p>

        <div className="rm-sheet__acts">
          {FORMS.map((x) => (
            <button key={x.t} type="button" className={`rm-btn${form === x.t ? '' : ' rm-btn--ghost'}`} onClick={() => { setForm(form === x.t ? null : x.t); setN('') }}>{x.label}</button>
          ))}
          {p.owePcs > 0 ? <button type="button" className="rm-btn rm-btn--ghost" onClick={() => add(b.id, { t: 'pay', n: p.owePcs, amt: p.owe, ref: 'Check' })}>Mark {$(p.owe)} paid</button> : null}
        </div>
        {f ? (
          <div className="rm-sheet__form">
            <label className="rm-field">
              <span>{f.field}</span>
              <input type="number" inputMode="numeric" min="0" value={n} autoFocus onChange={(ev) => setN(digits(ev.target.value))} />
            </label>
            <button type="button" className="rm-btn" disabled={bad} onClick={save}>{f.save}</button>
            {form !== 'drop' && n !== '' && num > p.shelf ? <small className="rm-hot">The register says only {p.shelf} are there.</small> : null}
          </div>
        ) : null}

        <h3>Activity</h3>
        <Activity b={b} p={p} me="store" />
      </aside>
    </div>
  )
}

/* ---------- the brand's side ---------- */

function BrandSide({ x, link, pending, join, sendDrop }) {
  const { b, p } = x
  const [n, setN] = useState('')
  const [nudged, setNudged] = useState(false)
  const waiting = pending.filter((pd) => pd.brand === b.id)
  const d = dueWord(p)
  useEffect(() => { setN(''); setNudged(false) }, [b.id])

  if (link !== 'on') {
    return (
      <>
        <PageHead title={`${b.name}, your goods`} lede="A store links you once. After that you see your shelf there without calling anybody." />
        <div className="rm-invite">
          {link === 'sent' ? (
            <>
              <div className="rm-bubble rm-bubble--bot rm-invite__msg">
                <span>{STORE} invited {b.name} to see its goods on our shelves: what we received, what the register sold, what is left and what we owe you. Open your link to join.</span>
                <span className="rm-bubble__t">{NOW}</span>
              </div>
              <button type="button" className="rm-btn rm-btn--wa" onClick={() => join(b.id)}>Open the link and join</button>
              <small>No app to install. The link opens on any phone.</small>
            </>
          ) : (
            <>
              <b>No store has linked {b.name} yet.</b>
              <p>Look as the store, find {b.name} on the Brands screen and tap “Send {b.rep} the link”. Then come back here.</p>
            </>
          )}
        </div>
      </>
    )
  }

  const stores = [
    { name: STORE, shelf: p.shelf, week: p.week, owe: p.owe, due: d.text, late: d.tone === 'hot', live: true, low: p.low },
    ...OTHER_STORES.map((o) => ({ ...o, owe: o.owePcs * b.cost })),
  ]
  const lateStores = stores.filter((st) => st.late)

  return (
    <>
      <PageHead title={`${b.name}, every store`} lede="Each store linked you once. Now you see your shelf in all of them without a phone call or a trip." />
      <div className="rm-stats">
        <Stat label="Sold, to collect" value={$(sum(stores, (st) => st.owe))} note={`${stores.filter((st) => st.owe > 0).length} of ${stores.length} stores`} />
        <Stat label="Due today or earlier" value={$(sum(lateStores, (st) => st.owe))} tone={lateStores.length ? 'hot' : ''} note={lateStores.length ? lateStores.map((st) => st.name).join(', ') : 'All paid up'} />
        <Stat label="On shelves" value={sum(stores, (st) => st.shelf)} note="Still yours until it sells" />
        <Stat label="Sold, last 7 days" value={sum(stores, (st) => st.week)} note="From the stores’ registers" />
      </div>

      <div className="rm-panel">
        <div className="rm-srow rm-srow--head"><span>Store</span><span>On shelf</span><span>Sold, 7 days</span><span>To collect</span><span>Due</span></div>
        {stores.map((st) => (
          <div key={st.name} className={`rm-srow${st.live ? ' rm-srow--live' : ''}`}>
            <span><b>{st.name}</b>{st.live ? <small>Open below</small> : null}</span>
            <span>{st.shelf}{st.low ? <small className="rm-hot">Running low</small> : null}</span>
            <span>{st.week}</span>
            <span><b>{st.owe > 0 ? $(st.owe) : '$0.00'}</b></span>
            <span className={st.late ? 'rm-hot' : ''}>{st.due}</span>
          </div>
        ))}
      </div>

      <h2 className="rm-h2">At {STORE}</h2>
      <p className="rm-sub">The store is looking at this same record. Sales come from its register.</p>
      <dl className="rm-nums rm-nums--sheet rm-nums--wide">
        <div><dt>You dropped off</dt><dd>{p.received}</dd></div>
        <div><dt>Sold</dt><dd>{p.sold}</dd></div>
        {p.back > 0 ? <div><dt>Sent back</dt><dd>{p.back}</dd></div> : null}
                <div><dt>On shelf</dt><dd>{p.shelf}</dd></div>
        <div><dt>To recount</dt><dd className={p.missing > 0 ? '' : 'rm-dim'}>{p.missing}</dd></div>
      </dl>
      <p className="rm-sheet__owe">
        {p.owePcs > 0
          ? <>{STORE} pays you <b className={d.tone === 'hot' ? 'rm-hot' : ''}>{$(p.owe)}</b> for {units(p.owePcs, b)}. {d.text}.</>
          : <>{STORE} is paid up. {units(p.paidPcs, b)} paid for, {$(p.paidAmt)}.</>}
        {' '}<span className={p.low ? 'rm-hot' : ''}>{pace(p)}{p.today ? `, ${p.today} sold today` : ''}.</span>
      </p>

      <div className="rm-two rm-two--even">
        <div className="rm-sheet__form rm-sheet__form--col">
          <b>Dropping off more?</b>
          {waiting.map((pd) => <p key={pd.id} className="rm-wait">Waiting for the store to confirm {units(pd.n, b)}, sent {pd.at}.</p>)}
          <div className="rm-inline">
            <input type="number" inputMode="numeric" min="0" placeholder="Pieces" aria-label="Pieces dropped off" value={n} onChange={(ev) => setN(digits(ev.target.value))} />
            <button type="button" className="rm-btn" disabled={n === '' || Number(n) === 0} onClick={() => { sendDrop(b.id, Number(n)); setN('') }}>Tell the store</button>
          </div>
          <small>The store taps “Got it” and you both keep the same number.</small>
        </div>
        {p.owePcs > 0 ? (
          <div className="rm-sheet__form rm-sheet__form--col">
            <b>{d.tone === 'hot' ? `${$(p.owe)}, ${d.text.toLowerCase()}` : `${$(p.owe)} to collect, ${d.text.toLowerCase()}`}</b>
            <button type="button" className="rm-btn rm-btn--wa" disabled={nudged} onClick={() => setNudged(true)}>{nudged ? 'Reminder sent to the store' : 'Send the store a reminder on WhatsApp'}</button>
            <small>It goes with the store’s own numbers, so there is nothing to dispute.</small>
          </div>
        ) : null}
      </div>

      <h2 className="rm-h2">Activity at {STORE}</h2>
      <Activity b={b} p={p} me="brand" />
      <Cta />
    </>
  )
}

/* ---------- styles ---------- */

const C = {
  side: '#050F1C', sideLine: 'rgba(170,200,255,.10)', hot: '#F3F6FB', paper: '#081627', card: '#0E2138',
  ink: '#F3F6FB', sub: '#A6B5CA', muted: '#94A2B8', hair: '#1D3350', line: 'rgba(170,200,255,.10)',
  green: '#5FD39A', wa: '#5FD39A', wash: 'rgba(240,160,140,.08)',
}
const ui = "'Inter', system-ui, sans-serif"
const head = ui

const CSS = `
html,body{margin:0;background:${C.paper}}
.rm-shell{display:flex;min-height:100vh;font-family:${ui};color:${C.ink};font-size:15px;line-height:1.45;font-variant-numeric:tabular-nums}
.rm-shell *{box-sizing:border-box}
.rm-shell button{font-family:inherit;cursor:pointer}
.rm-side{width:220px;flex:none;background:${C.side};color:#D3DCE9;padding:22px 14px;display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.rm-brand b{display:block;font-family:${head};font-size:24px;font-weight:600;letter-spacing:-.01em}
.rm-brand span{font-size:var(--fs-s,12px);letter-spacing:0;text-transform:none;color:#94A2B8}
.rm-nav{display:flex;flex-direction:column;gap:2px;margin-top:26px}
.rm-nav button{display:flex;align-items:center;gap:8px;background:none;border:0;color:#D3DCE9;text-align:left;font-size:15px;font-weight:500;padding:10px 12px;border-radius:4px}
.rm-nav button:hover{background:${C.sideLine}}
.rm-nav button.on{background:rgba(255,255,255,.09);color:#fff!important}
.rm-nav__n{margin-left:auto;background:#0E2138;color:${C.hot};font-size:var(--fs-s,12px);font-weight:700;border-radius:99px;padding:1px 7px}
.rm-nav button.on .rm-nav__n{background:rgba(255,255,255,.22);color:#fff}
.rm-nav__wa{margin-left:auto;width:8px;height:8px;border-radius:50%;background:${C.wa}}
.rm-side__foot{margin-top:auto;font-size:var(--fs-s,12px);color:#94A2B8;line-height:1.5}
.rm-mobilenav{display:none}
.rm-main{flex:1;min-width:0}
.rm-status{background:#0B1B2F;color:${C.sub};font-size:var(--fs-s2,12.5px);padding:7px 30px}
.rm-content{padding:26px 30px 60px;max-width:1180px}
.rm-head h1{font-family:${head};font-weight:600;font-size:30px;letter-spacing:-.015em;margin:0 0 4px}
.rm-head p{margin:0 0 20px;color:${C.sub};max-width:640px}
.rm-h2{font-family:${head};font-weight:600;font-size:20px;margin:30px 0 10px}
.rm-hot{color:${C.hot}}
.rm-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}
.rm-stat{background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:14px 16px;text-align:left;display:flex;flex-direction:column;gap:2px;color:inherit}
.rm-stat__label{font-size:var(--fs-s2,12.5px);color:${C.sub};font-weight:600}
.rm-stat__value{font-family:${head};font-size:28px;font-weight:600;letter-spacing:-.01em}
.rm-stat__note{font-size:var(--fs-s2,12.5px);color:${C.muted};min-height:18px}
.rm-alert{background:${C.wash};border:1px solid #1D3350;border-radius:4px;padding:9px 14px;font-size:14px;margin-bottom:14px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}
.rm-link{background:none;border:0;padding:0;color:${C.hot};font-weight:600;font-size:inherit;text-decoration:underline;text-underline-offset:3px}
.rm-link--name{color:${C.ink};text-decoration:none;font-weight:600}
.rm-link--name:hover{text-decoration:underline}
.rm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(262px,1fr));gap:26px 44px}
.rm-card{background:none;border:0;border-top:1px solid #2B4567;border-radius:0;display:flex;flex-direction:column}
.rm-card__top{background:none;border:0;text-align:left;padding:14px 16px 8px;display:flex;justify-content:space-between;gap:8px;align-items:flex-start;color:inherit;width:100%}
.rm-card__top b{display:block;font-size:16.5px;font-weight:700}
.rm-card__top small{color:${C.sub};font-size:var(--fs-s2,12.5px)}
.rm-tag{flex:none;font-size:var(--fs-s,12px);font-weight:700;border-radius:99px;padding:2px 8px;background:#0B1B2F;color:${C.sub};white-space:nowrap}
.rm-tag--hot{background:${C.wash};color:${C.hot}}
.rm-nums{display:grid;grid-template-columns:repeat(auto-fit, minmax(54px, 1fr));margin:0;padding:6px 16px 12px;gap:4px}
.rm-nums div{display:flex;flex-direction:column-reverse}
.rm-nums dt{font-size:var(--fs-s,12px);color:${C.muted};font-weight:600}
.rm-nums dd{margin:0;font-family:${head};font-size:18px;font-weight:600}
.rm-card__owe{margin-top:auto;padding:4px 16px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px}
.rm-card__owe b{display:block;font-size:17px}
.rm-card__owe small{color:${C.sub};font-size:var(--fs-s2,12.5px)}
.rm-btn{background:#F3F6FB;color:#07142A;border:1px solid ${C.ink};border-radius:4px;padding:8px 14px;font-size:14px;font-weight:600;white-space:nowrap;text-decoration:none;display:inline-block}
.rm-btn--ghost{background:#0E2138;color:${C.ink};border-color:${C.hair}}
.rm-btn--wa{background:#F3F6FB;border-color:#F3F6FB;color:#07142A!important;font-weight:600}
.rm-btn:disabled{opacity:.45;cursor:default}
.rm-panel{background:${C.card};border:1px solid ${C.hair};border-radius:4px;overflow:hidden}
.rm-countrow{display:grid;grid-template-columns:1.4fr 110px 1.5fr;gap:14px;align-items:center;padding:12px 16px;border-top:1px solid ${C.line}}
.rm-countrow:first-child{border-top:0}
.rm-countrow__who b{display:block}
.rm-countrow__who small,.rm-countrow__exp span{color:${C.sub};font-size:var(--fs-s2,12.5px)}
.rm-countrow__exp{display:flex;flex-direction:column}
.rm-countrow__exp b{font-family:${head};font-size:22px}
.rm-countrow__in{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.rm-countrow__in input,.rm-row__act input,.rm-field input{width:92px;font:inherit;font-size:16px;padding:8px 10px;border:1px solid ${C.hair};border-radius:4px;background:#0E2138}
.rm-countrow__in small{flex-basis:100%;font-size:var(--fs-s2,12.5px)}
.rm-countrow__done{font-size:14px;color:${C.green};display:flex;flex-wrap:wrap;gap:4px 10px}
.rm-row{display:grid;grid-template-columns:1.5fr 1fr .8fr .9fr 1.3fr;gap:12px;align-items:center;padding:12px 16px;border-top:1px solid ${C.line}}
.rm-row small{display:block;color:${C.muted};font-size:var(--fs-s2,12.5px)}
.rm-row--head{border-top:0;font-size:var(--fs-s,12px);font-weight:700;color:${C.muted};text-transform:none;letter-spacing:0;padding-top:10px;padding-bottom:8px}
.rm-row--total{background:#0B1B2F;font-weight:600}
.rm-row--paid{font-size:14px;color:${C.sub};padding-top:9px;padding-bottom:9px}
.rm-row--paid:first-child{border-top:0}
.rm-row__act{display:flex;gap:6px;justify-content:flex-end}
.rm-row__act input{width:104px;font-size:14px}
.rm-empty{padding:18px 16px;margin:0;color:${C.sub}}
.rm-wa{display:grid;grid-template-columns:340px 1fr;gap:28px;align-items:start}
.rm-phone{background:#0B1B2F;border-radius:22px;border:8px solid #2B4567;overflow:hidden;display:flex;flex-direction:column;height:540px}
.rm-phone__bar{background:#16304F;color:#fff;display:flex;gap:10px;align-items:center;padding:10px 12px}
.rm-phone__bar b{display:block;font-size:14.5px}
.rm-phone__bar small{font-size:var(--fs-s,12px);opacity:.8}
.rm-phone__av{width:34px;height:34px;border-radius:50%;background:#0E2138;color:#8DB8FF;display:grid;place-items:center;font-weight:700}
.rm-phone__msgs{flex:1;overflow-y:auto;padding:12px 10px;display:flex;flex-direction:column;gap:7px}
.rm-bubble{max-width:86%;padding:7px 9px 5px;border-radius:4px;font-size:var(--fs-m2,13.5px);line-height:1.4;white-space:pre-line;box-shadow:none}
.rm-bubble--bot{background:#0E2138;align-self:flex-start}
.rm-bubble--me{background:rgba(95,211,154,.10);align-self:flex-end}
.rm-bubble__t{display:flex;justify-content:flex-end;align-items:center;gap:3px;font-size:var(--fs-s,12px);color:#94A2B8;margin-top:2px}
.rm-ticks{width:15px;height:10px}
.rm-typing{display:flex;gap:4px;padding:11px 12px}
.rm-typing i{width:6px;height:6px;border-radius:50%;background:#1D3350;animation:rm-b 1s infinite}
.rm-typing i:nth-child(2){animation-delay:.15s}.rm-typing i:nth-child(3){animation-delay:.3s}
@keyframes rm-b{0%,60%,100%{opacity:.3}30%{opacity:1}}
.rm-wa__ask h2{font-family:${head};font-size:20px;font-weight:600;margin:4px 0 10px}
.rm-asks{display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-height:60px}
.rm-ask{background:rgba(95,211,154,.10);border:1px solid #1D3350;border-radius:4px;padding:9px 13px;font-size:14.5px;text-align:left;color:${C.ink}}
.rm-ask--yes{background:#F3F6FB;border-color:#F3F6FB;color:#07142A!important;font-weight:600}
.rm-ask:disabled{opacity:.5}
.rm-points{margin:22px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:14px 22px}
.rm-points dt{font-weight:700}
.rm-points dd{margin:2px 0 0;color:${C.sub};font-size:14px}
.rm-cta{margin-top:34px;background:${C.side};color:#fff;border-radius:4px;padding:24px 26px;display:flex;justify-content:space-between;gap:24px;align-items:center;flex-wrap:wrap}
.rm-cta h2{font-family:${head};font-size:21px;font-weight:600;margin:0 0 4px;max-width:560px}
.rm-cta p{margin:0;color:#94A2B8;max-width:520px}
.rm-cta__act{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.rm-cta__act span{font-size:var(--fs-m,13px);color:#94A2B8}
.rm-sheetwrap{position:fixed;inset:0;background:rgba(20,26,22,.42);z-index:50;display:flex;justify-content:flex-end;font-family:${ui};color:${C.ink};font-size:15px;font-variant-numeric:tabular-nums}
.rm-sheetwrap *{box-sizing:border-box}
.rm-sheetwrap button{font-family:inherit;cursor:pointer}
.rm-sheet{width:min(520px,100%);background:${C.paper};height:100%;overflow-y:auto;padding:22px 24px 40px;position:relative}
.rm-sheet h2{font-family:${head};font-size:26px;font-weight:600;margin:0 60px 2px 0}
.rm-sheet h3{font-size:var(--fs-s,12px);text-transform:none;letter-spacing:0;color:${C.muted};margin:24px 0 8px}
.rm-sheet__x{position:absolute;top:22px;right:22px;background:none;border:0;color:${C.sub};font-weight:600;text-decoration:underline}
.rm-sheet__sub{color:${C.sub};font-size:var(--fs-m2,13.5px);margin:0 0 14px}
.rm-nums--sheet{background:#0E2138;border:1px solid ${C.hair};border-radius:4px;padding:12px 16px}
.rm-sheet__owe{margin:12px 0}
.rm-sheet__acts{display:flex;flex-wrap:wrap;gap:8px}
.rm-sheet__form{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;background:#0E2138;border:1px solid ${C.hair};border-radius:4px;padding:12px 14px;margin-top:10px}
.rm-sheet__form small{flex-basis:100%}
.rm-field{display:flex;flex-direction:column;gap:4px;font-size:var(--fs-s2,12.5px);color:${C.sub};font-weight:600}
.rm-field input{width:130px}
.rm-log{background:#0E2138;border:1px solid ${C.hair};border-radius:4px;overflow:hidden}
.rm-log__row{display:grid;grid-template-columns:62px 1fr 64px;gap:10px;padding:9px 14px;border-top:1px solid ${C.line};font-size:14px}
.rm-log__row small{display:block;color:${C.muted};font-size:var(--fs-s2,12.5px)}
.rm-log__row span:last-child{text-align:right;font-weight:600}
.rm-log__row--head{border-top:0;font-size:var(--fs-s,12px);font-weight:700;color:${C.muted};text-transform:none;letter-spacing:0}
.rm-stmt{background:#0E2138;border:1px solid ${C.hair};border-radius:4px;padding:12px 14px;font-family:${ui};font-size:var(--fs-m2,13.5px);white-space:pre-wrap;margin:0 0 10px}
.rm-embed .rm-status{display:none}
@media(max-width:860px){
  .rm-side{display:none}
  .rm-mobilenav{display:flex;gap:6px;overflow-x:auto;padding:10px 14px;background:${C.side};position:sticky;top:0;z-index:5}
  .rm-mobilenav button{flex:none;background:none;border:0;color:#D3DCE9;border-radius:4px;padding:7px 13px;font-size:14px;font-weight:600}
  .rm-mobilenav button.on{background:rgba(255,255,255,.09);color:#fff!important}
  .rm-shell{flex-direction:column}
  .rm-status{padding:7px 16px}
  .rm-content{padding:18px 14px 50px}
  .rm-head h1{font-size:25px}
  .rm-stats{grid-template-columns:1fr 1fr}
  .rm-stat__value{font-size:23px}
  .rm-countrow{grid-template-columns:1fr 84px;gap:8px 12px}
  .rm-countrow__in,.rm-countrow__done{grid-column:1/-1}
  .rm-row{grid-template-columns:1.3fr 1fr;gap:4px 12px}
  .rm-row--head{display:none}
  .rm-row__act{grid-column:1/-1;justify-content:flex-start;margin-top:4px}
  .rm-wa{grid-template-columns:1fr}
  .rm-phone{height:460px;max-width:360px}
  .rm-points{grid-template-columns:1fr}
}
.rm-green{color:${C.green}}
.rm-dim{color:${C.muted}}
.rm-sub{color:${C.sub};margin:-6px 0 12px}
.rm-look{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 30px;background:#0E2138;border-top:1px solid ${C.hair};border-bottom:1px solid ${C.hair};font-family:${ui};font-size:14px;color:${C.sub};position:sticky;top:0;z-index:20}
.rm-look__seg{display:inline-flex;border:1px solid #2B4567;border-radius:4px;overflow:hidden}
.rm-look__seg button{background:none;border:0;padding:7px 16px;font:inherit;font-weight:500;color:#A6B5CA;cursor:pointer}
.rm-look__seg button.on{background:#F3F6FB;color:#07142A;font-weight:600}
.rm-look select{font:inherit;font-weight:600;padding:6px 8px;border:1px solid ${C.hair};border-radius:4px;background:#0E2138;color:${C.ink}}
.rm-shell--brand .rm-side{background:#050F1C}
.rm-side{top:47px;height:calc(100vh - 47px)}
.rm-shell--brand .rm-brand b{font-size:21px;line-height:1.15;margin-bottom:4px}
.rm-btn--hot{background:#F3F6FB;border-color:#F3F6FB;color:#07142A}
.rm-confirm{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 18px;background:${C.wash};border:1.5px solid ${C.hot};border-radius:4px;padding:12px 16px;margin-bottom:14px}
.rm-confirm b{display:block;font-size:16px}
.rm-confirm small{color:${C.sub};font-size:var(--fs-m,13px)}
.rm-confirm__act{display:flex;gap:8px;align-items:center}
.rm-confirm__act input,.rm-inline input{width:84px;font:inherit;font-size:16px;padding:8px 10px;border:1px solid ${C.hair};border-radius:4px;background:#0E2138}
.rm-card__link{padding:0 16px 8px;font-size:var(--fs-s2,12.5px);color:${C.sub};display:flex;flex-wrap:wrap;gap:4px 8px}
.rm-card__link.on span::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:${C.green};margin-right:6px;vertical-align:1px}
.rm-linked{font-size:var(--fs-m2,13.5px);color:${C.sub};margin:0 0 14px}
.rm-linked.on{color:${C.ink}}
.rm-two{display:grid;grid-template-columns:1.5fr 1fr;gap:22px;align-items:start}
.rm-two--even{grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}
.rm-two .rm-h2{margin-top:0}
.rm-secthead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
.rm-secthead .rm-h2{margin:0}
.rm-ring{display:grid;grid-template-columns:76px 1.3fr 1.2fr 40px 74px;gap:10px;align-items:center;padding:9px 16px;border-top:1px solid ${C.line};font-size:14px}
.rm-ring small,.rm-week small,.rm-srow small{display:block;color:${C.muted};font-size:var(--fs-s,12px)}
.rm-ring--head,.rm-srow--head{border-top:0;font-size:var(--fs-s,12px);font-weight:700;color:${C.muted};text-transform:none;letter-spacing:0}
.rm-ring span:nth-child(4),.rm-ring span:nth-child(5){text-align:right;font-weight:600}
.rm-ring--new{background:#0B1B2F;animation:rm-in .5s ease-out}
@keyframes rm-in{from{background:#0B1B2F}to{background:#0B1B2F}}
.rm-week{display:grid;grid-template-columns:1fr 54px 64px;gap:10px;align-items:center;padding:10px 16px;border-top:1px solid ${C.line}}
.rm-week:first-child{border-top:0}
.rm-week span:not(:first-child){text-align:right}
.rm-week b{display:block}
.rm-srow{display:grid;grid-template-columns:1.6fr .8fr .9fr 1fr 1fr;gap:12px;align-items:center;padding:12px 16px;border-top:1px solid ${C.line}}
.rm-srow--live{background:#0B1B2F}
.rm-nums--wide{max-width:560px}
.rm-sheet__form--col{flex-direction:column;align-items:flex-start;margin-top:0}
.rm-sheet__form--col small{color:${C.sub};font-size:var(--fs-s2,12.5px)}
.rm-inline{display:flex;gap:8px;align-items:center}
.rm-wait{margin:0;color:${C.hot};font-weight:600;font-size:14px}
.rm-invite{background:#0E2138;border:1px solid ${C.hair};border-radius:4px;padding:20px;max-width:520px;display:flex;flex-direction:column;gap:12px;align-items:flex-start}
.rm-invite p{margin:0;color:${C.sub}}
.rm-invite small{color:${C.muted}}
.rm-invite__msg{max-width:100%;background:rgba(95,211,154,.10);box-shadow:none;font-size:14.5px}
@media(max-width:860px){
  .rm-look{padding:8px 14px;font-size:var(--fs-m,13px)}
  .rm-mobilenav{top:0;position:static}
  .rm-two,.rm-two--even{grid-template-columns:1fr}
  .rm-ring{grid-template-columns:64px 1fr 34px 52px;font-size:var(--fs-m2,13.5px)}
  .rm-ring span:nth-child(3){display:none}
  .rm-srow{grid-template-columns:1.4fr .6fr 1fr;gap:4px 10px}
  .rm-srow span:nth-child(3),.rm-srow--head{display:none}
  .rm-srow span:nth-child(5){grid-column:1/-1;font-size:var(--fs-m,13px)}
}

/* new look: the numbers are plain pairs, not a row of boxes */
.rm-stat{background:none!important;border:0!important;padding:4px 0!important;text-align:left}
.rm-stats{gap:14px 44px!important;padding:6px 0 18px;border-bottom:1px solid rgba(170,200,255,.10)}
`

/* ---------- page ---------- */

export default function RivermillMarketPortal() {
  const router = useRouter()
  const embed = router.asPath.includes('embed=1') || isDemoEmbedQuery(router.query)
  const [side, setSide] = useState('store')
  const [tab, setTab] = useState('brands')
  const [brands, setBrands] = useState(BRANDS)
  const [pending, setPending] = useState(PENDING)
  const [links, setLinks] = useState(() => Object.fromEntries(BRANDS.map((b) => [b.id, b.unlinked ? 'none' : 'on'])))
  const [fresh, setFresh] = useState([]) // sales rung up during this visit
  const [me, setMe] = useState('barrel') // which brand "Looking as: a brand" shows
  const [openId, setOpenId] = useState(null)
  const clock = useRef(40)

  const list = useMemo(() => brands.map((b) => ({ b, p: pos(b) })), [brands])
  const stamp = () => {
    clock.current += 1
    return `9:${String(clock.current).padStart(2, '0')} AM`
  }
  // Every entry made on either side lands here, dated today.
  const add = (id, ev) => setBrands((bs) => bs.map((b) => (b.id === id ? { ...b, ev: [...b.ev, { ...ev, d: AS_OF }] } : b)))
  const confirm = (pid, n) => {
    const pd = pending.find((x) => x.id === pid)
    if (!pd) return
    setPending((ps) => ps.filter((x) => x.id !== pid))
    add(pd.brand, { t: 'drop', n })
  }
  const sendDrop = (id, n) => setPending((ps) => [...ps, { id: `p${Date.now()}`, brand: id, n, at: stamp() }])
  const invite = (id) => setLinks((l) => ({ ...l, [id]: 'sent' }))
  const join = (id) => setLinks((l) => ({ ...l, [id]: 'on' }))
  const ring = () => {
    const id = NEXT_RINGS.find((b, i) => i >= fresh.length % NEXT_RINGS.length && list.find((x) => x.b.id === b).p.shelf > 0)
      || list.find((x) => x.p.shelf > 0)?.b.id
    if (!id) return
    const r = { at: stamp(), brand: id, n: 1, lane: (fresh.length % 3) + 1 }
    setFresh((f) => [...f, r])
    add(id, { t: 'reg', n: 1, at: r.at, lane: r.lane })
  }
  // The feed shows what the shelf was right after each sale.
  const rings = useMemo(() => {
    const out = []
    const seen = {}
    ;[...TODAY_RINGS, ...fresh.map((r) => ({ ...r, fresh: true }))].forEach((r) => {
      const x = list.find((y) => y.b.id === r.brand)
      const todays = x.p.rows.filter((ev) => ev.t === 'reg' && ev.d === AS_OF && ev.at)
      seen[r.brand] = (seen[r.brand] || 0) + 1
      out.push({ ...r, shelf: todays[seen[r.brand] - 1]?.shelf ?? x.p.shelf })
    })
    return out
  }, [list, fresh])

  const go = (id) => {
    setTab(id)
    setOpenId(null)
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }
  const look = (who) => {
    setSide(who)
    setOpenId(null)
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }
  const target = list.find((x) => x.b.id === openId)
  const mine = list.find((x) => x.b.id === me)
  const navLabel = side === 'brand' ? mine.b.name : NAV.find((n) => n.id === tab)?.label
  const badge = {
    brands: pending.length,
    check: list.filter((x) => x.p.checkDue).length,
    owe: list.filter((x) => x.p.late || x.p.dueToday).length,
  }

  return (
    <>
      <SampleHead
        title="Lipkin’s Market | Store consignment sample"
        description="Sample consignment tracker shared by a grocery and its brands: the register says what sold and both sides see the same numbers. Made-up business."
        path="/lipkins-market"
      />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <SampleJkLogoLink />

      <div className="rm-look">
        <span>One record, two sides. Looking as</span>
        <div className="rm-look__seg" role="group" aria-label="Looking as">
          <button type="button" className={side === 'store' ? 'on' : ''} onClick={() => look('store')}>The store</button>
          <button type="button" className={side === 'brand' ? 'on' : ''} onClick={() => look('brand')}>A brand</button>
        </div>
        {side === 'brand' ? (
          <select aria-label="Which brand" value={me} onChange={(ev) => setMe(ev.target.value)}>
            {list.map(({ b }) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        ) : null}
      </div>

      <div className={`rm-shell${embed ? ' rm-embed' : ''}${side === 'brand' ? ' rm-shell--brand' : ''}`}>
        {side === 'store' ? (
          <div className="rm-mobilenav" aria-label="Sections">
            {NAV.map((n) => <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}{badge[n.id] ? ` (${badge[n.id]})` : ''}</button>)}
          </div>
        ) : null}
        <aside className="rm-side jk-rail">
          {side === 'store' ? (
            <>
              <div className="rm-brand jk-rail-brand"><b>Lipkin’s</b><span>Market</span></div>
              <nav className="rm-nav">
                {NAV.map((n) => (
                  <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} aria-current={tab === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
                    {n.label}
                    {badge[n.id] ? <span className="rm-nav__n">{badge[n.id]}</span> : null}
                    {n.id === 'whatsapp' ? <span className="rm-nav__wa" aria-hidden="true" /> : null}
                  </button>
                ))}
              </nav>
              <p className="rm-side__foot jk-rail-foot">{list.length} brands. Register sales in as of {NOW}.</p>
            </>
          ) : (
            <>
              <div className="rm-brand jk-rail-brand"><b>{mine.b.name}</b><span>Brand</span></div>
              <nav className="rm-nav"><button type="button" className="on" aria-current="page">My stores</button></nav>
              <p className="rm-side__foot jk-rail-foot">You see only your own goods. Other brands’ numbers never show here.</p>
            </>
          )}
        </aside>
        <main className="rm-main">
          <div className="rm-status">Sample. The store, the brands, the people and every number are made up.</div>
          <div className="rm-content">
            {side === 'brand' ? <BrandSide x={mine} link={links[me]} pending={pending} join={join} sendDrop={sendDrop} /> : null}
            {side === 'store' && tab === 'brands' && <BrandsTab list={list} pending={pending} links={links} open={setOpenId} go={go} confirm={confirm} invite={invite} />}
            {side === 'store' && tab === 'register' && <RegisterTab list={list} rings={rings} ring={ring} />}
            {side === 'store' && tab === 'check' && <CheckTab list={list} add={add} />}
            {side === 'store' && tab === 'owe' && <OweTab list={list} add={add} open={setOpenId} />}
            {side === 'store' && tab === 'whatsapp' && <WhatsAppTab list={list} pending={pending} add={add} confirm={confirm} />}
          </div>
        </main>
      </div>
      {target && side === 'store' ? <Sheet b={target.b} p={target.p} link={links[target.b.id]} add={add} invite={invite} onClose={() => setOpenId(null)} /> : null}
    </>
  )
}
