// Sample portal for a simcha hall and caterer — /riverlight-hall.
//
// Invented business, families, suppliers and numbers (see riverlightData.js).
// The pitch on this page is "the software you already run, in one portal": the
// screens read a booking sheet, QuickBooks, supplier bills and payments, and
// nobody types anything in. The WhatsApp screen answers from the same math as
// the tables, so a number in the chat always matches the number on the screen.
//
// Wine (#F0A08C) is the one loud color. It means "money that is late" and marks
// the active screen. Don't spend it on decoration.

import { useEffect, useMemo, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import SampleJkLogoLink from '../SampleJkLogoLink'
import { isDemoEmbedQuery } from '../../../lib/demoEmbed'
import { CONTACT_PHONE } from '../../../lib/marketing'
import {
  AS_OF, WEEK_START, WEEK_END, EVENTS, BILLS, ROOMS,
  byId, total, paid, balance, isDone, isToday, costTotal, kept, keptPct,
  extraPlates, unbilled, daysBetween, daysLate, inWeek, title, sum, extrasTotal,
} from './riverlightData'

const WHATSAPP_URL = 'https://wa.me/19175898455'
const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Libre+Caslon+Text:wght@400;700&display=swap'

const C = {
  side: '#050F1C', sideLine: 'rgba(170,200,255,.10)', wine: '#F3F6FB', paper: '#081627', card: '#0E2138',
  ink: '#F3F6FB', sub: '#A6B5CA', muted: '#94A2B8', hair: '#1D3350', line: 'rgba(170,200,255,.10)',
  green: '#5FD39A', amber: '#E5B96A', wa: '#5FD39A',
}
const ui = "'Inter', system-ui, sans-serif"
const serif = ui

const NAV = [
  { id: 'week', label: 'This week' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'owed', label: 'Balances' },
  { id: 'profit', label: 'Profit per event' },
  { id: 'bills', label: 'Supplier bills' },
  { id: 'whatsapp', label: 'WhatsApp' },
]

/* ---------- formatting ---------- */

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
const $ = (n) => usd0.format(Math.round(n))
const $c = (n) => (Number.isInteger(n) ? usd0.format(n) : usd2.format(n))
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbos']
const DOW3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Shabbos']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dt = (iso) => new Date(`${iso}T12:00:00Z`)
const dow = (iso) => dt(iso).getUTCDay()
const md = (iso) => `${MON[dt(iso).getUTCMonth()]} ${dt(iso).getUTCDate()}`
const dayMd = (iso) => `${DOW3[dow(iso)]}, ${md(iso)}`
const addDays = (iso, n) => new Date(dt(iso).getTime() + n * 86400000).toISOString().slice(0, 10)
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
/** "tonight", "Thursday", "Mon, Dec 21" — how an owner would say it. */
const when = (iso) => {
  if (iso === AS_OF) return 'tonight'
  const d = daysBetween(AS_OF, iso)
  if (d === -1) return 'last night'
  if (d > 0 && d < 7) return DOW[dow(iso)]
  return dayMd(iso)
}

/* ---------- the numbers every screen shares ---------- */

const DONE = EVENTS.filter(isDone)
const AHEAD = EVENTS.filter((e) => !isDone(e))
const THIS_WEEK = EVENTS.filter((e) => inWeek(e.date))
const OWING = EVENTS.filter((e) => balance(e) > 0)
const LATE = OWING.filter((e) => daysLate(e) > 0).sort((a, b) => a.date.localeCompare(b.date))
const LATE_TOTAL = sum(LATE, balance)
const UNBILLED = DONE.filter((e) => unbilled(e) > 0)
const UNBILLED_TOTAL = sum(UNBILLED, unbilled)
const WEEK_OWING = THIS_WEEK.filter((e) => balance(e) > 0)
const BILLS_LATE = BILLS.filter((b) => b.due < AS_OF)
const BILLS_WEEK = BILLS.filter((b) => inWeek(b.due))
const TONIGHT = EVENTS.filter(isToday)
const MAIN_TONIGHT = TONIGHT[0]
const LOW = DONE.reduce((lo, e) => (keptPct(e) < keptPct(lo) ? e : lo), DONE[0])

/* ---------- small pieces ---------- */

function Money({ e }) {
  const b = balance(e)
  if (b <= 0) return <span className="rl-ok">Paid in full</span>
  const late = daysLate(e)
  if (late) return <span className="rl-late">{$(b)} to collect, due {plural(late, 'day')} ago</span>
  return <span className="rl-due">{$(b)} due {md(e.due)}</span>
}

function EventLink({ e, open, children }) {
  return (
    <button type="button" className="rl-link" onClick={() => open(e.id)}>
      {children || title(e)}
    </button>
  )
}

function PageHead({ title: t, lede }) {
  return (
    <header className="rl-head">
      <h1>{t}</h1>
      {lede ? <p>{lede}</p> : null}
    </header>
  )
}

function Stat({ label, value, note, tone, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} className={`rl-stat${onClick ? ' rl-stat--btn' : ''}`} onClick={onClick}>
      <span className="rl-stat__label">{label}</span>
      <span className={`rl-stat__value${tone ? ` rl-${tone}` : ''}`}>{value}</span>
      {note ? <span className="rl-stat__note">{note}</span> : null}
    </Tag>
  )
}

/* ---------- This week ---------- */

function WeekTab({ open, go }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(WEEK_START, i))
  const guestsTonight = sum(TONIGHT, (e) => e.guests)
  return (
    <>
      <header className="rl-tonight">
        <p className="rl-tonight__date">{DOW[dow(AS_OF)]}, December {dt(AS_OF).getUTCDate()}</p>
        <h1>
          Tonight is the {MAIN_TONIGHT.name} wedding. {MAIN_TONIGHT.guests} guests in the {ROOMS[MAIN_TONIGHT.room]}.
        </h1>
        <p className="rl-tonight__sub">
          {$(balance(MAIN_TONIGHT))} of the balance is open. Two reminders went out.{' '}
          <EventLink e={MAIN_TONIGHT} open={open}>Open the event</EventLink>.{' '}
          {TONIGHT.length > 1 ? `Also tonight: ${TONIGHT.slice(1).map((e) => `${title(e)} in the ${ROOMS[e.room]}`).join(', ')}, ${guestsTonight} guests in the building.` : ''}
        </p>
      </header>

      <div className="rl-stats">
        <Stat label="Events this week" value={THIS_WEEK.length} note={`${sum(THIS_WEEK, (e) => e.guests).toLocaleString()} guests`} onClick={() => go('calendar')} />
        <Stat label="Balances to collect" value={$(LATE_TOTAL)} note={`across ${plural(LATE.length, 'event')}`} onClick={() => go('owed')} />
        <Stat label="Extra plates to bill" value={$(UNBILLED_TOTAL)} note={`extra plates at ${plural(UNBILLED.length, 'event')}`} onClick={() => go('owed')} />
        <Stat label="Supplier bills due this week" value={$(sum(BILLS_WEEK, (b) => b.amount))} note={plural(BILLS_WEEK.length, 'bill')} onClick={() => go('bills')} />
      </div>

      <section className="rl-panel rl-panel--flush">
        <div className="rl-panel__title"><h2>The week, {md(WEEK_START)} to {md(WEEK_END)}</h2></div>
        <div className="rl-week">
          {days.map((iso) => {
            const evs = EVENTS.filter((e) => e.date === iso)
            const state = iso < AS_OF ? 'past' : iso === AS_OF ? 'today' : 'ahead'
            return (
              <div key={iso} className={`rl-day rl-day--${state}`}>
                <div className="rl-day__name">
                  <b>{iso === AS_OF ? 'Today' : DOW3[dow(iso)]}</b>
                  <span>{md(iso)}</span>
                </div>
                <div className="rl-day__events">
                  {evs.length === 0 ? <span className="rl-day__none">Nothing booked</span> : null}
                  {evs.map((e) => (
                    <button key={e.id} type="button" className="rl-ev" onClick={() => open(e.id)}>
                      <span className="rl-ev__title">{title(e)}</span>
                      <span className="rl-ev__meta">{ROOMS[e.room]}, {e.guests} guests{e.time ? `, ${e.time}` : ''}</span>
                      <span className="rl-ev__money">
                        {isDone(e) && unbilled(e) > 0 ? <span className="rl-late">{extraPlates(e)} extra plates not billed, {$(unbilled(e))}</span> : <Money e={e} />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <div className="rl-two">
        <section className="rl-panel">
          <div className="rl-panel__title">
            <h2>Money to collect</h2>
            <button type="button" className="rl-more" onClick={() => go('owed')}>See all balances</button>
          </div>
          <ul className="rl-list">
            {LATE.map((e) => (
              <li key={e.id}>
                <span>
                  <EventLink e={e} open={open} />
                  <small>{isDone(e) ? `was ${dayMd(e.date)}` : when(e.date) === 'tonight' ? 'tonight' : `${when(e.date)}`}, due {md(e.due)}</small>
                </span>
                <b className="rl-late">{$(balance(e))}</b>
              </li>
            ))}
            {UNBILLED.map((e) => (
              <li key={`u${e.id}`}>
                <span>
                  <EventLink e={e} open={open} />
                  <small>{extraPlates(e)} extra plates at ${e.pp}, never billed</small>
                </span>
                <b className="rl-late">{$(unbilled(e))}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="rl-panel">
          <div className="rl-panel__title">
            <h2>Bills to pay this week</h2>
            <button type="button" className="rl-more" onClick={() => go('bills')}>See all bills</button>
          </div>
          <ul className="rl-list">
            {[...BILLS_LATE, ...BILLS_WEEK].map((b) => (
              <li key={b.id}>
                <span>
                  <span className="rl-strong">{b.vendor}</span>
                  <small>{b.what}, {b.due < AS_OF ? `was due ${md(b.due)}` : b.due === AS_OF ? 'due today' : `due ${dayMd(b.due)}`}</small>
                </span>
                <b className={b.due < AS_OF ? 'rl-late' : ''}>{$c(b.amount)}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rl-morning">
        <div>
          <h2>This is the text you got at 7:00 this morning</h2>
          <p>Same numbers as this screen, sent to your WhatsApp before the day starts. Reply to it with a question and it answers.</p>
          <button type="button" className="rl-btn rl-btn--wa" onClick={() => go('whatsapp')}>Try asking it something</button>
        </div>
        <div className="rl-bubble rl-bubble--bot rl-bubble--solo"><MorningText /><span className="rl-bubble__t">7:00 AM</span></div>
      </section>

      <Sources />
    </>
  )
}

function Sources() {
  const rows = [
    ['Booking sheet', 'Dates, rooms, menus and guest counts'],
    ['QuickBooks', 'Deposits, payments and supplier bills'],
    ['Supplier invoices', 'From email, or a photo sent on WhatsApp'],
    ['Card and Zelle payments', 'Matched to the family that paid'],
  ]
  return (
    <section className="rl-sources">
      <h2>Nobody types anything in here</h2>
      <p>The portal reads the things the office already keeps, and puts them on one screen.</p>
      <dl>
        {rows.map(([a, b]) => (
          <div key={a}><dt>{a}</dt><dd>{b}</dd></div>
        ))}
      </dl>
    </section>
  )
}

/* ---------- Calendar ---------- */

function CalendarTab({ open }) {
  // December 2026 starts on a Tuesday; the grid runs Sunday to Shabbos.
  const first = '2026-12-01'
  const lead = dow(first)
  const cells = Array.from({ length: 35 }, (_, i) => addDays(first, i - lead))
  const dec = EVENTS.filter((e) => e.date.startsWith('2026-12'))
  return (
    <>
      <PageHead
        title="What is booked, and who is paid up?"
        lede={`${dec.length} events in December, ${sum(dec, (e) => e.guests).toLocaleString()} guests. A mark means a balance is open or extras are ready to bill. Tap any event.`}
      />
      <section className="rl-panel rl-panel--flush rl-cal-wrap">
        <div className="rl-panel__title"><h2>December 2026</h2></div>
        <div className="rl-cal" role="grid" aria-label="December 2026">
          {DOW3.map((d) => <div key={d} className="rl-cal__dow" role="columnheader">{d}</div>)}
          {cells.map((iso) => {
            const out = !iso.startsWith('2026-12')
            const evs = EVENTS.filter((e) => e.date === iso)
            return (
              <div key={iso} role="gridcell" className={`rl-cal__cell${out ? ' is-out' : ''}${iso === AS_OF ? ' is-today' : ''}${iso < AS_OF ? ' is-past' : ''}`}>
                <span className="rl-cal__num">{dt(iso).getUTCDate()}</span>
                {evs.map((e) => {
                  const flag = daysLate(e) > 0 || unbilled(e) > 0
                  return (
                    <button key={e.id} type="button" className={`rl-chip${flag ? ' is-flag' : ''}`} onClick={() => open(e.id)}>
                      <b>{e.name}</b>
                      <span>{e.kind}, {e.guests}</span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </section>

      {/* Phones get the same month as a list. */}
      <section className="rl-agenda">
        {dec.map((e, i) => {
          const flag = daysLate(e) > 0 || unbilled(e) > 0
          const newDay = i === 0 || dec[i - 1].date !== e.date
          return (
            <div key={e.id}>
              {newDay ? <h3 className={e.date === AS_OF ? 'is-today' : ''}>{e.date === AS_OF ? `Today, ${md(e.date)}` : dayMd(e.date)}</h3> : null}
              <button type="button" className={`rl-ev rl-ev--row${flag ? ' is-flag' : ''}`} onClick={() => open(e.id)}>
                <span className="rl-ev__title">{title(e)}</span>
                <span className="rl-ev__meta">{ROOMS[e.room]}, {e.guests} guests</span>
                <span className="rl-ev__money">{unbilled(e) > 0 ? <span className="rl-late">{$(unbilled(e))} never billed</span> : <Money e={e} />}</span>
              </button>
            </div>
          )
        })}
      </section>
    </>
  )
}

/* ---------- Who owes ---------- */

function OwedTab({ open }) {
  const [view, setView] = useState('late')
  const upcoming = AHEAD.filter((e) => balance(e) > 0 && daysLate(e) === 0)
  const rows = view === 'late' ? LATE : view === 'soon' ? upcoming : AHEAD.concat(DONE.filter((e) => balance(e) > 0)).sort((a, b) => a.date.localeCompare(b.date))
  return (
    <>
      <PageHead
        title="Balances, event by event"
        lede={`${$(LATE_TOTAL)} is ready to collect across ${plural(LATE.length, 'event')}. Another ${$(UNBILLED_TOTAL)} in extras is ready to bill.`}
      />
      <div className="rl-stats">
        <Stat label="Ready to collect" value={$(LATE_TOTAL)} note={`${plural(LATE.length, 'event')}`} />
        <Stat label="Never billed" value={$(UNBILLED_TOTAL)} tone="late" note="extra plates served" />
        <Stat label="Coming due" value={$(sum(upcoming, balance))} note={`${plural(upcoming.length, 'event')} booked ahead`} />
        <Stat label="Deposits held for future events" value={$(sum(AHEAD, paid))} note={`${plural(AHEAD.length, 'event')}`} />
      </div>

      <section className="rl-panel rl-panel--flush">
        <div className="rl-panel__title">
          <h2>Balances</h2>
          <div className="rl-pills" role="tablist">
            {[['late', `To collect (${LATE.length})`], ['soon', `Coming due (${upcoming.length})`], ['all', 'Everything open']].map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="rl-tablewrap">
          <table className="rl-table">
            <thead>
              <tr><th>Event</th><th>Date</th><th className="r">Price</th><th className="r">Paid</th><th className="r">Balance</th><th>Due</th><th>Last reminder</th></tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const late = daysLate(e)
                const last = e.reminders ? e.reminders[e.reminders.length - 1] : null
                return (
                  <tr key={e.id} onClick={() => open(e.id)} className="rl-rowbtn">
                    <td data-l="Event"><EventLink e={e} open={open} /></td>
                    <td data-l="Date">{e.date === AS_OF ? 'Tonight' : dayMd(e.date)}</td>
                    <td data-l="Price" className="r">{$(total(e))}</td>
                    <td data-l="Paid" className="r">{$(paid(e))}</td>
                    <td data-l="Balance" className={`r rl-strong${late ? ' rl-late' : ''}`}>{balance(e) > 0 ? $(balance(e)) : 'Paid'}</td>
                    <td data-l="Due">{balance(e) > 0 ? (late ? <span className="rl-late">{md(e.due)}, {plural(late, 'day')} ago</span> : md(e.due)) : ''}</td>
                    <td data-l="Last reminder" className="rl-dim">{last ? `${md(last[0])}` : balance(e) > 0 ? 'None yet' : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rl-panel rl-panel--flush">
        <div className="rl-panel__title"><h2>Served more than was booked</h2></div>
        <div className="rl-tablewrap">
          <table className="rl-table">
            <thead><tr><th>Event</th><th>Date</th><th className="r">Booked</th><th className="r">Served</th><th className="r">Per plate</th><th className="r">Not billed</th></tr></thead>
            <tbody>
              {UNBILLED.map((e) => (
                <tr key={e.id} onClick={() => open(e.id)} className="rl-rowbtn">
                  <td data-l="Event"><EventLink e={e} open={open} /></td>
                  <td data-l="Date">{dayMd(e.date)}</td>
                  <td data-l="Booked" className="r">{e.guests}</td>
                  <td data-l="Served" className="r">{e.served}</td>
                  <td data-l="Per plate" className="r">${e.pp}</td>
                  <td data-l="Not billed" className="r rl-strong rl-late">{$(unbilled(e))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="rl-foot">The booked count comes from the booking sheet. The served count comes from the kitchen’s plate count at the end of the night.</p>
      </section>
    </>
  )
}

/* ---------- Profit per event ---------- */

const COST_LABELS = ['Food', 'Staff', 'Rentals', 'Other']
const COST_COLORS = ['#A6B5CA', '#94A2B8', '#94A2B8', '#D3DCE9']

function KeptBar({ e }) {
  const t = total(e)
  return (
    <span className="rl-bar" aria-hidden="true">
      {e.costs.map((c, i) => (c > 0 ? <i key={i} style={{ width: `${(c / t) * 100}%`, background: COST_COLORS[i] }} /> : null))}
      <i style={{ width: `${Math.max(0, (kept(e) / t) * 100)}%`, background: keptPct(e) < 20 ? C.wine : C.green }} />
    </span>
  )
}

function ProfitTab({ open }) {
  const [sort, setSort] = useState('date')
  const rows = useMemo(() => {
    const r = [...DONE]
    if (sort === 'low') r.sort((a, b) => keptPct(a) - keptPct(b))
    else if (sort === 'big') r.sort((a, b) => kept(b) - kept(a))
    else r.sort((a, b) => b.date.localeCompare(a.date))
    return r
  }, [sort])
  const rev = sum(DONE, total)
  const keep = sum(DONE, kept)
  const groups = [
    ['Weddings', (e) => e.kind === 'Wedding'],
    ['Bar mitzvahs', (e) => e.kind === 'Bar mitzvah'],
    ['Dinners for schools and organizations', (e) => e.org],
    ['Vort, sheva brachos, bris, kiddush', (e) => !e.org && e.kind !== 'Wedding' && e.kind !== 'Bar mitzvah'],
  ].map(([label, fn]) => {
    const g = DONE.filter(fn)
    return { label, n: g.length, rev: sum(g, total), kept: sum(g, kept) }
  })
  return (
    <>
      <PageHead
        title="Which events made money?"
        lede={`${DONE.length} events since ${md(DONE[0].date)} brought in ${$(rev)} and kept ${$(keep)} after food, staff and rentals. The ${LOW.name} wedding kept ${keptPct(LOW).toFixed(0)}%.`}
      />

      <section className="rl-callout">
        <div>
          <h2>The {LOW.name} wedding kept {$(kept(LOW))} on {$(total(LOW))}</h2>
          <ul>{LOW.why.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
        <button type="button" className="rl-btn" onClick={() => open(LOW.id)}>Open the event</button>
      </section>

      <div className="rl-groups">
        {groups.map((g) => (
          <div key={g.label} className="rl-group">
            <span className="rl-stat__label">{g.label}</span>
            <span className="rl-group__pct">{((g.kept / g.rev) * 100).toFixed(0)}% kept</span>
            <span className="rl-stat__note">{plural(g.n, 'event')}, {$(g.kept)} of {$(g.rev)}</span>
          </div>
        ))}
      </div>

      <section className="rl-panel rl-panel--flush">
        <div className="rl-panel__title">
          <h2>Every finished event</h2>
          <div className="rl-pills">
            {[['date', 'Newest first'], ['low', 'Lowest kept first'], ['big', 'Most dollars first']].map(([id, label]) => (
              <button key={id} type="button" className={sort === id ? 'on' : ''} aria-pressed={sort === id} onClick={() => setSort(id)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="rl-legend" aria-hidden="true">
          {COST_LABELS.map((l, i) => <span key={l}><i style={{ background: COST_COLORS[i] }} />{l}</span>)}
          <span><i style={{ background: C.green }} />Kept</span>
        </div>
        <div className="rl-tablewrap">
          <table className="rl-table">
            <thead>
              <tr><th>Event</th><th>Date</th><th className="r">Charged</th><th className="r">Food</th><th className="r">Staff</th><th className="r">Rentals</th><th className="r">Other</th><th className="r">Kept</th><th className="rl-barcol">Where each dollar went</th></tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const low = keptPct(e) < 20
                return (
                  <tr key={e.id} onClick={() => open(e.id)} className="rl-rowbtn">
                    <td data-l="Event"><EventLink e={e} open={open} /></td>
                    <td data-l="Date">{md(e.date)}</td>
                    <td data-l="Charged" className="r">{$(total(e))}</td>
                    {e.costs.map((c, i) => <td key={i} data-l={COST_LABELS[i]} className="r rl-dim">{c ? $(c) : ''}</td>)}
                    <td data-l="Kept" className={`r rl-strong${low ? ' rl-late' : ''}`}>{$(kept(e))} <small>{keptPct(e).toFixed(0)}%</small></td>
                    <td className="rl-barcol"><KeptBar e={e} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="rl-foot">Costs come from the supplier bills and staff hours filed under each event. Rent, salaries and utilities are not in these numbers. Those are in the books.</p>
      </section>
    </>
  )
}

/* ---------- Supplier bills ---------- */

function BillsTab({ open }) {
  const totalOpen = sum(BILLS, (b) => b.amount)
  return (
    <>
      <PageHead
        title="Supplier bills, event by event"
        lede={`${plural(BILLS.length, 'open bill')}, ${$(totalOpen)}. ${$c(sum(BILLS_LATE, (b) => b.amount))} was due already and ${$(sum(BILLS_WEEK, (b) => b.amount))} more comes due this week.`}
      />
      <div className="rl-stats">
        <Stat label="Pay first" value={$c(sum(BILLS_LATE, (b) => b.amount))} note={BILLS_LATE.map((b) => b.vendor).join(', ')} />
        <Stat label="Due this week" value={$(sum(BILLS_WEEK, (b) => b.amount))} note={plural(BILLS_WEEK.length, 'bill')} />
        <Stat label="Due after this week" value={$(totalOpen - sum(BILLS_WEEK, (b) => b.amount) - sum(BILLS_LATE, (b) => b.amount))} />
        <Stat label="Balances coming in this week" value={$(sum(WEEK_OWING, balance))} note="before the events happen" />
      </div>
      <section className="rl-panel rl-panel--flush">
        <div className="rl-panel__title"><h2>Open bills</h2></div>
        <div className="rl-tablewrap">
          <table className="rl-table">
            <thead><tr><th>Supplier</th><th>Invoice</th><th>Due</th><th className="r">Amount</th><th>For which events</th><th>Came in by</th></tr></thead>
            <tbody>
              {BILLS.map((b) => (
                <tr key={b.id}>
                  <td data-l="Supplier"><span className="rl-strong">{b.vendor}</span><small className="rl-under">{b.what}</small></td>
                  <td data-l="Invoice" className="rl-dim">{b.inv}</td>
                  <td data-l="Due">{b.due < AS_OF ? <span className="rl-late">{md(b.due)}, {plural(daysBetween(b.due, AS_OF), 'day')} ago</span> : b.due === AS_OF ? 'Today' : dayMd(b.due)}</td>
                  <td data-l="Amount" className="r rl-strong">{$c(b.amount)}</td>
                  <td data-l="For">
                    {b.events.length === 0 ? <span className="rl-dim">Stock, not tied to one event</span> : b.events.map((id, i) => (
                      <span key={id}>{i ? ', ' : ''}<EventLink e={byId(id)} open={open}>{byId(id).name}</EventLink></span>
                    ))}
                  </td>
                  <td data-l="Came in by" className="rl-dim">{b.via}{b.fresh ? ', today' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="rl-foot">Bills are read from QuickBooks. Paying them still happens where you pay them today.</p>
      </section>
    </>
  )
}

/* ---------- WhatsApp ---------- */

function MorningText() {
  return (
    <span className="rl-mt">
      <b>Good morning. Today, {DOW3[dow(AS_OF)]} {md(AS_OF)}:</b>
      {TONIGHT.map((e) => <span key={e.id}>{title(e)}, {ROOMS[e.room]}, {e.guests} guests{e.time ? `, ${e.time.toLowerCase().replace('pm', 'PM')}` : ''}</span>)}
      <b>Balances:</b>
      {LATE.filter((e) => !isDone(e)).map((e) => <span key={e.id}>{e.name}, {$(balance(e))}, {when(e.date)}</span>)}
      <b>Bills due this week:</b>
      <span>{BILLS_WEEK.length} bills, {$(sum(BILLS_WEEK, (b) => b.amount))}. {BILLS_LATE[0].vendor} was due {plural(daysBetween(BILLS_LATE[0].due, AS_OF), 'day')} ago.</span>
    </span>
  )
}

const THU = byId('e21')
const SUN = byId('e15')

// Each question is answered from the same data as the screens.
const QUESTIONS = [
  {
    id: 'tonight',
    q: 'Where does tonight’s wedding stand?',
    a: <>{MAIN_TONIGHT.name}, tonight, {MAIN_TONIGHT.guests} guests. The price is {$(total(MAIN_TONIGHT))} and {$(paid(MAIN_TONIGHT))} is paid. <b>{$(balance(MAIN_TONIGHT))} is the balance</b>, due since {md(MAIN_TONIGHT.due)}. Send {MAIN_TONIGHT.contact} a reminder?</>,
    follow: { q: 'Yes', a: <>Sent to {MAIN_TONIGHT.contact}. I’ll tell you when a payment comes in.</> },
  },
  {
    id: 'owes',
    q: 'What balances come in this week?',
    a: <>
      {WEEK_OWING.length} events this week have a balance, <b>{$(sum(WEEK_OWING, balance))}</b>:
      {WEEK_OWING.map((e) => <span key={e.id} className="rl-ln">{e.name}, {when(e.date)}: {$(balance(e))}{daysLate(e) ? ', due already' : ''}</span>)}
    </>,
  },
  {
    id: 'sunday',
    q: 'What did we make on Sunday’s wedding?',
    a: <>{SUN.name}, {SUN.served} plates. Charged {$(total(SUN))}. Food {$(SUN.costs[0])}, staff {$(SUN.costs[1])}, rentals and other {$(SUN.costs[2] + SUN.costs[3])}. <b>You kept {$(kept(SUN))}</b>, which is {keptPct(SUN).toFixed(0)}%.</>,
  },
  {
    id: 'bills',
    q: 'What bills are due this week?',
    a: <>
      {BILLS_WEEK.length} bills, <b>{$(sum(BILLS_WEEK, (b) => b.amount))}</b>:
      {BILLS_WEEK.map((b) => <span key={b.id} className="rl-ln">{b.vendor}, {$c(b.amount)}, {b.due === AS_OF ? 'today' : DOW[dow(b.due)]}</span>)}
      <span className="rl-ln">{BILLS_LATE[0].vendor} {$c(BILLS_LATE[0].amount)} was due {md(BILLS_LATE[0].due)}.</span>
    </>,
  },
  {
    id: 'thursday',
    q: 'How many guests Thursday?',
    a: <>Two events Thursday. {THU.name} wedding, <b>{THU.guests} guests</b>, {ROOMS[THU.room]}, {THU.menu.toLowerCase()} with a carving station. Schreiber vort, 120 guests, {ROOMS.terrace}.</>,
  },
  {
    id: 'photo',
    photo: true,
    q: 'Send a photo of a supplier invoice',
    a: <>Halsted Meats, invoice 4471, <b>$3,862.40</b>, due Dec 22. It matches the order for Thursday’s wedding. File it under {THU.name}?</>,
    follow: { q: 'Yes', a: <>Filed. Food for the {THU.name} wedding is now {$(THU.costs[0])}, and the bill is in QuickBooks.</> },
  },
]

function Ticks() {
  return (
    <svg viewBox="0 0 16 11" aria-hidden="true" className="rl-ticks">
      <path d="M1 6l3.2 3.3L11 1.5M6.5 8l1.3 1.3L15 1.5" fill="none" stroke="#8DB8FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function InvoicePhoto() {
  return (
    <span className="rl-inv" role="img" aria-label="Photo of a supplier invoice">
      <b>Halsted meats</b>
      <span>Invoice 4471</span>
      <i /><i /><i className="short" />
      <span className="rl-inv__total"><span>TOTAL</span><span>$3,862.40</span></span>
    </span>
  )
}

function Bubble({ m }) {
  return (
    <div className={`rl-bubble rl-bubble--${m.from}${m.photo ? ' rl-bubble--photo' : ''}`}>
      {m.photo ? <InvoicePhoto /> : <span>{m.body}</span>}
      <span className="rl-bubble__t">{m.time}{m.from === 'me' ? <Ticks /> : null}</span>
    </div>
  )
}

function WhatsAppTab() {
  const [msgs, setMsgs] = useState([{ from: 'bot', body: <MorningText />, time: '7:00 AM' }])
  const [asked, setAsked] = useState([])
  const [follow, setFollow] = useState(null)
  const [typing, setTyping] = useState(false)
  const scroller = useRef(null)
  const timer = useRef(null)
  const minute = useRef(41)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs, typing])

  const say = (item, isFollow) => {
    if (typing) return
    minute.current += 1
    const time = `8:${String(minute.current).padStart(2, '0')} AM`
    setMsgs((m) => [...m, { from: 'me', body: item.q, photo: item.photo && !isFollow, time }])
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
  const reminderTo = THU

  return (
    <>
      <PageHead
        title="Or skip the portal and ask on WhatsApp"
        lede="The same numbers, in the app the office already has open all day. Tap a question and watch it answer from this hall’s week."
      />

      <div className="rl-wa">
        <div className="rl-wa__col">
          <div className="rl-phone">
            <div className="rl-phone__bar">
              <span className="rl-phone__av">R</span>
              <span><b>Riverlight office</b><small>Your hall’s assistant</small></span>
            </div>
            <div className="rl-phone__msgs" ref={scroller} aria-live="polite">
              {msgs.map((m, i) => <Bubble key={i} m={m} />)}
              {typing ? <div className="rl-bubble rl-bubble--bot rl-typing" aria-label="Typing"><i /><i /><i /></div> : null}
            </div>
          </div>
        </div>

        <div className="rl-wa__col rl-wa__ask">
          <h2>{follow ? 'It asked you something' : left.length ? 'Try a question' : 'That is the whole list'}</h2>
          <div className="rl-asks">
            {follow ? (
              <button type="button" className="rl-ask rl-ask--yes" disabled={typing} onClick={() => say(follow, true)}>Reply “{follow.q}”</button>
            ) : null}
            {!follow && left.map((q) => (
              <button key={q.id} type="button" className="rl-ask" disabled={typing} onClick={() => say(q)}>
                {q.photo ? <span className="rl-ask__cam" aria-hidden="true" /> : null}{q.q}
              </button>
            ))}
            {!follow && left.length === 0 ? (
              <button type="button" className="rl-ask" onClick={() => { setAsked([]); setMsgs((m) => m.slice(0, 1)); minute.current = 41 }}>Start over</button>
            ) : null}
          </div>

          <dl className="rl-points">
            <div><dt>Ask anything about an event</dt><dd>The balance, how many guests, what it cost, what it made.</dd></div>
            <div><dt>Send a photo of an invoice</dt><dd>It reads it, asks which event it belongs to, and files it there and in QuickBooks.</dd></div>
            <div><dt>A text every morning</dt><dd>Today’s events, open balances, and which bills are due.</dd></div>
            <div><dt>Reminders to families</dt><dd>A polite note before the balance is due. Nothing goes to a family unless you said to send it.</dd></div>
          </dl>
        </div>
      </div>

      <section className="rl-family">
        <div className="rl-family__copy">
          <h2>What the family sees</h2>
          <p>
            The {reminderTo.name} wedding is {when(reminderTo.date)} and {$(balance(reminderTo))} is the balance.
            The reminder goes out from the hall’s own number, in the hall’s own words, and the reply comes back to the office.
          </p>
        </div>
        <div className="rl-phone rl-phone--small">
          <div className="rl-phone__bar">
            <span className="rl-phone__av">R</span>
            <span><b>Riverlight Hall</b><small>Business account</small></span>
          </div>
          <div className="rl-phone__msgs">
            <Bubble m={{ from: 'bot', time: 'Sun 10:15 AM', body: <>Hello {reminderTo.contact}, this is Riverlight Hall. A reminder that the balance of <b>{$(balance(reminderTo))}</b> for the wedding on {DOW[dow(reminderTo.date)]}, {md(reminderTo.date)} is due. You can pay by check, Zelle or card. Mazel tov!</> }} />
            <Bubble m={{ from: 'me', time: 'Sun 11:02 AM', body: 'Thank you. My husband will drop off a check Wednesday.' }} />
            <Bubble m={{ from: 'bot', time: 'Sun 11:02 AM', body: 'Thank you. I’ll let the office know.' }} />
          </div>
        </div>
      </section>

      <Sources />

      <section className="rl-cta">
        <div>
          <h2>This hall is made up. Yours would run on your own numbers.</h2>
          <p>I bring the software you already use into one portal, and put the answers on WhatsApp. You keep your booking sheet, your QuickBooks and your suppliers.</p>
        </div>
        <div className="rl-cta__act">
          <a className="rl-btn rl-btn--wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message Jonathan on WhatsApp</a>
          <span>{CONTACT_PHONE}</span>
        </div>
      </section>
    </>
  )
}

/* ---------- Event sheet ---------- */

function EventSheet({ id, onClose }) {
  const e = byId(id)
  const ref = useRef(null)
  useEffect(() => {
    const onKey = (ev) => { if (ev.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, id])
  if (!e) return null
  const done = isDone(e)
  const bills = BILLS.filter((b) => b.events.includes(e.id))
  const late = daysLate(e)
  const hasCosts = costTotal(e) > 0
  return (
    <div className="rl-sheet" role="dialog" aria-modal="true" aria-label={title(e)}>
      <button type="button" className="rl-sheet__scrim" aria-label="Close" onClick={onClose} />
      <div className="rl-sheet__body" ref={ref} tabIndex={-1}>
        <button type="button" className="rl-sheet__x" onClick={onClose}>Close</button>
        <p className="rl-sheet__when">{e.date === AS_OF ? 'Tonight' : `${DOW[dow(e.date)]}, ${md(e.date)}`}{e.time ? `, ${e.time}` : ''}</p>
        <h2>{title(e)}</h2>
        <p className="rl-sheet__meta">{ROOMS[e.room]}. {e.guests} guests booked{e.served ? `, ${e.served} served` : ''}. {e.menu}.</p>

        <div className="rl-sheet__nums">
          <div><span>Price</span><b>{$(total(e))}</b></div>
          <div><span>Paid</span><b>{$(paid(e))}</b></div>
          <div><span>Balance</span><b className={late ? 'rl-late' : balance(e) > 0 ? 'rl-due' : 'rl-ok'}>{balance(e) > 0 ? $(balance(e)) : 'Paid'}</b></div>
        </div>
        {late ? <p className="rl-sheet__flag">The balance was due {md(e.due)}, {plural(late, 'day')} ago.</p> : null}
        {unbilled(e) > 0 ? <p className="rl-sheet__flag">{extraPlates(e)} more plates were served than booked. At ${e.pp} a plate that is {$(unbilled(e))} that was never billed.</p> : null}

        <h3>Price</h3>
        <ul className="rl-rows">
          <li><span>{e.guests} guests at ${e.pp}</span><b>{$(e.guests * e.pp)}</b></li>
          {(e.extras || []).map(([l, a]) => <li key={l}><span>{l}</span><b>{$(a)}</b></li>)}
          {extrasTotal(e) ? <li className="rl-rows__total"><span>Total</span><b>{$(total(e))}</b></li> : null}
        </ul>

        <h3>Payments</h3>
        <ul className="rl-rows">
          {e.pay.map(([d, a, how], i) => <li key={d}><span>{md(d)}, {how.toLowerCase()}{i === 0 ? ', deposit' : ''}</span><b>{$(a)}</b></li>)}
          {(e.reminders || []).map(([d, t]) => <li key={d} className="rl-rows__note"><span>{md(d)}, {t.charAt(0).toLowerCase() + t.slice(1)}</span></li>)}
          {balance(e) > 0 ? <li className="rl-rows__total"><span>Balance, due {md(e.due)}</span><b className={late ? 'rl-late' : ''}>{$(balance(e))}</b></li> : null}
        </ul>

        {hasCosts ? (
          <>
            <h3>{done ? 'What it cost' : 'Costs so far'}</h3>
            <ul className="rl-rows">
              {e.costs.map((c, i) => (c > 0 ? <li key={i}><span>{COST_LABELS[i]}</span><b>{$(c)}</b></li> : null))}
              {done ? <li className="rl-rows__total"><span>Kept after food, staff and rentals</span><b className={keptPct(e) < 20 ? 'rl-late' : 'rl-ok'}>{$(kept(e))}, {keptPct(e).toFixed(0)}%</b></li> : null}
            </ul>
            {!done ? <p className="rl-sheet__small">Staff and the rest land here when those bills come in.</p> : null}
            {e.why ? <ul className="rl-sheet__why">{e.why.map((w) => <li key={w}>{w}</li>)}</ul> : null}
          </>
        ) : null}

        {bills.length ? (
          <>
            <h3>Supplier bills filed under this event</h3>
            <ul className="rl-rows">
              {bills.map((b) => <li key={b.id}><span>{b.vendor}, invoice {b.inv}<small>{b.via}{b.events.length > 1 ? `, shared with ${plural(b.events.length - 1, 'other event')}` : ''}</small></span><b>{$c(b.amount)}</b></li>)}
            </ul>
          </>
        ) : null}

        <p className="rl-sheet__src">Booking details from the booking sheet. Payments and bills from QuickBooks.</p>
      </div>
    </div>
  )
}

/* ---------- shell ---------- */

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
html body{background:${C.paper};color:${C.ink};font-family:${ui};font-variant-numeric:tabular-nums}
.rl-shell{display:flex;min-height:100vh;background:${C.paper};font-size:14px;line-height:1.45}
.rl-shell button{font:inherit;color:inherit;cursor:pointer}
.rl-shell button:focus-visible,.rl-shell a:focus-visible{outline:2px solid ${C.wine};outline-offset:2px}
.rl-side{width:224px;flex-shrink:0;background:${C.side};color:#fff;display:flex;flex-direction:column;padding:26px 14px 18px;position:sticky;top:0;height:100vh}
.rl-brand{padding:0 10px 22px;border-bottom:1px solid ${C.sideLine};margin-bottom:14px}
.rl-brand b{display:block;font-family:${serif};font-size:25px;font-weight:400;letter-spacing:.01em;line-height:1.1}
.rl-brand span{display:block;font-size:var(--fs-s,12px);color:#94A2B8;margin-top:6px}
.rl-nav{display:flex;flex-direction:column;gap:2px;flex:1}
.rl-nav button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:4px;background:transparent;color:#94A2B8!important;font-size:14px;font-weight:500}
.rl-nav button:hover{background:rgba(255,255,255,.06);color:#fff!important}
.rl-nav button.on{background:rgba(255,255,255,.09);color:#fff!important}
.rl-nav__wa{width:8px;height:8px;border-radius:50%;background:#5FD39A;margin-left:auto}
.rl-side__foot{font-size:var(--fs-s,12px);color:#94A2B8;line-height:1.5;padding:14px 10px 0;border-top:1px solid ${C.sideLine}}
.rl-main{flex:1;min-width:0}
.rl-status{padding:11px 34px;border-bottom:1px solid ${C.hair};font-size:var(--fs-s,12px);color:${C.sub}}
.rl-content{padding:30px 34px 70px;max-width:1180px}
.rl-mobilenav{display:none}

.rl-late{color:${C.wine}}
.rl-ok{color:${C.green}}
.rl-due{color:${C.amber}}
.rl-dim{color:${C.sub}}
.rl-strong{font-weight:600}
.rl-link{background:none;border:0;padding:0;font-weight:600;text-align:left;text-decoration:underline;text-decoration-color:${C.hair};text-underline-offset:3px}
.rl-link:hover{text-decoration-color:${C.ink}}

.rl-head{margin-bottom:22px;max-width:760px}
.rl-head h1{font-family:${serif};font-weight:400;font-size:30px;line-height:1.2;letter-spacing:-.005em}
.rl-head p{margin-top:10px;font-size:15px;color:${C.sub};line-height:1.55}

.rl-tonight{margin-bottom:26px;max-width:860px}
.rl-tonight__date{font-size:var(--fs-m,13px);color:${C.sub};margin-bottom:10px}
.rl-tonight h1{font-family:${serif};font-weight:400;font-size:34px;line-height:1.22;letter-spacing:-.008em}
.rl-tonight__sub{margin-top:12px;font-size:15px;color:${C.sub};line-height:1.55}

.rl-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}
.rl-stat{display:flex;flex-direction:column;gap:4px;background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:16px 18px;text-align:left}
.rl-stat--btn:hover{border-color:${C.muted}}
.rl-stat__label{font-size:var(--fs-m,13px);color:${C.sub}}
.rl-stat__value{font-size:26px;font-weight:600;letter-spacing:-.01em;line-height:1.15}
.rl-stat__note{font-size:var(--fs-s,12px);color:${C.sub}}

.rl-panel{background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:18px 20px;margin-bottom:22px}
.rl-panel--flush{padding:0;overflow:hidden}
.rl-panel__title{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.rl-panel--flush .rl-panel__title{padding:16px 20px;margin:0;border-bottom:1px solid ${C.hair}}
.rl-panel h2,.rl-sources h2,.rl-morning h2,.rl-callout h2,.rl-family h2,.rl-cta h2,.rl-wa__ask h2{font-size:16px;font-weight:600}
.rl-more{background:none;border:0;font-size:var(--fs-m,13px);color:${C.sub}!important;text-decoration:underline;text-underline-offset:3px}
.rl-foot{padding:12px 20px 14px;font-size:var(--fs-s,12px);color:${C.sub};border-top:1px solid ${C.line}}

.rl-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
.rl-day{border-left:1px solid ${C.line};padding:12px 10px 14px;min-height:190px}
.rl-day:first-child{border-left:0}
.rl-day--past{background:#0E2138}
.rl-day--today{background:#0B1B2F}
.rl-day__name{display:flex;justify-content:space-between;align-items:baseline;font-size:var(--fs-s,12px);color:${C.sub};margin-bottom:10px}
.rl-day__name b{font-size:var(--fs-m,13px);color:${C.ink};font-weight:600}
.rl-day__events{display:flex;flex-direction:column;gap:8px}
.rl-day__none{font-size:var(--fs-s,12px);color:${C.muted}}
.rl-ev{display:flex;flex-direction:column;gap:3px;width:100%;text-align:left;background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:9px 10px}
.rl-ev:hover{border-color:${C.muted}}
.rl-ev__title{font-weight:600;font-size:var(--fs-m,13px);line-height:1.3}
.rl-ev__meta{font-size:var(--fs-s,12px);color:${C.sub};line-height:1.35}
.rl-ev__money{font-size:var(--fs-s,12px);font-weight:500;line-height:1.35}

.rl-two{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.rl-list{list-style:none}
.rl-list li{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:10px 0;border-top:1px solid ${C.line}}
.rl-list li:first-child{border-top:0}
.rl-list small{display:block;font-size:var(--fs-s,12px);color:${C.sub};margin-top:2px}
.rl-list b{font-weight:600;white-space:nowrap}

.rl-morning{display:grid;grid-template-columns:1fr minmax(0,380px);gap:28px;align-items:center;background:#0B1B2F;border-radius:4px;padding:24px 26px;margin-bottom:22px}
.rl-morning p{margin:8px 0 16px;color:#F3F6FB;max-width:420px}
.rl-btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid ${C.ink};background:${C.card};border-radius:4px;padding:10px 16px;font-weight:600;font-size:14px;text-decoration:none;color:${C.ink};white-space:nowrap}
.rl-btn--wa{background:#F3F6FB;border-color:#F3F6FB;color:#07142A!important;font-weight:600}
.rl-btn--wa:hover{background:#5FD39A}

.rl-sources{border-top:1px solid ${C.hair};padding-top:22px;margin-top:6px}
.rl-sources p{color:${C.sub};margin-top:4px}
.rl-sources dl{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:16px}
.rl-sources dt{font-weight:600;font-size:14px}
.rl-sources dd{font-size:var(--fs-m,13px);color:${C.sub};margin-top:3px}

.rl-pills{display:flex;gap:6px;flex-wrap:wrap}
.rl-pills button{border:1px solid ${C.hair};background:${C.card};border-radius:999px;padding:6px 12px;font-size:var(--fs-m,13px);color:${C.sub}!important}
.rl-pills button.on{background:${C.ink};border-color:${C.ink};color:#07142A!important}

.rl-tablewrap{overflow-x:auto}
.rl-table{width:100%;border-collapse:collapse;font-size:var(--fs-m,13px)}
.rl-table th{text-align:left;font-weight:500;font-size:var(--fs-s,12px);color:${C.sub};padding:10px 14px;border-bottom:1px solid ${C.hair};white-space:nowrap;background:#0E2138}
.rl-table td{padding:11px 14px;border-bottom:1px solid ${C.line};vertical-align:top}
.rl-table tr:last-child td{border-bottom:0}
.rl-table .r{text-align:right;white-space:nowrap}
.rl-table td small{font-weight:400;color:${C.sub};margin-left:4px}
.rl-table .rl-under{display:block;margin:2px 0 0}
.rl-rowbtn{cursor:pointer}
.rl-rowbtn:hover td{background:#0E2138}
.rl-barcol{width:210px}
.rl-bar{display:flex;height:10px;width:100%;border-radius:2px;overflow:hidden;margin-top:4px;background:${C.line}}
.rl-bar i{display:block;height:100%;border-right:1px solid #1D3350}
.rl-bar i:last-child{border-right:0}
.rl-legend{display:flex;gap:16px;flex-wrap:wrap;padding:12px 20px 0;font-size:var(--fs-s,12px);color:${C.sub}}
.rl-legend span{display:inline-flex;align-items:center;gap:6px}
.rl-legend i{width:10px;height:10px;border-radius:2px;display:inline-block}

.rl-callout{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;border-left:1px solid #1D3350;background:${C.card};border-radius:0 8px 8px 0;padding:18px 22px;margin-bottom:22px}
.rl-callout ul{margin:10px 0 0 18px;color:#F3F6FB;list-style:disc}
.rl-callout li{margin-top:4px}
.rl-groups{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}
.rl-group{display:flex;flex-direction:column;gap:4px;padding:14px 0 0;border-top:2px solid ${C.ink}}
.rl-group__pct{font-size:22px;font-weight:600}

.rl-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
.rl-cal__dow{padding:8px 10px;font-size:var(--fs-s,12px);color:${C.sub};border-bottom:1px solid ${C.hair};background:#0E2138}
.rl-cal__cell{min-height:112px;border-left:1px solid ${C.line};border-bottom:1px solid ${C.line};padding:6px 6px 8px;display:flex;flex-direction:column;gap:5px}
.rl-cal__cell:nth-child(7n+1){border-left:0}
.rl-cal__cell.is-out{background:#0B1B2F}
.rl-cal__cell.is-out .rl-cal__num{color:${C.muted}}
.rl-cal__cell.is-today{background:#0B1B2F}
.rl-cal__num{font-size:var(--fs-s,12px);color:${C.sub};padding:0 3px}
.rl-cal__cell.is-today .rl-cal__num{color:${C.wine};font-weight:700}
.rl-chip{display:block;width:100%;text-align:left;border:1px solid ${C.hair};border-left:3px solid #2B4567;background:${C.card};border-radius:4px;padding:4px 7px;font-size:var(--fs-s,12px);line-height:1.3;overflow:hidden}
.rl-chip:hover{border-color:${C.muted};border-left-color:#2B4567}
.rl-chip b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rl-chip span{color:${C.sub};white-space:nowrap}
.rl-chip.is-flag,.rl-chip.is-flag:hover{border-left-color:${C.wine}}
.rl-cal__cell.is-past .rl-chip:not(.is-flag){opacity:.75}
.rl-agenda{display:none}

.rl-wa{display:grid;grid-template-columns:minmax(0,400px) 1fr;gap:34px;align-items:start;margin-bottom:30px}
.rl-phone{background:#0B1B2F;border-radius:22px;overflow:hidden;border:7px solid #2B4567;box-shadow:none}
.rl-phone__bar{display:flex;align-items:center;gap:10px;background:#16304F;color:#fff;padding:12px 14px}
.rl-phone__bar b{display:block;font-size:14px;font-weight:600}
.rl-phone__bar small{display:block;font-size:var(--fs-s,12px);opacity:.8}
.rl-phone__av{width:34px;height:34px;border-radius:50%;background:${C.side};display:flex;align-items:center;justify-content:center;font-family:${serif};font-size:17px}
.rl-phone__msgs{display:flex;flex-direction:column;gap:7px;padding:14px 12px;height:470px;overflow-y:auto;scroll-behavior:smooth}
.rl-phone--small .rl-phone__msgs{height:auto}
.rl-bubble{position:relative;max-width:86%;padding:8px 10px 18px;border-radius:4px;font-size:var(--fs-m2,13.5px);line-height:1.42;color:#F3F6FB;box-shadow:none}
.rl-bubble--bot{align-self:flex-start;background:#0E2138;border-top-left-radius:2px}
.rl-bubble--me{align-self:flex-end;background:rgba(95,211,154,.10);border-top-right-radius:2px}
.rl-bubble--solo{max-width:none;box-shadow:none}
.rl-bubble__t{position:absolute;right:8px;bottom:3px;font-size:var(--fs-s,12px);color:#A6B5CA;display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
.rl-bubble--me{min-width:92px}
.rl-ticks{width:15px;height:10px}
.rl-ln{display:block;margin-top:2px}
.rl-mt{display:flex;flex-direction:column;gap:2px}
.rl-mt b{margin-top:7px}
.rl-mt b:first-child{margin-top:0}
.rl-typing{display:flex;gap:4px;padding:12px 12px}
.rl-typing i{width:6px;height:6px;border-radius:50%;background:#1D3350;animation:rl-dot 1s infinite}
.rl-typing i:nth-child(2){animation-delay:.15s}
.rl-typing i:nth-child(3){animation-delay:.3s}
@keyframes rl-dot{0%,60%,100%{opacity:.35}30%{opacity:1}}
.rl-bubble--photo{padding:5px 5px 18px}
.rl-inv{display:flex;flex-direction:column;gap:5px;width:170px;background:#0E2138;border-radius:4px;padding:12px 12px 10px;font-size:var(--fs-s,12px);color:#F3F6FB;transform:rotate(-1.2deg);box-shadow:none}
.rl-inv b{font-size:var(--fs-s,12px);letter-spacing:0;color:#F3F6FB}
.rl-inv i{display:block;height:4px;background:#0B1B2F;border-radius:2px}
.rl-inv i.short{width:60%}
.rl-inv__total{display:flex;justify-content:space-between;border-top:1px solid #1D3350;padding-top:5px;margin-top:3px;font-weight:700;color:#F3F6FB}
.rl-wa__ask h2{margin-bottom:12px}
.rl-asks{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-height:60px;margin-bottom:28px}
.rl-ask{display:inline-flex;align-items:center;gap:8px;background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:10px 16px;font-size:14px;font-weight:500;text-align:left}
.rl-ask:hover:not(:disabled){border-color:${C.wa}}
.rl-ask:disabled{opacity:.5;cursor:default}
.rl-ask--yes{background:#F3F6FB;border-color:#F3F6FB;color:#07142A!important;font-weight:600}
.rl-ask__cam{width:16px;height:12px;border:2px solid ${C.sub};border-radius:3px;position:relative;flex-shrink:0}
.rl-ask__cam:after{content:'';position:absolute;left:3px;top:1px;width:5px;height:5px;border-radius:50%;border:1.5px solid ${C.sub}}
.rl-points{display:grid;grid-template-columns:1fr 1fr;gap:18px 24px;border-top:1px solid ${C.hair};padding-top:20px}
.rl-points dt{font-weight:600}
.rl-points dd{font-size:var(--fs-m,13px);color:${C.sub};margin-top:3px;line-height:1.5}
.rl-family{display:grid;grid-template-columns:1fr minmax(0,360px);gap:34px;align-items:center;background:#0B1B2F;border-radius:4px;padding:26px 28px;margin-bottom:30px}
.rl-family p{margin-top:8px;color:#F3F6FB;max-width:460px;line-height:1.55}
.rl-cta{display:flex;justify-content:space-between;align-items:center;gap:28px;flex-wrap:wrap;background:${C.side};color:#fff;border-radius:4px;padding:28px 30px;margin-top:30px}
.rl-cta h2{font-family:${serif};font-weight:400;font-size:23px;line-height:1.25}
.rl-cta p{margin-top:8px;color:#94A2B8;max-width:560px;line-height:1.55}
.rl-cta__act{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.rl-cta__act span{font-size:14px;color:#94A2B8}

.rl-sheet{position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end}
.rl-sheet__scrim{position:absolute;inset:0;background:rgba(33,22,30,.45);border:0}
.rl-sheet__body{position:relative;width:min(470px,100%);height:100%;overflow-y:auto;background:${C.card};padding:26px 28px 40px;box-shadow:-18px 0 40px -24px rgba(0,0,0,.5);animation:rl-in .18s ease-out;outline:none;font-family:${ui};font-size:14px;line-height:1.45;color:${C.ink}}
@keyframes rl-in{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.rl-sheet__x{position:absolute;top:20px;right:22px;background:none;border:1px solid ${C.hair};border-radius:4px;padding:5px 11px;font:inherit;font-size:var(--fs-m,13px);color:${C.ink};cursor:pointer}
.rl-sheet__when{font-size:var(--fs-m,13px);color:${C.sub};margin-bottom:6px;padding-right:80px}
.rl-sheet h2{font-family:${serif};font-weight:400;font-size:26px;line-height:1.2}
.rl-sheet__meta{color:${C.sub};margin-top:8px}
.rl-sheet__nums{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0 12px;border:1px solid ${C.hair};border-radius:4px}
.rl-sheet__nums div{padding:12px 14px;border-left:1px solid ${C.hair}}
.rl-sheet__nums div:first-child{border-left:0}
.rl-sheet__nums span{display:block;font-size:var(--fs-s,12px);color:${C.sub}}
.rl-sheet__nums b{font-size:19px;font-weight:600}
.rl-sheet__flag{border-left:1px solid #1D3350;background:#0B1B2F;padding:10px 12px;margin-top:8px;color:${C.wine};font-weight:500}
.rl-sheet h3{font-size:var(--fs-m,13px);font-weight:600;color:${C.sub};margin:22px 0 4px}
.rl-rows{list-style:none}
.rl-rows li{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-bottom:1px solid ${C.line}}
.rl-rows b{font-weight:500;white-space:nowrap}
.rl-rows small{display:block;font-size:var(--fs-s,12px);color:${C.sub}}
.rl-rows__total{font-weight:600}
.rl-rows__total b{font-weight:600}
.rl-rows__note{color:${C.sub};font-size:var(--fs-m,13px)}
.rl-sheet__small,.rl-sheet__src{font-size:var(--fs-s,12px);color:${C.sub};margin-top:8px}
.rl-sheet__src{margin-top:26px}
.rl-sheet__why{margin:10px 0 0 18px;color:#F3F6FB;list-style:disc}
.rl-sheet__why li{margin-top:4px}

@media(max-width:1100px){
  .rl-week{grid-template-columns:1fr}
  .rl-day{border-left:0;border-top:1px solid ${C.line};min-height:0;display:grid;grid-template-columns:92px 1fr;gap:10px}
  .rl-day:first-child{border-top:0}
  .rl-day--today{}
  .rl-day__name{flex-direction:column;justify-content:flex-start;gap:2px;margin:0}
  .rl-barcol{display:none}
  .rl-stats,.rl-groups{grid-template-columns:repeat(2,1fr)}
  .rl-sources dl{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:820px){
  .rl-side{display:none}
  .rl-mobilenav{display:flex;gap:6px;overflow-x:auto;position:sticky;top:0;z-index:20;background:${C.side};padding:10px 12px;scrollbar-width:none}
  .rl-mobilenav::-webkit-scrollbar{display:none}
  .rl-mobilenav button{flex-shrink:0;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#D3DCE9!important;padding:8px 14px;font-size:var(--fs-m,13px);font-weight:500;white-space:nowrap}
  .rl-mobilenav button.on{background:rgba(255,255,255,.09);color:#fff!important}
  .rl-shell{display:block}
  .rl-status{padding:10px 16px}
  .rl-content{padding:20px 16px 60px}
  .rl-tonight h1{font-size:25px}
  .rl-head h1{font-size:24px}
  .rl-two,.rl-morning,.rl-wa,.rl-family{grid-template-columns:1fr;gap:20px}
  .rl-two{gap:0}
  .rl-morning,.rl-family{padding:20px 18px}
  .rl-stat{padding:13px 14px}
  .rl-stat__value{font-size:21px}
  .rl-callout{flex-direction:column}
  .rl-cal-wrap{display:none}
  .rl-agenda{display:block}
  .rl-agenda h3{font-size:var(--fs-m,13px);font-weight:600;color:${C.sub};margin:18px 0 8px}
  .rl-agenda h3.is-today{color:${C.wine}}
  .rl-ev--row{margin-bottom:8px;padding:11px 12px}
  .rl-ev--row.is-flag{border-left:1px solid #1D3350}
  .rl-points{grid-template-columns:1fr;order:4}
  .rl-wa__ask{display:contents}
  .rl-wa__ask h2{order:1;margin-bottom:-8px}
  .rl-asks{order:2;flex-direction:row;flex-wrap:wrap;margin-bottom:0;min-height:0}
  .rl-wa__col:first-child{order:3}
  .rl-ask{padding:8px 13px;font-size:var(--fs-m,13px)}
  .rl-phone__msgs{height:420px}
  .rl-cta{padding:22px 20px}
  .rl-sheet__body{padding:22px 18px 40px}
  /* tables become cards */
  .rl-table thead{display:none}
  .rl-table,.rl-table tbody,.rl-table tr,.rl-table td{display:block;width:100%}
  .rl-table tr{padding:12px 16px;border-bottom:1px solid ${C.line}}
  .rl-table td{border:0;padding:2px 0;display:flex;justify-content:space-between;gap:16px;text-align:right}
  .rl-table td:first-child{text-align:left;font-size:14px;padding-bottom:6px;display:block}
  .rl-table td:not(:first-child):before{content:attr(data-l);color:${C.sub};text-align:left;flex-shrink:0}
  .rl-table td:empty{display:none}
  .rl-table td.rl-barcol{display:none}
}
@media(prefers-reduced-motion:reduce){.rl-sheet__body,.rl-typing i{animation:none}.rl-phone__msgs{scroll-behavior:auto}}

/* new look: the numbers are plain pairs, not a row of boxes */
.rl-stat{background:none!important;border:0!important;padding:4px 0!important;text-align:left}
.rl-stats{gap:14px 44px!important;padding:6px 0 18px;border-bottom:1px solid rgba(170,200,255,.10)}
`

export default function RiverlightHallPortal() {
  const router = useRouter()
  const embed = router.asPath.includes('embed=1') || isDemoEmbedQuery(router.query)
  const [tab, setTab] = useState('week')
  const [openId, setOpenId] = useState(null)

  const go = (id) => {
    setTab(id)
    setOpenId(null)
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }
  const navLabel = NAV.find((n) => n.id === tab)?.label

  return (
    <>
      <Head>
        <title>{`Riverlight Hall & Catering: ${navLabel}`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Sample portal for a simcha hall and caterer: every event, who owes, profit per event and supplier bills on one screen, with answers on WhatsApp." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <SampleJkLogoLink />

      <div className={`rl-shell${embed ? ' rl-embed' : ''}`}>
        <div className="rl-mobilenav" aria-label="Sections">
          {NAV.map((n) => <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}</button>)}
        </div>
        <aside className="rl-side jk-rail">
          <div className="rl-brand jk-rail-brand">
            <b>Riverlight</b>
            <span>Hall &amp; Catering</span>
          </div>
          <nav className="rl-nav">
            {NAV.map((n) => (
              <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} aria-current={tab === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
                {n.label}
                {n.id === 'whatsapp' ? <span className="rl-nav__wa" aria-hidden="true" /> : null}
              </button>
            ))}
          </nav>
          <p className="rl-side__foot jk-rail-foot">Read from the booking sheet and QuickBooks this morning at 6:40.</p>
        </aside>
        <main className="rl-main">
          <div className="rl-status">Sample portal. The hall, the families and every number are made up.</div>
          <div className="rl-content">
            {tab === 'week' && <WeekTab open={setOpenId} go={go} />}
            {tab === 'calendar' && <CalendarTab open={setOpenId} />}
            {tab === 'owed' && <OwedTab open={setOpenId} />}
            {tab === 'profit' && <ProfitTab open={setOpenId} />}
            {tab === 'bills' && <BillsTab open={setOpenId} />}
            {tab === 'whatsapp' && <WhatsAppTab />}
          </div>
        </main>
      </div>
      {openId ? <EventSheet id={openId} onClose={() => setOpenId(null)} /> : null}
    </>
  )
}
