// Sample CRM for an apartment placement office at /riverkey-rentals.
//
// Invented office, tenants, landlords, streets and numbers (see riverkeyData.js).
// The screens follow a CRM built for a real placement office: tenants with
// vouchers, open units, who fits which unit, showings, the office phone line
// inside the portal, and the fee checks still owed. Nothing real was copied.
//
// Brick (#C4532B) is the one loud color. It means "this needs a person today":
// a call that is due, a match nobody texted, a check that is late. It also
// marks the active screen. Don't spend it on decoration.

import { useEffect, useMemo, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import SampleJkLogoLink from '../SampleJkLogoLink'
import { isDemoEmbedQuery } from '../../../lib/demoEmbed'
import { CONTACT_PHONE } from '../../../lib/marketing'
import {
  AS_OF, NOW, REPS, LIMIT, BEDS, BEDS_SHORT, STATUSES, CASEWORKERS, UNITS, TENANTS, VISITS, DEALS, THREADS, YESTERDAY,
  tenant, unit, sum, daysBetween, isLooking, overLimit, holdFor, isNewUnit, daysOpen, fits, tenantsFor, unitsFor, PAIRS,
  visitFor, sentOn, CALLS, daysLateCall, isOpenDeal, dealLate,
} from './riverkeyData'

const WHATSAPP_URL = 'https://wa.me/19175898455'
const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap'

const C = {
  side: '#10302C', sideLine: '#27483F', brick: '#C4532B', paper: '#F3F1EA', card: '#FFFFFF',
  ink: '#18211F', sub: '#5F6B67', muted: '#8E9893', hair: '#D9D8CE', line: '#E9E7DF',
  green: '#2B6B4F', amber: '#94600A', wa: '#1FA855', wash: '#FBF1EC',
}
const ui = "'DM Sans', system-ui, sans-serif"
const head = "'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif"

const NAV = [
  { id: 'today', label: 'Today' },
  { id: 'tenants', label: 'Tenants' },
  { id: 'units', label: 'Open units' },
  { id: 'matches', label: 'Matches' },
  { id: 'texts', label: 'Texts' },
  { id: 'checks', label: 'Checks owed' },
  { id: 'whatsapp', label: 'WhatsApp' },
]

/* ---------- formatting ---------- */

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const $ = (n) => usd0.format(Math.round(n))
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dt = (iso) => new Date(`${iso}T12:00:00Z`)
const md = (iso) => `${MON[dt(iso).getUTCMonth()]} ${dt(iso).getUTCDate()}`
const dayName = (iso) => (iso === AS_OF ? 'Today' : DOW[dt(iso).getUTCDay()])
const MANY = { match: 'matches', person: 'people' }
const plural = (n, w) => `${n} ${n === 1 ? w : MANY[w] || `${w}s`}`
const first = (name) => name.split(' ')[0]
const place = (u) => `${u.addr}, ${u.apt}`
const aBeds = (b) => (b === 0 ? 'A studio' : `A ${BEDS[b]}`)
const needs = (t) => `${BEDS_SHORT[t.beds]}, ${t.voucher}, ${t.areas.join(' or ')}`

/* ---------- the numbers every screen shares ---------- */

const LOOKING = TENANTS.filter(isLooking)
const TODAY_VISITS = VISITS.filter((v) => v.date === AS_OF)
const LATER_VISITS = VISITS.filter((v) => v.date > AS_OF)
const NEW_UNITS = UNITS.filter(isNewUnit)
const NEW_UNIT_TENANTS = TENANTS.filter((t) => NEW_UNITS.some((u) => fits(t, u)))
const NEW_LEADS = TENANTS.filter((t) => t.status === 'New')
const OPEN_DEALS = DEALS.filter(isOpenDeal)
const LATE_DEALS = OPEN_DEALS.filter((d) => dealLate(d) > 0).sort((a, b) => a.due.localeCompare(b.due))
const OPEN_TOTAL = sum(OPEN_DEALS, (d) => d.fee)
const LATE_TOTAL = sum(LATE_DEALS, (d) => d.fee)
const PAID_DEALS = DEALS.filter((d) => d.paid)

// Why each call is on today's list, in the office's own words.
const CALL_WHY = {
  t2: 'Two units fit and nobody has sent them. Wants a low floor.',
  t3: 'New from the website last night. Nobody has called yet.',
  t6: 'Asked for a call about the A train on Friday evening.',
  t7: 'No reply to two texts and a voicemail. Still needs ID.',
  t9: 'New from the Facebook ad this morning.',
  t10: 'Showing is Friday. Voucher letter still missing.',
}

/** Where a tenant-and-unit pair stands. `sentNow` holds texts sent during this visit. */
const pairState = (p, sentNow) => {
  const v = visitFor(p.t, p.u)
  if (v) return { tone: 'ok', text: `${v.kind} ${v.date === AS_OF ? 'today' : DOW[dt(v.date).getUTCDay()]} ${v.time}` }
  if (sentNow[p.key]) return { tone: 'ok', text: `Texted today ${sentNow[p.key]}` }
  const s = sentOn(p.t, p.u)
  if (s) return { tone: 'due', text: `Texted ${md(s)}, no showing yet` }
  return { tone: 'hot', text: 'Not sent yet', open: true }
}
const matchText = (t, u) =>
  `Hi ${first(t.name)}, this is Riverkey Rentals. ${aBeds(u.beds)} just opened at ${u.addr} in ${u.hood}, ${$(u.rent)}, takes ${t.voucher}. Want to see it this week?`

/* ---------- small pieces ---------- */

function PageHead({ title, lede }) {
  return (
    <header className="rk-head">
      <h1>{title}</h1>
      {lede ? <p>{lede}</p> : null}
    </header>
  )
}

function Stat({ label, value, note, tone, onClick }) {
  return (
    <button type="button" className="rk-stat" onClick={onClick}>
      <span className="rk-stat__label">{label}</span>
      <span className={`rk-stat__value${tone ? ` rk-${tone}` : ''}`}>{value}</span>
      <span className="rk-stat__note">{note}</span>
    </button>
  )
}

function Who({ t, open }) {
  return <button type="button" className="rk-link" onClick={() => open({ type: 't', id: t.id })}>{t.name}</button>
}
function Where({ u, open, short }) {
  return <button type="button" className="rk-link" onClick={() => open({ type: 'u', id: u.id })}>{short ? u.addr : place(u)}</button>
}
function Tag({ children, tone }) {
  return <span className={`rk-tag${tone ? ` rk-tag--${tone}` : ''}`}>{children}</span>
}

function Sources() {
  return (
    <section className="rk-sources">
      <h2>Nobody retypes any of this</h2>
      <p>The portal is fed by what the office already uses.</p>
      <dl>
        <div><dt>Website form and Facebook ads</dt><dd>A new tenant lands on the board the minute the form is sent.</dd></div>
        <div><dt>The office phone line</dt><dd>Texts are sent and answered here. Calls show up with who called and how long.</dd></div>
        <div><dt>Listing alerts</dt><dd>New apartments from the listing sites are added and matched on their own.</dd></div>
        <div><dt>Calendar and QuickBooks</dt><dd>Showings sit on the team calendar. A fee is marked paid when the deposit lands.</dd></div>
      </dl>
    </section>
  )
}

/* ---------- Today ---------- */

function TodayTab({ open, go, sentNow }) {
  const unsent = PAIRS.filter((p) => pairState(p, sentNow).open)
  return (
    <>
      <header className="rk-lead">
        <p className="rk-lead__date">Tuesday, December {dt(AS_OF).getUTCDate()}, {NOW}</p>
        <h1>
          {plural(TODAY_VISITS.length, 'showing')} today, <span className="rk-hot">{plural(CALLS.length, 'person')} to call back</span>, and{' '}
          {plural(NEW_UNITS.length, 'new apartment')} that fit {NEW_UNIT_TENANTS.length} of your tenants.
        </h1>
        <p className="rk-lead__sub">
          {NEW_LEADS.length} new tenants came in overnight, from the website and the Facebook ad. {plural(LATE_DEALS.length, 'fee check')} worth {$(LATE_TOTAL)} {LATE_DEALS.length === 1 ? 'is' : 'are'} past due.
        </p>
      </header>

      <div className="rk-stats">
        <Stat label="Tenants looking" value={LOOKING.length} note={`${NEW_LEADS.length} new since yesterday`} onClick={() => go('tenants')} />
        <Stat label="Open apartments" value={UNITS.length} note={`${NEW_UNITS.length} new since yesterday`} onClick={() => go('units')} />
        <Stat label="Matches not sent" value={unsent.length} tone={unsent.length ? 'hot' : 'ok'} note={unsent.length ? 'A tenant fits and nobody texted' : 'Every match has been texted'} onClick={() => go('matches')} />
        <Stat label="Checks owed" value={$(OPEN_TOTAL)} note={`${$(LATE_TOTAL)} of it is late`} onClick={() => go('checks')} />
      </div>

      <div className="rk-two">
        <section className="rk-panel">
          <div className="rk-panel__title"><h2>Call back today</h2><span className="rk-dim">Oldest first</span></div>
          <ul className="rk-list">
            {CALLS.map((t) => (
              <li key={t.id}>
                <span>
                  <Who t={t} open={open} /> <span className="rk-dim">{needs(t)}</span>
                  <small>{CALL_WHY[t.id]}</small>
                </span>
                <b className={daysLateCall(t) ? 'rk-hot' : ''}>{daysLateCall(t) ? `${plural(daysLateCall(t), 'day')} late` : t.status === 'New' ? 'New' : 'Today'}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="rk-panel">
          <div className="rk-panel__title"><h2>On the calendar</h2><span className="rk-dim">This week</span></div>
          <ul className="rk-list">
            {[...TODAY_VISITS, ...LATER_VISITS].map((v) => {
              const t = tenant(v.t)
              const u = unit(v.u)
              return (
                <li key={v.id} className={v.date === AS_OF ? '' : 'rk-later'}>
                  <span>
                    <span className="rk-strong">{v.kind}:</span> <Who t={t} open={open} /> at <Where u={u} open={open} />
                    <small>{u.hood}, {BEDS[u.beds].toLowerCase()}, {$(u.rent)}. {REPS[v.rep]} is going.</small>
                  </span>
                  <b>{v.date === AS_OF ? v.time : `${dayName(v.date).slice(0, 3)} ${v.time}`}</b>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <section className="rk-panel">
        <div className="rk-panel__title"><h2>New since yesterday</h2><button type="button" className="rk-more" onClick={() => go('matches')}>See every match</button></div>
        <ul className="rk-list">
          {NEW_UNITS.map((u) => {
            const who = tenantsFor(u)
            return (
              <li key={u.id}>
                <span>
                  <Tag>Apartment</Tag> <Where u={u} open={open} /> <span className="rk-dim">{u.hood}, {BEDS[u.beds].toLowerCase()}, {$(u.rent)}</span>
                  <small>{u.via}. Fits {who.map((t) => t.name).join(', ')}.</small>
                </span>
                <b>{plural(who.length, 'fit')}</b>
              </li>
            )
          })}
          {NEW_LEADS.map((t) => (
            <li key={t.id}>
              <span>
                <Tag>Tenant</Tag> <Who t={t} open={open} /> <span className="rk-dim">{needs(t)}</span>
                <small>{t.from}, {t.since === AS_OF ? 'this morning' : 'last night'}. {unitsFor(t).length ? `Fits ${unitsFor(t).map((u) => u.addr).join(' and ')}.` : 'Nothing open fits yet.'}</small>
              </span>
              <b>{plural(unitsFor(t).length, 'fit')}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="rk-panel rk-panel--flush">
        <div className="rk-panel__title"><h2>Yesterday, by person</h2><span className="rk-dim">Counted from the phone line and the calendar</span></div>
        <div className="rk-rows">
          {YESTERDAY.map((y) => (
            <div key={y.rep} className="rk-row rk-row--team">
              <span className="rk-strong">{REPS[y.rep]}</span>
              <span data-l="Calls">{y.calls} calls, {y.mins} min</span>
              <span data-l="Texts">{y.texts} texts</span>
              <span data-l="Showings">{plural(y.showings, 'showing')}</span>
              <span className="rk-dim rk-row__wide">{y.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rk-wa-strip">
        <div>
          <h2>Out at a showing? Ask on WhatsApp.</h2>
          <p>Who to call, what just opened, who fits it and which checks are late, answered from this same board.</p>
        </div>
        <button type="button" className="rk-btn rk-btn--wa" onClick={() => go('whatsapp')}>See it answer</button>
      </section>

      <Sources />
    </>
  )
}

/* ---------- Tenants ---------- */

function nextThing(t) {
  const v = VISITS.find((x) => x.t === t.id)
  if (v) return { text: `${v.kind} ${v.date === AS_OF ? 'today' : dayName(v.date).slice(0, 3)} ${v.time}`, tone: v.date === AS_OF ? 'ok' : '' }
  if (t.follow && t.follow <= AS_OF) return { text: daysLateCall(t) ? `Call was due ${md(t.follow)}` : 'Call today', tone: 'hot' }
  return null
}

function TenantsTab({ open }) {
  const [v, setV] = useState('All')
  const list = TENANTS.filter((t) => v === 'All' || t.voucher === v)
  const vouchers = ['All', 'CityFHEPS', 'Section 8', 'HASA']
  return (
    <>
      <PageHead title="Every tenant, by where they stand" lede="A tenant moves across the board when something happens: a text goes out, a showing is booked, an application goes in. Tap a name for the whole history." />
      <div className="rk-pills">
        {vouchers.map((x) => <button key={x} type="button" className={v === x ? 'on' : ''} onClick={() => setV(x)}>{x === 'All' ? 'All vouchers' : x}</button>)}
      </div>
      <div className="rk-board">
        {STATUSES.map((s) => {
          const col = list.filter((t) => t.status === s)
          return (
            <section key={s} className="rk-col">
              <h2>{s} <span>{col.length}</span></h2>
              {col.map((t) => {
                const n = nextThing(t)
                return (
                  <button key={t.id} type="button" className="rk-card" onClick={() => open({ type: 't', id: t.id })}>
                    <b>{t.name}</b>
                    <span>{needs(t)}</span>
                    {t.status === 'Housed' ? <span className="rk-ok">{t.tl[t.tl.length - 1][4]}</span> : null}
                    {t.applied ? <span>Applied for {unit(t.applied).addr}</span> : null}
                    {n ? <span className={n.tone ? `rk-${n.tone} rk-strong` : 'rk-strong'}>{n.text}</span> : null}
                    {t.tags.length ? <span className="rk-card__tags">{t.tags.map((g) => <Tag key={g} tone={g === 'Needs ID' ? 'hot' : 'ok'}>{g}</Tag>)}</span> : null}
                  </button>
                )
              })}
              {col.length === 0 ? <p className="rk-none">Nobody here</p> : null}
            </section>
          )
        })}
      </div>
    </>
  )
}

/* ---------- Open units ---------- */

function UnitsTab({ open }) {
  const rows = [...UNITS].sort((a, b) => b.listed.localeCompare(a.listed))
  return (
    <>
      <PageHead title="What is open right now" lede="Each apartment shows which vouchers the landlord takes, whether the rent fits the voucher, and how many of your tenants it fits today." />
      <section className="rk-panel rk-panel--flush">
        <div className="rk-rows">
          <div className="rk-row rk-row--unit rk-row--head"><span>Apartment</span><span>Size</span><span>Rent</span><span>Takes</span><span>Landlord</span><span>Open</span><span>Fits</span></div>
          {rows.map((u) => {
            const hold = holdFor(u)
            const n = tenantsFor(u).length
            const over = overLimit(u)
            return (
              <button key={u.id} type="button" className="rk-row rk-row--unit rk-row--btn" onClick={() => open({ type: 'u', id: u.id })}>
                <span><b>{place(u)}</b>{isNewUnit(u) ? <Tag tone="ok">New</Tag> : null}<small>{u.hood}, {u.boro}</small></span>
                <span data-l="Size">{BEDS_SHORT[u.beds]}</span>
                <span data-l="Rent">{$(u.rent)}{over ? <small className="rk-hot">{$(over)} over the voucher</small> : null}</span>
                <span data-l="Takes">{u.takes.join(', ')}</span>
                <span data-l="Landlord">{u.landlord}</span>
                <span data-l="Open" className={daysOpen(u) > 14 ? 'rk-due' : ''}>{daysOpen(u) === 0 ? 'Today' : plural(daysOpen(u), 'day')}</span>
                <span data-l="Fits" className="rk-strong">{hold ? <span className="rk-ok">Application in</span> : over ? <span className="rk-hot">Nobody</span> : plural(n, 'tenant')}</span>
              </button>
            )
          })}
        </div>
        <p className="rk-foot">A tenant fits when the bedrooms, the voucher and the area line up, and the rent is inside what the voucher pays.</p>
      </section>
    </>
  )
}

/* ---------- Matches ---------- */

function MatchesTab({ open, sentNow, send }) {
  const groups = UNITS.map((u) => ({ u, pairs: PAIRS.filter((p) => p.u.id === u.id) })).filter((g) => g.pairs.length)
  const unsent = PAIRS.filter((p) => pairState(p, sentNow).open)
  return (
    <>
      <PageHead
        title={unsent.length ? `${plural(unsent.length, 'match')} nobody has texted yet` : 'Every match has been texted'}
        lede="The board pairs each open apartment with the tenants it fits. Send the apartment from here and the text goes out from the office number, lands in Texts, and is logged on the tenant."
      />
      {groups.map(({ u, pairs }) => (
        <section key={u.id} className="rk-panel rk-panel--flush">
          <div className="rk-panel__title">
            <h2><Where u={u} open={open} /> <span className="rk-dim rk-normal">{u.hood}, {BEDS[u.beds].toLowerCase()}, {$(u.rent)}</span></h2>
            <span className="rk-dim">Takes {u.takes.join(', ')}</span>
          </div>
          <div className="rk-rows">
            {pairs.map((p) => {
              const st = pairState(p, sentNow)
              return (
                <div key={p.key} className="rk-row rk-row--match">
                  <span><Who t={p.t} open={open} /><small>{needs(p.t)}. Voucher pays up to {$(LIMIT[u.beds])}.</small></span>
                  <span className={`rk-${st.tone} rk-strong`}>{st.text}</span>
                  <span className="rk-row__act">
                    {st.open ? <button type="button" className="rk-btn rk-btn--go" onClick={() => send(p)}>Text it to {first(p.t.name)}</button> : null}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      ))}
      {UNITS.filter((u) => overLimit(u)).map((u) => (
        <p key={u.id} className="rk-note"><b>{place(u)}</b> has no matches. The rent is {$(u.rent)} and the voucher pays up to {$(LIMIT[u.beds])} for a {BEDS[u.beds]}. At {$(LIMIT[u.beds])} it would fit {TENANTS.filter((t) => fits(t, { ...u, rent: LIMIT[u.beds] })).length} of your tenants.</p>
      ))}
    </>
  )
}

/* ---------- Texts ---------- */

function threadName(th) {
  const t = tenant(th.id)
  return t ? { name: t.name, sub: `Tenant, ${needs(t)}` } : { name: th.name, sub: th.sub }
}

function TextsTab({ threads, pick, setPick, say }) {
  const th = threads.find((x) => x.id === pick) || threads[0]
  const [draft, setDraft] = useState('')
  const [used, setUsed] = useState({})
  const scroller = useRef(null)
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [th.id, th.msgs.length])
  const who = threadName(th)
  const submit = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    say(th.id, draft.trim())
    setDraft('')
  }
  return (
    <>
      <PageHead title="The office line, inside the portal" lede="Texts go out and come back on the office number, so the whole team sees the same conversation. Calls land on the tenant with who called and how long." />
      <div className="rk-inbox">
        <div className="rk-threads">
          {threads.map((x) => {
            const n = threadName(x)
            const last = x.msgs[x.msgs.length - 1]
            return (
              <button key={x.id} type="button" className={`rk-thread${x.id === th.id ? ' on' : ''}`} onClick={() => setPick(x.id)}>
                <span className="rk-thread__top"><b>{n.name}</b><small>{last[1].replace('Today ', '')}</small></span>
                <span className="rk-thread__last">{last[0] === 'them' ? '' : `${REPS[last[0]]}: `}{last[2]}</span>
                {x.unread && !used[x.id] && x.id !== th.id ? <i aria-label="Unread" /> : null}
              </button>
            )
          })}
        </div>
        <div className="rk-convo">
          <div className="rk-convo__bar"><b>{who.name}</b><span>{who.sub}</span></div>
          <div className="rk-convo__msgs" ref={scroller} aria-live="polite">
            {th.msgs.map((m, i) => (
              <div key={i} className={`rk-msg rk-msg--${m[0] === 'them' ? 'in' : 'out'}`}>
                <span>{m[2]}</span>
                <small>{m[0] === 'them' ? '' : `${REPS[m[0]]}, `}{m[1]}</small>
              </div>
            ))}
          </div>
          {th.reply && !used[th.id] ? (
            <button type="button" className="rk-suggest" onClick={() => { say(th.id, th.reply); setUsed((u) => ({ ...u, [th.id]: true })) }}>
              <small>Tap to send</small>{th.reply}
            </button>
          ) : null}
          <form className="rk-compose" onSubmit={submit}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Text ${first(who.name)}`} aria-label={`Text ${who.name}`} />
            <button type="submit" className="rk-btn rk-btn--go" disabled={!draft.trim()}>Send</button>
          </form>
        </div>
      </div>
      <p className="rk-note">This is a sample, so nothing leaves this page. In a real build the text goes out from the office number.</p>
    </>
  )
}

/* ---------- Checks owed ---------- */

function ChecksTab() {
  const open = [...OPEN_DEALS].sort((a, b) => a.due.localeCompare(b.due))
  return (
    <>
      <PageHead title={`${$(OPEN_TOTAL)} in fees still owed, ${$(LATE_TOTAL)} of it late`} lede="Every placement becomes a fee someone owes the office: the landlord, or the city under the voucher. This screen is the list nobody has to keep in their head." />
      <div className="rk-stats rk-stats--3">
        <Stat label="Owed on finished placements" value={$(OPEN_TOTAL)} note={plural(OPEN_DEALS.length, 'check')} />
        <Stat label="Past due" value={$(LATE_TOTAL)} tone="hot" note={`${plural(LATE_DEALS.length, 'check')}, oldest ${plural(dealLate(LATE_DEALS[0]), 'day')} late`} />
        <Stat label="Came in this quarter" value={$(sum(PAID_DEALS, (d) => d.fee))} tone="ok" note={plural(PAID_DEALS.length, 'check')} />
      </div>
      <section className="rk-panel rk-panel--flush">
        <div className="rk-rows">
          <div className="rk-row rk-row--deal rk-row--head"><span>Placement</span><span>Who pays</span><span>Due</span><span>Fee</span></div>
          {open.map((d) => (
            <div key={d.id} className="rk-row rk-row--deal">
              <span><b>{d.tenant}</b><small>{d.addr}. Moved in {md(d.moved)}. {REPS[d.rep]}'s placement.</small>{d.last ? <small className="rk-quote">{d.last}</small> : null}</span>
              <span data-l="Who pays">{d.payer}</span>
              <span data-l="Due" className={dealLate(d) ? 'rk-hot rk-strong' : ''}>{md(d.due)}{dealLate(d) ? <small className="rk-hot">{plural(dealLate(d), 'day')} late</small> : null}</span>
              <span data-l="Fee" className="rk-strong">{$(d.fee)}</span>
            </div>
          ))}
          {PAID_DEALS.map((d) => (
            <div key={d.id} className="rk-row rk-row--deal rk-row--paid">
              <span><b>{d.tenant}</b><small>{d.addr}. Moved in {md(d.moved)}.</small></span>
              <span data-l="Who pays">{d.payer}</span>
              <span data-l="Paid" className="rk-ok">Paid {md(d.paid)}</span>
              <span data-l="Fee">{$(d.fee)}</span>
            </div>
          ))}
        </div>
        <p className="rk-foot">A check is marked paid when the deposit shows up in QuickBooks. Nobody ticks a box.</p>
      </section>
    </>
  )
}

/* ---------- WhatsApp ---------- */

const NEW3 = unit('u2')
const WA_UNIT = { id: 'wa', addr: '77 Garrow St', hood: 'Tremont', boro: 'Bronx', beds: 2, rent: 2900, takes: ['CityFHEPS'] }
const WA_FITS = TENANTS.filter((t) => fits(t, WA_UNIT))

const QUESTIONS = [
  {
    id: 'calls',
    q: 'Who do I need to call today?',
    a: <>{CALLS.length} people:{CALLS.map((t) => <span key={t.id} className="rk-ln"><b>{t.name}</b>, {daysLateCall(t) ? `${plural(daysLateCall(t), 'day')} late` : t.status === 'New' ? 'new' : 'due today'}. {t.phone}</span>)}</>,
  },
  {
    id: 'new',
    q: 'Anything new open since yesterday?',
    a: <>{NEW_UNITS.length} apartments:{NEW_UNITS.map((u) => <span key={u.id} className="rk-ln"><b>{place(u)}</b>, {u.hood}. {BEDS[u.beds]}, {$(u.rent)}, takes {u.takes.join(', ')}. Fits {plural(tenantsFor(u).length, 'tenant')}.</span>)}</>,
  },
  {
    id: 'fits',
    q: `Who fits the ${BEDS[NEW3.beds]} on ${NEW3.addr.replace(/^\d+ /, '')}?`,
    a: <>{tenantsFor(NEW3).map((t) => <span key={t.id} className="rk-ln"><b>{t.name}</b>, {needs(t)}. {t.from}, came in {md(t.since)}.</span>)}<span className="rk-ln">Rent is {$(NEW3.rent)} and the voucher pays up to {$(LIMIT[NEW3.beds])}. Text it to {first(tenantsFor(NEW3)[0].name)}?</span></>,
    follow: { q: 'Yes', a: <>Sent to {tenantsFor(NEW3)[0].name} from the office number. I’ll tell you when there is a reply.</> },
  },
  {
    id: 'day',
    q: 'What’s on today?',
    a: <>{plural(TODAY_VISITS.length, 'showing')}:{TODAY_VISITS.map((v) => <span key={v.id} className="rk-ln"><b>{v.time}</b>, {tenant(v.t).name} at {place(unit(v.u))}. {REPS[v.rep]} is going.</span>)}</>,
  },
  {
    id: 'checks',
    q: 'Which checks are late?',
    a: <>{plural(LATE_DEALS.length, 'check')}, <b>{$(LATE_TOTAL)}</b>:{LATE_DEALS.map((d) => <span key={d.id} className="rk-ln">{d.tenant}, {$(d.fee)}, {d.payer.replace('The city', 'the city')}, {plural(dealLate(d), 'day')} late</span>)}<span className="rk-ln">{$(OPEN_TOTAL)} is owed in all.</span></>,
  },
  {
    id: 'add',
    q: `New unit: ${WA_UNIT.addr}, 2 bed, $2,900, takes CityFHEPS`,
    a: <>Added {WA_UNIT.addr} in {WA_UNIT.hood} to the board. The rent is inside the voucher. <b>{plural(WA_FITS.length, 'tenant')} fit</b>: {WA_FITS.map((t) => t.name).join(' and ')}. Text it to {WA_FITS.length === 2 ? 'both' : 'them'}?</>,
    follow: { q: 'Yes', a: <>Sent to {WA_FITS.map((t) => first(t.name)).join(' and ')}. Both texts are in the portal under Texts.</> },
  },
]

function Ticks() {
  return (
    <svg viewBox="0 0 16 11" aria-hidden="true" className="rk-ticks">
      <path d="M1 6l3.2 3.3L11 1.5M6.5 8l1.3 1.3L15 1.5" fill="none" stroke="#53BDEB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WhatsAppTab() {
  const [msgs, setMsgs] = useState([{ from: 'bot', body: 'Good morning. Ask me about tenants, apartments, showings or checks.', time: '9:38 AM' }])
  const [asked, setAsked] = useState([])
  const [follow, setFollow] = useState(null)
  const [typing, setTyping] = useState(false)
  const scroller = useRef(null)
  const timer = useRef(null)
  const minute = useRef(40)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs, typing])

  const say = (item, isFollow) => {
    if (typing) return
    minute.current += 1
    const time = `9:${String(minute.current).padStart(2, '0')} AM`
    setMsgs((m) => [...m, { from: 'me', body: item.q, time }])
    setFollow(null)
    setTyping(true)
    timer.current = window.setTimeout(() => {
      setMsgs((m) => [...m, { from: 'bot', body: item.a, time }])
      setTyping(false)
      if (item.follow) setFollow(item.follow)
    }, 900)
    if (!isFollow) setAsked((a) => [...a, item.id])
  }
  const left = QUESTIONS.filter((q) => !asked.includes(q.id))

  return (
    <>
      <PageHead title="Or skip the portal and ask on WhatsApp" lede="The same board, from the app that is already open on your phone between showings. Tap a question and watch it answer from this office’s day." />
      <div className="rk-wa">
        <div className="rk-phone">
          <div className="rk-phone__bar">
            <span className="rk-phone__av">R</span>
            <span><b>Riverkey office</b><small>Your office’s assistant</small></span>
          </div>
          <div className="rk-phone__msgs" ref={scroller} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`rk-bubble rk-bubble--${m.from}`}>
                <span>{m.body}</span>
                <span className="rk-bubble__t">{m.time}{m.from === 'me' ? <Ticks /> : null}</span>
              </div>
            ))}
            {typing ? <div className="rk-bubble rk-bubble--bot rk-typing" aria-label="Typing"><i /><i /><i /></div> : null}
          </div>
        </div>

        <div className="rk-wa__ask">
          <h2>{follow ? 'It asked you something' : left.length ? 'Try a question' : 'That is the whole list'}</h2>
          <div className="rk-asks">
            {follow ? <button type="button" className="rk-ask rk-ask--yes" disabled={typing} onClick={() => say(follow, true)}>Reply “{follow.q}”</button> : null}
            {!follow && left.map((q) => <button key={q.id} type="button" className="rk-ask" disabled={typing} onClick={() => say(q)}>{q.q}</button>)}
            {!follow && left.length === 0 ? (
              <button type="button" className="rk-ask" onClick={() => { setAsked([]); setMsgs((m) => m.slice(0, 1)); minute.current = 40 }}>Start over</button>
            ) : null}
          </div>
          <dl className="rk-points">
            <div><dt>Ask about anyone</dt><dd>Who to call, where a tenant stands, what is on the calendar.</dd></div>
            <div><dt>Add an apartment by text</dt><dd>Type the address, the rent and the voucher. It goes on the board and gets matched.</dd></div>
            <div><dt>It asks before it sends</dt><dd>Nothing goes to a tenant or a landlord until you reply yes.</dd></div>
            <div><dt>One set of numbers</dt><dd>The answer in the chat is the same number that is on the screen.</dd></div>
          </dl>
        </div>
      </div>

      <Sources />

      <section className="rk-cta">
        <div>
          <h2>This office is made up. Yours would run on your own people and your own numbers.</h2>
          <p>I build the system around how your office already works, connect the tools you already pay for, and put the answers on WhatsApp.</p>
        </div>
        <div className="rk-cta__act">
          <a className="rk-btn rk-btn--wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message Jonathan on WhatsApp</a>
          <span>{CONTACT_PHONE}</span>
        </div>
      </section>
    </>
  )
}

/* ---------- side sheet: a tenant or an apartment ---------- */

const KIND = { 'text-in': 'Text in', 'text-out': 'Text out', 'call-in': 'Call in', 'call-out': 'Call out', note: 'Note', form: 'Came in' }

function Sheet({ target, open, onClose, sentNow, send, extra, goTexts, hasThread }) {
  const ref = useRef(null)
  useEffect(() => {
    const onKey = (ev) => { if (ev.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, target.id])

  let body = null
  let label = ''
  if (target.type === 't') {
    const t = tenant(target.id)
    const cw = CASEWORKERS[t.cw]
    const pairs = PAIRS.filter((p) => p.t.id === t.id)
    const today = (extra[t.id] || []).map((m) => [AS_OF, m[1].replace('Today ', ''), 'text-out', m[0], m[2]])
    const tl = [...t.tl, ...today].slice().reverse()
    label = t.name
    body = (
      <>
        <p className="rk-sheet__when">{t.status}{t.rep ? `, with ${REPS[t.rep]}` : ', not assigned yet'}</p>
        <h2>{t.name}</h2>
        <p className="rk-sheet__meta">{t.phone}. {t.from}, {md(t.since)}.</p>
        <div className="rk-sheet__nums">
          <div><span>Voucher</span><b>{t.voucher}</b></div>
          <div><span>Needs</span><b>{BEDS_SHORT[t.beds]}</b></div>
          <div><span>Voucher pays up to</span><b>{$(LIMIT[t.beds])}</b></div>
        </div>
        <ul className="rk-facts">
          <li><span>Areas</span><b>{t.areas.join(', ')}</b></li>
          <li><span>Caseworker</span><b>{cw ? `${cw.name}, ${cw.org}` : 'None on file'}</b></li>
          {t.tags.length ? <li><span>Paperwork</span><b>{t.tags.join(', ')}</b></li> : null}
          {t.applied ? <li><span>Applied for</span><b>{place(unit(t.applied))}</b></li> : null}
        </ul>
        {t.follow && t.follow <= AS_OF && isLooking(t) ? <p className="rk-sheet__flag">{CALL_WHY[t.id]}</p> : null}

        {isLooking(t) && !t.applied ? (
          <>
            <h3>Open apartments that fit</h3>
            {pairs.length ? (
              <ul className="rk-fitlist">
                {pairs.map((p) => {
                  const st = pairState(p, sentNow)
                  return (
                    <li key={p.key}>
                      <span><Where u={p.u} open={open} /><small>{p.u.hood}, {$(p.u.rent)}</small></span>
                      {st.open ? <button type="button" className="rk-btn rk-btn--go rk-btn--sm" onClick={() => send(p)}>Text it</button> : <span className={`rk-${st.tone} rk-strong`}>{st.text}</span>}
                    </li>
                  )
                })}
              </ul>
            ) : <p className="rk-sheet__small">Nothing open fits right now. The board will flag it the day something does.</p>}
          </>
        ) : null}

        <h3>Everything that happened</h3>
        <ul className="rk-tl">
          {tl.map((e, i) => (
            <li key={i} className={`rk-tl--${e[2]}`}>
              <span className="rk-tl__k">{KIND[e[2]]}</span>
              <span className="rk-tl__b">{e[4]}<small>{e[0] === AS_OF ? 'Today' : md(e[0])}, {e[1]}{e[3] ? `, ${REPS[e[3]]}` : ''}</small></span>
            </li>
          ))}
        </ul>
        {hasThread(t.id) ? (
          <div className="rk-sheet__acts">
            <button type="button" className="rk-btn" onClick={() => goTexts(t.id)}>Open texts with {first(t.name)}</button>
          </div>
        ) : null}
        <p className="rk-sheet__src">Texts and calls come from the office phone line. Nobody logs them by hand.</p>
      </>
    )
  } else {
    const u = unit(target.id)
    const pairs = PAIRS.filter((p) => p.u.id === u.id)
    const hold = holdFor(u)
    const over = overLimit(u)
    const visits = VISITS.filter((v) => v.u === u.id)
    label = place(u)
    body = (
      <>
        <p className="rk-sheet__when">{u.hood}, {u.boro}. Open {daysOpen(u) === 0 ? 'since today' : `${plural(daysOpen(u), 'day')}`}.</p>
        <h2>{place(u)}</h2>
        <p className="rk-sheet__meta">{u.via}, {md(u.listed)}.</p>
        <div className="rk-sheet__nums">
          <div><span>Size</span><b>{BEDS_SHORT[u.beds]}</b></div>
          <div><span>Rent</span><b className={over ? 'rk-hot' : ''}>{$(u.rent)}</b></div>
          <div><span>Voucher pays up to</span><b>{$(LIMIT[u.beds])}</b></div>
        </div>
        {over ? <p className="rk-sheet__flag">The rent is {$(over)} over what the voucher pays, so nobody on the board fits. Worth a call to {u.landlord}.</p> : null}
        {hold ? <p className="rk-sheet__ok">{hold.name} applied for this one. It stays on the board until the inspection passes.</p> : null}
        <ul className="rk-facts">
          <li><span>Takes</span><b>{u.takes.join(', ')}</b></li>
          <li><span>Landlord</span><b>{u.landlord}</b></li>
          <li><span>Contact</span><b>{u.contact}, {u.phone}</b></li>
        </ul>

        {visits.length ? (
          <>
            <h3>On the calendar</h3>
            <ul className="rk-fitlist">
              {visits.map((v) => <li key={v.id}><span><Who t={tenant(v.t)} open={open} /><small>{v.kind}, {REPS[v.rep]} is going</small></span><span className="rk-strong">{v.date === AS_OF ? 'Today' : dayName(v.date).slice(0, 3)} {v.time}</span></li>)}
            </ul>
          </>
        ) : null}

        {!hold && !over ? (
          <>
            <h3>Tenants it fits</h3>
            <ul className="rk-fitlist">
              {pairs.map((p) => {
                const st = pairState(p, sentNow)
                return (
                  <li key={p.key}>
                    <span><Who t={p.t} open={open} /><small>{needs(p.t)}</small></span>
                    {st.open ? <button type="button" className="rk-btn rk-btn--go rk-btn--sm" onClick={() => send(p)}>Text it</button> : <span className={`rk-${st.tone} rk-strong`}>{st.text}</span>}
                  </li>
                )
              })}
            </ul>
          </>
        ) : null}
        <p className="rk-sheet__src">Matched on bedrooms, voucher, area and the voucher limit.</p>
      </>
    )
  }

  return (
    <div className="rk-sheet" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" className="rk-sheet__scrim" aria-label="Close" onClick={onClose} />
      <div className="rk-sheet__body" ref={ref} tabIndex={-1}>
        <button type="button" className="rk-sheet__x" onClick={onClose}>Close</button>
        {body}
      </div>
    </div>
  )
}

/* ---------- shell ---------- */

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
body{background:${C.paper};color:${C.ink};font-family:${ui};font-variant-numeric:tabular-nums}
.rk-shell{display:flex;min-height:100vh;background:${C.paper};font-size:14px;line-height:1.45}
.rk-shell button,.rk-sheet button{font:inherit;color:inherit;cursor:pointer}
.rk-shell button:focus-visible,.rk-shell a:focus-visible,.rk-sheet button:focus-visible,.rk-compose input:focus-visible{outline:2px solid ${C.brick};outline-offset:2px}
.rk-side{width:216px;flex-shrink:0;background:${C.side};color:#fff;display:flex;flex-direction:column;padding:26px 14px 18px;position:sticky;top:0;height:100vh}
.rk-brand{padding:0 10px 22px;border-bottom:1px solid ${C.sideLine};margin-bottom:14px}
.rk-brand b{display:block;font-family:${head};font-size:24px;font-weight:600;letter-spacing:-.02em;line-height:1.1}
.rk-brand span{display:block;font-size:12px;color:#A9BDB5;margin-top:6px}
.rk-nav{display:flex;flex-direction:column;gap:2px;flex:1}
.rk-nav button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:6px;background:transparent;color:#BFD0C9!important;font-size:14px;font-weight:500}
.rk-nav button:hover{background:rgba(255,255,255,.06);color:#fff!important}
.rk-nav button.on{background:${C.brick};color:#fff!important}
.rk-nav__n{margin-left:auto;font-size:12px;font-weight:600;background:rgba(255,255,255,.14);border-radius:999px;padding:1px 8px}
.rk-nav__wa{width:8px;height:8px;border-radius:50%;background:#3ED27E;margin-left:auto}
.rk-side__foot{font-size:12px;color:#9DB3AA;line-height:1.5;padding:14px 10px 0;border-top:1px solid ${C.sideLine}}
.rk-main{flex:1;min-width:0}
.rk-status{padding:11px 34px;border-bottom:1px solid ${C.hair};font-size:12px;color:${C.sub}}
.rk-content{padding:30px 34px 70px;max-width:1180px}
.rk-mobilenav{display:none}

.rk-hot{color:${C.brick}}
.rk-ok{color:${C.green}}
.rk-due{color:${C.amber}}
.rk-dim{color:${C.sub}}
.rk-strong{font-weight:600}
.rk-normal{font-weight:400;font-size:14px}
.rk-link{background:none;border:0;padding:0;font-weight:600;text-align:left;text-decoration:underline;text-decoration-color:${C.hair};text-underline-offset:3px}
.rk-link:hover{text-decoration-color:${C.ink}}
.rk-tag{display:inline-block;font-size:11px;font-weight:600;line-height:1;padding:4px 7px;border-radius:4px;background:${C.line};color:${C.sub};margin-right:4px;vertical-align:1px}
.rk-tag--ok{background:#E3EFE8;color:${C.green}}
.rk-tag--hot{background:${C.wash};color:${C.brick}}

.rk-head{margin-bottom:22px;max-width:780px}
.rk-head h1{font-family:${head};font-weight:600;font-size:30px;line-height:1.15;letter-spacing:-.02em}
.rk-head p{margin-top:10px;font-size:15px;color:${C.sub};line-height:1.55}
.rk-lead{margin-bottom:26px;max-width:880px}
.rk-lead__date{font-size:13px;color:${C.sub};margin-bottom:10px}
.rk-lead h1{font-family:${head};font-weight:600;font-size:35px;line-height:1.14;letter-spacing:-.025em}
.rk-lead__sub{margin-top:12px;font-size:15px;color:${C.sub};line-height:1.55}

.rk-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}
.rk-stats--3{grid-template-columns:repeat(3,1fr)}
.rk-stat{display:flex;flex-direction:column;gap:4px;background:${C.card};border:1px solid ${C.hair};border-radius:8px;padding:16px 18px;text-align:left}
button.rk-stat[type=button]:hover{border-color:${C.muted}}
.rk-stat__label{font-size:13px;color:${C.sub}}
.rk-stat__value{font-size:27px;font-weight:600;letter-spacing:-.015em;line-height:1.15}
.rk-stat__note{font-size:12px;color:${C.sub}}

.rk-panel{background:${C.card};border:1px solid ${C.hair};border-radius:8px;padding:18px 20px;margin-bottom:22px}
.rk-panel--flush{padding:0;overflow:hidden}
.rk-panel__title{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px}
.rk-panel--flush .rk-panel__title{padding:15px 20px;margin:0;border-bottom:1px solid ${C.hair}}
.rk-panel h2,.rk-sources h2,.rk-wa-strip h2,.rk-wa__ask h2{font-size:16px;font-weight:600}
.rk-panel__title .rk-dim{font-size:12px}
.rk-more{background:none;border:0;font-size:13px;color:${C.sub}!important;text-decoration:underline;text-underline-offset:3px}
.rk-foot{padding:12px 20px 14px;font-size:12px;color:${C.sub};border-top:1px solid ${C.line}}
.rk-note{font-size:13px;color:${C.sub};margin:-6px 0 22px;max-width:760px;line-height:1.55}
.rk-note b{color:${C.ink}}

.rk-two{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.rk-list{list-style:none}
.rk-list li{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:11px 0;border-top:1px solid ${C.line}}
.rk-list li:first-child{border-top:0}
.rk-list small{display:block;font-size:12.5px;color:${C.sub};margin-top:3px;line-height:1.45}
.rk-list li>b{font-weight:600;white-space:nowrap;font-size:13px}
.rk-list li.rk-later>b{color:${C.sub};font-weight:500}

.rk-rows{display:flex;flex-direction:column}
.rk-row{display:grid;gap:14px;align-items:start;padding:12px 20px;border-top:1px solid ${C.line};font-size:13px;text-align:left;background:none;border-left:0;border-right:0;border-bottom:0;width:100%}
.rk-rows>.rk-row:first-child{border-top:0}
.rk-row small{display:block;font-size:12px;color:${C.sub};margin-top:2px;line-height:1.4}
.rk-row b{font-weight:600;font-size:14px;margin-right:6px}
.rk-row--head{font-size:12px;color:${C.sub};background:#FAF9F4;padding-top:9px;padding-bottom:9px}
.rk-row--btn:hover{background:#FAF9F4}
.rk-row--unit{grid-template-columns:minmax(0,2.1fr) .6fr .9fr 1.3fr 1.3fr .7fr .9fr}
.rk-row--deal{grid-template-columns:minmax(0,2.4fr) 1.5fr .9fr .6fr}
.rk-row--deal>span:last-child{text-align:right}
.rk-row--paid{color:${C.sub}}
.rk-row--paid b{font-weight:500;color:${C.ink}}
.rk-row--match{grid-template-columns:minmax(0,1.6fr) 1.2fr auto;align-items:center}
.rk-row__act{min-width:150px;text-align:right}
.rk-row--team{grid-template-columns:.7fr 1.1fr .7fr .8fr 2.2fr;align-items:baseline}
.rk-quote{font-style:italic}

.rk-btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid ${C.ink};background:${C.card};border-radius:6px;padding:9px 15px;font-weight:600;font-size:14px;text-decoration:none;color:${C.ink};white-space:nowrap}
.rk-btn--go{background:${C.ink};color:#fff!important}
.rk-btn--go:hover:not(:disabled){background:#000}
.rk-btn--go:disabled{opacity:.4;cursor:default}
.rk-btn--sm{padding:6px 12px;font-size:13px}
.rk-btn--wa{background:${C.wa};border-color:${C.wa};color:#fff!important}
.rk-btn--wa:hover{background:#19934A}

.rk-pills{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.rk-pills button{border:1px solid ${C.hair};background:${C.card};border-radius:999px;padding:6px 13px;font-size:13px;color:${C.sub}!important}
.rk-pills button.on{background:${C.ink};border-color:${C.ink};color:#fff!important}
.rk-board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:start}
.rk-col{background:#EAE8DF;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;min-height:120px}
.rk-col h2{font-size:13px;font-weight:600;padding:2px 4px 4px;display:flex;justify-content:space-between}
.rk-col h2 span{color:${C.sub};font-weight:500}
.rk-card{display:flex;flex-direction:column;gap:3px;text-align:left;background:${C.card};border:1px solid ${C.hair};border-radius:6px;padding:10px 11px;font-size:12.5px;line-height:1.4;color:${C.sub}!important}
.rk-card:hover{border-color:${C.muted}}
.rk-card b{font-size:14px;font-weight:600;color:${C.ink}}
.rk-card .rk-hot{color:${C.brick}}.rk-card .rk-ok{color:${C.green}}
.rk-card__tags{margin-top:3px}
.rk-none{font-size:12px;color:${C.muted};padding:4px}

.rk-inbox{display:grid;grid-template-columns:300px 1fr;background:${C.card};border:1px solid ${C.hair};border-radius:8px;overflow:hidden;margin-bottom:22px;height:560px}
.rk-threads{border-right:1px solid ${C.hair};overflow-y:auto}
.rk-thread{position:relative;display:flex;flex-direction:column;gap:3px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid ${C.line};padding:12px 16px}
.rk-thread:hover{background:#FAF9F4}
.rk-thread.on{background:#F1EFE6;box-shadow:inset 3px 0 0 ${C.brick}}
.rk-thread__top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.rk-thread__top b{font-weight:600}
.rk-thread__top small{font-size:11px;color:${C.sub};white-space:nowrap}
.rk-thread__last{font-size:12.5px;color:${C.sub};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-right:14px}
.rk-thread i{position:absolute;right:14px;bottom:16px;width:9px;height:9px;border-radius:50%;background:${C.brick}}
.rk-convo{display:flex;flex-direction:column;min-width:0;min-height:0}
.rk-convo__bar{padding:12px 18px;border-bottom:1px solid ${C.hair}}
.rk-convo__bar b{display:block;font-size:15px;font-weight:600}
.rk-convo__bar span{font-size:12px;color:${C.sub}}
.rk-convo__msgs{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:18px;background:#FAF9F4}
.rk-msg{max-width:74%;display:flex;flex-direction:column;gap:3px}
.rk-msg span{padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.42}
.rk-msg small{font-size:11px;color:${C.sub}}
.rk-msg--in{align-self:flex-start}
.rk-msg--in span{background:${C.card};border:1px solid ${C.hair};border-bottom-left-radius:3px}
.rk-msg--out{align-self:flex-end;align-items:flex-end}
.rk-msg--out span{background:${C.side};color:#fff;border-bottom-right-radius:3px}
.rk-suggest{display:block;text-align:left;margin:10px 14px 0;padding:9px 12px;border:1px dashed ${C.muted};border-radius:8px;background:${C.card};font-size:13.5px}
.rk-suggest:hover{border-color:${C.ink}}
.rk-suggest small{display:block;font-size:11px;color:${C.sub};margin-bottom:2px}
.rk-compose{display:flex;gap:8px;padding:12px 14px}
.rk-compose input{flex:1;min-width:0;border:1px solid ${C.hair};border-radius:6px;padding:9px 12px;font:inherit;font-size:14px;color:${C.ink};background:${C.card}}

.rk-wa-strip{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;background:#E4E7DA;border-radius:8px;padding:22px 24px;margin-bottom:22px}
.rk-wa-strip p{margin-top:5px;color:#47524C;max-width:560px}
.rk-sources{border-top:1px solid ${C.hair};padding-top:22px;margin-top:6px}
.rk-sources p{color:${C.sub};margin-top:4px}
.rk-sources dl{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:16px}
.rk-sources dt{font-weight:600;font-size:14px}
.rk-sources dd{font-size:13px;color:${C.sub};margin-top:3px;line-height:1.5}

.rk-wa{display:grid;grid-template-columns:minmax(0,400px) 1fr;gap:34px;align-items:start;margin-bottom:30px}
.rk-phone{background:#EDE6DC;border-radius:22px;overflow:hidden;border:7px solid #1D1D1F;box-shadow:0 18px 40px -22px rgba(24,33,31,.55)}
.rk-phone__bar{display:flex;align-items:center;gap:10px;background:#0B6B5B;color:#fff;padding:12px 14px}
.rk-phone__bar b{display:block;font-size:14px;font-weight:600}
.rk-phone__bar small{display:block;font-size:11px;opacity:.8}
.rk-phone__av{width:34px;height:34px;border-radius:50%;background:${C.side};display:flex;align-items:center;justify-content:center;font-family:${head};font-weight:600;font-size:16px}
.rk-phone__msgs{display:flex;flex-direction:column;gap:7px;padding:14px 12px;height:480px;overflow-y:auto;scroll-behavior:smooth}
.rk-bubble{position:relative;max-width:88%;padding:8px 10px 18px;border-radius:9px;font-size:13.5px;line-height:1.42;color:#111B21;box-shadow:0 1px 0 rgba(0,0,0,.08)}
.rk-bubble--bot{align-self:flex-start;background:#fff;border-top-left-radius:2px;min-width:92px}
.rk-bubble--me{align-self:flex-end;background:#D9FDD3;border-top-right-radius:2px;min-width:92px}
.rk-bubble__t{position:absolute;right:8px;bottom:3px;font-size:10px;color:#667781;display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
.rk-ticks{width:15px;height:10px}
.rk-ln{display:block;margin-top:4px}
.rk-typing{display:flex;gap:4px;padding:12px 12px;min-width:0}
.rk-typing i{width:6px;height:6px;border-radius:50%;background:#9AA5AB;animation:rk-dot 1s infinite}
.rk-typing i:nth-child(2){animation-delay:.15s}
.rk-typing i:nth-child(3){animation-delay:.3s}
@keyframes rk-dot{0%,60%,100%{opacity:.35}30%{opacity:1}}
.rk-wa__ask h2{margin-bottom:12px}
.rk-asks{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-height:60px;margin-bottom:28px}
.rk-ask{background:${C.card};border:1px solid ${C.hair};border-radius:18px;padding:10px 16px;font-size:14px;font-weight:500;text-align:left}
.rk-ask:hover:not(:disabled){border-color:${C.wa}}
.rk-ask:disabled{opacity:.5;cursor:default}
.rk-ask--yes{background:${C.wa};border-color:${C.wa};color:#fff!important}
.rk-points{display:grid;grid-template-columns:1fr 1fr;gap:18px 24px;border-top:1px solid ${C.hair};padding-top:20px}
.rk-points dt{font-weight:600}
.rk-points dd{font-size:13px;color:${C.sub};margin-top:3px;line-height:1.5}
.rk-cta{display:flex;justify-content:space-between;align-items:center;gap:28px;flex-wrap:wrap;background:${C.side};color:#fff;border-radius:8px;padding:28px 30px;margin-top:30px}
.rk-cta h2{font-family:${head};font-weight:600;font-size:23px;line-height:1.2;letter-spacing:-.015em;max-width:560px}
.rk-cta p{margin-top:8px;color:#BFD0C9;max-width:560px;line-height:1.55}
.rk-cta__act{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.rk-cta__act span{font-size:14px;color:#BFD0C9}

.rk-sheet{position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end}
.rk-sheet__scrim{position:absolute;inset:0;background:rgba(16,30,27,.45);border:0}
.rk-sheet__body{position:relative;width:min(480px,100%);height:100%;overflow-y:auto;background:${C.card};padding:26px 28px 40px;box-shadow:-18px 0 40px -24px rgba(0,0,0,.5);animation:rk-in .18s ease-out;outline:none;font-family:${ui};font-size:14px;line-height:1.45;color:${C.ink}}
@keyframes rk-in{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.rk-sheet__x{position:absolute;top:20px;right:22px;background:none;border:1px solid ${C.hair};border-radius:6px;padding:5px 11px;font-size:13px}
.rk-sheet__when{font-size:13px;color:${C.sub};margin-bottom:6px;padding-right:80px}
.rk-sheet h2{font-family:${head};font-weight:600;font-size:26px;line-height:1.15;letter-spacing:-.02em}
.rk-sheet__meta{color:${C.sub};margin-top:8px}
.rk-sheet__nums{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0 6px;border:1px solid ${C.hair};border-radius:8px}
.rk-sheet__nums div{padding:11px 13px;border-left:1px solid ${C.hair}}
.rk-sheet__nums div:first-child{border-left:0}
.rk-sheet__nums span{display:block;font-size:12px;color:${C.sub}}
.rk-sheet__nums b{font-size:17px;font-weight:600}
.rk-sheet__flag{border-left:3px solid ${C.brick};background:${C.wash};padding:10px 12px;margin-top:12px;color:${C.brick};font-weight:500}
.rk-sheet__ok{border-left:3px solid ${C.green};background:#EEF5F1;padding:10px 12px;margin-top:12px;color:${C.green};font-weight:500}
.rk-sheet h3{font-size:13px;font-weight:600;color:${C.sub};margin:22px 0 4px}
.rk-facts,.rk-fitlist,.rk-tl{list-style:none}
.rk-facts li,.rk-fitlist li{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:8px 0;border-bottom:1px solid ${C.line}}
.rk-facts span{color:${C.sub}}
.rk-facts b{font-weight:500;text-align:right}
.rk-fitlist small{display:block;font-size:12px;color:${C.sub}}
.rk-fitlist li>span:last-child{text-align:right;font-size:13px}
.rk-tl li{display:grid;grid-template-columns:66px 1fr;gap:10px;padding:9px 0;border-bottom:1px solid ${C.line}}
.rk-tl__k{font-size:11px;font-weight:600;color:${C.sub};padding-top:2px}
.rk-tl--text-in .rk-tl__k,.rk-tl--call-in .rk-tl__k,.rk-tl--form .rk-tl__k{color:${C.green}}
.rk-tl__b small{display:block;font-size:12px;color:${C.sub};margin-top:2px}
.rk-sheet__acts{margin-top:18px}
.rk-sheet__small,.rk-sheet__src{font-size:12px;color:${C.sub};margin-top:8px}
.rk-sheet__src{margin-top:22px}

@media(max-width:1100px){
  .rk-stats{grid-template-columns:repeat(2,1fr)}
  .rk-sources dl{grid-template-columns:repeat(2,1fr)}
  .rk-board{grid-template-columns:1fr}
  .rk-col{min-height:0}
  .rk-row--unit{grid-template-columns:minmax(0,2fr) .6fr .9fr 1.2fr .9fr}
  .rk-row--unit>span:nth-child(5),.rk-row--unit>span:nth-child(6){display:none}
}
@media(max-width:820px){
  .rk-side{display:none}
  .rk-mobilenav{display:flex;gap:6px;overflow-x:auto;position:sticky;top:0;z-index:20;background:${C.side};padding:10px 12px;scrollbar-width:none}
  .rk-mobilenav::-webkit-scrollbar{display:none}
  .rk-mobilenav button{flex-shrink:0;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#D5E2DC!important;padding:8px 14px;font-size:13px;font-weight:500;white-space:nowrap}
  .rk-mobilenav button.on{background:${C.brick};color:#fff!important}
  .rk-shell{display:block}
  .rk-status{padding:10px 16px}
  .rk-content{padding:20px 16px 60px}
  .rk-lead h1{font-size:26px}
  .rk-head h1{font-size:24px}
  .rk-two,.rk-wa{grid-template-columns:1fr;gap:0}
  .rk-wa{gap:22px}
  .rk-stats--3{grid-template-columns:1fr}
  .rk-stat{padding:13px 14px}
  .rk-stat__value{font-size:22px}
  .rk-points,.rk-sources dl{grid-template-columns:1fr}
  .rk-phone__msgs{height:400px}
  .rk-cta{padding:22px 18px}
  .rk-sheet__body{padding:22px 18px 40px}
  .rk-row--head{display:none}
  .rk-row,.rk-row--unit,.rk-row--deal,.rk-row--match,.rk-row--team{grid-template-columns:1fr;gap:3px;padding:13px 16px}
  .rk-row--unit>span:nth-child(5),.rk-row--unit>span:nth-child(6){display:flex}
  .rk-row>span[data-l]{display:flex;justify-content:space-between;gap:16px;text-align:right}
  .rk-row>span[data-l]:before{content:attr(data-l);color:${C.sub};font-weight:400;text-align:left;flex-shrink:0}
  .rk-row>span[data-l] small{margin-left:8px}
  .rk-row--deal>span:last-child{text-align:right}
  .rk-row__act{text-align:left;min-width:0;margin-top:6px}
  .rk-row__act:empty{display:none}
  .rk-row__wide{margin-top:3px}
  .rk-inbox{grid-template-columns:1fr;height:auto}
  .rk-threads{border-right:0;border-bottom:1px solid ${C.hair};display:flex;overflow-x:auto}
  .rk-thread{flex:0 0 200px;border-bottom:0;border-right:1px solid ${C.line}}
  .rk-thread.on{box-shadow:inset 0 3px 0 ${C.brick}}
  .rk-convo__msgs{height:340px;flex:none}
  .rk-msg{max-width:88%}
}
@media(prefers-reduced-motion:reduce){.rk-sheet__body,.rk-typing i{animation:none}.rk-phone__msgs{scroll-behavior:auto}}
`

export default function RiverkeyRentalsPortal() {
  const router = useRouter()
  const embed = router.asPath.includes('embed=1') || isDemoEmbedQuery(router.query)
  const [tab, setTab] = useState('today')
  const [target, setTarget] = useState(null)
  const [sentNow, setSentNow] = useState({}) // pair key -> time texted during this visit
  const [extra, setExtra] = useState({}) // thread id -> messages added during this visit
  const [pick, setPick] = useState(THREADS[0].id)
  const clock = useRef(40)

  const go = (id) => {
    setTab(id)
    setTarget(null)
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }
  const stamp = () => {
    clock.current += 1
    return `9:${String(clock.current).padStart(2, '0')} AM`
  }
  const say = (threadId, text) => setExtra((x) => ({ ...x, [threadId]: [...(x[threadId] || []), ['an', `Today ${stamp()}`, text]] }))
  const send = (p) => {
    if (sentNow[p.key]) return
    const time = stamp()
    setSentNow((s) => ({ ...s, [p.key]: time }))
    setExtra((x) => ({ ...x, [p.t.id]: [...(x[p.t.id] || []), ['an', `Today ${time}`, matchText(p.t, p.u)]] }))
  }
  const goTexts = (id) => {
    setPick(id)
    go('texts')
  }

  // Data threads plus any conversation started by sending a match today.
  const threads = useMemo(() => {
    const base = THREADS.map((th) => ({ ...th, msgs: [...th.msgs, ...(extra[th.id] || [])] }))
    const fresh = Object.keys(extra).filter((id) => !THREADS.some((th) => th.id === id)).map((id) => ({ id, msgs: extra[id] }))
    return [...fresh.reverse(), ...base]
  }, [extra])
  const hasThread = (id) => threads.some((th) => th.id === id)
  const unsentCount = PAIRS.filter((p) => pairState(p, sentNow).open).length
  const navLabel = NAV.find((n) => n.id === tab)?.label
  const badge = { matches: unsentCount, texts: THREADS.filter((t) => t.unread).length }

  return (
    <>
      <Head>
        <title>{`Riverkey Rentals: ${navLabel}`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Sample CRM for an apartment placement office: every tenant, every open apartment, who fits which one, the office texts and the fee checks still owed, with answers on WhatsApp." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <SampleJkLogoLink />

      <div className={`rk-shell${embed ? ' rk-embed' : ''}`}>
        <div className="rk-mobilenav" aria-label="Sections">
          {NAV.map((n) => <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}</button>)}
        </div>
        <aside className="rk-side">
          <div className="rk-brand">
            <b>Riverkey</b>
            <span>Rentals, placement office</span>
          </div>
          <nav className="rk-nav">
            {NAV.map((n) => (
              <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} aria-current={tab === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
                {n.label}
                {badge[n.id] ? <span className="rk-nav__n">{badge[n.id]}</span> : null}
                {n.id === 'whatsapp' ? <span className="rk-nav__wa" aria-hidden="true" /> : null}
              </button>
            ))}
          </nav>
          <p className="rk-side__foot">Website form, phone line, listing alerts and calendar, all in as of {NOW}.</p>
        </aside>
        <main className="rk-main">
          <div className="rk-status">Sample CRM. The office, the people, the addresses and every number are made up.</div>
          <div className="rk-content">
            {tab === 'today' && <TodayTab open={setTarget} go={go} sentNow={sentNow} />}
            {tab === 'tenants' && <TenantsTab open={setTarget} />}
            {tab === 'units' && <UnitsTab open={setTarget} />}
            {tab === 'matches' && <MatchesTab open={setTarget} sentNow={sentNow} send={send} />}
            {tab === 'texts' && <TextsTab threads={threads} pick={pick} setPick={setPick} say={say} />}
            {tab === 'checks' && <ChecksTab />}
            {tab === 'whatsapp' && <WhatsAppTab />}
          </div>
        </main>
      </div>
      {target ? (
        <Sheet
          target={target} open={setTarget} onClose={() => setTarget(null)} sentNow={sentNow} send={send} extra={extra}
          goTexts={goTexts} hasThread={hasThread}
        />
      ) : null}
    </>
  )
}
