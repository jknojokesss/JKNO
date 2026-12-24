import { useState } from 'react'
import Link from 'next/link'
import { OPS_SAMPLE } from '../../data/ops-center-sample.js'
import { BILL_MONTHS, billsByWeek, day, money, monthYear, runwaySummary, total, weekOf } from './utils'

const WEEKS = billsByWeek()
const TALLEST = Math.max(...WEEKS.map((w) => w.amount))
const BUSINESSES = [...new Set(OPS_SAMPLE.payables.map((p) => p.entity))]
const SORTS = {
  due: { label: 'Due date', by: (a, b) => a.due.localeCompare(b.due) },
  amount: { label: 'Largest first', by: (a, b) => b.amount - a.amount },
  vendor: { label: 'Supplier', by: (a, b) => a.vendor.localeCompare(b.vendor) || a.due.localeCompare(b.due) },
}

function Rows({ rows }) {
  return rows.map((r) => (
    <div className="oc-line" key={r.item}>
      <span>{r.item}</span>
      <span>{money(r.amount)}</span>
    </div>
  ))
}

function CashPicture() {
  const r = runwaySummary()
  return (
    <section>
      <h2>Cash through February</h2>
      <div className="oc-cash">
        <div>
          <div className="oc-line oc-strong"><span>In the bank today</span><span>{money(r.cash)}</span></div>
          {OPS_SAMPLE.banks.map((b) => (
            <div className="oc-line" key={b.name}><span>{b.name}</span><span>{money(b.balance)}</span></div>
          ))}
          <div className="oc-line oc-strong"><span>Coming in</span><span>{money(r.totalIn)}</span></div>
          <Rows rows={r.incoming} />
        </div>
        <div>
          <div className="oc-line oc-strong"><span>Going out</span><span>{money(r.totalOut)}</span></div>
          <Rows rows={r.outgoing} />
        </div>
      </div>
      <p className="oc-sum">
        {money(r.cash)} plus {money(r.totalIn)}, less {money(r.totalOut)}, leaves <b>{money(r.left)}</b>.
      </p>
      <p className="oc-small">Payroll and new sales are not in this yet.</p>
    </section>
  )
}

function Bills() {
  const [week, setWeek] = useState('')
  const [month, setMonth] = useState('')
  const [business, setBusiness] = useState('')
  const [sort, setSort] = useState('due')

  const rows = OPS_SAMPLE.payables
    .filter((p) => (!week || weekOf(p.due) === week) && p.due.startsWith(month) && (!business || p.entity === business))
    .sort(SORTS[sort].by)
  const all = !week && !month && !business

  return (
    <section>
      <h2>Bills to pay</h2>
      <p className="oc-note">
        {OPS_SAMPLE.payables.length} bills through February, {money(total(OPS_SAMPLE.payables, 'amount'))}. Tap a week to see what is in it.
      </p>
      <div className="oc-weeks" role="group" aria-label="Bills by week due">
        {WEEKS.map((w) => (
          <button
            key={w.start}
            type="button"
            className={week === w.start ? 'on' : ''}
            aria-pressed={week === w.start}
            aria-label={`Week of ${day(w.start)}, ${w.count} bills, ${money(w.amount)}`}
            onClick={() => { setWeek(week === w.start ? '' : w.start); setMonth('') }}
          >
            <span className="oc-weeks__amt">{w.amount ? `$${(w.amount / 1000).toFixed(w.amount < 10000 ? 1 : 0)}k` : ''}</span>
            <i style={{ height: `${Math.max(2, Math.round((w.amount / TALLEST) * 96))}px` }} />
            <span className="oc-weeks__day">{day(w.start)}</span>
          </button>
        ))}
      </div>
      <div className="oc-tools">
        <select value={month} onChange={(e) => { setMonth(e.target.value); setWeek('') }} aria-label="Month">
          <option value="">All months</option>
          {BILL_MONTHS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
        </select>
        <select value={business} onChange={(e) => setBusiness(e.target.value)} aria-label="Business">
          <option value="">All businesses</option>
          {BUSINESSES.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
          {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        {!all && (
          <button type="button" className="oc-text" onClick={() => { setWeek(''); setMonth(''); setBusiness('') }}>Show all bills</button>
        )}
      </div>
      <div className="oc-bills">
        {rows.map((p) => (
          <div className="oc-bill" key={`${p.vendor}-${p.entity}-${p.due}`}>
            <span className="oc-bill__due">{day(p.due)}</span>
            <span className="oc-bill__who"><b>{p.vendor}</b><small>{p.entity}, {p.method === 'ACH' ? 'ACH' : p.method.toLowerCase()}</small></span>
            <span className="oc-bill__amt">{money(p.amount)}</span>
          </div>
        ))}
        {!rows.length && <p className="oc-note">Nothing due here.</p>}
        <div className="oc-line oc-strong oc-bills__total">
          <span>{rows.length} {rows.length === 1 ? 'bill' : 'bills'}</span>
          <span>{money(total(rows, 'amount'))}</span>
        </div>
      </div>
    </section>
  )
}

function Facts({ pairs }) {
  return (
    <dl className="oc-facts">
      {pairs.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  )
}

export default function OpsCenterDesk() {
  const { shortTermLoans: loans, obligations: mortgages, buildings } = OPS_SAMPLE
  const left = runwaySummary().left
  return (
    <main className="oc">
      <Link href="/operations-portal" className="oc-back">Back to all businesses</Link>
      <h1>{money(left)} left after the bills through February</h1>
      <p className="oc-lead">
        Three businesses and the owner&rsquo;s buildings on one page, from each company&rsquo;s QuickBooks. As of {OPS_SAMPLE.asOf}.
      </p>

      <CashPicture />
      <Bills />

      <section>
        <h2>Loans</h2>
        {loans.map((l) => (
          <div className="oc-item" key={`${l.entity}-${l.type}`}>
            <div className="oc-item__name"><b>{l.type}</b><small>{l.entity}, {l.lender}</small></div>
            <Facts
              pairs={[
                ['Balance', money(l.balance)],
                ['Paid so far', `${Math.round((1 - l.balance / l.original) * 100)}%`],
                ['Each month', money(l.monthly)],
                ['Rate', l.rate],
                ['Next payment', day(l.nextPayment)],
                ['Ends', monthYear(l.payoff)],
              ]}
            />
          </div>
        ))}
        <p className="oc-sum">{money(total(loans, 'balance'))} in loan balances, {money(total(loans, 'monthly'))} a month.</p>
      </section>

      <section>
        <h2>Mortgages</h2>
        {mortgages.map((m) => (
          <div className="oc-item" key={m.obligation}>
            <div className="oc-item__name"><b>{m.obligation}</b><small>{m.entity}, {m.lender}</small></div>
            <Facts pairs={[['Balance', money(m.balance)], ['Each month', money(m.payment)], ['Rate', m.rate]]} />
          </div>
        ))}
        <p className="oc-sum">{money(total(mortgages, 'balance'))} in mortgage balances, {money(total(mortgages, 'payment'))} a month.</p>
      </section>

      <section>
        <h2>The owner&rsquo;s buildings</h2>
        {buildings.map((b) => (
          <div className="oc-item" key={b.building}>
            <div className="oc-item__name"><b>{b.building}</b><small>{b.debtSvc ? 'Rent less the mortgage payment' : 'No mortgage'}</small></div>
            <Facts pairs={[['Rent a month', money(b.rent)], ['Mortgage', money(b.debtSvc)], ['After mortgage', money(b.net)]]} />
          </div>
        ))}
        <p className="oc-sum">{money(total(buildings, 'rent'))} in rent a month, {money(total(buildings, 'net'))} after the mortgages.</p>
      </section>
    </main>
  )
}
