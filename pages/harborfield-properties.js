import { useState } from 'react'
import Head from 'next/head'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI, DEMO_HEAD, DEMO_MONO } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'
import DemoBooksPanel from '../components/DemoBooksPanel'
import OnePortalBrief from '../components/samples/OnePortalBrief'

const BIZ = 'Harborfield Residential'
const SIDEBAR = '#1E2A35', ACCENT = '#4A7BA8', BG = '#F4F6F8', BORDER = '#D8DEE6'
const INK = '#1A2430', MUTED = '#5C6B7A', GREEN = '#1E7A4A', RED = '#C0392B', AMBER = '#B8860B'

const money = (n) => '$' + Math.round(n).toLocaleString()
const fmtPct = (n) => n.toFixed(1) + '%'

const NAV = [
  { id: 'today', label: 'Today' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'delinquent', label: 'Delinquency' },
  { id: 'owners', label: 'Owner statements' },
  { id: 'financials', label: 'Books' },
]

const PROPERTIES = [
  { name: 'Pine Gardens Apts', units: 24, owner: 'Radcliffe LP', rentRoll: 42800, delinquent: 950, vacancy: 1, status: 'ok' },
  { name: 'Bayside Court', units: 12, owner: 'Marino Group', rentRoll: 26400, delinquent: 4300, vacancy: 2, status: 'alert' },
  { name: 'Main St mixed-use', units: 8, owner: '88 Main LLC', rentRoll: 19800, delinquent: 650, vacancy: 0, status: 'ok' },
  { name: 'Cedar Ln homes', units: 9, owner: 'Cedar Lane Homes LLC', rentRoll: 24600, delinquent: 1450, vacancy: 1, status: 'watch' },
  { name: 'Hooper Ave 4-plex', units: 4, owner: 'T. Vance', rentRoll: 8900, delinquent: 0, vacancy: 0, status: 'ok' },
]

const DELINQUENT = [
  { unit: 'Bayside Court #7', tenant: 'M. Ortega', days: 41, owed: 2850, step: 'Filing prep', contact: 'Called twice Dec 14, not returned' },
  { unit: 'Bayside Court #11', tenant: 'K. Walsh', days: 35, owed: 1450, step: 'Notice served', contact: 'Notice delivered Dec 9' },
  { unit: 'Pine Gardens #14', tenant: 'S. Patel', days: 18, owed: 950, step: 'Payment plan', contact: 'Paid $475 Dec 11, next due Dec 24' },
  { unit: 'Cedar Ln, house 4', tenant: 'R. Dunne', days: 12, owed: 800, step: 'Reminder sent', contact: 'Texted Dec 12, said Friday' },
  { unit: 'Cedar Ln, house 7', tenant: 'J. Abara', days: 12, owed: 650, step: 'Reminder sent', contact: 'Texted Dec 12, no reply' },
  { unit: 'Main St #3', tenant: 'L. Chen', days: 9, owed: 650, step: 'Reminder sent', contact: 'Spoke Dec 14, paying on the 18th' },
]

const OWNERS = [
  { name: 'Radcliffe LP', props: 'Pine Gardens · 24 units', collected: 41850, repairs: 4820, feePct: 8 },
  { name: 'Marino Group', props: 'Bayside Court · 12 townhomes', collected: 22100, repairs: 3120, feePct: 8 },
  { name: '88 Main LLC', props: 'Main St mixed-use', collected: 19150, repairs: 1450, feePct: 8 },
  { name: 'Cedar Lane Homes LLC', props: 'Cedar Ln · 9 houses', collected: 23150, repairs: 2210, feePct: 8 },
  { name: 'T. Vance', props: 'Hooper Ave 4-plex', collected: 8900, repairs: 640, feePct: 9 },
]

const feeOf = (o) => Math.round(o.collected * o.feePct / 100)
const netOf = (o) => o.collected - o.repairs - feeOf(o)
const MGMT_FEES = OWNERS.reduce((s, o) => s + feeOf(o), 0)
const LEASING_FEES = 1849
const BOOKS_REV = MGMT_FEES + LEASING_FEES
const OWNER_PAYOUTS = OWNERS.reduce((s, o) => s + netOf(o), 0)
const REPAIRS_TOTAL = OWNERS.reduce((s, o) => s + o.repairs, 0)
const BOOKS_EXP = 8780
const BOOKS_NET = BOOKS_REV - BOOKS_EXP
const BOOKS_RENTAL_COLLECTED = 115150

const totalRoll = PROPERTIES.reduce((s, p) => s + p.rentRoll, 0)
const totalDelinquent = PROPERTIES.reduce((s, p) => s + p.delinquent, 0)
const collectedPct = ((totalRoll - totalDelinquent) / totalRoll) * 100
const baysideDelinquent = PROPERTIES.find((p) => p.name === 'Bayside Court').delinquent
const totalVacant = PROPERTIES.reduce((s, p) => s + p.vacancy, 0)
const totalDoors = PROPERTIES.reduce((s, p) => s + p.units, 0)

export default function HarborfieldProperties() {
  const [tab, setTab] = useState('today')
  const [expanded, setExpanded] = useState(null)

  const hcell = { padding: '7px 12px', fontSize: '9px', color: MUTED, background: '#EEF2F6', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', borderBottom: `1px solid ${BORDER}`, fontFamily: DEMO_UI }
  const cell = (extra = {}) => ({ padding: '10px 12px', borderBottom: `1px solid #E8EDF2`, color: INK, fontSize: '13px', fontFamily: DEMO_UI, ...extra })

  const Kpi = ({ k, v, sub, color }) => (
    <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '16px 18px', flex: 1, minWidth: '140px' }}>
      <div style={{ fontFamily: DEMO_MONO, fontSize: '9px', color: MUTED, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>{k}</div>
      <div style={{ fontFamily: DEMO_HEAD, fontSize: '26px', fontWeight: 600, color: color || INK, lineHeight: 1 }}>{v}</div>
      {sub && <div style={{ fontFamily: DEMO_MONO, fontSize: '10px', color: MUTED, marginTop: '4px' }}>{sub}</div>}
    </div>
  )

  return (
    <>
      <Head>
        <title>{BIZ} — Property Management Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: `
        *{box-sizing:border-box;margin:0;padding:0}
        ${DEMO_RENDER_HINTS}
        body{background:${BG};color:${INK}}
        .shell{display:flex;min-height:100vh;width:100%;max-width:100%;min-width:0}
        .side{width:210px;flex-shrink:0;background:${SIDEBAR};display:flex;flex-direction:column;padding:22px 12px;position:sticky;top:0;height:100vh;overflow-y:auto}
        .main{flex:1;min-width:0;max-width:100%;padding:28px 32px 60px;overflow-y:auto;overflow-x:visible}
        .table-card{background:#fff;border:1px solid ${BORDER};border-radius:8px;max-width:100%;min-width:0}
        .table-scroll{width:100%;max-width:100%;min-width:0;overflow-x:auto;-webkit-overflow-scrolling:touch}
        .nbtn{display:block;width:100%;text-align:left;padding:9px 13px;border-radius:7px;border:none;background:transparent;color:#8a9aa8;font-family:${DEMO_UI};font-size:13px;font-weight:500;cursor:pointer;margin-bottom:2px}
        .nbtn:hover{background:rgba(255,255,255,.06);color:#ddd}
        .nbtn.on{background:rgba(255,255,255,.09);color:#fff;box-shadow:inset 3px 0 0 ${ACCENT}}
        .kpi-row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px}
        .mobilenav{display:none}
        @media(max-width:700px){
          .side{display:none}
          .main{padding:16px 14px 48px}
          .mobilenav{display:flex;overflow-x:auto;gap:2px;padding:8px 10px;background:${SIDEBAR};position:sticky;top:var(--demo-lobby-h, 56px);z-index:9;-webkit-overflow-scrolling:touch;scrollbar-width:none}
          .mobilenav::-webkit-scrollbar{display:none}
          .mobilenav::after{content:"";flex:0 0 8px}
          .mobilenav button{flex-shrink:0;border:none;background:transparent;color:#8a9aa8;font-family:${DEMO_UI};font-size:12px;font-weight:500;padding:8px 12px;border-radius:6px;cursor:pointer;white-space:nowrap}
          .mobilenav button.on{background:rgba(255,255,255,.1);color:#fff;box-shadow:inset 0 -2px 0 ${ACCENT}}
        }
      ` }} />

      <DemoLobby />

      <div className="mobilenav" style={{ ['--demo-lobby-h']: '56px' }}>
        {NAV.map((n) => (
          <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => setTab(n.id)}>{n.label}</button>
        ))}
      </div>

      <div className={`shell ${DEMO_PORTAL_ROOT_CLASS}`}>
        <aside className="side">
          <div style={{ paddingBottom: '20px', borderBottom: '1px solid rgba(255,255,255,.08)', marginBottom: '16px' }}>
            <div style={{ fontFamily: DEMO_HEAD, fontSize: '17px', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>Harborfield<br />Residential</div>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '9px', color: ACCENT, letterSpacing: '.16em', marginTop: '5px' }}>PROPERTY MANAGEMENT</div>
          </div>
          <nav style={{ flex: 1 }}>
            {NAV.map((n) => (
              <button key={n.id} className={`nbtn${tab === n.id ? ' on' : ''}`} onClick={() => setTab(n.id)}>{n.label}</button>
            ))}
          </nav>
          <div style={{ borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: '14px', fontFamily: DEMO_MONO, fontSize: '9px', color: '#5a6a78', lineHeight: 1.7 }}>
            SAMPLE PORTAL<br /><span style={{ color: ACCENT }}>JK No Jokes Financials</span>
          </div>
        </aside>

        <main className="main">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ fontFamily: DEMO_MONO, fontSize: '9px', color: MUTED, letterSpacing: '.1em', textTransform: 'uppercase' }}>December 2026 · as of Dec 15</div>
              {tab !== 'today' && <div style={{ fontFamily: DEMO_HEAD, fontSize: '22px', fontWeight: 600 }}>{NAV.find((n) => n.id === tab)?.label}</div>}
            </div>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '10px', color: MUTED, background: '#E8EDF2', padding: '5px 12px', borderRadius: '20px' }}>Sample · JK No Jokes</div>
          </div>

          {tab === 'today' && (
            <OnePortalBrief
              theme={{ accent: ACCENT, ink: INK, muted: MUTED, border: BORDER, head: DEMO_HEAD, mono: DEMO_MONO, ui: DEMO_UI, good: GREEN, warn: RED, soft: '#EEF2F6' }}
              date="Tuesday, December 15 · 7:05 AM"
              title="Rent, repairs, the books and the phone, on one screen"
              sources={[
                { name: 'Rent payments', synced: '6:10 AM', detail: `${totalDoors - totalVacant - DELINQUENT.length} of ${totalDoors - totalVacant} tenants paid for December` },
                { name: 'Repair bills', synced: '6:10 AM', detail: `14 bills this month, ${money(REPAIRS_TOTAL)}, each tied to a unit` },
                { name: 'QuickBooks', synced: '6:12 AM', detail: 'November closed. December open.' },
                { name: 'Phone line', synced: 'Live', detail: '9 calls yesterday, 2 not returned' },
              ]}
              numbers={[
                { label: 'Rent collected', value: money(totalRoll - totalDelinquent), from: `of ${money(totalRoll)} due · rent payments`, tone: 'good' },
                { label: 'Still owed', value: money(totalDelinquent), from: `${DELINQUENT.length} tenants · rent payments`, tone: 'warn' },
                { label: 'Owner payouts ready', value: money(OWNER_PAYOUTS), from: `${OWNERS.length} statements · rent less repairs and fee` },
                { label: 'Your fees this month', value: money(BOOKS_REV), from: 'management and leasing · QuickBooks' },
              ]}
              attention={[
                { from: 'Phone + rent', text: 'M. Ortega called twice yesterday and nobody called back', why: 'Bayside Court #7 is 41 days late. The next step on file is filing prep.', amount: '$2,850', tone: 'warn' },
                { from: 'Repair bills', text: 'The plumber billed Bayside Court #4 twice for one visit', why: 'Same date, same amount. Only one is on the owner statement until you say otherwise.', amount: '$385' },
                { from: 'Rent + books', text: 'Two Bayside Court units have sat empty for 34 days', why: 'That is rent the owner is not getting, and a fee you are not earning.', amount: '$4,400/mo' },
                { from: 'Phone', text: 'T. Vance left a voicemail asking for the December statement', why: 'Hooper Ave is fully paid. The statement is ready to send.', amount: money(netOf(OWNERS[OWNERS.length - 1])) },
              ]}
              chat={{
                time: 'Today 7:02 AM',
                q: 'who still owes december rent?',
                a: [`${DELINQUENT.length} tenants, ${money(totalDelinquent)} in total.`, 'Biggest is Bayside Court #7: $2,850, 41 days late.', `Bayside Court is ${money(baysideDelinquent)} of it.`],
                source: 'From rent payments, checked against QuickBooks',
              }}
              match={{
                title: 'December rent on this screen agrees with QuickBooks',
                note: 'The two are compared every night, line by line. The Books tab shows each one.',
                portal: money(BOOKS_RENTAL_COLLECTED),
                books: money(BOOKS_RENTAL_COLLECTED),
              }}
            />
          )}

          {tab === 'portfolio' && (
            <>
              <div className="kpi-row">
                <Kpi k="Rent due" v={money(totalRoll)} sub="December 2026" />
                <Kpi k="Collected" v={money(totalRoll - totalDelinquent)} sub={`${fmtPct(collectedPct)} of rent due`} color={GREEN} />
                <Kpi k="Late" v={money(totalDelinquent)} sub={`${DELINQUENT.length} tenants`} color={RED} />
                <Kpi k="Vacancy" v={fmtPct((totalVacant / totalDoors) * 100)} sub={`${totalVacant} of ${totalDoors} doors`} />
              </div>
              <div className="table-card">
                <div className="table-scroll">
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
                  <thead><tr>
                    <th style={hcell}>Property</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Units</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Rent due</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Collected</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Late</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Vacant</th>
                    <th style={hcell}>Owner</th>
                  </tr></thead>
                  <tbody>
                    {PROPERTIES.map((p) => (
                      <tr key={p.name}>
                        <td style={cell({ fontWeight: 600 })}>{p.name}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO })}>{p.units}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO })}>{money(p.rentRoll)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: GREEN })}>{money(p.rentRoll - p.delinquent)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: p.delinquent > 3000 ? RED : INK, fontWeight: p.delinquent > 3000 ? 600 : 400 })}>{money(p.delinquent)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: p.vacancy ? AMBER : MUTED })}>{p.vacancy || '0'}</td>
                        <td style={cell({ color: MUTED })}>{p.owner}</td>
                      </tr>
                    ))}
                    <tr>
                      <td style={cell({ fontWeight: 700, borderBottom: 'none', background: '#EEF2F6' })}>All properties</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 700, borderBottom: 'none', background: '#EEF2F6' })}>{totalDoors}</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 700, borderBottom: 'none', background: '#EEF2F6' })}>{money(totalRoll)}</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 700, borderBottom: 'none', background: '#EEF2F6' })}>{money(totalRoll - totalDelinquent)}</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 700, borderBottom: 'none', background: '#EEF2F6' })}>{money(totalDelinquent)}</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 700, borderBottom: 'none', background: '#EEF2F6' })}>{totalVacant}</td>
                      <td style={cell({ borderBottom: 'none', background: '#EEF2F6' })} />
                    </tr>
                  </tbody>
                </table>
                </div>
              </div>
            </>
          )}

          {tab === 'delinquent' && (
            <>
              <p style={{ fontSize: '14px', color: MUTED, lineHeight: 1.6, marginBottom: '16px', maxWidth: '560px' }}>
                {money(totalDelinquent)} is late across {DELINQUENT.length} tenants, and {money(baysideDelinquent)} of it is at Bayside Court. Each one shows the next step and the last time anyone reached them.
              </p>
              <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '8px', overflow: 'hidden' }}>
                {DELINQUENT.map((d) => (
                  <div key={d.unit} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '14px 16px', borderBottom: `1px solid #EEF2F6`, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{d.unit}</div>
                      <div style={{ fontSize: '12px', color: MUTED, marginTop: '2px' }}>{d.tenant} · {d.days} days late</div>
                      <div style={{ fontSize: '12px', color: MUTED, marginTop: '2px' }}>{d.contact}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: DEMO_MONO, fontWeight: 600, fontSize: '15px' }}>{money(d.owed)}</div>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: d.days > 30 ? RED : AMBER, marginTop: '2px' }}>{d.step}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'owners' && (
            <>
              <p style={{ fontSize: '14px', color: MUTED, lineHeight: 1.6, marginBottom: '16px', maxWidth: '560px' }}>
                Each statement builds itself: rent that came in, less the repair bills for that building, less your fee. {money(OWNER_PAYOUTS)} goes out to {OWNERS.length} owners this month. Tap one to open it.
              </p>
              {OWNERS.map((o) => {
                const fee = feeOf(o)
                const net = netOf(o)
                const open = expanded === o.name
                return (
                  <div key={o.name} style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '8px', marginBottom: '10px', overflow: 'hidden' }}>
                    <button type="button" onClick={() => setExpanded(open ? null : o.name)} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '14px 16px', cursor: 'pointer', fontFamily: DEMO_UI }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '15px' }}>{o.name}</div>
                          <div style={{ fontSize: '12px', color: MUTED, marginTop: '2px' }}>{o.props}</div>
                        </div>
                        <div style={{ fontFamily: DEMO_MONO, fontWeight: 600, color: GREEN }}>{money(net)} net</div>
                      </div>
                    </button>
                    {open && (
                      <div style={{ padding: '0 16px 14px', fontSize: '13px', color: MUTED, borderTop: `1px solid #EEF2F6` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>Collected</span><span style={{ fontFamily: DEMO_MONO, color: INK }}>{money(o.collected)}</span></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>Repairs</span><span style={{ fontFamily: DEMO_MONO, color: INK }}>−{money(o.repairs)}</span></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span>Management fee ({o.feePct}%)</span><span style={{ fontFamily: DEMO_MONO, color: INK }}>−{money(fee)}</span></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 4px', borderTop: `2px solid ${INK}`, fontWeight: 600, color: INK }}><span>Owner distribution</span><span style={{ fontFamily: DEMO_MONO }}>{money(net)}</span></div>
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          )}

          {tab === 'financials' && (
            <>
              <div className="kpi-row">
                <Kpi k="Your fees this month" v={money(BOOKS_REV)} sub="management + leasing" />
                <Kpi k="Expenses" v={money(BOOKS_EXP)} sub="payroll + maintenance" />
                <Kpi k="Profit" v={money(BOOKS_NET)} sub={`${Math.round(BOOKS_NET / BOOKS_REV * 100)}% margin`} color={GREEN} />
              </div>
              <DemoBooksPanel
                headFont={DEMO_HEAD}
                monoFont={DEMO_MONO}
                ink={INK}
                muted={MUTED}
                green={GREEN}
                border={BORDER}
                title="December so far, checked against QuickBooks"
                intro="Rent comes from the payment system, repairs from the bills, your fees from the statements. Each line is compared with QuickBooks every night."
                rows={[
                  { label: 'Rental income (collected)', portal: money(BOOKS_RENTAL_COLLECTED), qbo: money(BOOKS_RENTAL_COLLECTED) },
                  { label: 'Repairs billed to owners', portal: money(REPAIRS_TOTAL), qbo: money(REPAIRS_TOTAL) },
                  { label: 'Management fees', portal: money(MGMT_FEES), qbo: money(MGMT_FEES) },
                  { label: 'Leasing fees', portal: money(LEASING_FEES), qbo: money(LEASING_FEES) },
                  { label: 'Your operating expenses', portal: money(BOOKS_EXP), qbo: money(BOOKS_EXP) },
                  { label: 'Your profit', portal: money(BOOKS_NET), qbo: money(BOOKS_NET) },
                ]}
                footnote=""
              />
            </>
          )}
        </main>
      </div>
    </>
  )
}
