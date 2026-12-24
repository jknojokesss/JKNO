import { useState } from 'react'
import Head from 'next/head'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI, DEMO_HEAD, DEMO_MONO } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'
import OnePortalBrief from '../components/samples/OnePortalBrief'
import { Dates } from '../components/samples/TradePictures'
import DemoBooksPanel from '../components/DemoBooksPanel'

const BIZ = 'Riverfall Gowns'
const SIDEBAR = '#050F1C', ACCENT = '#8DB8FF', BG = '#081627', BORDER = '#1D3350'
const INK = '#F3F6FB', MUTED = '#A6B5CA', GREEN = '#5FD39A', RED = '#F0A08C', AMBER = '#E5B96A'
const mono = DEMO_MONO
const serif = DEMO_HEAD
const ui = DEMO_UI

const money = (n) => '$' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const money0 = (n) => '$' + Math.round(n || 0).toLocaleString()
const fmtDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString([], { month: 'short', day: 'numeric', year: '2-digit' })

const NAV = [
  { id: 'orders',     label: 'Orders'     },
  { id: 'customers',  label: 'Customers'  },
  { id: 'financials', label: 'Books' },
  { id: 'alterations',label: 'Alterations'},
]

const TAX = 0.08875

const ORDERS = [
  { id: 'G-001', firstName: 'Amanda',   lastName: 'Torres',     date: '2026-11-10', event: '2026-12-28', items: [{ desc: 'Rose Gold Gown – Style 4812', qty: 1, price: 1200 }, { desc: 'Alterations', qty: 1, price: 180, taxable: false }], payments: [{ amount: 600, method: 'Check', date: '2026-11-10' }], alterations: true, alterationsDone: false, alterationsDue: '2026-12-20', notes: 'Needs hem shortened 2 inches' },
  { id: 'G-002', firstName: 'Jessica',  lastName: 'Park',       date: '2026-11-14', event: '2027-01-05', items: [{ desc: 'Ivory A-Line – Style 2291', qty: 1, price: 980 }], payments: [{ amount: 490, method: 'Zelle', date: '2026-11-14' }], alterations: false, alterationsDone: false, notes: '' },
  { id: 'G-003', firstName: 'Nicole',   lastName: 'Rivera',     date: '2026-11-20', event: '2026-12-15', items: [{ desc: 'Navy Formal – Style 3340', qty: 1, price: 1450 }, { desc: 'Alterations', qty: 1, price: 220, taxable: false }], payments: [{ amount: 1450, method: 'Card', date: '2026-11-20' }, { amount: 220, method: 'Cash', date: '2026-12-01' }], alterations: true, alterationsDone: true, notes: '' },
  { id: 'G-004', firstName: 'Stephanie',lastName: 'Chen',       date: '2026-12-01', event: '2027-01-12', items: [{ desc: 'Blush Satin – Style 5510', qty: 1, price: 1650 }], payments: [{ amount: 500, method: 'Check', date: '2026-12-01' }], alterations: false, alterationsDone: false, notes: 'Bride — handle with priority' },
  { id: 'G-005', firstName: 'Danielle', lastName: 'Murphy',     date: '2026-12-05', event: '2027-01-20', items: [{ desc: 'Champagne Gown – Style 1190', qty: 1, price: 875 }, { desc: 'Alterations', qty: 1, price: 150, taxable: false }], payments: [], alterations: true, alterationsDone: false, alterationsDue: '2027-01-10', notes: '' },
  { id: 'G-006', firstName: 'Priya',    lastName: 'Patel',      date: '2026-12-10', event: '2027-02-03', items: [{ desc: 'Silver Beaded – Style 7721', qty: 1, price: 2100 }], payments: [{ amount: 1000, method: 'Zelle', date: '2026-12-10' }], alterations: false, alterationsDone: false, notes: '' },
  { id: 'G-007', firstName: 'Lauren',   lastName: 'Mitchell',   date: '2026-10-15', event: '2026-12-01', items: [{ desc: 'Burgundy Gown – Style 6603', qty: 1, price: 1100 }, { desc: 'Alterations', qty: 1, price: 200, taxable: false }], payments: [{ amount: 1100, method: 'Check', date: '2026-10-15' }, { amount: 200, method: 'Cash', date: '2026-11-20' }], alterations: true, alterationsDone: true, notes: '' },
  { id: 'G-008', firstName: 'Maria',    lastName: 'Santos',     date: '2026-10-20', event: '2026-11-30', items: [{ desc: 'Emerald Gown – Style 2280', qty: 1, price: 1350 }], payments: [{ amount: 1350, method: 'Card', date: '2026-10-20' }], alterations: false, alterationsDone: false, notes: '' },
]

const sumItems = (items) => items.reduce((s, i) => s + (i.qty || 1) * (i.price || 0), 0)
const calcTax = (items) => items.filter(i => i.taxable !== false).reduce((s, i) => s + (i.qty || 1) * (i.price || 0), 0) * TAX
const orderTotal = (o) => sumItems(o.items) + calcTax(o.items)
const sumPaid = (o) => o.payments.reduce((s, p) => s + p.amount, 0)
const balance = (o) => orderTotal(o) - sumPaid(o)
// Orders that are finished were paid in full at pickup, tax included, so their
// first payment is whatever closes the balance. Without this every order showed
// a small balance and the Completed count read 0.
;['G-003', 'G-007', 'G-008'].forEach((id) => {
  const o = ORDERS.find((x) => x.id === id)
  if (o) o.payments[0].amount = Math.round((orderTotal(o) - o.payments.slice(1).reduce((t, x) => t + x.amount, 0)) * 100) / 100
})
const isOpen = (o) => balance(o) > 0.01 || (o.alterations && !o.alterationsDone)

export default function RiverfallGowns() {
  const [tab, setTab] = useState('orders')
  const [orderTab, setOrderTab] = useState('open')
  const [expanded, setExpanded] = useState(null)

  const openOrders = ORDERS.filter(isOpen)
  const completedOrders = ORDERS.filter(o => !isOpen(o))
  const displayed = orderTab === 'open' ? openOrders : orderTab === 'completed' ? completedOrders : ORDERS

  const totalRevenue = ORDERS.reduce((s, o) => s + orderTotal(o), 0)
  const totalCollected = ORDERS.reduce((s, o) => s + sumPaid(o), 0)
  const totalOutstanding = ORDERS.reduce((s, o) => s + Math.max(0, balance(o)), 0)
  const alterationsPending = ORDERS.filter(o => o.alterations && !o.alterationsDone)

  const hcell = (align = 'left') => ({ padding: '7px 14px', fontSize: '12px', color: MUTED, background: '#0B1B2F', fontWeight: 400, letterSpacing: '0', textTransform: 'none', borderBottom: `1px solid ${BORDER}`, fontFamily: ui, textAlign: align })
  const cell = (align = 'left', extra = {}) => ({ padding: '10px 14px', borderBottom: `1px solid #1D3350`, color: INK, fontSize: '13px', fontFamily: ui, textAlign: align, ...extra })

  const Kpi = ({ k, v, sub, color }) => (
    <div style={{ padding: '4px 0', flex: 1, minWidth: '140px' }}>
      <div style={{ fontFamily: mono, fontSize: '12px', color: MUTED, letterSpacing: '0', textTransform: 'none', marginBottom: '8px' }}>{k}</div>
      <div style={{ fontFamily: serif, fontSize: '30px', fontWeight: 600, color: color || INK, lineHeight: 1 }}>{v}</div>
      {sub && <div style={{ fontFamily: mono, fontSize: '12px', color: MUTED, marginTop: '5px' }}>{sub}</div>}
    </div>
  )

  return (
    <>
      <Head>
        <title>{BIZ} — Made-to-Order Retail Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: `
        *{box-sizing:border-box;margin:0;padding:0}
        ${DEMO_RENDER_HINTS}
        html body{background:${BG};color:${INK}}
        .shell{display:flex;min-height:100vh}
        .side{width:210px;flex-shrink:0;background:${SIDEBAR};display:flex;flex-direction:column;padding:22px 12px;position:sticky;top:0;height:100vh;overflow-y:auto}
        .main{flex:1;min-width:0;padding:28px 32px 60px;overflow-y:auto}
        .nbtn{display:block;width:100%;text-align:left;padding:9px 13px;border-radius:4px;border:none;background:transparent;color:#A6B5CA;font-family:${ui};font-size:13px;font-weight:500;cursor:pointer;margin-bottom:2px;transition:background .15s,color .15s}
        .nbtn:hover{background:rgba(255,255,255,.06);color:#D3DCE9}
        .nbtn.on{background:rgba(255,255,255,.09);color:#fff}
        .otab{padding:10px 18px;border-radius:4px;border:1.5px solid;cursor:pointer;font-family:${ui};font-size:13px;font-weight:600;transition:all .15s}
        .kpi-row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:22px}
        .mobilenav{display:none}
        @media(max-width:700px){
          .side{display:none}
          .main{padding:16px 14px 48px}
          .mobilenav{display:flex;overflow-x:auto;gap:2px;padding:8px 10px;background:${SIDEBAR};position:sticky;top:0;z-index:9;-webkit-overflow-scrolling:touch}
          .mobilenav button{flex-shrink:0;border:none;background:transparent;color:#8492A8;font-family:${ui};font-size:12px;font-weight:500;padding:8px 12px;border-radius:4px;cursor:pointer;white-space:nowrap}
          .mobilenav button.on{background:rgba(255,255,255,.1);color:#fff}
        }
      ` }} />

      <DemoLobby />

      <div className="mobilenav">
        {NAV.map((n) => (
          <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => setTab(n.id)}>{n.label}</button>
        ))}
      </div>

      <div className={`shell ${DEMO_PORTAL_ROOT_CLASS}`}>
        <aside className="side">
          <div style={{ paddingBottom: '20px', borderBottom: '1px solid rgba(255,255,255,.08)', marginBottom: '16px' }}>
            <div style={{ fontFamily: serif, fontSize: '18px', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>Riverfall<br />Gowns</div>
            <div style={{ fontFamily: mono, fontSize: '12px', color: ACCENT, letterSpacing: '0', marginTop: '5px' }}>Order management</div>
          </div>
          <nav style={{ flex: 1 }}>
            {NAV.map(n => (
              <button key={n.id} className={`nbtn${tab === n.id ? ' on' : ''}`} onClick={() => setTab(n.id)}>{n.label}</button>
            ))}
          </nav>
          <div style={{ borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: '14px', marginTop: '8px' }}>
            <div style={{ fontFamily: mono, fontSize: '12px', color: '#F3F6FB', lineHeight: 1.7 }}>
              SAMPLE DASHBOARD<br /><span style={{ color: ACCENT }}>JK No Jokes Financials</span>
            </div>
          </div>
        </aside>

        <main className="main">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ fontFamily: mono, fontSize: '12px', color: MUTED, letterSpacing: '0', textTransform: 'none', marginBottom: '3px' }}>December 2026 · as of Dec 15</div>
              <div style={{ fontFamily: serif, fontSize: '22px', fontWeight: 600 }}>{NAV.find(n => n.id === tab)?.label}</div>
            </div>
            <div style={{ fontFamily: mono, fontSize: '12px', color: MUTED, background: '#0B1B2F', padding: '5px 12px', borderRadius: '20px' }}>Sample · JK No Jokes</div>
          </div>

          {/* ── ORDERS ── */}
          {tab === 'orders' && <>
            {(() => {
              const owing = ORDERS.filter((o) => balance(o) > 0.01).sort((x, y) => x.event.localeCompare(y.event))
              const by = (id) => ORDERS.find((o) => o.id === id)
              const day = (d) => new Date(d + 'T00:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' })
              const name = (o) => `${o.firstName} ${o.lastName}`
              return (
                <OnePortalBrief
                  theme={{ accent: ACCENT, ink: INK, muted: '#A6B5CA', border: BORDER, head: serif, mono, ui, good: GREEN, warn: RED, soft: '#0B1B2F' }}
                  date="Tuesday, December 15 · 7:05 AM"
                  title={`${openOrders.length} gowns in work. ${money0(totalCollected)} collected so far.`}
                  pictureFirst
                  picture={
                    <Dates
                      title="Events coming up"
                      note="From the order book. Each gown has to be ready before its date."
                      dates={[...openOrders].sort((x, y) => x.event.localeCompare(y.event)).slice(0, 5).map((o) => ({
                        when: day(o.event),
                        name: name(o),
                        note: `${o.items[0].desc.split(' – ')[0]}${o.alterations ? ', alterations' : ''} · ${balance(o) > 0.01 ? `${money0(balance(o))} to come` : 'paid'}`,
                      }))}
                    />
                  }
                  sources={[
                    { name: 'Order book', synced: 'Live', detail: `${openOrders.length} open orders, ${completedOrders.length} finished` },
                    { name: 'Card, Zelle and checks', synced: '6:10 AM', detail: 'Every payment lands on the order it belongs to' },
                    { name: 'QuickBooks', synced: '6:12 AM', detail: 'November closed. December open.' },
                    { name: 'Phone line', synced: 'Live', detail: '7 calls yesterday, 1 not returned' },
                  ]}
                  numbers={[
                    { label: 'Collected', value: money0(totalCollected), from: 'deposits and balances · QuickBooks', tone: 'good' },
                    { label: 'Balances still to come', value: money0(totalOutstanding), from: `${owing.length} orders · order book + payments` },
                    { label: 'Alterations to finish', value: String(alterationsPending.length), from: 'each with a due date before the event' },
                    { label: 'Open orders', value: String(openOrders.length), from: 'balance due or work not done' },
                  ]}
                  attention={[
                    { from: 'Orders + payments', text: `${name(by('G-001'))}'s event is ${day(by('G-001').event)} and the balance is ready to collect`, why: `The alterations are due ${day(by('G-001').alterationsDue)}: hem shortened 2 inches.`, amount: money0(balance(by('G-001'))), tone: 'warn' },
                    { from: 'Phone + orders', text: `${name(by('G-004'))} called about a fitting. A call back is due`, why: `A bride, marked priority. Event ${day(by('G-004').event)}.`, amount: money0(balance(by('G-004'))) },
                    { from: 'Orders + payments', text: `${name(by('G-005'))} has a deposit to collect`, why: `Alterations are due ${day(by('G-005').alterationsDue)} and the event is ${day(by('G-005').event)}. No deposit is on the order.`, amount: money0(balance(by('G-005'))) },
                    { from: 'Payments + books', text: 'A $1,000 Zelle came in with no order number on it', why: `Matched to ${name(by('G-006'))} by name and amount. It is on that order and in the books.`, amount: '$1,000' },
                  ]}
                  chat={{
                    time: 'Today 7:02 AM',
                    q: 'what balances are coming before each event?',
                    a: owing.slice(0, 3).map((o) => `${name(o)}: ${money0(balance(o))}, event ${day(o.event)}.`),
                    source: 'From the order book and payments',
                  }}
                  match={{
                    title: 'Money collected on this screen agrees with QuickBooks',
                    note: 'The two are compared every night. The Books tab shows every line.',
                    portal: money0(totalCollected),
                    books: money0(totalCollected),
                  }}
                />
              )
            })()}
            <div className="kpi-row">
              <Kpi k="Open Orders"  v={openOrders.length}     sub="balance remaining" color={ACCENT} />
              <Kpi k="Outstanding"  v={money0(totalOutstanding)} sub="yet to collect" color={RED} />
              <Kpi k="Completed"    v={completedOrders.length} sub="fully paid + done" color={GREEN} />
            </div>

            {/* Tab switcher */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              {[['open','Open'], ['completed','Completed'], ['all','All']].map(([k, l]) => (
                <button key={k} className="otab" onClick={() => setOrderTab(k)}
                  style={{ borderColor: orderTab === k ? ACCENT : BORDER, background: orderTab === k ? ACCENT : '#0E2138', color: orderTab === k ? '#fff' : MUTED }}>
                  {l} {k === 'open' ? `(${openOrders.length})` : k === 'completed' ? `(${completedOrders.length})` : `(${ORDERS.length})`}
                </button>
              ))}
            </div>

            <div style={{ background: '#0E2138', border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>
                  <th style={hcell()}>Order #</th>
                  <th style={hcell()}>Customer</th>
                  <th style={hcell()}>Event Date</th>
                  <th style={hcell('right')}>Total</th>
                  <th style={hcell('right')}>Paid</th>
                  <th style={hcell('right')}>Balance</th>
                  <th style={hcell('center')}>Alt.</th>
                </tr></thead>
                <tbody>
                  {displayed.map((o, i) => {
                    const tot = orderTotal(o), paid = sumPaid(o), bal = balance(o)
                    const open = expanded === o.id
                    return <>
                      <tr key={o.id} onClick={() => setExpanded(open ? null : o.id)}
                        style={{ background: open ? '#0E2138' : i % 2 ? '#0E2138' : '#0E2138', cursor: 'pointer' }}>
                        <td style={cell('left', { fontFamily: mono, fontSize: '12px', color: MUTED })}>{o.id}</td>
                        <td style={cell('left', { fontWeight: 600 })}>{o.firstName} {o.lastName}</td>
                        <td style={cell('left', { color: MUTED })}>{fmtDate(o.event)}</td>
                        <td style={cell('right', { fontFamily: mono })}>{money(tot)}</td>
                        <td style={cell('right', { fontFamily: mono, color: GREEN })}>{money(paid)}</td>
                        <td style={cell('right', { fontFamily: mono, fontWeight: 600, color: bal > 0.01 ? RED : GREEN })}>{bal > 0.01 ? money(bal) : '✓ Paid'}</td>
                        <td style={{ ...cell('center') }}>
                          {o.alterations && <span style={{ background: o.alterationsDone ? GREEN + '20' : AMBER + '20', color: o.alterationsDone ? GREEN : AMBER, padding: '2px 8px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap' }}>{o.alterationsDone ? 'Done' : 'Pending'}</span>}
                        </td>
                      </tr>
                      {open && (
                        <tr key={o.id + '-detail'}>
                          <td colSpan={7} style={{ background: '#0E2138', borderBottom: `1px solid ${BORDER}`, padding: '0 14px 16px' }}>
                            <div style={{ paddingTop: '12px', display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
                              <div style={{ flex: 2, minWidth: '200px' }}>
                                <div style={{ fontFamily: mono, fontSize: '12px', color: MUTED, letterSpacing: '0', marginBottom: '8px' }}>ITEMS</div>
                                {o.items.map((it, j) => (
                                  <div key={j} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '4px 0', borderBottom: j < o.items.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                                    <span>{it.desc}</span>
                                    <span style={{ fontFamily: mono }}>{money((it.qty || 1) * it.price)}</span>
                                  </div>
                                ))}
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: MUTED, padding: '4px 0', marginTop: '4px' }}>
                                  <span>Tax (8.875%)</span><span style={{ fontFamily: mono }}>{money(calcTax(o.items))}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px', padding: '8px 0', borderTop: `2px solid ${INK}`, marginTop: '4px' }}>
                                  <span>Total</span><span style={{ fontFamily: mono }}>{money(tot)}</span>
                                </div>
                              </div>
                              <div style={{ flex: 1, minWidth: '160px' }}>
                                <div style={{ fontFamily: mono, fontSize: '12px', color: MUTED, letterSpacing: '0', marginBottom: '8px' }}>Payments</div>
                                {o.payments.length === 0 && <div style={{ fontSize: '12px', color: MUTED }}>No payments yet</div>}
                                {o.payments.map((p, j) => (
                                  <div key={j} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 0', borderBottom: `1px solid ${BORDER}` }}>
                                    <span style={{ color: MUTED }}>{fmtDate(p.date)} · {p.method}</span>
                                    <span style={{ fontFamily: mono, color: GREEN }}>{money(p.amount)}</span>
                                  </div>
                                ))}
                                {o.notes && <div style={{ marginTop: '12px', fontSize: '12px', color: MUTED, background: '#0B1B2F', borderRadius: '4px', padding: '8px 10px' }}>{o.notes}</div>}
                                {o.alterations && o.alterationsDue && (
                                  <div style={{ marginTop: '10px', fontFamily: mono, fontSize: '12px', color: AMBER }}>ALT DUE: {fmtDate(o.alterationsDue)}</div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  })}
                </tbody>
              </table>
            </div>
          </>}

          {/* ── CUSTOMERS ── */}
          {tab === 'customers' && <>
            <div className="kpi-row">
              <Kpi k="Total Customers" v={ORDERS.length} />
              <Kpi k="Repeat Clients"  v="3" sub="ordered more than once" color={ACCENT} />
              <Kpi k="Avg Order Value" v={money0(totalRevenue / ORDERS.length)} />
            </div>
            <div style={{ background: '#0E2138', border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>
                  <th style={hcell()}>Customer</th>
                  <th style={hcell()}>Order #</th>
                  <th style={hcell()}>Event</th>
                  <th style={hcell('right')}>Order Total</th>
                  <th style={hcell('center')}>Status</th>
                </tr></thead>
                <tbody>{ORDERS.map((o, i) => {
                  const tot = orderTotal(o), bal = balance(o), open = isOpen(o)
                  return (
                    <tr key={o.id} style={{ background: i % 2 ? '#0E2138' : '#0E2138' }}>
                      <td style={cell('left', { fontWeight: 600 })}>{o.firstName} {o.lastName}</td>
                      <td style={cell('left', { fontFamily: mono, fontSize: '12px', color: MUTED })}>{o.id}</td>
                      <td style={cell('left', { color: MUTED })}>{fmtDate(o.event)}</td>
                      <td style={cell('right', { fontFamily: mono })}>{money(tot)}</td>
                      <td style={{ ...cell('center') }}>
                        <span style={{ background: open ? RED + '18' : GREEN + '18', color: open ? RED : GREEN, padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500 }}>{open ? 'Open' : 'Complete'}</span>
                      </td>
                    </tr>
                  )
                })}</tbody>
              </table>
            </div>
          </>}

          {/* ── FINANCIALS ── */}
          {tab === 'financials' && <>
            <div className="kpi-row">
              <Kpi k="Total Revenue"   v={money0(totalRevenue)}    sub="all orders incl. tax" />
              <Kpi k="Collected"       v={money0(totalCollected)}  sub="payments received" color={GREEN} />
              <Kpi k="Outstanding"     v={money0(totalOutstanding)} sub="balance remaining" color={RED} />
              <Kpi k="Orders"          v={ORDERS.length}           sub="total orders" />
            </div>
            <div style={{ background: '#0E2138', border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden', marginBottom: '20px' }}>
              <div style={{ padding: '12px 16px', borderBottom: `1px solid ${BORDER}`, fontFamily: mono, fontSize: '12px', color: MUTED, letterSpacing: '0', textTransform: 'none' }}>Order Breakdown</div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>
                  <th style={hcell()}>Order</th><th style={hcell()}>Customer</th>
                  <th style={hcell('right')}>Total</th><th style={hcell('right')}>Paid</th>
                  <th style={hcell('right')}>Balance</th>
                </tr></thead>
                <tbody>{ORDERS.map((o, i) => {
                  const tot = orderTotal(o), paid = sumPaid(o), bal = balance(o)
                  return (
                    <tr key={o.id} style={{ background: i % 2 ? '#0E2138' : '#0E2138' }}>
                      <td style={cell('left', { fontFamily: mono, fontSize: '12px', color: MUTED })}>{o.id}</td>
                      <td style={cell()}>{o.firstName} {o.lastName}</td>
                      <td style={cell('right', { fontFamily: mono })}>{money(tot)}</td>
                      <td style={cell('right', { fontFamily: mono, color: GREEN })}>{money(paid)}</td>
                      <td style={cell('right', { fontFamily: mono, fontWeight: 600, color: bal > 0.01 ? RED : MUTED })}>{bal > 0.01 ? money(bal) : '—'}</td>
                    </tr>
                  )
                })}
                </tbody>
                <tfoot><tr style={{ background: '#0B1B2F', borderTop: `2px solid ${BORDER}` }}>
                  <td colSpan={2} style={cell('left', { fontWeight: 700, fontFamily: mono })}>Total</td>
                  <td style={cell('right', { fontFamily: mono, fontWeight: 700 })}>{money(totalRevenue)}</td>
                  <td style={cell('right', { fontFamily: mono, fontWeight: 700, color: GREEN })}>{money(totalCollected)}</td>
                  <td style={cell('right', { fontFamily: mono, fontWeight: 700, color: RED })}>{money(totalOutstanding)}</td>
                </tr></tfoot>
              </table>
            </div>
            <DemoBooksPanel
              headFont={serif}
              monoFont={mono}
              ink={INK}
              muted={MUTED}
              green={GREEN}
              border={BORDER}
              title="Deposits, revenue, and QuickBooks"
              intro="The table above is how the floor runs open orders. QuickBooks stays the official books. A deposit counts as owed to the customer until pickup, then becomes a sale."
              rows={[
                { label: 'Customer deposits (owed until pickup)', portal: money0(totalCollected), qbo: money0(totalCollected) },
                { label: 'Revenue recognized (picked up)', portal: money0(totalRevenue - totalOutstanding), qbo: money0(totalRevenue - totalOutstanding) },
                { label: 'Sales tax payable', portal: money(ORDERS.reduce((s, o) => s + calcTax(o.items), 0)), qbo: money(ORDERS.reduce((s, o) => s + calcTax(o.items), 0)) },
                { label: 'Outstanding balances', portal: money0(totalOutstanding), qbo: money0(totalOutstanding) },
              ]}
              bullets={[
                'Alterations queue does not change GL — labor posts when the order closes',
                'Owner view vs staff view on the same orders; no duplicate entry at month-end',
                'Closed month locks to the official QBO statement after you sign off',
              ]}
            />
          </>}

          {/* ── ALTERATIONS ── */}
          {tab === 'alterations' && <>
            <div className="kpi-row">
              <Kpi k="Pending"  v={alterationsPending.length} sub="not yet complete" color={AMBER} />
              <Kpi k="Complete" v={ORDERS.filter(o => o.alterations && o.alterationsDone).length} sub="finished" color={GREEN} />
            </div>
            <div style={{ background: '#0E2138', border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>
                  <th style={hcell()}>Order</th><th style={hcell()}>Customer</th>
                  <th style={hcell()}>Due Date</th><th style={hcell()}>Notes</th>
                  <th style={hcell('center')}>Status</th>
                </tr></thead>
                <tbody>{ORDERS.filter(o => o.alterations).map((o, i) => (
                  <tr key={o.id} style={{ background: i % 2 ? '#0E2138' : '#0E2138' }}>
                    <td style={cell('left', { fontFamily: mono, fontSize: '12px', color: MUTED })}>{o.id}</td>
                    <td style={cell('left', { fontWeight: 600 })}>{o.firstName} {o.lastName}</td>
                    <td style={cell('left', { color: MUTED })}>{o.alterationsDue ? fmtDate(o.alterationsDue) : '—'}</td>
                    <td style={cell('left', { color: MUTED, fontSize: '12px' })}>{o.notes || '—'}</td>
                    <td style={{ ...cell('center') }}>
                      <span style={{ background: o.alterationsDone ? GREEN + '20' : AMBER + '20', color: o.alterationsDone ? GREEN : AMBER, padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500 }}>
                        {o.alterationsDone ? 'Complete' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </>}
        </main>
      </div>
    </>
  )
}
