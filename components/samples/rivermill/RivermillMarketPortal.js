// Sample consignment tracker for a grocery at /rivermill-market.
//
// The store's side of consignment: one grocery, many brands' goods on its
// shelves. For each brand it answers four things a manager gets asked at the
// door: how many did you leave, how many did you take back, how many are left,
// and what do we owe you. /demo is the brand's side of the same deal.
//
// Invented store, brands and numbers (see rivermillData.js). Every entry made
// on screen (drop-off, pickup, count, payment) goes through the same math as
// the starting data, on the Brands, Shelf count, What we owe and WhatsApp
// screens alike.
//
// Tomato (#CC4125) is the one loud color. It means "money or shelf needs a
// person": a late bill, a count that is overdue, a shelf almost empty. It also
// marks the active screen. Don't spend it on decoration.

import { useEffect, useMemo, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import SampleJkLogoLink from '../SampleJkLogoLink'
import { isDemoEmbedQuery } from '../../../lib/demoEmbed'
import { CONTACT_PHONE } from '../../../lib/marketing'
import { AS_OF, NOW, BRANDS, COUNT_EVERY, pos, sum, addDays } from './rivermillData'

const WHATSAPP_URL = 'https://wa.me/19175898455'
const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Instrument+Sans:wght@400;500;600;700&display=swap'

const NAV = [
  { id: 'brands', label: 'Brands' },
  { id: 'count', label: 'Shelf count' },
  { id: 'owe', label: 'What we owe' },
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
  if (p.owePcs <= 0) return { text: 'Nothing owed', tone: 'ok' }
  if (p.late) return { text: `Late ${days(p.lateDays)}`, tone: 'hot' }
  if (p.dueToday) return { text: 'Due today', tone: 'hot' }
  return { text: `Due ${md(p.due)}`, tone: '' }
}

const WHAT = {
  drop: (e, b) => `${b.name} dropped off ${units(e.n, b)}`,
  back: (e, b) => `${b.name} took back ${units(e.n, b)}`,
  count: (e, b) => `Counted ${units(e.n, b)} on the shelf`,
  pay: (e, b) => `Paid ${$(e.amt)} for ${units(e.n, b)}`,
}

/** The statement the store can send a brand: the store's own record, line by line. */
const statement = (b, p) =>
  [
    `Rivermill Market, statement for ${b.name}, ${mdAbs(AS_OF)}`,
    `Received: ${units(p.received, b)}`,
    `Taken back: ${units(p.back, b)}`,
    `On the shelf: ${units(p.shelf, b)}${p.lastCount ? ` (counted ${p.lastCount === AS_OF ? 'today' : mdAbs(p.lastCount)})` : ''}`,
    `Sold: ${units(p.sold, b)}`,
    `Paid: ${units(p.paidPcs, b)}, ${$(p.paidAmt)}`,
    `We owe: ${$(p.owe)} for ${units(p.owePcs, b)} at ${$(b.cost)}`,
  ].join('\n')

/* ---------- small pieces ---------- */

function PageHead({ title, lede }) {
  return (
    <header className="rm-head">
      <h1>{title}</h1>
      {lede ? <p>{lede}</p> : null}
    </header>
  )
}

function Stat({ label, value, note, tone, onClick }) {
  return (
    <button type="button" className="rm-stat" onClick={onClick}>
      <span className="rm-stat__label">{label}</span>
      <span className={`rm-stat__value${tone ? ` rm-${tone}` : ''}`}>{value}</span>
      <span className="rm-stat__note">{note}</span>
    </button>
  )
}

function Tag({ children, tone }) {
  return <span className={`rm-tag${tone ? ` rm-tag--${tone}` : ''}`}>{children}</span>
}

function NumField({ label, value, onChange, max, autoFocus }) {
  return (
    <label className="rm-field">
      <span>{label}</span>
      <input
        type="number" inputMode="numeric" min="0" max={max} value={value} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
      />
    </label>
  )
}

/* ---------- Brands ---------- */

function BrandsTab({ list, open, go }) {
  const oweTotal = sum(list, (x) => x.p.owe)
  const owing = list.filter((x) => x.p.owePcs > 0)
  const late = list.filter((x) => x.p.late)
  const today = list.filter((x) => x.p.dueToday)
  const toCount = list.filter((x) => x.p.countDue)
  const low = list.filter((x) => x.p.low)
  const shelf = sum(list, (x) => x.p.shelf)

  return (
    <>
      <PageHead title="Every brand on your shelves" lede="What each one left, what they took back, what is still here and what you owe. Your record, not theirs." />
      <div className="rm-stats">
        <Stat label="You owe brands" value={$(oweTotal)} note={`${owing.length} of ${list.length} brands`} onClick={() => go('owe')} />
        <Stat label="Late or due today" value={$(sum([...late, ...today], (x) => x.p.owe))} tone={late.length + today.length ? 'hot' : ''} note={late.length + today.length ? [...late, ...today].map((x) => x.b.name).join(', ') : 'Nothing waiting'} onClick={() => go('owe')} />
        <Stat label="Pieces on the shelf" value={shelf} note="Still the brands’ goods, not yours" />
        <Stat label="Counts overdue" value={toCount.length} tone={toCount.length ? 'hot' : ''} note={`Not counted in over ${COUNT_EVERY} days`} onClick={() => go('count')} />
      </div>

      {low.length ? (
        <div className="rm-alert">
          <b>Almost empty:</b> {low.map((x) => `${x.b.name} (${x.p.shelf} left)`).join(', ')}.
          <button type="button" className="rm-link" onClick={() => open(low[0].b.id)}>Ask for a drop-off</button>
        </div>
      ) : null}

      <div className="rm-cards">
        {list.map(({ b, p }) => {
          const d = dueWord(p)
          return (
            <article key={b.id} className="rm-card">
              <button type="button" className="rm-card__top" onClick={() => open(b.id)}>
                <span>
                  <b>{b.name}</b>
                  <small>{b.what} · {b.aisle}</small>
                </span>
                {p.countDue ? <Tag tone="hot">Count overdue</Tag> : p.low ? <Tag tone="hot">Almost empty</Tag> : null}
              </button>
              <dl className="rm-nums">
                <div><dt>Received</dt><dd>{p.received}</dd></div>
                <div><dt>Took back</dt><dd>{p.back}</dd></div>
                <div><dt>Sold</dt><dd>{p.sold}</dd></div>
                <div><dt>On shelf</dt><dd>{p.shelf}</dd></div>
              </dl>
              <div className="rm-card__owe">
                <span>
                  <b className={d.tone === 'hot' ? 'rm-hot' : ''}>{p.owePcs > 0 ? $(p.owe) : 'Paid up'}</b>
                  <small>{p.owePcs > 0 ? `for ${units(p.owePcs, b)} · ${d.text}` : `Last counted ${p.lastCount ? md(p.lastCount) : 'never'}`}</small>
                </span>
                <button type="button" className="rm-btn rm-btn--ghost" onClick={() => open(b.id)}>Open</button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

/* ---------- Shelf count ---------- */

function CountRow({ b, p, add }) {
  const [n, setN] = useState('')
  const [done, setDone] = useState(null)
  const tooMany = n !== '' && Number(n) > p.shelf && !done
  const save = () => {
    const soldNow = p.shelf - Number(n)
    add(b.id, { t: 'count', n: Number(n) })
    setDone({ n: Number(n), soldNow })
    setN('')
  }
  return (
    <div className="rm-countrow">
      <div className="rm-countrow__who">
        <b>{b.name}</b>
        <small>{b.aisle} · last counted {!p.lastCount ? 'never' : p.lastCount === AS_OF ? 'today' : mdAbs(p.lastCount)}</small>
      </div>
      <div className="rm-countrow__exp">
        <span>Should be up to</span>
        <b>{p.shelf}</b>
      </div>
      {done ? (
        <div className="rm-countrow__done">
          <b>{done.n} left.</b> {done.soldNow > 0 ? `${units(done.soldNow, b)} sold, ${$(done.soldNow * b.cost)} added to what you owe.` : 'Nothing sold since the last count.'}
          <button type="button" className="rm-link" onClick={() => setDone(null)}>Count again</button>
        </div>
      ) : (
        <div className="rm-countrow__in">
          <input type="number" inputMode="numeric" min="0" placeholder="Left" aria-label={`${b.name}: pieces left on the shelf`} value={n} onChange={(e) => setN(e.target.value.replace(/[^\d]/g, ''))} />
          <button type="button" className="rm-btn" disabled={n === '' || tooMany} onClick={save}>Save</button>
          {tooMany ? <small className="rm-hot">More than you were given. Check for a drop-off nobody logged.</small> : null}
        </div>
      )}
    </div>
  )
}

function CountTab({ list, add }) {
  const sorted = [...list].sort((a, z) => z.p.countAge - a.p.countAge)
  const overdue = sorted.filter((x) => x.p.countDue)
  return (
    <>
      <PageHead title="Walk the aisle, type one number" lede="Count what is left of each brand. It works out what sold and what that adds to the bill." />
      {overdue.length ? <div className="rm-alert"><b>{overdue.length} not counted in over {COUNT_EVERY} days:</b> {overdue.map((x) => x.b.name).join(', ')}. They are first on the list.</div> : null}
      <div className="rm-panel">
        {sorted.map(({ b, p }) => <CountRow key={b.id} b={b} p={p} add={add} />)}
      </div>
    </>
  )
}

/* ---------- What we owe ---------- */

function OweTab({ list, add, open }) {
  const [paying, setPaying] = useState(null)
  const [ref, setRef] = useState('')
  const owing = list.filter((x) => x.p.owePcs > 0).sort((a, z) => a.p.due.localeCompare(z.p.due))
  const paid = list
    .flatMap(({ b }) => b.ev.filter((e) => e.t === 'pay').map((e) => ({ ...e, b })))
    .sort((a, z) => z.d.localeCompare(a.d))
  const pay = ({ b, p }) => {
    add(b.id, { t: 'pay', n: p.owePcs, amt: p.owe, ref: ref.trim() || 'Check' })
    setPaying(null)
    setRef('')
  }
  return (
    <>
      <PageHead title="What you owe, brand by brand" lede="Only for pieces that sold and have not been paid. Nobody gets paid for what is still on the shelf." />
      <div className="rm-panel">
        <div className="rm-row rm-row--head"><span>Brand</span><span>Sold, not paid</span><span>You owe</span><span>Due</span><span /></div>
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
                    <input type="text" placeholder="Check no." aria-label="Check number" value={ref} autoFocus onChange={(e) => setRef(e.target.value)} />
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
        {paid.map((e, i) => (
          <div key={i} className="rm-row rm-row--paid">
            <span>{e.b.name}</span><span>{units(e.n, e.b)}</span><span>{$(e.amt)}</span><span>{md(e.d)}</span><span>{e.ref}</span>
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------- WhatsApp ---------- */

function Ticks() {
  return (
    <svg viewBox="0 0 16 11" aria-hidden="true" className="rm-ticks">
      <path d="M1 6l3.2 3.3L11 1.5M6.5 8l1.3 1.3L15 1.5" fill="none" stroke="#53BDEB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// What the manager or a stock clerk would text. Each answer is worked out from
// the brands as they stand right now, and "Yes" saves a real entry.
const ASKS = [
  {
    id: 'count', brand: 'orchard', q: () => 'Little Orchard, 13 left',
    a: (b, p) => `${b.name}: ${p.shelf} were on the shelf at the last count, 13 now, so ${units(p.shelf - 13, b)} sold. That adds ${$((p.shelf - 13) * b.cost)} to what you owe them. Save the count?`,
    ok: (b, p) => p.shelf > 13,
    ev: () => ({ t: 'count', n: 13 }),
    done: (b, p) => `Saved. You now owe ${b.name} ${$(p.owe)}, due ${md(p.due)}.`,
  },
  {
    id: 'drop', brand: 'tante', q: () => 'Tante’s Kitchen just dropped 36',
    a: (b, p) => `${b.name}: 36 received, on top of ${p.shelf} on the shelf. That makes ${p.shelf + 36}. Save the drop-off?`,
    ok: () => true,
    ev: () => ({ t: 'drop', n: 36, ref: 'By WhatsApp' }),
    done: (b, p) => `Saved. ${units(p.shelf, b)} on the shelf. You owe nothing for these until they sell.`,
  },
  {
    id: 'owe', q: () => 'What do we owe this week?',
    a: (b, p, list) => {
      const soon = list.filter((x) => x.p.owePcs > 0 && x.p.due <= addDays(AS_OF, 7)).sort((a, z) => a.p.due.localeCompare(z.p.due))
      if (!soon.length) return 'Nothing is due in the next 7 days.'
      return `${soon.map((x) => `${x.b.name}: ${$(x.p.owe)}, ${dueWord(x.p).text.replace(/^(Due|Late)/, (w) => w.toLowerCase())}`).join('\n')}\nTotal ${$(sum(soon, (x) => x.p.owe))}.`
    },
    ok: () => true,
  },
  {
    id: 'pay', brand: 'barrel', q: (b, p) => `Paid Oak Barrel ${$(p.owe)}, check 2231`,
    a: (b, p) => `That covers all ${units(p.owePcs, b)} you owe ${b.name} for. Mark it paid?`,
    ok: (b, p) => p.owePcs > 0,
    ev: (b, p) => ({ t: 'pay', n: p.owePcs, amt: p.owe, ref: 'Check 2231' }),
    done: (b) => `Saved. ${b.name} is paid up.`,
  },
  {
    id: 'stmt', brand: 'braid', q: () => 'Send Golden Braid their statement',
    a: (b, p) => `${statement(b, p)}\n\nSend this to ${b.rep} at ${b.name}?`,
    ok: () => true,
    done: (b) => `Sent to ${b.rep}. If their count is different, it is one line to compare.`,
  },
]

function WhatsAppTab({ list, add }) {
  const [msgs, setMsgs] = useState([{ from: 'bot', body: 'Good morning. Text me a count, a drop-off or a payment, or ask what you owe.', time: NOW }])
  const [asked, setAsked] = useState([])
  const [follow, setFollow] = useState(null)
  const [typing, setTyping] = useState(false)
  const scroller = useRef(null)
  const timer = useRef(null)
  const minute = useRef(40)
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
      setMsgs((m) => [...m, { from: 'bot', body: reply(), time }])
      setTyping(false)
      if (after) after()
    }, 900)
  }
  const ask = (item) => {
    if (typing) return
    const { b, p } = find(item.brand)
    setAsked((a) => [...a, item.id])
    push(item.q(b, p), () => item.a(b, p, list), () => { if (item.done) setFollow(item) })
  }
  const yes = (item) => {
    if (typing) return
    const { b, p } = find(item.brand)
    const ev = item.ev ? item.ev(b, p) : null
    // The reply reads the brand as it will stand once the entry is in.
    const after = ev ? pos({ ...b, ev: [...b.ev, { ...ev, d: AS_OF }] }) : p
    if (ev) add(b.id, ev)
    push('Yes', () => item.done(b, after))
  }
  const left = ASKS.filter((q) => !asked.includes(q.id) && q.ok(find(q.brand).b, find(q.brand).p))

  return (
    <>
      <PageHead title="Or do it all from WhatsApp" lede="No login and nothing to learn. Whoever is in the aisle texts a number, and the screens you just saw update. Tap a message and watch." />
      <div className="rm-wa">
        <div className="rm-phone">
          <div className="rm-phone__bar">
            <span className="rm-phone__av">R</span>
            <span><b>Rivermill consignment</b><small>Your store’s assistant</small></span>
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
            <div><dt>One number is enough</dt><dd>Text what is left. It works out what sold and what that adds to the bill.</dd></div>
            <div><dt>It asks before it saves</dt><dd>Nothing changes until you reply yes.</dd></div>
            <div><dt>Same numbers everywhere</dt><dd>Reply yes, then open Brands. The card has already changed.</dd></div>
            <div><dt>The brand gets your record</dt><dd>One statement per brand, so the argument at the door is one line long.</dd></div>
          </dl>
        </div>
      </div>

      <section className="rm-cta">
        <div>
          <h2>This store is made up. Yours would run on your own brands and your own shelves.</h2>
          <p>I set it up with your list of brands and prices, and put it on your store’s WhatsApp.</p>
        </div>
        <div className="rm-cta__act">
          <a className="rm-btn rm-btn--wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message Jonathan on WhatsApp</a>
          <span>{CONTACT_PHONE}</span>
        </div>
      </section>
    </>
  )
}

/* ---------- side sheet: one brand ---------- */

const FORMS = [
  { t: 'drop', label: 'Drop-off', field: 'Pieces received', save: 'Save drop-off' },
  { t: 'back', label: 'They took back', field: 'Pieces taken back', save: 'Save pickup' },
  { t: 'count', label: 'Count', field: 'Left on the shelf', save: 'Save count' },
]

function Sheet({ b, p, add, onClose }) {
  const [form, setForm] = useState(null)
  const [n, setN] = useState('')
  const [sent, setSent] = useState('')
  const f = FORMS.find((x) => x.t === form)
  const num = Number(n)
  const bad = n === '' || (form !== 'drop' && num > p.shelf) || (form !== 'count' && num === 0)
  const d = dueWord(p)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = () => {
    add(b.id, { t: form, n: num, ref: form === 'drop' ? 'Typed in' : undefined })
    setForm(null)
    setN('')
  }

  return (
    <div className="rm-sheetwrap" onClick={onClose}>
      <aside className="rm-sheet" role="dialog" aria-label={b.name} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="rm-sheet__x" onClick={onClose} aria-label="Close">Close</button>
        <h2>{b.name}</h2>
        <p className="rm-sheet__sub">{b.what} · {b.aisle} · {$(b.cost)} a {b.unit} · pays {b.term} days after a count · contact {b.rep}</p>

        <dl className="rm-nums rm-nums--sheet">
          <div><dt>Received</dt><dd>{p.received}</dd></div>
          <div><dt>Took back</dt><dd>{p.back}</dd></div>
          <div><dt>Sold</dt><dd>{p.sold}</dd></div>
          <div><dt>On shelf</dt><dd>{p.shelf}</dd></div>
        </dl>
        <p className="rm-sheet__owe">
          {p.owePcs > 0
            ? <>You owe <b className={d.tone === 'hot' ? 'rm-hot' : ''}>{$(p.owe)}</b> for {units(p.owePcs, b)}. {d.text}.</>
            : <>Paid up. {units(p.paidPcs, b)} paid for, {$(p.paidAmt)}.</>}
        </p>

        <div className="rm-sheet__acts">
          {FORMS.map((x) => (
            <button key={x.t} type="button" className={`rm-btn${form === x.t ? '' : ' rm-btn--ghost'}`} onClick={() => { setForm(form === x.t ? null : x.t); setN('') }}>{x.label}</button>
          ))}
          {p.owePcs > 0 ? <button type="button" className="rm-btn rm-btn--ghost" onClick={() => add(b.id, { t: 'pay', n: p.owePcs, amt: p.owe, ref: 'Check' })}>Mark {$(p.owe)} paid</button> : null}
        </div>
        {f ? (
          <div className="rm-sheet__form">
            <NumField label={f.field} value={n} onChange={setN} autoFocus />
            <button type="button" className="rm-btn" disabled={bad} onClick={save}>{f.save}</button>
            {form !== 'drop' && n !== '' && num > p.shelf ? <small className="rm-hot">Only {p.shelf} should be on the shelf.</small> : null}
          </div>
        ) : null}

        <h3>Activity</h3>
        <div className="rm-log">
          <div className="rm-log__row rm-log__row--head"><span>Date</span><span>What happened</span><span>On shelf</span></div>
          {[...p.rows].reverse().map((e) => (
            <div key={e.i} className="rm-log__row">
              <span>{md(e.d)}</span>
              <span>
                {WHAT[e.t](e, b)}
                {e.t === 'count' && e.soldNow > 0 ? <small>{units(e.soldNow, b)} sold since the entry before</small> : null}
                {e.ref ? <small>{e.ref}</small> : null}
              </span>
              <span>{e.shelf}</span>
            </div>
          ))}
        </div>

        <h3>Statement for {b.name}</h3>
        <pre className="rm-stmt">{statement(b, p)}</pre>
        <div className="rm-sheet__acts">
          <button type="button" className="rm-btn rm-btn--wa" disabled={!!sent} onClick={() => setSent('stmt')}>{sent === 'stmt' ? `Sent to ${b.rep}` : `Send to ${b.rep} on WhatsApp`}</button>
          {p.low ? <button type="button" className="rm-btn rm-btn--ghost" disabled={!!sent} onClick={() => setSent('ask')}>{sent === 'ask' ? `Asked ${b.rep} for a drop-off` : `Ask ${b.rep} for a drop-off`}</button> : null}
        </div>
      </aside>
    </div>
  )
}

/* ---------- styles ---------- */

const C = {
  side: '#22302A', sideLine: '#3A4A42', hot: '#CC4125', paper: '#F4F1EA', card: '#FFFFFF',
  ink: '#1C211E', sub: '#5E6862', muted: '#8C948F', hair: '#D8D5CA', line: '#E8E5DC',
  green: '#2E6B4A', wa: '#1FA855', wash: '#FBEFEA',
}
const ui = "'Instrument Sans', system-ui, sans-serif"
const head = "'Fraunces', Georgia, serif"

const CSS = `
html,body{margin:0;background:${C.paper}}
.rm-shell{display:flex;min-height:100vh;font-family:${ui};color:${C.ink};font-size:15px;line-height:1.45;font-variant-numeric:tabular-nums}
.rm-shell *{box-sizing:border-box}
.rm-shell button{font-family:inherit;cursor:pointer}
.rm-side{width:220px;flex:none;background:${C.side};color:#E9EDE9;padding:22px 14px;display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.rm-brand b{display:block;font-family:${head};font-size:24px;font-weight:600;letter-spacing:-.01em}
.rm-brand span{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#A9B5AE}
.rm-nav{display:flex;flex-direction:column;gap:2px;margin-top:26px}
.rm-nav button{display:flex;align-items:center;gap:8px;background:none;border:0;color:#CBD4CE;text-align:left;font-size:15px;font-weight:500;padding:10px 12px;border-radius:8px}
.rm-nav button:hover{background:${C.sideLine}}
.rm-nav button.on{background:${C.hot};color:#fff}
.rm-nav__n{margin-left:auto;background:#fff;color:${C.hot};font-size:12px;font-weight:700;border-radius:99px;padding:1px 7px}
.rm-nav button.on .rm-nav__n{background:rgba(255,255,255,.22);color:#fff}
.rm-nav__wa{margin-left:auto;width:8px;height:8px;border-radius:50%;background:${C.wa}}
.rm-side__foot{margin-top:auto;font-size:12px;color:#93A099;line-height:1.5}
.rm-mobilenav{display:none}
.rm-main{flex:1;min-width:0}
.rm-status{background:#E9E5DA;color:${C.sub};font-size:12.5px;padding:7px 30px}
.rm-content{padding:26px 30px 60px;max-width:1180px}
.rm-head h1{font-family:${head};font-weight:600;font-size:30px;letter-spacing:-.015em;margin:0 0 4px}
.rm-head p{margin:0 0 20px;color:${C.sub};max-width:640px}
.rm-h2{font-family:${head};font-weight:600;font-size:20px;margin:30px 0 10px}
.rm-hot{color:${C.hot}}
.rm-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}
.rm-stat{background:${C.card};border:1px solid ${C.hair};border-radius:12px;padding:14px 16px;text-align:left;display:flex;flex-direction:column;gap:2px;color:inherit}
.rm-stat__label{font-size:12.5px;color:${C.sub};font-weight:600}
.rm-stat__value{font-family:${head};font-size:28px;font-weight:600;letter-spacing:-.01em}
.rm-stat__note{font-size:12.5px;color:${C.muted};min-height:18px}
.rm-alert{background:${C.wash};border:1px solid #F0CFC5;border-radius:10px;padding:9px 14px;font-size:14px;margin-bottom:14px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}
.rm-link{background:none;border:0;padding:0;color:${C.hot};font-weight:600;font-size:inherit;text-decoration:underline;text-underline-offset:3px}
.rm-link--name{color:${C.ink};text-decoration:none;font-weight:600}
.rm-link--name:hover{text-decoration:underline}
.rm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(262px,1fr));gap:12px}
.rm-card{background:${C.card};border:1px solid ${C.hair};border-radius:14px;display:flex;flex-direction:column}
.rm-card__top{background:none;border:0;text-align:left;padding:14px 16px 8px;display:flex;justify-content:space-between;gap:8px;align-items:flex-start;color:inherit;width:100%}
.rm-card__top b{display:block;font-size:16.5px;font-weight:700}
.rm-card__top small{color:${C.sub};font-size:12.5px}
.rm-tag{flex:none;font-size:11.5px;font-weight:700;border-radius:99px;padding:2px 8px;background:#EEF1EC;color:${C.sub};white-space:nowrap}
.rm-tag--hot{background:${C.wash};color:${C.hot}}
.rm-nums{display:grid;grid-template-columns:repeat(4,1fr);margin:0;padding:6px 16px 12px;gap:4px}
.rm-nums div{display:flex;flex-direction:column-reverse}
.rm-nums dt{font-size:11.5px;color:${C.muted};font-weight:600}
.rm-nums dd{margin:0;font-family:${head};font-size:24px;font-weight:600}
.rm-nums div:last-child dd{color:${C.green}}
.rm-card__owe{margin-top:auto;border-top:1px solid ${C.line};padding:10px 16px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px}
.rm-card__owe b{display:block;font-size:17px}
.rm-card__owe small{color:${C.sub};font-size:12.5px}
.rm-btn{background:${C.ink};color:#fff;border:1px solid ${C.ink};border-radius:8px;padding:8px 14px;font-size:14px;font-weight:600;white-space:nowrap;text-decoration:none;display:inline-block}
.rm-btn--ghost{background:#fff;color:${C.ink};border-color:${C.hair}}
.rm-btn--wa{background:${C.wa};border-color:${C.wa}}
.rm-btn:disabled{opacity:.45;cursor:default}
.rm-panel{background:${C.card};border:1px solid ${C.hair};border-radius:14px;overflow:hidden}
.rm-countrow{display:grid;grid-template-columns:1.4fr 110px 1.5fr;gap:14px;align-items:center;padding:12px 16px;border-top:1px solid ${C.line}}
.rm-countrow:first-child{border-top:0}
.rm-countrow__who b{display:block}
.rm-countrow__who small,.rm-countrow__exp span{color:${C.sub};font-size:12.5px}
.rm-countrow__exp{display:flex;flex-direction:column}
.rm-countrow__exp b{font-family:${head};font-size:22px}
.rm-countrow__in{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.rm-countrow__in input,.rm-row__act input,.rm-field input{width:92px;font:inherit;font-size:16px;padding:8px 10px;border:1px solid ${C.hair};border-radius:8px;background:#fff}
.rm-countrow__in small{flex-basis:100%;font-size:12.5px}
.rm-countrow__done{font-size:14px;color:${C.green};display:flex;flex-wrap:wrap;gap:4px 10px}
.rm-row{display:grid;grid-template-columns:1.5fr 1fr .8fr .9fr 1.3fr;gap:12px;align-items:center;padding:12px 16px;border-top:1px solid ${C.line}}
.rm-row small{display:block;color:${C.muted};font-size:12.5px}
.rm-row--head{border-top:0;font-size:12px;font-weight:700;color:${C.muted};text-transform:uppercase;letter-spacing:.06em;padding-top:10px;padding-bottom:8px}
.rm-row--total{background:#FAF8F3;font-weight:600}
.rm-row--paid{font-size:14px;color:${C.sub};padding-top:9px;padding-bottom:9px}
.rm-row--paid:first-child{border-top:0}
.rm-row__act{display:flex;gap:6px;justify-content:flex-end}
.rm-row__act input{width:104px;font-size:14px}
.rm-empty{padding:18px 16px;margin:0;color:${C.sub}}
.rm-wa{display:grid;grid-template-columns:340px 1fr;gap:28px;align-items:start}
.rm-phone{background:#E9E2D8;border-radius:22px;border:8px solid #1B1F1D;overflow:hidden;display:flex;flex-direction:column;height:540px}
.rm-phone__bar{background:#0F5E54;color:#fff;display:flex;gap:10px;align-items:center;padding:10px 12px}
.rm-phone__bar b{display:block;font-size:14.5px}
.rm-phone__bar small{font-size:12px;opacity:.8}
.rm-phone__av{width:34px;height:34px;border-radius:50%;background:#fff;color:#0F5E54;display:grid;place-items:center;font-weight:700}
.rm-phone__msgs{flex:1;overflow-y:auto;padding:12px 10px;display:flex;flex-direction:column;gap:7px}
.rm-bubble{max-width:86%;padding:7px 9px 5px;border-radius:9px;font-size:13.5px;line-height:1.4;white-space:pre-line;box-shadow:0 1px 0 rgba(0,0,0,.08)}
.rm-bubble--bot{background:#fff;align-self:flex-start}
.rm-bubble--me{background:#D9FDD3;align-self:flex-end}
.rm-bubble__t{display:flex;justify-content:flex-end;align-items:center;gap:3px;font-size:10.5px;color:#7A857F;margin-top:2px}
.rm-ticks{width:15px;height:10px}
.rm-typing{display:flex;gap:4px;padding:11px 12px}
.rm-typing i{width:6px;height:6px;border-radius:50%;background:#9AA39E;animation:rm-b 1s infinite}
.rm-typing i:nth-child(2){animation-delay:.15s}.rm-typing i:nth-child(3){animation-delay:.3s}
@keyframes rm-b{0%,60%,100%{opacity:.3}30%{opacity:1}}
.rm-wa__ask h2{font-family:${head};font-size:20px;font-weight:600;margin:4px 0 10px}
.rm-asks{display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-height:60px}
.rm-ask{background:#D9FDD3;border:1px solid #B9E6B1;border-radius:10px;padding:9px 13px;font-size:14.5px;text-align:left;color:${C.ink}}
.rm-ask--yes{background:${C.wa};border-color:${C.wa};color:#fff;font-weight:700}
.rm-ask:disabled{opacity:.5}
.rm-points{margin:22px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:14px 22px}
.rm-points dt{font-weight:700}
.rm-points dd{margin:2px 0 0;color:${C.sub};font-size:14px}
.rm-cta{margin-top:34px;background:${C.side};color:#fff;border-radius:16px;padding:24px 26px;display:flex;justify-content:space-between;gap:24px;align-items:center;flex-wrap:wrap}
.rm-cta h2{font-family:${head};font-size:21px;font-weight:600;margin:0 0 4px;max-width:560px}
.rm-cta p{margin:0;color:#C5CFC9;max-width:520px}
.rm-cta__act{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.rm-cta__act span{font-size:13px;color:#C5CFC9}
.rm-sheetwrap{position:fixed;inset:0;background:rgba(20,26,22,.42);z-index:50;display:flex;justify-content:flex-end;font-family:${ui};color:${C.ink};font-size:15px;font-variant-numeric:tabular-nums}
.rm-sheetwrap *{box-sizing:border-box}
.rm-sheetwrap button{font-family:inherit;cursor:pointer}
.rm-sheet{width:min(520px,100%);background:${C.paper};height:100%;overflow-y:auto;padding:22px 24px 40px;position:relative}
.rm-sheet h2{font-family:${head};font-size:26px;font-weight:600;margin:0 60px 2px 0}
.rm-sheet h3{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:${C.muted};margin:24px 0 8px}
.rm-sheet__x{position:absolute;top:22px;right:22px;background:none;border:0;color:${C.sub};font-weight:600;text-decoration:underline}
.rm-sheet__sub{color:${C.sub};font-size:13.5px;margin:0 0 14px}
.rm-nums--sheet{background:#fff;border:1px solid ${C.hair};border-radius:12px;padding:12px 16px}
.rm-sheet__owe{margin:12px 0}
.rm-sheet__acts{display:flex;flex-wrap:wrap;gap:8px}
.rm-sheet__form{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;background:#fff;border:1px solid ${C.hair};border-radius:12px;padding:12px 14px;margin-top:10px}
.rm-sheet__form small{flex-basis:100%}
.rm-field{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:${C.sub};font-weight:600}
.rm-field input{width:130px}
.rm-log{background:#fff;border:1px solid ${C.hair};border-radius:12px;overflow:hidden}
.rm-log__row{display:grid;grid-template-columns:62px 1fr 64px;gap:10px;padding:9px 14px;border-top:1px solid ${C.line};font-size:14px}
.rm-log__row small{display:block;color:${C.muted};font-size:12.5px}
.rm-log__row span:last-child{text-align:right;font-weight:600}
.rm-log__row--head{border-top:0;font-size:11.5px;font-weight:700;color:${C.muted};text-transform:uppercase;letter-spacing:.06em}
.rm-stmt{background:#fff;border:1px solid ${C.hair};border-radius:12px;padding:12px 14px;font-family:${ui};font-size:13.5px;white-space:pre-wrap;margin:0 0 10px}
.rm-embed .rm-status{display:none}
@media(max-width:860px){
  .rm-side{display:none}
  .rm-mobilenav{display:flex;gap:6px;overflow-x:auto;padding:10px 14px;background:${C.side};position:sticky;top:0;z-index:5}
  .rm-mobilenav button{flex:none;background:none;border:1px solid ${C.sideLine};color:#D5DDD8;border-radius:99px;padding:7px 13px;font-size:14px;font-weight:600}
  .rm-mobilenav button.on{background:${C.hot};border-color:${C.hot};color:#fff}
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
`

/* ---------- page ---------- */

export default function RivermillMarketPortal() {
  const router = useRouter()
  const embed = router.asPath.includes('embed=1') || isDemoEmbedQuery(router.query)
  const [tab, setTab] = useState('brands')
  const [brands, setBrands] = useState(BRANDS)
  const [openId, setOpenId] = useState(null)

  const list = useMemo(() => brands.map((b) => ({ b, p: pos(b) })), [brands])
  // Every entry made on any screen lands here, dated today.
  const add = (id, ev) => setBrands((bs) => bs.map((b) => (b.id === id ? { ...b, ev: [...b.ev, { ...ev, d: AS_OF }] } : b)))
  const go = (id) => {
    setTab(id)
    setOpenId(null)
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }
  const target = list.find((x) => x.b.id === openId)
  const navLabel = NAV.find((n) => n.id === tab)?.label
  const badge = {
    count: list.filter((x) => x.p.countDue).length,
    owe: list.filter((x) => x.p.late || x.p.dueToday).length,
  }

  return (
    <>
      <Head>
        <title>{`Rivermill Market: ${navLabel}`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Sample consignment tracker for a grocery: every brand on the shelves, what each one left, took back and sold, what the store owes, and shelf counts sent by WhatsApp." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <SampleJkLogoLink />

      <div className={`rm-shell${embed ? ' rm-embed' : ''}`}>
        <div className="rm-mobilenav" aria-label="Sections">
          {NAV.map((n) => <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}</button>)}
        </div>
        <aside className="rm-side">
          <div className="rm-brand">
            <b>Rivermill</b>
            <span>Market</span>
          </div>
          <nav className="rm-nav">
            {NAV.map((n) => (
              <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} aria-current={tab === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
                {n.label}
                {badge[n.id] ? <span className="rm-nav__n">{badge[n.id]}</span> : null}
                {n.id === 'whatsapp' ? <span className="rm-nav__wa" aria-hidden="true" /> : null}
              </button>
            ))}
          </nav>
          <p className="rm-side__foot">Consignment shelf record. {list.length} brands, as of today {NOW}.</p>
        </aside>
        <main className="rm-main">
          <div className="rm-status">Sample. The store, the brands, the people and every number are made up.</div>
          <div className="rm-content">
            {tab === 'brands' && <BrandsTab list={list} open={setOpenId} go={go} />}
            {tab === 'count' && <CountTab list={list} add={add} />}
            {tab === 'owe' && <OweTab list={list} add={add} open={setOpenId} />}
            {tab === 'whatsapp' && <WhatsAppTab list={list} add={add} />}
          </div>
        </main>
      </div>
      {target ? <Sheet b={target.b} p={target.p} add={add} onClose={() => setOpenId(null)} /> : null}
    </>
  )
}
