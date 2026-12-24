import { useState, Fragment } from 'react'
import Head from 'next/head'
import DemoFontLinks from '../components/DemoFontLinks'
import DemoLobby from '../components/DemoLobby'
import DemoBooksPanel from '../components/DemoBooksPanel'
import OnePortalBrief from '../components/samples/OnePortalBrief'
import { Stages } from '../components/samples/TradePictures'
import { DEMO_HEAD, DEMO_MONO, DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI } from '../lib/demoFonts'

// ─────────────────────────────────────────────────────────────────────────
// Bespoke sample dashboard for an SBA loan broker. Front page = lead pipeline
// (follow-ups vs. first calls). Deals tab = disbursed loans (amount, rate,
// maturity, client contact). Financials = fees brought in. Interactive sample.
// A demo / relationship-builder by JK No Jokes Financials.
// ─────────────────────────────────────────────────────────────────────────

const DARK = '#050F1C', NAVY = '#050F1C', GREEN = '#5FD39A', BG = '#081627'
const INK = '#F3F6FB', MUTED = '#A6B5CA', FAINT = '#8492A8', RED = '#F0A08C', CARD = '#0E2138'
const BOOK = 'https://calendly.com/jk-jknojokes/30min'
const BIZ = 'Riverbank Funding'

const usd0 = (n) => '$' + Math.round(Math.abs(n)).toLocaleString('en-US')
const fmtDate = (s) => { if (!s) return '—'; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString([], { month: 'short', year: 'numeric' }) }

const SEED_LEADS = [
  { id: 1, name: 'Maria Gonzalez', business: 'Gonzalez Auto Body', contact: '(732) 555-0142', stage: 'followup', last: '3 days ago', note: 'Wants $350k for a 2nd location — sending docs' },
  { id: 2, name: 'Dave Kim', business: "Kim's Hardware", contact: 'dave@kimhardware.com', stage: 'followup', last: '1 week ago', note: 'Refi existing debt, ~$180k' },
  { id: 3, name: 'Priya Patel', business: 'Sunrise Daycare', contact: '(908) 555-0193', stage: 'followup', last: '2 days ago', note: 'Equipment + buildout, $220k' },
  { id: 4, name: 'Tom Russo', business: 'Russo Landscaping', contact: '(201) 555-0177', stage: 'tocall', note: 'Referral from his bookkeeper, expanding fleet' },
  { id: 5, name: 'Aisha Bell', business: 'Bell Boutique', contact: 'aisha@bellboutique.com', stage: 'tocall', note: 'Website inquiry — startup loan' },
  { id: 6, name: 'Hector Ruiz', business: 'Ruiz Trucking', contact: '(973) 555-0120', stage: 'tocall', note: 'Working-capital line, ~$120k' },
]
const SEED_DEALS = [
  { id: 1, client: 'Hometown Pizza', contact: '(732) 555-0188', amount: 425000, rate: 10.5, maturity: '2034-03-01' },
  { id: 2, client: 'Apex Auto Repair', contact: 'mike@apexauto.com', amount: 180000, rate: 11.25, maturity: '2031-06-15' },
  { id: 3, client: 'Bright Dental', contact: '(908) 555-0166', amount: 610000, rate: 9.75, maturity: '2039-09-01' },
]
const SEED_FEES = [
  { id: 1, source: 'Hometown Pizza', date: '2026-05-01', amount: 8500 },
  { id: 2, source: 'Apex Auto Repair', date: '2026-08-15', amount: 3600 },
  { id: 3, source: 'Bright Dental', date: '2026-11-01', amount: 12200 },
]

export default function SbaLending() {
  const [tab, setTab] = useState('leads')
  const [leads, setLeads] = useState(SEED_LEADS)
  const [deals, setDeals] = useState(SEED_DEALS)
  const [fees, setFees] = useState(SEED_FEES)
  const [addingLead, setAddingLead] = useState(false)
  const [addingDeal, setAddingDeal] = useState(false)
  const [addingFee, setAddingFee] = useState(false)
  const [lf, setLf] = useState({ name: '', business: '', contact: '', note: '' })
  const [df, setDf] = useState({ client: '', contact: '', amount: '', rate: '', maturity: '' })
  const [ff, setFf] = useState({ source: '', amount: '', date: '' })

  const toCall = leads.filter((l) => l.stage === 'tocall')
  const followUp = leads.filter((l) => l.stage === 'followup')
  const disbursed = deals.reduce((s, d) => s + Number(d.amount || 0), 0)
  const weightedAvgRate =
    disbursed > 0
      ? (deals.reduce((s, d) => s + Number(d.amount || 0) * Number(d.rate || 0), 0) / disbursed).toFixed(2) + '%'
      : '—'
  const feesYtd = fees.reduce((s, f) => s + Number(f.amount || 0), 0)

  const markCalled = (id) => setLeads((p) => p.map((l) => (l.id === id ? { ...l, stage: 'followup', last: 'just now' } : l)))
  const addLead = () => { if (!lf.name) return; setLeads([{ id: Date.now(), stage: 'tocall', ...lf }, ...leads]); setLf({ name: '', business: '', contact: '', note: '' }); setAddingLead(false) }
  const addDeal = () => { if (!df.client || !df.amount) return; setDeals([{ id: Date.now(), client: df.client, contact: df.contact, amount: Number(df.amount), rate: Number(df.rate || 0), maturity: df.maturity }, ...deals]); setDf({ client: '', contact: '', amount: '', rate: '', maturity: '' }); setAddingDeal(false) }
  const addFee = () => { if (!ff.amount) return; setFees([{ id: Date.now(), source: ff.source || 'Fee', date: ff.date || new Date().toISOString().slice(0, 10), amount: Number(ff.amount) }, ...fees]); setFf({ source: '', amount: '', date: '' }); setAddingFee(false) }

  const tabs = [{ id: 'leads', label: 'Leads' }, { id: 'deals', label: 'Deals' }, { id: 'financials', label: 'Fees & books' }]
  const serif = { fontFamily: DEMO_HEAD }
  const lbl = { fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1.5px', color: FAINT }
  const card = { background: CARD, border: '1px solid #1D3350', borderRadius: '4px', padding: '16px' }
  const th = { fontFamily: DEMO_MONO, fontSize: '8px', letterSpacing: '1px', color: FAINT, textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #1D3350' }
  const td = { fontSize: '12px', color: INK, padding: '9px 10px', borderBottom: '1px solid #1D3350', verticalAlign: 'top' }
  const inp = { width: '100%', padding: '9px 10px', fontSize: '13px', fontFamily: DEMO_UI, border: '1px solid #1D3350', borderRadius: '4px', background: '#0E2138', color: INK, outline: 'none' }

  const Kpi = ({ k, v, sub, color }) => (
    <div style={{ flex: 1, minWidth: '150px', padding: '4px 0' }}>
      <div style={lbl}>{k}</div>
      <div style={{ ...serif, fontSize: '26px', fontWeight: 600, color: INK, lineHeight: 1.1, marginTop: '4px' }}>{v}</div>
      {sub && <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: color || MUTED, marginTop: '4px' }}>{sub}</div>}
    </div>
  )
  const addBtn = (on, setOn) => ({ background: on ? '#0B1B2F' : GREEN, color: on ? MUTED : '#fff', border: 'none', borderRadius: '4px', padding: '9px 14px', fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1px', cursor: 'pointer' })

  return (
    <>
      <Head>
        <title>{BIZ} — Pipeline Dashboard Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        <style>{`*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}html{overflow-x:hidden}html body{background:${BG}}::placeholder{color:#8492A8}
          .sb-shell{display:flex;min-height:100vh;min-width:0;max-width:100%;overflow-x:hidden}
          .sb-side{width:200px;flex-shrink:0;background:${DARK};display:flex;flex-direction:column;padding:20px 12px;position:sticky;top:0;height:100vh;overflow-y:auto}
          .sb-nav-btn{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:4px;border:none;background:transparent;color:#A6B5CA;font-family:${DEMO_UI};font-size:13px;cursor:pointer;margin-bottom:2px}
          .sb-nav-btn:hover{background:rgba(255,255,255,.06);color:#D3DCE9}
          .sb-nav-btn.on{background:rgba(255,255,255,.09);color:#fff}
          .sb-main{flex:1;min-width:0;padding:28px 28px 60px;max-width:100%;overflow-x:hidden}
          .bl-mtabs{display:none;position:sticky;z-index:18;background:${CARD};border-bottom:1px solid #1D3350;padding:8px 12px;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;width:100%;max-width:100%;scrollbar-width:none;margin-bottom:16px}
          .bl-mtabs::-webkit-scrollbar{display:none}
          .bl-mtabs::after{content:'';flex:0 0 8px}
          .bl-mtab{flex-shrink:0;border:1px solid #1D3350;border-radius:999px;padding:8px 16px;font-size:13px;font-weight:500;font-family:${DEMO_UI};cursor:pointer;background:${CARD};color:${MUTED};white-space:nowrap}
          .bl-mtab.on{background:#0B1B2F;border-color:${GREEN};color:${INK};font-weight:600}
          @media(max-width:640px){
            .sb-side{display:none}
            .sb-main{padding:16px 14px 48px}
            .sb-page-head{margin-bottom:12px!important}
            .bl-mtabs{display:flex;top:var(--demo-lobby-h, 56px)}
            .bl-mtab{padding:8px 12px;font-size:12px}
            .sb-kpi-row>div{flex:1 1 calc(50% - 6px)!important;min-width:0!important}
          }`}</style>
      </Head>

      <DemoLobby />

      <div className={`sb-shell ${DEMO_PORTAL_ROOT_CLASS}`} style={{ ['--demo-lobby-h']: '56px' }}>
        <aside className="sb-side">
          <div style={{ paddingBottom: '20px' }}>
            <div style={{ fontFamily: DEMO_HEAD, fontSize: '16px', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>Riverbank<br />Funding</div>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: '#8DB8FF', letterSpacing: '0', marginTop: '4px' }}>Loan dashboard</div>
          </div>
          <nav style={{ flex: 1 }}>
            {tabs.map(t => (
              <button key={t.id} className={`sb-nav-btn${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </nav>
          <div style={{ borderTop: '1px solid #8DB8FF', paddingTop: '14px', marginTop: '8px' }}>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: '#8DB8FF', lineHeight: 1.6 }}>
              SAMPLE DASHBOARD<br /><span style={{ color: GREEN }}>JK No Jokes Financials</span>
            </div>
            <a href={BOOK} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '10px', background: '#F3F6FB', color: '#07142A', textDecoration: 'none', borderRadius: '4px', padding: '7px 12px', fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1px' }}>Book a call</a>
          </div>
        </aside>

        <main className="sb-main">
          <div className="sb-page-head" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px', flexWrap:'wrap', gap:'8px' }}>
            <div>
              <div style={{ fontFamily:'Inter, system-ui, sans-serif', fontSize:'12px', color:FAINT, letterSpacing: '0', textTransform: 'none', marginBottom:'3px' }}>December 2026 · as of Dec 15</div>
              <div style={{ fontFamily: DEMO_HEAD, fontSize:'22px', fontWeight:600, color:INK }}>{tabs.find(t=>t.id===tab)?.label || 'Dashboard'}</div>
            </div>
            <div style={{ fontFamily:'Inter, system-ui, sans-serif', fontSize:'12px', color:FAINT, background:'#0B1B2F', padding:'5px 12px', borderRadius:'20px' }}>Sample · JK No Jokes</div>
          </div>
          <div className="bl-mtabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" className={`bl-mtab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

        {/* LEADS */}
        {tab === 'leads' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <OnePortalBrief
              theme={{ accent: NAVY, ink: INK, muted: MUTED, border: '#1D3350', head: DEMO_HEAD, mono: DEMO_MONO, ui: DEMO_UI, good: GREEN, warn: RED, soft: '#0B1B2F' }}
              date="Tuesday, December 15 · 7:05 AM"
              title={`${deals.length} loans funded. ${toCall.length} new leads to call.`}
              pictureFirst
              picture={
                <Stages
                  title="From lead to funded"
                  note="From the website form, referrals and the loan files"
                  stages={[
                    { name: 'New leads', sub: `${toCall.length} to call`, items: toCall.slice(0, 3).map((l) => ({ a: l.name, b: l.business })) },
                    { name: 'Following up', sub: `${followUp.length} in talks`, items: followUp.slice(0, 3).map((l) => ({ a: l.name, b: `${l.business} · spoke ${l.last}` })) },
                    { name: 'Funded', sub: usd0(disbursed), on: true, items: deals.slice(0, 3).map((d) => ({ a: d.client, b: `${usd0(d.amount)} at ${d.rate}%` })) },
                  ]}
                />
              }
              sources={[
                { name: 'Website and referrals', synced: 'Live', detail: `${toCall.length} new leads nobody has called yet` },
                { name: 'Loan files', synced: '6:10 AM', detail: `${deals.length} loans funded, ${usd0(disbursed)}` },
                { name: 'QuickBooks', synced: '6:12 AM', detail: 'November closed. December open.' },
                { name: 'Phone line', synced: 'Live', detail: '8 calls yesterday, 1 missed' },
              ]}
              numbers={[
                { label: 'Loans funded', value: usd0(disbursed), from: `${deals.length} loans · loan files` },
                { label: 'New leads to call', value: String(toCall.length), from: 'website and referrals' },
                { label: 'Follow-ups today', value: String(followUp.length), from: 'already spoken to once' },
                { label: 'Fees this year', value: usd0(feesYtd), from: 'QuickBooks', tone: 'good' },
              ]}
              attention={[
                { from: 'Phone + leads', text: 'Hector Ruiz called at 4:50 PM yesterday. Call him first', why: 'Ruiz Trucking wants a working-capital line. This would be the first call.', amount: '$120k', tone: 'warn' },
                { from: 'Leads', text: 'Maria Gonzalez is sending documents', why: 'Gonzalez Auto Body, second location. She said so 3 days ago, so a nudge is due.', amount: '$350k' },
                { from: 'Leads', text: "Dave Kim is due a follow-up", why: "Kim's Hardware wants to refinance existing debt. Last spoke a week ago.", amount: '$180k' },
                { from: 'Loans + books', text: 'The Bright Dental fee is in the bank and matched', why: 'It was booked against the right loan. Nothing for you to do.', amount: '$12,200' },
              ]}
              chat={{
                time: 'Today 7:02 AM',
                q: 'who do I call first today?',
                a: ['Hector Ruiz, Ruiz Trucking. Called you yesterday at 4:50 PM.', 'Then Maria Gonzalez: $350k, documents still not in.'],
                source: 'From your leads and the phone line',
              }}
              match={{
                title: 'Fees this year on this screen agree with QuickBooks',
                note: 'The two are compared every night. The Fees and books tab shows each one.',
                portal: usd0(feesYtd),
                books: usd0(feesYtd),
              }}
            />
            <div className="sb-kpi-row" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Kpi k="To call" v={toCall.length} sub="First contact" color={GREEN} />
              <Kpi k="Follow-ups due" v={followUp.length} sub="Already called" color={NAVY} />
              <Kpi k="Loans disbursed" v={deals.length} sub={usd0(disbursed)} />
              <Kpi k="Fees (YTD)" v={usd0(feesYtd)} sub="Brought in" color={GREEN} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setAddingLead((a) => !a)} style={addBtn(addingLead)}>{addingLead ? '✕ CANCEL' : '+ NEW LEAD'}</button>
            </div>
            {addingLead && (
              <div style={{ ...card, background: '#0E2138', border: '1px dashed #1D3350' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '10px' }}>
                  <input style={inp} placeholder="Name" value={lf.name} onChange={(e) => setLf({ ...lf, name: e.target.value })} />
                  <input style={inp} placeholder="Business" value={lf.business} onChange={(e) => setLf({ ...lf, business: e.target.value })} />
                  <input style={inp} placeholder="Phone or email" value={lf.contact} onChange={(e) => setLf({ ...lf, contact: e.target.value })} />
                  <input style={inp} placeholder="Note (what they need)" value={lf.note} onChange={(e) => setLf({ ...lf, note: e.target.value })} />
                </div>
                <button onClick={addLead} style={{ marginTop: '12px', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '10px 18px', fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1px', cursor: 'pointer' }}>ADD TO "To call" →</button>
              </div>
            )}

            {/* To call — first contact */}
            <div style={card}>
              <div style={{ ...serif, fontSize: '19px', fontWeight: 600, color: INK }}>To call <span style={{ fontSize: '13px', color: MUTED }}>({toCall.length})</span></div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '620px' }}>
                  <thead><tr>{['LEAD', 'CONTACT', 'NOTE', ''].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {toCall.length === 0 && <tr><td colSpan={4} style={{ ...td, color: MUTED }}>All caught up — no first-calls waiting.</td></tr>}
                    {toCall.map((l) => (
                      <tr key={l.id}>
                        <td style={td}><div style={{ fontWeight: 600 }}>{l.name}</div><div style={{ color: MUTED, fontSize: '12px' }}>{l.business}</div></td>
                        <td style={{ ...td, color: MUTED, fontFamily: DEMO_MONO, fontSize: '12px' }}>{l.contact}</td>
                        <td style={{ ...td, color: MUTED }}>{l.note}</td>
                        <td style={{ ...td, textAlign: 'right' }}><button onClick={() => markCalled(l.id)} style={{ background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '6px 12px', fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1px', cursor: 'pointer', whiteSpace: 'nowrap' }}>✓ CALLED</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Follow up */}
            <div style={card}>
              <div style={{ ...serif, fontSize: '19px', fontWeight: 600, color: INK, marginBottom: '10px' }}>Follow up <span style={{ fontSize: '13px', color: MUTED }}>({followUp.length})</span></div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '620px' }}>
                  <thead><tr>{['LEAD', 'CONTACT', 'Last spoke', 'NOTE'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {followUp.length === 0 && <tr><td colSpan={4} style={{ ...td, color: MUTED }}>No follow-ups yet.</td></tr>}
                    {followUp.map((l) => (
                      <tr key={l.id}>
                        <td style={td}><div style={{ fontWeight: 600 }}>{l.name}</div><div style={{ color: MUTED, fontSize: '12px' }}>{l.business}</div></td>
                        <td style={{ ...td, color: MUTED, fontFamily: DEMO_MONO, fontSize: '12px' }}>{l.contact}</td>
                        <td style={{ ...td, color: MUTED, fontFamily: DEMO_MONO, fontSize: '12px' }}>{l.last}</td>
                        <td style={{ ...td, color: MUTED }}>{l.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* DEALS */}
        {tab === 'deals' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="sb-kpi-row" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Kpi k="Loans disbursed" v={deals.length} sub="Active" />
              <Kpi k="Total disbursed" v={usd0(disbursed)} sub="Across all deals" color={GREEN} />
              <Kpi k="Avg rate" v={weightedAvgRate} />
            </div>
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <div><div style={{ ...serif, fontSize: '20px', fontWeight: 600, color: INK }}>Disbursed loans</div><div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED }}>Funded deals</div></div>
                <button onClick={() => setAddingDeal((a) => !a)} style={addBtn(addingDeal)}>{addingDeal ? '✕ CANCEL' : '+ NEW DEAL'}</button>
              </div>
              {addingDeal && (
                <div style={{ background: '#0E2138', border: '1px dashed #1D3350', borderRadius: '4px', padding: '14px', marginBottom: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '10px' }}>
                    <input style={inp} placeholder="Client / business" value={df.client} onChange={(e) => setDf({ ...df, client: e.target.value })} />
                    <input style={inp} placeholder="Contact (phone/email)" value={df.contact} onChange={(e) => setDf({ ...df, contact: e.target.value })} />
                    <input style={inp} type="number" placeholder="Loan amount $" value={df.amount} onChange={(e) => setDf({ ...df, amount: e.target.value })} />
                    <input style={inp} type="number" step="0.01" placeholder="Interest %" value={df.rate} onChange={(e) => setDf({ ...df, rate: e.target.value })} />
                    <input style={inp} type="date" placeholder="Maturity" value={df.maturity} onChange={(e) => setDf({ ...df, maturity: e.target.value })} />
                  </div>
                  <button onClick={addDeal} style={{ marginTop: '12px', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '10px 18px', fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1px', cursor: 'pointer' }}>ADD DEAL →</button>
                </div>
              )}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
                  <thead><tr>{['CLIENT', 'CONTACT', 'AMOUNT', 'RATE', 'MATURITY'].map((h, i) => <th key={h} style={{ ...th, textAlign: i >= 2 && i <= 3 ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {deals.map((d) => (
                      <tr key={d.id}>
                        <td style={{ ...td, fontWeight: 600 }}>{d.client}</td>
                        <td style={{ ...td, color: MUTED, fontFamily: DEMO_MONO, fontSize: '12px' }}>{d.contact || '—'}</td>
                        <td style={{ ...td, textAlign: 'right', fontFamily: DEMO_MONO }}>{usd0(d.amount)}</td>
                        <td style={{ ...td, textAlign: 'right', fontFamily: DEMO_MONO }}>{d.rate ? d.rate + '%' : '—'}</td>
                        <td style={{ ...td, fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED }}>{fmtDate(d.maturity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* FEES */}
        {tab === 'financials' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="sb-kpi-row" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Kpi k="Fees (YTD)" v={usd0(feesYtd)} sub="Total brought in" color={GREEN} />
              <Kpi k="Deals closed" v={fees.length} sub="Fee-earning" />
              <Kpi k="Avg fee" v={fees.length ? usd0(feesYtd / fees.length) : '—'} sub="Per deal" />
            </div>
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <div><div style={{ ...serif, fontSize: '20px', fontWeight: 600, color: INK }}>Fees brought in</div><div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED }}>Fees this year</div></div>
                <button onClick={() => setAddingFee((a) => !a)} style={addBtn(addingFee)}>{addingFee ? '✕ CANCEL' : '+ ADD FEE'}</button>
              </div>
              {addingFee && (
                <div style={{ background: '#0E2138', border: '1px dashed #1D3350', borderRadius: '4px', padding: '14px', marginBottom: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '10px' }}>
                    <input style={inp} placeholder="Source / client" value={ff.source} onChange={(e) => setFf({ ...ff, source: e.target.value })} />
                    <input style={inp} type="number" placeholder="Fee $" value={ff.amount} onChange={(e) => setFf({ ...ff, amount: e.target.value })} />
                    <input style={inp} type="date" value={ff.date} onChange={(e) => setFf({ ...ff, date: e.target.value })} />
                  </div>
                  <button onClick={addFee} style={{ marginTop: '12px', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '10px 18px', fontFamily: DEMO_MONO, fontSize: '12px', letterSpacing: '1px', cursor: 'pointer' }}>ADD FEE →</button>
                </div>
              )}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '440px' }}>
                  <thead><tr>{['SOURCE', 'DATE', 'FEE'].map((h, i) => <th key={h} style={{ ...th, textAlign: i === 2 ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {fees.map((f) => (
                      <tr key={f.id}>
                        <td style={{ ...td, fontWeight: 600 }}>{f.source}</td>
                        <td style={{ ...td, color: MUTED, fontFamily: DEMO_MONO, fontSize: '12px' }}>{fmtDate(f.date)}</td>
                        <td style={{ ...td, textAlign: 'right', fontFamily: DEMO_MONO, color: GREEN, fontWeight: 600 }}>{usd0(f.amount)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={2} style={{ ...td, textAlign: 'right', fontWeight: 600, fontFamily: DEMO_MONO, borderTop: '2px solid #1D3350' }}>Total fees YTD</td>
                      <td style={{ ...td, textAlign: 'right', fontWeight: 600, fontFamily: DEMO_MONO, color: GREEN, borderTop: '2px solid #1D3350' }}>{usd0(feesYtd)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <DemoBooksPanel
              headFont={DEMO_HEAD}
              monoFont={DEMO_MONO}
              ink={INK}
              muted={MUTED}
              green={GREEN}
              border="#1D3350"
              title="Fee income vs QuickBooks"
              intro="Fees sync to QuickBooks nightly."
              rows={[
                { label: 'Fees logged (portal)', portal: usd0(feesYtd), qbo: usd0(feesYtd) },
                { label: 'Fees earned this year', portal: usd0(feesYtd), qbo: usd0(feesYtd) },
                { label: 'Open pipeline (not in GL)', portal: usd0(0), qbo: '—' },
              ]}
              footnote=""
            />
          </div>
        )}

        <p style={{ marginTop: '28px', fontSize: '14px', color: MUTED, lineHeight: 1.6 }}>
          Your borrowers need clean books to qualify. I build these portals and clean up the books.{' '}
          <a href={BOOK} target="_blank" rel="noopener noreferrer" style={{ color: GREEN, fontWeight: 600 }}>Book a call</a>.
        </p>
        </main>
      </div>
    </>
  )
}
