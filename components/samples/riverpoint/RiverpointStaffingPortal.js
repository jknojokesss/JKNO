// Sample CRM for a staffing agency at /riverpoint-staffing.
//
// Invented agency, candidates, client companies and numbers (see
// riverpointData.js). The screens are a working office CRM: candidates, open
// jobs, who fits which job, interviews, the office phone line inside the
// portal, and the placement fees clients still owe.
//
// Brick (#F0A08C) is the one loud color. It means "this needs a person today":
// a call that is due, a match nobody texted, a fee that is late. It also marks
// the active screen. Don't spend it on decoration.

import { useEffect, useMemo, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import SampleJkLogoLink from '../SampleJkLogoLink'
import { Stages } from '../TradePictures'
import { isDemoEmbedQuery } from '../../../lib/demoEmbed'
import { CONTACT_PHONE } from '../../../lib/marketing'
import {
  AS_OF, NOW, REPS, STATUSES, SHIFTS, SHIFT_WORD, JOBS, PEOPLE, VISITS, DEALS, THREADS, YESTERDAY,
  person, job, sum, isLooking, holdFor, isNewJob, daysOpen, fits, peopleFor, jobsFor, PAIRS, nearFor, payGap,
  visitFor, sentOn, CALLS, daysLateCall, isOpenDeal, dealLate,
} from './riverpointData'

const WHATSAPP_URL = 'https://wa.me/19175898455'
const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap'

const C = {
  side: '#050F1C', sideLine: 'rgba(170,200,255,.10)', brick: '#F3F6FB', paper: '#081627', card: '#0E2138',
  ink: '#F3F6FB', sub: '#A6B5CA', muted: '#94A2B8', hair: '#1D3350', line: 'rgba(170,200,255,.10)',
  green: '#5FD39A', amber: '#E5B96A', wa: '#5FD39A', wash: 'rgba(240,160,140,.08)',
}
const ui = "'Inter', system-ui, sans-serif"
const head = ui

const NAV = [
  { id: 'today', label: 'Today' },
  { id: 'people', label: 'Candidates' },
  { id: 'jobs', label: 'Open jobs' },
  { id: 'matches', label: 'Matches' },
  { id: 'texts', label: 'Texts' },
  { id: 'checks', label: 'Fees' },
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
const place = (u) => `${u.role} at ${u.co}`
const hr = (n) => `$${n} an hour`
const lower = (x) => x.charAt(0).toLowerCase() + x.slice(1)
const role = (x) => (x.role.startsWith('CDL') ? x.role : lower(x.role))
const aRole = (x) => `a ${role(x)}`
const jobLine = (u) => `${u.town}, ${u.shift.toLowerCase()} shift, ${hr(u.pay)}`
const needs = (t) => `${t.role}, ${t.shifts.map((x) => SHIFT_WORD[x]).join(' or ')}, ${t.areas.join(' or ')}`

/* ---------- the numbers every screen shares ---------- */

const LOOKING = PEOPLE.filter(isLooking)
const TODAY_VISITS = VISITS.filter((v) => v.date === AS_OF)
const LATER_VISITS = VISITS.filter((v) => v.date > AS_OF)
const NEW_JOBS = JOBS.filter(isNewJob)
const NEW_JOB_PEOPLE = PEOPLE.filter((t) => NEW_JOBS.some((u) => fits(t, u)))
const NEW_LEADS = PEOPLE.filter((t) => t.status === 'New')
const OPEN_DEALS = DEALS.filter(isOpenDeal)
const LATE_DEALS = OPEN_DEALS.filter((d) => dealLate(d) > 0).sort((a, b) => a.due.localeCompare(b.due))
const OPEN_TOTAL = sum(OPEN_DEALS, (d) => d.fee)
const LATE_TOTAL = sum(LATE_DEALS, (d) => d.fee)
const PAID_DEALS = DEALS.filter((d) => d.paid)

// Why each call is on today's list, in the office's own words.
const CALL_WHY = {
  t2: 'Two jobs fit and nobody has sent them. Needs a bus line.',
  t3: 'New from the website last night. Nobody has called yet.',
  t6: 'Asked for a call about the schedule on Friday evening.',
  t7: 'No reply to two texts and a voicemail. Still needs ID.',
  t9: 'New from the Facebook ad this morning.',
  t10: 'Interview is Friday. Forklift certificate still missing.',
}

/** Where a candidate-and-job pair stands. `sentNow` holds texts sent during this visit. */
const pairState = (p, sentNow) => {
  const v = visitFor(p.t, p.u)
  if (v) return { tone: 'ok', text: `${v.kind} ${v.date === AS_OF ? 'today' : DOW[dt(v.date).getUTCDay()]} ${v.time}` }
  if (sentNow[p.key]) return { tone: 'ok', text: `Texted today ${sentNow[p.key]}` }
  const s = sentOn(p.t, p.u)
  if (s) return { tone: 'due', text: `Texted ${md(s)}, no interview yet` }
  return { tone: 'hot', text: 'Not sent yet', open: true }
}
const matchText = (t, u) =>
  `Hi ${first(t.name)}, this is Riverpoint Staffing. ${u.co} in ${u.town} needs ${aRole(u)}, ${u.shift.toLowerCase()} shift, ${hr(u.pay)}. Want to interview this week?`

/* ---------- small pieces ---------- */

function PageHead({ title, lede }) {
  return (
    <header className="rp-head">
      <h1>{title}</h1>
      {lede ? <p>{lede}</p> : null}
    </header>
  )
}

function Stat({ label, value, note, tone, onClick }) {
  return (
    <button type="button" className="rp-stat" onClick={onClick}>
      <span className="rp-stat__label">{label}</span>
      <span className={`rp-stat__value${tone ? ` rp-${tone}` : ''}`}>{value}</span>
      <span className="rp-stat__note">{note}</span>
    </button>
  )
}

function Who({ t, open }) {
  return <button type="button" className="rp-link" onClick={() => open({ type: 't', id: t.id })}>{t.name}</button>
}
function Where({ u, open, short }) {
  return <button type="button" className="rp-link" onClick={() => open({ type: 'u', id: u.id })}>{short ? u.co : place(u)}</button>
}
function Tag({ children, tone }) {
  return <span className={`rp-tag${tone ? ` rp-tag--${tone}` : ''}`}>{children}</span>
}

function Sources() {
  return (
    <section className="rp-sources">
      <h2>Nobody retypes any of this</h2>
      <p>The portal is fed by what the office already uses.</p>
      <dl>
        <div><dt>Website form and Facebook ads</dt><dd>A new candidate lands on the board the minute the form is sent.</dd></div>
        <div><dt>The office phone line</dt><dd>Texts are sent and answered here. Calls show up with who called and how long.</dd></div>
        <div><dt>Job orders from clients</dt><dd>A client emails or texts an opening. It is added and matched on its own.</dd></div>
        <div><dt>Calendar and QuickBooks</dt><dd>Interviews sit on the team calendar. A fee is marked paid when the deposit lands.</dd></div>
      </dl>
    </section>
  )
}

/* ---------- Today ---------- */

function TodayTab({ open, go, sentNow }) {
  const unsent = PAIRS.filter((p) => pairState(p, sentNow).open)
  return (
    <>
      <header className="rp-lead">
        <p className="rp-lead__date">Tuesday, December {dt(AS_OF).getUTCDate()}, {NOW}</p>
        <h1>
          {plural(TODAY_VISITS.length, 'interview')} today, {plural(CALLS.length, 'person')} to call back, and{' '}
          {plural(NEW_JOBS.length, 'new job')} that fit {NEW_JOB_PEOPLE.length} of your candidates.
        </h1>
        <p className="rp-lead__sub">
          {NEW_LEADS.length} new candidates came in overnight, from the website and the Facebook ad. {plural(LATE_DEALS.length, 'placement fee')} worth {$(LATE_TOTAL)} {LATE_DEALS.length === 1 ? 'is' : 'are'} ready to collect.
        </p>
      </header>

      <div style={{ margin: '4px 0 26px' }}>
        <Stages
          title="From first call to placed"
          note="One name per candidate, from the website form, the phone line and the calendar"
          stages={STATUSES.map((st) => {
            const here = PEOPLE.filter((t) => t.status === st)
            return {
              name: st,
              sub: plural(here.length, 'person'),
              on: st === 'Interviewing',
              items: here.slice(0, 3).map((t) => ({ a: t.name, b: t.role })),
            }
          })}
        />
      </div>

      <div className="rp-stats">
        <Stat label="Candidates looking" value={LOOKING.length} note={`${NEW_LEADS.length} new since yesterday`} onClick={() => go('people')} />
        <Stat label="Open jobs" value={JOBS.length} note={`${NEW_JOBS.length} new since yesterday`} onClick={() => go('jobs')} />
        <Stat label="Matches to send" value={unsent.length} note={unsent.length ? 'A candidate fits an open job' : 'Every match has been texted'} onClick={() => go('matches')} />
        <Stat label="Placement fees open" value={$(OPEN_TOTAL)} note={`${$(LATE_TOTAL)} ready to collect`} onClick={() => go('checks')} />
      </div>

      <div className="rp-two">
        <section className="rp-panel">
          <div className="rp-panel__title"><h2>Call back today</h2><span className="rp-dim">Oldest first</span></div>
          <ul className="rp-list">
            {CALLS.map((t) => (
              <li key={t.id}>
                <span>
                  <Who t={t} open={open} /> <span className="rp-dim">{needs(t)}</span>
                  <small>{CALL_WHY[t.id]}</small>
                </span>
                <b className={daysLateCall(t) ? 'rp-hot' : ''}>{daysLateCall(t) ? `${plural(daysLateCall(t), 'day')} waiting` : t.status === 'New' ? 'New' : 'Today'}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="rp-panel">
          <div className="rp-panel__title"><h2>On the calendar</h2><span className="rp-dim">This week</span></div>
          <ul className="rp-list">
            {[...TODAY_VISITS, ...LATER_VISITS].map((v) => {
              const t = person(v.t)
              const u = job(v.u)
              return (
                <li key={v.id} className={v.date === AS_OF ? '' : 'rp-later'}>
                  <span>
                    <span className="rp-strong">{v.kind}:</span> <Who t={t} open={open} />, <Where u={u} open={open} />
                    <small>{jobLine(u)}. {REPS[v.rep]} set it up.</small>
                  </span>
                  <b>{v.date === AS_OF ? v.time : `${dayName(v.date).slice(0, 3)} ${v.time}`}</b>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <section className="rp-panel">
        <div className="rp-panel__title"><h2>New since yesterday</h2><button type="button" className="rp-more" onClick={() => go('matches')}>See every match</button></div>
        <ul className="rp-list">
          {NEW_JOBS.map((u) => {
            const who = peopleFor(u)
            return (
              <li key={u.id}>
                <span>
                  <Tag>Job</Tag> <Where u={u} open={open} /> <span className="rp-dim">{jobLine(u)}</span>
                  <small>{u.via}. Fits {who.map((t) => t.name).join(', ')}.</small>
                </span>
                <b>{plural(who.length, 'fit')}</b>
              </li>
            )
          })}
          {NEW_LEADS.map((t) => (
            <li key={t.id}>
              <span>
                <Tag>Candidate</Tag> <Who t={t} open={open} /> <span className="rp-dim">{needs(t)}</span>
                <small>{t.from}, {t.since === AS_OF ? 'this morning' : 'last night'}. {jobsFor(t).length ? `Fits ${jobsFor(t).map((u) => u.co).join(' and ')}.` : 'Nothing open fits yet.'}</small>
              </span>
              <b>{plural(jobsFor(t).length, 'fit')}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="rp-panel rp-panel--flush">
        <div className="rp-panel__title"><h2>Yesterday, by person</h2><span className="rp-dim">Counted from the phone line and the calendar</span></div>
        <div className="rp-rows">
          {YESTERDAY.map((y) => (
            <div key={y.rep} className="rp-row rp-row--team">
              <span className="rp-strong">{REPS[y.rep]}</span>
              <span data-l="Calls">{y.calls} calls, {y.mins} min</span>
              <span data-l="Texts">{y.texts} texts</span>
              <span data-l="Interviews">{plural(y.visits, 'interview')}</span>
              <span className="rp-dim rp-row__wide">{y.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rp-wa-strip">
        <div>
          <h2>Out at a client? Ask on WhatsApp.</h2>
          <p>Who to call, what just opened, who fits it and which fees are late, answered from this same board.</p>
        </div>
        <button type="button" className="rp-btn rp-btn--wa" onClick={() => go('whatsapp')}>See it answer</button>
      </section>

      <Sources />
    </>
  )
}

/* ---------- Candidates ---------- */

function nextThing(t) {
  const v = VISITS.find((x) => x.t === t.id)
  if (v) return { text: `${v.kind} ${v.date === AS_OF ? 'today' : dayName(v.date).slice(0, 3)} ${v.time}`, tone: v.date === AS_OF ? 'ok' : '' }
  if (t.follow && t.follow <= AS_OF) return { text: daysLateCall(t) ? `Call was due ${md(t.follow)}` : 'Call today', tone: 'hot' }
  return null
}

function PeopleTab({ open }) {
  const [v, setV] = useState('All')
  const list = PEOPLE.filter((t) => v === 'All' || t.shifts.includes(v))
  const shifts = ['All', ...SHIFTS]
  return (
    <>
      <PageHead title="Every candidate, by where they stand" lede="A candidate moves across the board when something happens: a text goes out, an interview is booked, an offer is made. Tap a name for the whole history." />
      <div className="rp-pills">
        {shifts.map((x) => <button key={x} type="button" className={v === x ? 'on' : ''} onClick={() => setV(x)}>{x === 'All' ? 'All shifts' : SHIFT_WORD[x].charAt(0).toUpperCase() + SHIFT_WORD[x].slice(1)}</button>)}
      </div>
      <div className="rp-board">
        {STATUSES.map((s) => {
          const col = list.filter((t) => t.status === s)
          return (
            <section key={s} className="rp-col">
              <h2>{s} <span>{col.length}</span></h2>
              {col.map((t) => {
                const n = nextThing(t)
                return (
                  <button key={t.id} type="button" className="rp-card" onClick={() => open({ type: 't', id: t.id })}>
                    <b>{t.name}</b>
                    <span>{needs(t)}</span>
                    {t.status === 'Placed' ? <span className="rp-ok">{t.tl[t.tl.length - 1][4]}</span> : null}
                    {t.applied ? <span>Offer from {job(t.applied).co}</span> : null}
                    {n ? <span className={n.tone ? `rp-${n.tone} rp-strong` : 'rp-strong'}>{n.text}</span> : null}
                    {t.tags.length ? <span className="rp-card__tags">{t.tags.map((g) => <Tag key={g} tone={g === 'Needs ID' ? 'hot' : 'ok'}>{g}</Tag>)}</span> : null}
                  </button>
                )
              })}
              {col.length === 0 ? <p className="rp-none">Nobody here</p> : null}
            </section>
          )
        })}
      </div>
    </>
  )
}

/* ---------- Open jobs ---------- */

function JobsTab({ open }) {
  const rows = [...JOBS].sort((a, b) => b.listed.localeCompare(a.listed))
  return (
    <>
      <PageHead title="What clients need filled right now" lede="Each job shows the shift, the pay, how long it has been open, and how many of your candidates fit it today." />
      <section className="rp-panel rp-panel--flush">
        <div className="rp-rows">
          <div className="rp-row rp-row--job rp-row--head"><span>Job</span><span>Shift</span><span>Pay</span><span>Where</span><span>Came in</span><span>Open</span><span>Fits</span></div>
          {rows.map((u) => {
            const hold = holdFor(u)
            const n = peopleFor(u).length
            const gap = payGap(u)
            return (
              <button key={u.id} type="button" className="rp-row rp-row--job rp-row--btn" onClick={() => open({ type: 'u', id: u.id })}>
                <span><b>{u.role}</b>{isNewJob(u) ? <Tag tone="ok">New</Tag> : null}<small>{u.co}</small></span>
                <span data-l="Shift">{u.shift}</span>
                <span data-l="Pay">${u.pay}/hr{gap ? <small className="rp-hot">${gap} under what they ask</small> : null}</span>
                <span data-l="Where">{u.town}, {u.area}</span>
                <span data-l="Came in">{u.via.replace('Client ', '').replace(/^./, (c) => c.toUpperCase())}</span>
                <span data-l="Open" className={daysOpen(u) > 14 ? 'rp-due' : ''}>{daysOpen(u) === 0 ? 'Today' : plural(daysOpen(u), 'day')}</span>
                <span data-l="Fits" className="rp-strong">{hold ? <span className="rp-ok">Offer accepted</span> : n ? plural(n, 'candidate') : <span className="rp-hot">Nobody</span>}</span>
              </button>
            )
          })}
        </div>
        <p className="rp-foot">A candidate fits when the role, the shift and the area line up, and the job pays at least what they asked for.</p>
      </section>
    </>
  )
}

/* ---------- Matches ---------- */

function MatchesTab({ open, sentNow, send }) {
  const groups = JOBS.map((u) => ({ u, pairs: PAIRS.filter((p) => p.u.id === u.id) })).filter((g) => g.pairs.length)
  const unsent = PAIRS.filter((p) => pairState(p, sentNow).open)
  return (
    <>
      <PageHead
        title={unsent.length ? `${plural(unsent.length, 'match')} nobody has texted yet` : 'Every match has been texted'}
        lede="The board pairs each open job with the candidates who fit it. Send the job from here and the text goes out from the office number, lands in Texts, and is logged on the candidate."
      />
      {groups.map(({ u, pairs }) => (
        <section key={u.id} className="rp-panel rp-panel--flush">
          <div className="rp-panel__title">
            <h2><Where u={u} open={open} /> <span className="rp-dim rp-normal">{jobLine(u)}</span></h2>
            <span className="rp-dim">Open {plural(daysOpen(u), 'day')}</span>
          </div>
          <div className="rp-rows">
            {pairs.map((p) => {
              const st = pairState(p, sentNow)
              return (
                <div key={p.key} className="rp-row rp-row--match">
                  <span><Who t={p.t} open={open} /><small>{needs(p.t)}. Wants at least {hr(p.t.min)}.</small></span>
                  <span className={`rp-${st.tone} rp-strong`}>{st.text}</span>
                  <span className="rp-row__act">
                    {st.open ? <button type="button" className="rp-btn rp-btn--go" onClick={() => send(p)}>Text it to {first(p.t.name)}</button> : null}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      ))}
      {JOBS.filter((u) => payGap(u)).map((u) => (
        <p key={u.id} className="rp-note"><b>{place(u)}</b> has no matches. It pays {hr(u.pay)} and the closest candidate wants {hr(u.pay + payGap(u))}. At that rate it would fit {nearFor(u).filter((t) => t.min <= u.pay + payGap(u)).length} of your candidates.</p>
      ))}
    </>
  )
}

/* ---------- Texts ---------- */

function threadName(th) {
  const t = person(th.id)
  return t ? { name: t.name, sub: `Candidate, ${needs(t)}` } : { name: th.name, sub: th.sub }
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
      <PageHead title="The office line, inside the portal" lede="Texts go out and come back on the office number, so the whole team sees the same conversation. Calls land on the candidate or the client with who called and how long." />
      <div className="rp-inbox">
        <div className="rp-threads">
          {threads.map((x) => {
            const n = threadName(x)
            const last = x.msgs[x.msgs.length - 1]
            return (
              <button key={x.id} type="button" className={`rp-thread${x.id === th.id ? ' on' : ''}`} onClick={() => setPick(x.id)}>
                <span className="rp-thread__top"><b>{n.name}</b><small>{last[1].replace('Today ', '')}</small></span>
                <span className="rp-thread__last">{last[0] === 'them' ? '' : `${REPS[last[0]]}: `}{last[2]}</span>
                {x.unread && !used[x.id] && x.id !== th.id ? <i aria-label="Unread" /> : null}
              </button>
            )
          })}
        </div>
        <div className="rp-convo">
          <div className="rp-convo__bar"><b>{who.name}</b><span>{who.sub}</span></div>
          <div className="rp-convo__msgs" ref={scroller} aria-live="polite">
            {th.msgs.map((m, i) => (
              <div key={i} className={`rp-msg rp-msg--${m[0] === 'them' ? 'in' : 'out'}`}>
                <span>{m[2]}</span>
                <small>{m[0] === 'them' ? '' : `${REPS[m[0]]}, `}{m[1]}</small>
              </div>
            ))}
          </div>
          {th.reply && !used[th.id] ? (
            <button type="button" className="rp-suggest" onClick={() => { say(th.id, th.reply); setUsed((u) => ({ ...u, [th.id]: true })) }}>
              <small>Tap to send</small>{th.reply}
            </button>
          ) : null}
          <form className="rp-compose" onSubmit={submit}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Text ${first(who.name)}`} aria-label={`Text ${who.name}`} />
            <button type="submit" className="rp-btn rp-btn--go" disabled={!draft.trim()}>Send</button>
          </form>
        </div>
      </div>
      <p className="rp-note">This is a sample, so nothing leaves this page. In a real build the text goes out from the office number.</p>
    </>
  )
}

/* ---------- Checks owed ---------- */

function ChecksTab() {
  const open = [...OPEN_DEALS].sort((a, b) => a.due.localeCompare(b.due))
  return (
    <>
      <PageHead title={`${$(OPEN_TOTAL)} in placement fees open, ${$(LATE_TOTAL)} ready to collect`} lede="Every placement becomes a fee. This is the whole list, with its due date." />
      <div className="rp-stats rp-stats--3">
        <Stat label="Open on finished placements" value={$(OPEN_TOTAL)} note={plural(OPEN_DEALS.length, 'fee')} />
        <Stat label="Ready to collect" value={$(LATE_TOTAL)} note={`${plural(LATE_DEALS.length, 'fee')}, oldest ${plural(dealLate(LATE_DEALS[0]), 'day')} past its date`} />
        <Stat label="Came in this quarter" value={$(sum(PAID_DEALS, (d) => d.fee))} tone="ok" note={plural(PAID_DEALS.length, 'fee')} />
      </div>
      <section className="rp-panel rp-panel--flush">
        <div className="rp-rows">
          <div className="rp-row rp-row--deal rp-row--head"><span>Placement</span><span>Placed by</span><span>Due</span><span>Fee</span></div>
          {open.map((d) => (
            <div key={d.id} className="rp-row rp-row--deal">
              <span><b>{d.person}</b><small>{d.job}. Started {md(d.started)}.</small>{d.last ? <small className="rp-quote">{d.last}</small> : null}</span>
              <span data-l="Placed by">{REPS[d.rep]}</span>
              <span data-l="Due" className={dealLate(d) ? 'rp-hot rp-strong' : ''}>{md(d.due)}{dealLate(d) ? <small>{plural(dealLate(d), 'day')} past</small> : null}</span>
              <span data-l="Fee" className="rp-strong">{$(d.fee)}</span>
            </div>
          ))}
          {PAID_DEALS.map((d) => (
            <div key={d.id} className="rp-row rp-row--deal rp-row--paid">
              <span><b>{d.person}</b><small>{d.job}. Started {md(d.started)}.</small></span>
              <span data-l="Placed by">{REPS[d.rep]}</span>
              <span data-l="Paid" className="rp-ok">Paid {md(d.paid)}</span>
              <span data-l="Fee">{$(d.fee)}</span>
            </div>
          ))}
        </div>
        <p className="rp-foot">A fee is marked paid when the deposit shows up in QuickBooks. Nobody ticks a box.</p>
      </section>
    </>
  )
}

/* ---------- WhatsApp ---------- */

const NEW3 = job('u2')
const WA_JOB = { id: 'wa', co: 'Garrow Plastics', role: 'Forklift operator', shift: 'Day', town: 'Edison', area: 'Middlesex', pay: 25 }
const WA_FITS = PEOPLE.filter((t) => fits(t, WA_JOB))

const QUESTIONS = [
  {
    id: 'calls',
    q: 'Who do I need to call today?',
    a: <>{CALLS.length} people:{CALLS.map((t) => <span key={t.id} className="rp-ln"><b>{t.name}</b>, {daysLateCall(t) ? `${plural(daysLateCall(t), 'day')} waiting` : t.status === 'New' ? 'new' : 'due today'}. {t.phone}</span>)}</>,
  },
  {
    id: 'new',
    q: 'Any new jobs since yesterday?',
    a: <>{NEW_JOBS.length} jobs:{NEW_JOBS.map((u) => <span key={u.id} className="rp-ln"><b>{place(u)}</b>. {jobLine(u)}. Fits {plural(peopleFor(u).length, 'candidate')}.</span>)}</>,
  },
  {
    id: 'fits',
    q: `Who fits the ${role(NEW3)} job in ${NEW3.town}?`,
    a: <>{peopleFor(NEW3).map((t) => <span key={t.id} className="rp-ln"><b>{t.name}</b>, {needs(t)}. {t.from}, came in {md(t.since)}.</span>)}<span className="rp-ln">It pays {hr(NEW3.pay)} and {first(peopleFor(NEW3)[0].name)} wants at least {hr(peopleFor(NEW3)[0].min)}. Text it to {first(peopleFor(NEW3)[0].name)}?</span></>,
    follow: { q: 'Yes', a: <>Sent to {peopleFor(NEW3)[0].name} from the office number. I’ll tell you when there is a reply.</> },
  },
  {
    id: 'day',
    q: 'What’s on today?',
    a: <>{plural(TODAY_VISITS.length, 'interview')}:{TODAY_VISITS.map((v) => <span key={v.id} className="rp-ln"><b>{v.time}</b>, {person(v.t).name}, {place(job(v.u))}.</span>)}</>,
  },
  {
    id: 'checks',
    q: 'Which fees can I collect?',
    a: <>{plural(LATE_DEALS.length, 'fee')}, <b>{$(LATE_TOTAL)}</b>:{LATE_DEALS.map((d) => <span key={d.id} className="rp-ln">{d.job.split(' at ')[1]}, {$(d.fee)} for {d.person}, {plural(dealLate(d), 'day')} past its date</span>)}<span className="rp-ln">{$(OPEN_TOTAL)} is open in all.</span></>,
  },
  {
    id: 'add',
    q: `New job: forklift operator, ${WA_JOB.co}, ${WA_JOB.town}, days, $${WA_JOB.pay}`,
    a: <>Added to the board for {WA_JOB.co}. <b>{plural(WA_FITS.length, 'candidate')} fit</b>: {WA_FITS.map((t) => t.name).join(' and ')}. Text it to {WA_FITS.length === 2 ? 'both' : 'them'}?</>,
    follow: { q: 'Yes', a: <>Sent to {WA_FITS.map((t) => first(t.name)).join(' and ')}. Both texts are in the portal under Texts.</> },
  },
]

function Ticks() {
  return (
    <svg viewBox="0 0 16 11" aria-hidden="true" className="rp-ticks">
      <path d="M1 6l3.2 3.3L11 1.5M6.5 8l1.3 1.3L15 1.5" fill="none" stroke="#8DB8FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WhatsAppTab() {
  const [msgs, setMsgs] = useState([{ from: 'bot', body: 'Good morning. Ask me about candidates, jobs, interviews or fees.', time: '9:38 AM' }])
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
      <PageHead title="Or skip the portal and ask on WhatsApp" lede="The same board, from the app that is already open on your phone between client visits. Tap a question and watch it answer from this office’s day." />
      <div className="rp-wa">
        <div className="rp-phone">
          <div className="rp-phone__bar">
            <span className="rp-phone__av">R</span>
            <span><b>Riverpoint office</b><small>Your office’s assistant</small></span>
          </div>
          <div className="rp-phone__msgs" ref={scroller} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`rp-bubble rp-bubble--${m.from}`}>
                <span>{m.body}</span>
                <span className="rp-bubble__t">{m.time}{m.from === 'me' ? <Ticks /> : null}</span>
              </div>
            ))}
            {typing ? <div className="rp-bubble rp-bubble--bot rp-typing" aria-label="Typing"><i /><i /><i /></div> : null}
          </div>
        </div>

        <div className="rp-wa__ask">
          <h2>{follow ? 'It asked you something' : left.length ? 'Try a question' : 'That is the whole list'}</h2>
          <div className="rp-asks">
            {follow ? <button type="button" className="rp-ask rp-ask--yes" disabled={typing} onClick={() => say(follow, true)}>Reply “{follow.q}”</button> : null}
            {!follow && left.map((q) => <button key={q.id} type="button" className="rp-ask" disabled={typing} onClick={() => say(q)}>{q.q}</button>)}
            {!follow && left.length === 0 ? (
              <button type="button" className="rp-ask" onClick={() => { setAsked([]); setMsgs((m) => m.slice(0, 1)); minute.current = 40 }}>Start over</button>
            ) : null}
          </div>
          <dl className="rp-points">
            <div><dt>Ask about anyone</dt><dd>Who to call, where a candidate stands, what is on the calendar.</dd></div>
            <div><dt>Add a job by text</dt><dd>Type the client, the role, the shift and the pay. It goes on the board and gets matched.</dd></div>
            <div><dt>It asks before it sends</dt><dd>Nothing goes to a candidate or a client until you reply yes.</dd></div>
            <div><dt>One set of numbers</dt><dd>The answer in the chat is the same number that is on the screen.</dd></div>
          </dl>
        </div>
      </div>

      <Sources />

      <section className="rp-cta">
        <div>
          <h2>This office is made up. Yours would run on your own people and your own numbers.</h2>
          <p>I build the system around how your office already works, connect the tools you already pay for, and put the answers on WhatsApp.</p>
        </div>
        <div className="rp-cta__act">
          <a className="rp-btn rp-btn--wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message Jonathan on WhatsApp</a>
          <span>{CONTACT_PHONE}</span>
        </div>
      </section>
    </>
  )
}

/* ---------- side sheet: a candidate or a job ---------- */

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
    const t = person(target.id)
    const pairs = PAIRS.filter((p) => p.t.id === t.id)
    const today = (extra[t.id] || []).map((m) => [AS_OF, m[1].replace('Today ', ''), 'text-out', m[0], m[2]])
    const tl = [...t.tl, ...today].slice().reverse()
    label = t.name
    body = (
      <>
        <p className="rp-sheet__when">{t.status}{t.rep ? `, with ${REPS[t.rep]}` : ', not assigned yet'}</p>
        <h2>{t.name}</h2>
        <p className="rp-sheet__meta">{t.phone}. {t.from}, {md(t.since)}.</p>
        <div className="rp-sheet__nums">
          <div><span>Role</span><b>{t.role}</b></div>
          <div><span>Shift</span><b>{t.shifts.join(', ')}</b></div>
          <div><span>Wants at least</span><b>${t.min}/hr</b></div>
        </div>
        <ul className="rp-facts">
          <li><span>Will work in</span><b>{t.areas.join(', ')}</b></li>
          {t.tags.length ? <li><span>Paperwork</span><b>{t.tags.join(', ')}</b></li> : null}
          {t.applied ? <li><span>Offer from</span><b>{job(t.applied).co}</b></li> : null}
        </ul>
        {t.follow && t.follow <= AS_OF && isLooking(t) ? <p className="rp-sheet__flag">{CALL_WHY[t.id]}</p> : null}

        {isLooking(t) && !t.applied ? (
          <>
            <h3>Open jobs that fit</h3>
            {pairs.length ? (
              <ul className="rp-fitlist">
                {pairs.map((p) => {
                  const st = pairState(p, sentNow)
                  return (
                    <li key={p.key}>
                      <span><Where u={p.u} open={open} short /><small>{jobLine(p.u)}</small></span>
                      {st.open ? <button type="button" className="rp-btn rp-btn--go rp-btn--sm" onClick={() => send(p)}>Text it</button> : <span className={`rp-${st.tone} rp-strong`}>{st.text}</span>}
                    </li>
                  )
                })}
              </ul>
            ) : <p className="rp-sheet__small">Nothing open fits right now. The board will flag it the day something does.</p>}
          </>
        ) : null}

        <h3>Everything that happened</h3>
        <ul className="rp-tl">
          {tl.map((e, i) => (
            <li key={i} className={`rp-tl--${e[2]}`}>
              <span className="rp-tl__k">{KIND[e[2]]}</span>
              <span className="rp-tl__b">{e[4]}<small>{e[0] === AS_OF ? 'Today' : md(e[0])}, {e[1]}{e[3] ? `, ${REPS[e[3]]}` : ''}</small></span>
            </li>
          ))}
        </ul>
        {hasThread(t.id) ? (
          <div className="rp-sheet__acts">
            <button type="button" className="rp-btn" onClick={() => goTexts(t.id)}>Open texts with {first(t.name)}</button>
          </div>
        ) : null}
        <p className="rp-sheet__src">Texts and calls come from the office phone line. Nobody logs them by hand.</p>
      </>
    )
  } else {
    const u = job(target.id)
    const pairs = PAIRS.filter((p) => p.u.id === u.id)
    const hold = holdFor(u)
    const gap = payGap(u)
    const visits = VISITS.filter((v) => v.u === u.id)
    label = place(u)
    body = (
      <>
        <p className="rp-sheet__when">{u.co}, {u.town}. Open {daysOpen(u) === 0 ? 'since today' : `${plural(daysOpen(u), 'day')}`}.</p>
        <h2>{u.role}</h2>
        <p className="rp-sheet__meta">{u.via}, {md(u.listed)}.</p>
        <div className="rp-sheet__nums">
          <div><span>Shift</span><b>{u.shift}</b></div>
          <div><span>Pay</span><b className={gap ? 'rp-hot' : ''}>${u.pay}/hr</b></div>
          <div><span>County</span><b>{u.area}</b></div>
        </div>
        {gap ? <p className="rp-sheet__flag">This pays ${gap} an hour under what the closest candidate asked for, so nobody on the board fits. Worth a call to {u.co}.</p> : null}
        {hold ? <p className="rp-sheet__ok">{hold.name} accepted the offer. The job stays on the board until the first day.</p> : null}
        <ul className="rp-facts">
          <li><span>Client</span><b>{u.co}</b></li>
          <li><span>Contact</span><b>{u.contact}, {u.phone}</b></li>
        </ul>

        {visits.length ? (
          <>
            <h3>On the calendar</h3>
            <ul className="rp-fitlist">
              {visits.map((v) => <li key={v.id}><span><Who t={person(v.t)} open={open} /><small>{v.kind}, set up by {REPS[v.rep]}</small></span><span className="rp-strong">{v.date === AS_OF ? 'Today' : dayName(v.date).slice(0, 3)} {v.time}</span></li>)}
            </ul>
          </>
        ) : null}

        {!hold && !gap ? (
          <>
            <h3>Candidates who fit</h3>
            <ul className="rp-fitlist">
              {pairs.map((p) => {
                const st = pairState(p, sentNow)
                return (
                  <li key={p.key}>
                    <span><Who t={p.t} open={open} /><small>{needs(p.t)}</small></span>
                    {st.open ? <button type="button" className="rp-btn rp-btn--go rp-btn--sm" onClick={() => send(p)}>Text it</button> : <span className={`rp-${st.tone} rp-strong`}>{st.text}</span>}
                  </li>
                )
              })}
            </ul>
          </>
        ) : null}
        <p className="rp-sheet__src">Matched on role, shift, area and pay.</p>
      </>
    )
  }

  return (
    <div className="rp-sheet" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" className="rp-sheet__scrim" aria-label="Close" onClick={onClose} />
      <div className="rp-sheet__body" ref={ref} tabIndex={-1}>
        <button type="button" className="rp-sheet__x" onClick={onClose}>Close</button>
        {body}
      </div>
    </div>
  )
}

/* ---------- shell ---------- */

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
html body{background:${C.paper};color:${C.ink};font-family:${ui};font-variant-numeric:tabular-nums}
.rp-shell{display:flex;min-height:100vh;background:${C.paper};font-size:14px;line-height:1.45}
.rp-shell button,.rp-sheet button{font:inherit;color:inherit;cursor:pointer}
.rp-shell button:focus-visible,.rp-shell a:focus-visible,.rp-sheet button:focus-visible,.rp-compose input:focus-visible{outline:2px solid ${C.brick};outline-offset:2px}
.rp-side{width:216px;flex-shrink:0;background:${C.side};color:#fff;display:flex;flex-direction:column;padding:26px 14px 18px;position:sticky;top:0;height:100vh}
.rp-brand{padding:0 10px 22px;border-bottom:1px solid ${C.sideLine};margin-bottom:14px}
.rp-brand b{display:block;font-family:${head};font-size:24px;font-weight:600;letter-spacing:-.02em;line-height:1.1}
.rp-brand span{display:block;font-size:var(--fs-s,12px);color:#94A2B8;margin-top:6px}
.rp-nav{display:flex;flex-direction:column;gap:2px;flex:1}
.rp-nav button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:4px;background:transparent;color:#94A2B8!important;font-size:14px;font-weight:500}
.rp-nav button:hover{background:rgba(255,255,255,.06);color:#fff!important}
.rp-nav button.on{background:rgba(255,255,255,.09);color:#fff!important}
.rp-nav__n{margin-left:auto;font-size:var(--fs-s,12px);font-weight:600;background:rgba(255,255,255,.14);border-radius:999px;padding:1px 8px}
.rp-nav__wa{width:8px;height:8px;border-radius:50%;background:#5FD39A;margin-left:auto}
.rp-side__foot{font-size:var(--fs-s,12px);color:#94A2B8;line-height:1.5;padding:14px 10px 0;border-top:1px solid ${C.sideLine}}
.rp-main{flex:1;min-width:0}
.rp-status{padding:11px 34px;border-bottom:1px solid ${C.hair};font-size:var(--fs-s,12px);color:${C.sub}}
.rp-content{padding:30px 34px 70px;max-width:1180px}
.rp-mobilenav{display:none}

.rp-hot{color:${C.brick}}
.rp-ok{color:${C.green}}
.rp-due{color:${C.amber}}
.rp-dim{color:${C.sub}}
.rp-strong{font-weight:600}
.rp-normal{font-weight:400;font-size:14px}
.rp-link{background:none;border:0;padding:0;font-weight:600;text-align:left;text-decoration:underline;text-decoration-color:${C.hair};text-underline-offset:3px}
.rp-link:hover{text-decoration-color:${C.ink}}
.rp-tag{display:inline-block;font-size:var(--fs-s,12px);font-weight:600;line-height:1;padding:4px 7px;border-radius:4px;background:${C.line};color:${C.sub};margin-right:4px;vertical-align:1px}
.rp-tag--ok{background:#0B1B2F;color:${C.green}}
.rp-tag--hot{background:${C.wash};color:${C.brick}}

.rp-head{margin-bottom:22px;max-width:780px}
.rp-head h1{font-family:${head};font-weight:600;font-size:30px;line-height:1.15;letter-spacing:-.02em}
.rp-head p{margin-top:10px;font-size:15px;color:${C.sub};line-height:1.55}
.rp-lead{margin-bottom:26px;max-width:880px}
.rp-lead__date{font-size:var(--fs-m,13px);color:${C.sub};margin-bottom:10px}
.rp-lead h1{font-family:${head};font-weight:600;font-size:35px;line-height:1.14;letter-spacing:-.025em}
.rp-lead__sub{margin-top:12px;font-size:15px;color:${C.sub};line-height:1.55}

.rp-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:22px}
.rp-stats--3{grid-template-columns:repeat(3,1fr)}
.rp-stat{display:flex;flex-direction:column;gap:4px;background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:16px 18px;text-align:left}
button.rp-stat[type=button]:hover{border-color:${C.muted}}
.rp-stat__label{font-size:var(--fs-m,13px);color:${C.sub}}
.rp-stat__value{font-size:27px;font-weight:600;letter-spacing:-.015em;line-height:1.15}
.rp-stat__note{font-size:var(--fs-s,12px);color:${C.sub}}

.rp-panel{background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:18px 20px;margin-bottom:22px}
.rp-panel--flush{padding:0;overflow:hidden}
.rp-panel__title{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px}
.rp-panel--flush .rp-panel__title{padding:15px 20px;margin:0;border-bottom:1px solid ${C.hair}}
.rp-panel h2,.rp-sources h2,.rp-wa-strip h2,.rp-wa__ask h2{font-size:16px;font-weight:600}
.rp-panel__title .rp-dim{font-size:var(--fs-s,12px)}
.rp-more{background:none;border:0;font-size:var(--fs-m,13px);color:${C.sub}!important;text-decoration:underline;text-underline-offset:3px}
.rp-foot{padding:12px 20px 14px;font-size:var(--fs-s,12px);color:${C.sub};border-top:1px solid ${C.line}}
.rp-note{font-size:var(--fs-m,13px);color:${C.sub};margin:-6px 0 22px;max-width:760px;line-height:1.55}
.rp-note b{color:${C.ink}}

.rp-two{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.rp-list{list-style:none}
.rp-list li{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:11px 0;border-top:1px solid ${C.line}}
.rp-list li:first-child{border-top:0}
.rp-list small{display:block;font-size:var(--fs-s2,12.5px);color:${C.sub};margin-top:3px;line-height:1.45}
.rp-list li>b{font-weight:600;white-space:nowrap;font-size:var(--fs-m,13px)}
.rp-list li.rp-later>b{color:${C.sub};font-weight:500}

.rp-rows{display:flex;flex-direction:column}
.rp-row{display:grid;gap:14px;align-items:start;padding:12px 20px;border-top:1px solid ${C.line};font-size:var(--fs-m,13px);text-align:left;background:none;border-left:0;border-right:0;border-bottom:0;width:100%}
.rp-rows>.rp-row:first-child{border-top:0}
.rp-row small{display:block;font-size:var(--fs-s,12px);color:${C.sub};margin-top:2px;line-height:1.4}
.rp-row b{font-weight:600;font-size:14px;margin-right:6px}
.rp-row--head{font-size:var(--fs-s,12px);color:${C.sub};background:#0B1B2F;padding-top:9px;padding-bottom:9px}
.rp-row--btn:hover{background:#0B1B2F}
.rp-row--job{grid-template-columns:minmax(0,1.9fr) .7fr 1fr 1.3fr 1.2fr .7fr 1fr}
.rp-row--deal{grid-template-columns:minmax(0,2.8fr) .8fr .9fr .6fr}
.rp-row--deal>span:last-child{text-align:right}
.rp-row--paid{color:${C.sub}}
.rp-row--paid b{font-weight:500;color:${C.ink}}
.rp-row--match{grid-template-columns:minmax(0,1.6fr) 1.2fr auto;align-items:center}
.rp-row__act{min-width:150px;text-align:right}
.rp-row--team{grid-template-columns:.7fr 1.1fr .7fr .8fr 2.2fr;align-items:baseline}
.rp-quote{font-style:italic}

.rp-btn{display:inline-flex;align-items:center;justify-content:center;border:1px solid ${C.ink};background:${C.card};border-radius:4px;padding:9px 15px;font-weight:600;font-size:14px;text-decoration:none;color:${C.ink};white-space:nowrap}
.rp-btn--go{background:${C.ink};color:#07142A!important}
.rp-btn--go:hover:not(:disabled){background:#050F1C}
.rp-btn--go:disabled{opacity:.4;cursor:default}
.rp-btn--sm{padding:6px 12px;font-size:var(--fs-m,13px)}
.rp-btn--wa{background:#F3F6FB;border-color:#F3F6FB;color:#07142A!important;font-weight:600}
.rp-btn--wa:hover{background:#5FD39A}

.rp-pills{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}
.rp-pills button{border:1px solid ${C.hair};background:${C.card};border-radius:999px;padding:6px 13px;font-size:var(--fs-m,13px);color:${C.sub}!important}
.rp-pills button.on{background:${C.ink};border-color:${C.ink};color:#07142A!important}
.rp-board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:start}
.rp-col{background:#0B1B2F;border-radius:4px;padding:10px;display:flex;flex-direction:column;gap:8px;min-height:120px}
.rp-col h2{font-size:var(--fs-m,13px);font-weight:600;padding:2px 4px 4px;display:flex;justify-content:space-between}
.rp-col h2 span{color:${C.sub};font-weight:500}
.rp-card{display:flex;flex-direction:column;gap:3px;text-align:left;background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:10px 11px;font-size:var(--fs-s2,12.5px);line-height:1.4;color:${C.sub}!important}
.rp-card:hover{border-color:${C.muted}}
.rp-card b{font-size:14px;font-weight:600;color:${C.ink}}
.rp-card .rp-hot{color:${C.brick}}.rp-card .rp-ok{color:${C.green}}
.rp-card__tags{margin-top:3px}
.rp-none{font-size:var(--fs-s,12px);color:${C.muted};padding:4px}

.rp-inbox{display:grid;grid-template-columns:300px 1fr;background:${C.card};border:1px solid ${C.hair};border-radius:4px;overflow:hidden;margin-bottom:22px;height:560px}
.rp-threads{border-right:1px solid ${C.hair};overflow-y:auto}
.rp-thread{position:relative;display:flex;flex-direction:column;gap:3px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid ${C.line};padding:12px 16px}
.rp-thread:hover{background:#0B1B2F}
.rp-thread.on{background:#0B1B2F}
.rp-thread__top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.rp-thread__top b{font-weight:600}
.rp-thread__top small{font-size:var(--fs-s,12px);color:${C.sub};white-space:nowrap}
.rp-thread__last{font-size:var(--fs-s2,12.5px);color:${C.sub};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-right:14px}
.rp-thread i{position:absolute;right:14px;bottom:16px;width:9px;height:9px;border-radius:50%;background:${C.brick}}
.rp-convo{display:flex;flex-direction:column;min-width:0;min-height:0}
.rp-convo__bar{padding:12px 18px;border-bottom:1px solid ${C.hair}}
.rp-convo__bar b{display:block;font-size:15px;font-weight:600}
.rp-convo__bar span{font-size:var(--fs-s,12px);color:${C.sub}}
.rp-convo__msgs{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:18px;background:#0B1B2F}
.rp-msg{max-width:74%;display:flex;flex-direction:column;gap:3px}
.rp-msg span{padding:9px 12px;border-radius:4px;font-size:14px;line-height:1.42}
.rp-msg small{font-size:var(--fs-s,12px);color:${C.sub}}
.rp-msg--in{align-self:flex-start}
.rp-msg--in span{background:${C.card};border:1px solid ${C.hair};border-bottom-left-radius:3px}
.rp-msg--out{align-self:flex-end;align-items:flex-end}
.rp-msg--out span{background:${C.side};color:#fff;border-bottom-right-radius:3px}
.rp-suggest{display:block;text-align:left;margin:10px 14px 0;padding:9px 12px;border:1px dashed ${C.muted};border-radius:4px;background:${C.card};font-size:var(--fs-m2,13.5px)}
.rp-suggest:hover{border-color:${C.ink}}
.rp-suggest small{display:block;font-size:var(--fs-s,12px);color:${C.sub};margin-bottom:2px}
.rp-compose{display:flex;gap:8px;padding:12px 14px}
.rp-compose input{flex:1;min-width:0;border:1px solid ${C.hair};border-radius:4px;padding:9px 12px;font:inherit;font-size:14px;color:${C.ink};background:${C.card}}

.rp-wa-strip{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;background:#0B1B2F;border-radius:4px;padding:22px 24px;margin-bottom:22px}
.rp-wa-strip p{margin-top:5px;color:#F3F6FB;max-width:560px}
.rp-sources{border-top:1px solid ${C.hair};padding-top:22px;margin-top:6px}
.rp-sources p{color:${C.sub};margin-top:4px}
.rp-sources dl{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:16px}
.rp-sources dt{font-weight:600;font-size:14px}
.rp-sources dd{font-size:var(--fs-m,13px);color:${C.sub};margin-top:3px;line-height:1.5}

.rp-wa{display:grid;grid-template-columns:minmax(0,400px) 1fr;gap:34px;align-items:start;margin-bottom:30px}
.rp-phone{background:#0B1B2F;border-radius:22px;overflow:hidden;border:7px solid #2B4567;box-shadow:none}
.rp-phone__bar{display:flex;align-items:center;gap:10px;background:#16304F;color:#fff;padding:12px 14px}
.rp-phone__bar b{display:block;font-size:14px;font-weight:600}
.rp-phone__bar small{display:block;font-size:var(--fs-s,12px);opacity:.8}
.rp-phone__av{width:34px;height:34px;border-radius:50%;background:${C.side};display:flex;align-items:center;justify-content:center;font-family:${head};font-weight:600;font-size:16px}
.rp-phone__msgs{display:flex;flex-direction:column;gap:7px;padding:14px 12px;height:480px;overflow-y:auto;scroll-behavior:smooth}
.rp-bubble{position:relative;max-width:88%;padding:8px 10px 18px;border-radius:4px;font-size:var(--fs-m2,13.5px);line-height:1.42;color:#F3F6FB;box-shadow:none}
.rp-bubble--bot{align-self:flex-start;background:#0E2138;border-top-left-radius:2px;min-width:92px}
.rp-bubble--me{align-self:flex-end;background:rgba(95,211,154,.10);border-top-right-radius:2px;min-width:92px}
.rp-bubble__t{position:absolute;right:8px;bottom:3px;font-size:var(--fs-s,12px);color:#A6B5CA;display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
.rp-ticks{width:15px;height:10px}
.rp-ln{display:block;margin-top:4px}
.rp-typing{display:flex;gap:4px;padding:12px 12px;min-width:0}
.rp-typing i{width:6px;height:6px;border-radius:50%;background:#1D3350;animation:rp-dot 1s infinite}
.rp-typing i:nth-child(2){animation-delay:.15s}
.rp-typing i:nth-child(3){animation-delay:.3s}
@keyframes rp-dot{0%,60%,100%{opacity:.35}30%{opacity:1}}
.rp-wa__ask h2{margin-bottom:12px}
.rp-asks{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-height:60px;margin-bottom:28px}
.rp-ask{background:${C.card};border:1px solid ${C.hair};border-radius:4px;padding:10px 16px;font-size:14px;font-weight:500;text-align:left}
.rp-ask:hover:not(:disabled){border-color:${C.wa}}
.rp-ask:disabled{opacity:.5;cursor:default}
.rp-ask--yes{background:#F3F6FB;border-color:#F3F6FB;color:#07142A!important;font-weight:600}
.rp-points{display:grid;grid-template-columns:1fr 1fr;gap:18px 24px;border-top:1px solid ${C.hair};padding-top:20px}
.rp-points dt{font-weight:600}
.rp-points dd{font-size:var(--fs-m,13px);color:${C.sub};margin-top:3px;line-height:1.5}
.rp-cta{display:flex;justify-content:space-between;align-items:center;gap:28px;flex-wrap:wrap;background:${C.side};color:#fff;border-radius:4px;padding:28px 30px;margin-top:30px}
.rp-cta h2{font-family:${head};font-weight:600;font-size:23px;line-height:1.2;letter-spacing:-.015em;max-width:560px}
.rp-cta p{margin-top:8px;color:#94A2B8;max-width:560px;line-height:1.55}
.rp-cta__act{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.rp-cta__act span{font-size:14px;color:#94A2B8}

.rp-sheet{position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end}
.rp-sheet__scrim{position:absolute;inset:0;background:rgba(16,30,27,.45);border:0}
.rp-sheet__body{position:relative;width:min(480px,100%);height:100%;overflow-y:auto;background:${C.card};padding:26px 28px 40px;box-shadow:-18px 0 40px -24px rgba(0,0,0,.5);animation:rp-in .18s ease-out;outline:none;font-family:${ui};font-size:14px;line-height:1.45;color:${C.ink}}
@keyframes rp-in{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.rp-sheet__x{position:absolute;top:20px;right:22px;background:none;border:1px solid ${C.hair};border-radius:4px;padding:5px 11px;font-size:var(--fs-m,13px)}
.rp-sheet__when{font-size:var(--fs-m,13px);color:${C.sub};margin-bottom:6px;padding-right:80px}
.rp-sheet h2{font-family:${head};font-weight:600;font-size:26px;line-height:1.15;letter-spacing:-.02em}
.rp-sheet__meta{color:${C.sub};margin-top:8px}
.rp-sheet__nums{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0 6px;border:1px solid ${C.hair};border-radius:4px}
.rp-sheet__nums div{padding:11px 13px;border-left:1px solid ${C.hair}}
.rp-sheet__nums div:first-child{border-left:0}
.rp-sheet__nums span{display:block;font-size:var(--fs-s,12px);color:${C.sub}}
.rp-sheet__nums b{font-size:17px;font-weight:600}
.rp-sheet__flag{border-left:1px solid #1D3350;background:${C.wash};padding:10px 12px;margin-top:12px;color:${C.brick};font-weight:500}
.rp-sheet__ok{border-left:1px solid #1D3350;background:#0B1B2F;padding:10px 12px;margin-top:12px;color:${C.green};font-weight:500}
.rp-sheet h3{font-size:var(--fs-m,13px);font-weight:600;color:${C.sub};margin:22px 0 4px}
.rp-facts,.rp-fitlist,.rp-tl{list-style:none}
.rp-facts li,.rp-fitlist li{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:8px 0;border-bottom:1px solid ${C.line}}
.rp-facts span{color:${C.sub}}
.rp-facts b{font-weight:500;text-align:right}
.rp-fitlist small{display:block;font-size:var(--fs-s,12px);color:${C.sub}}
.rp-fitlist li>span:last-child{text-align:right;font-size:var(--fs-m,13px)}
.rp-tl li{display:grid;grid-template-columns:66px 1fr;gap:10px;padding:9px 0;border-bottom:1px solid ${C.line}}
.rp-tl__k{font-size:var(--fs-s,12px);font-weight:600;color:${C.sub};padding-top:2px}
.rp-tl--text-in .rp-tl__k,.rp-tl--call-in .rp-tl__k,.rp-tl--form .rp-tl__k{color:${C.green}}
.rp-tl__b small{display:block;font-size:var(--fs-s,12px);color:${C.sub};margin-top:2px}
.rp-sheet__acts{margin-top:18px}
.rp-sheet__small,.rp-sheet__src{font-size:var(--fs-s,12px);color:${C.sub};margin-top:8px}
.rp-sheet__src{margin-top:22px}

@media(max-width:1100px){
  .rp-stats{grid-template-columns:repeat(2,1fr)}
  .rp-sources dl{grid-template-columns:repeat(2,1fr)}
  .rp-board{grid-template-columns:1fr}
  .rp-col{min-height:0}
  .rp-row--job{grid-template-columns:minmax(0,2fr) .6fr .9fr 1.2fr .9fr}
  .rp-row--job>span:nth-child(5),.rp-row--job>span:nth-child(6){display:none}
}
@media(max-width:820px){
  .rp-side{display:none}
  .rp-mobilenav{display:flex;gap:6px;overflow-x:auto;position:sticky;top:0;z-index:20;background:${C.side};padding:10px 12px;scrollbar-width:none}
  .rp-mobilenav::-webkit-scrollbar{display:none}
  .rp-mobilenav button{flex-shrink:0;border:0;border-radius:999px;background:rgba(255,255,255,.08);color:#D3DCE9!important;padding:8px 14px;font-size:var(--fs-m,13px);font-weight:500;white-space:nowrap}
  .rp-mobilenav button.on{background:rgba(255,255,255,.09);color:#fff!important}
  .rp-shell{display:block}
  .rp-status{padding:10px 16px}
  .rp-content{padding:20px 16px 60px}
  .rp-lead h1{font-size:26px}
  .rp-head h1{font-size:24px}
  .rp-two,.rp-wa{grid-template-columns:1fr;gap:0}
  .rp-wa{gap:22px}
  .rp-stats--3{grid-template-columns:1fr}
  .rp-stat{padding:13px 14px}
  .rp-stat__value{font-size:22px}
  .rp-points,.rp-sources dl{grid-template-columns:1fr}
  .rp-phone__msgs{height:400px}
  .rp-cta{padding:22px 18px}
  .rp-sheet__body{padding:22px 18px 40px}
  .rp-row--head{display:none}
  .rp-row,.rp-row--job,.rp-row--deal,.rp-row--match,.rp-row--team{grid-template-columns:1fr;gap:3px;padding:13px 16px}
  .rp-row--job>span:nth-child(5),.rp-row--job>span:nth-child(6){display:flex}
  .rp-row>span[data-l]{display:flex;justify-content:space-between;gap:16px;text-align:right}
  .rp-row>span[data-l]:before{content:attr(data-l);color:${C.sub};font-weight:400;text-align:left;flex-shrink:0}
  .rp-row>span[data-l] small{margin-left:8px}
  .rp-row--deal>span:last-child{text-align:right}
  .rp-row__act{text-align:left;min-width:0;margin-top:6px}
  .rp-row__act:empty{display:none}
  .rp-row__wide{margin-top:3px}
  .rp-inbox{grid-template-columns:1fr;height:auto}
  .rp-threads{border-right:0;border-bottom:1px solid ${C.hair};display:flex;overflow-x:auto}
  .rp-thread{flex:0 0 200px;border-bottom:0;border-right:1px solid ${C.line}}
  .rp-thread.on{box-shadow:inset 0 3px 0 ${C.brick}}
  .rp-convo__msgs{height:340px;flex:none}
  .rp-msg{max-width:88%}
}
@media(prefers-reduced-motion:reduce){.rp-sheet__body,.rp-typing i{animation:none}.rp-phone__msgs{scroll-behavior:auto}}

/* new look: the numbers are plain pairs, not a row of boxes */
.rp-stat{background:none!important;border:0!important;padding:4px 0!important;text-align:left}
.rp-stats{gap:14px 44px!important;padding:6px 0 18px;border-bottom:1px solid rgba(170,200,255,.10)}
`

export default function RiverpointStaffingPortal() {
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
        <title>{`Riverpoint Staffing: ${navLabel}`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Sample CRM for a staffing agency: every candidate, every open job, who fits which one, the office texts and the placement fees still owed, with answers on WhatsApp." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <SampleJkLogoLink />

      <div className={`rp-shell${embed ? ' rp-embed' : ''}`}>
        <div className="rp-mobilenav" aria-label="Sections">
          {NAV.map((n) => <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}</button>)}
        </div>
        <aside className="rp-side jk-rail">
          <div className="rp-brand jk-rail-brand">
            <b>Riverpoint</b>
            <span>Staffing</span>
          </div>
          <nav className="rp-nav">
            {NAV.map((n) => (
              <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} aria-current={tab === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
                {n.label}
                {badge[n.id] ? <span className="rp-nav__n">{badge[n.id]}</span> : null}
                {n.id === 'whatsapp' ? <span className="rp-nav__wa" aria-hidden="true" /> : null}
              </button>
            ))}
          </nav>
          <p className="rp-side__foot jk-rail-foot">Website form, phone line, client job orders and calendar, all in as of {NOW}.</p>
        </aside>
        <main className="rp-main">
          <div className="rp-status">Sample CRM. The agency, the people, the companies and every number are made up.</div>
          <div className="rp-content">
            {tab === 'today' && <TodayTab open={setTarget} go={go} sentNow={sentNow} />}
            {tab === 'people' && <PeopleTab open={setTarget} />}
            {tab === 'jobs' && <JobsTab open={setTarget} />}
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
