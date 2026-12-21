import { useState, Fragment } from 'react'
import Head from 'next/head'
import DemoFontLinks from '../components/DemoFontLinks'
import DemoLobby from '../components/DemoLobby'
import OnePortalBrief from '../components/samples/OnePortalBrief'
import { DEMO_HEAD, DEMO_MONO, DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI } from '../lib/demoFonts'

// ─────────────────────────────────────────────────────────────────────────
// Bespoke sample dashboard for an appliance-repair business. Front page is a
// live JOB BOARD: add jobs, assign a tech, and — by expanding a job — log parts
// and labor hours as the work happens. Cost vs. charged = profit per job, live.
// Sample data — a demo by JK No Jokes Financials.
// ─────────────────────────────────────────────────────────────────────────

const DARK = '#1E2A38', BLUE = '#2C6E9B', ORANGE = '#E0813C', BG = '#EEF1F5'
const INK = '#1F2A36', MUTED = '#647082', FAINT = '#97A3B2'
const GREEN = '#2E7D52', RED = '#C0492F', CARD = '#FFFFFF'
const BOOK = 'https://calendly.com/jk-jknojokes/30min'
const BIZ = 'Riverside Appliance Repair'
const TECHS = ['Mike', 'Luis', 'Unassigned']
const LABOR_RATE = 90

const usd0 = (n) => '$' + Math.round(Math.abs(n)).toLocaleString('en-US')

const STATUS = {
  waiting_part: ['#FBE7D3', '#B5651D', 'Waiting for part'],
  scheduled:    ['#E1ECF5', BLUE, 'Going tomorrow'],
  in_progress:  ['#FFF3D6', '#9A7B1E', 'In progress'],
  done:         ['#E1F0E6', GREEN, 'Completed'],
}
const STATUS_OPTS = [
  { v: 'scheduled', l: 'Going tomorrow' },
  { v: 'in_progress', l: 'In progress' },
  { v: 'waiting_part', l: 'Waiting for part' },
  { v: 'done', l: 'Completed' },
]

const SEED = [
  { id: 1, customer: 'Oakwood Apartments', appliance: '3× AC units — not cooling', tech: 'Luis', status: 'in_progress', charged: 1250, lines: [{ type: 'part', desc: 'Run capacitors ×3', cost: 240 }, { type: 'part', desc: 'Contactor', cost: 170 }, { type: 'labor', desc: 'Labor 2.0 hrs', cost: 180 }] },
  { id: 2, customer: 'Diane Foster', appliance: 'Whirlpool fridge — not cooling', tech: 'Mike', status: 'waiting_part', charged: 320, lines: [{ type: 'part', desc: 'Compressor relay', cost: 145 }] },
  { id: 3, customer: "Tony's Diner", appliance: 'Commercial oven — igniter', tech: 'Luis', status: 'in_progress', charged: 410, lines: [{ type: 'part', desc: 'Hot surface igniter', cost: 88 }, { type: 'labor', desc: 'Labor 0.8 hrs', cost: 75 }] },
  { id: 4, customer: 'Greg Patterson', appliance: 'Bosch fridge — ice maker', tech: 'Mike', status: 'waiting_part', charged: 285, lines: [{ type: 'part', desc: 'Ice maker assembly', cost: 95 }] },
  { id: 5, customer: 'Carol Simmons', appliance: 'LG washer — leaking', tech: 'Mike', status: 'scheduled', charged: 240, lines: [] },
  { id: 6, customer: 'Tom Bradley', appliance: 'GE dryer — no heat', tech: 'Luis', status: 'done', charged: 215, lines: [{ type: 'part', desc: 'Heating element', cost: 62 }] },
  { id: 7, customer: 'Ana Delgado', appliance: 'Samsung dishwasher — won’t drain', tech: 'Mike', status: 'done', charged: 180, lines: [{ type: 'part', desc: 'Drain pump', cost: 38 }] },
]

const partsOf = (j) => j.lines.filter((l) => l.type === 'part').reduce((s, l) => s + l.cost, 0)
const laborOf = (j) => j.lines.filter((l) => l.type === 'labor').reduce((s, l) => s + l.cost, 0)
const costOf = (j) => j.lines.reduce((s, l) => s + l.cost, 0)
const profitOf = (j) => Number(j.charged || 0) - costOf(j)

export default function ApplianceRepair() {
  const [tab, setTab] = useState('jobs')
  const [jobs, setJobs] = useState(SEED)
  const [adding, setAdding] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [expandedTech, setExpandedTech] = useState(null)
  const [f, setF] = useState({ customer: '', appliance: '', tech: 'Mike', status: 'scheduled', parts: '', labor: '', charged: '' })
  const [lf, setLf] = useState({ type: 'part', desc: '', cost: '', hours: '' })

  const open = jobs.filter((j) => j.status !== 'done')
  const waiting = jobs.filter((j) => j.status === 'waiting_part')
  const billed = jobs.reduce((s, j) => s + Number(j.charged || 0), 0)
  const totalProfit = jobs.reduce((s, j) => s + profitOf(j), 0)

  const addJob = () => {
    if (!f.customer || !f.appliance) return
    const lines = []
    if (Number(f.parts) > 0) lines.push({ type: 'part', desc: 'Parts', cost: Number(f.parts) })
    if (Number(f.labor) > 0) lines.push({ type: 'labor', desc: 'Labor', cost: Number(f.labor) })
    setJobs([{ id: Date.now(), customer: f.customer, appliance: f.appliance, tech: f.tech, status: f.status, charged: Number(f.charged || 0), lines }, ...jobs])
    setF({ customer: '', appliance: '', tech: 'Mike', status: 'scheduled', parts: '', labor: '', charged: '' })
    setAdding(false)
  }

  const addLine = (id) => {
    let line
    if (lf.type === 'labor') {
      const hrs = Number(lf.hours || 0); if (!hrs) return
      line = { type: 'labor', desc: `Labor ${hrs} hr${hrs === 1 ? '' : 's'}`, cost: +(hrs * LABOR_RATE).toFixed(2) }
    } else {
      const c = Number(lf.cost || 0); if (!lf.desc || !c) return
      line = { type: 'part', desc: lf.desc, cost: c }
    }
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, lines: [...j.lines, line] } : j)))
    setLf({ type: 'part', desc: '', cost: '', hours: '' })
  }

  const tabs = [{ id: 'jobs', label: 'Jobs' }, { id: 'techs', label: 'Techs' }, { id: 'financials', label: 'Financials' }]
  const serif = { fontFamily: DEMO_HEAD }
  const lbl = { fontFamily: DEMO_MONO, fontSize: '9px', letterSpacing: '1.5px', color: FAINT }
  const card = { background: CARD, border: '1px solid #DDE3EA', borderRadius: '6px', padding: '16px' }
  const th = { fontFamily: DEMO_MONO, fontSize: '8px', letterSpacing: '1px', color: FAINT, textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #E2E7ED' }
  const td = { fontSize: '12px', color: INK, padding: '9px 10px', borderBottom: '1px solid #EEF1F5', verticalAlign: 'top' }
  const inp = { width: '100%', padding: '9px 10px', fontSize: '13px', fontFamily: DEMO_UI, border: '1px solid #CFD8E2', borderRadius: '5px', background: '#fff', color: INK, outline: 'none' }
  const inpSm = { padding: '8px 9px', fontSize: '12px', fontFamily: DEMO_UI, border: '1px solid #CFD8E2', borderRadius: '5px', background: '#fff', color: INK, outline: 'none' }

  const Kpi = ({ k, v, sub, color }) => (
    <div style={{ ...card, flex: 1, minWidth: '150px' }}>
      <div style={lbl}>{k}</div>
      <div style={{ ...serif, fontSize: '26px', fontWeight: 600, color: INK, lineHeight: 1.1, marginTop: '4px' }}>{v}</div>
      {sub && <div style={{ fontFamily: DEMO_MONO, fontSize: '10px', color: color || MUTED, marginTop: '4px' }}>{sub}</div>}
    </div>
  )
  const Badge = ({ s }) => { const [bg, fg, t] = STATUS[s]; return <span style={{ background: bg, color: fg, fontFamily: DEMO_MONO, fontSize: '10px', padding: '2px 8px', borderRadius: '3px', whiteSpace: 'nowrap' }}>{t}</span> }

  return (
    <>
      <Head>
        <title>{BIZ} — Job Dashboard Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        <style>{`*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}html{overflow-x:hidden}body{background:${BG}}::placeholder{color:#A8B2BE}
          .ar-shell{display:flex;min-height:100vh;min-width:0;max-width:100%;overflow-x:hidden}
          .ar-side{width:200px;flex-shrink:0;background:${DARK};display:flex;flex-direction:column;padding:20px 12px;position:sticky;top:0;height:100vh;overflow-y:auto}
          .ar-nav-btn{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:6px;border:none;background:transparent;color:#6A7A88;font-family:${DEMO_UI};font-size:13px;cursor:pointer;margin-bottom:2px}
          .ar-nav-btn:hover{background:rgba(255,255,255,.06);color:#ccc}
          .ar-nav-btn.on{background:rgba(255,255,255,.09);color:#fff;box-shadow:inset 3px 0 0 ${ORANGE}}
          .ar-main{flex:1;min-width:0;padding:28px 28px 60px;max-width:100%;overflow-x:hidden}
          .bl-mtabs{display:none;position:sticky;z-index:18;background:${CARD};border-bottom:1px solid #DDE3EA;padding:8px 12px;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;width:100%;max-width:100%;scrollbar-width:none;margin-bottom:16px}
          .bl-mtabs::-webkit-scrollbar{display:none}
          .bl-mtabs::after{content:'';flex:0 0 8px}
          .bl-mtab{flex-shrink:0;border:1px solid #DDE3EA;border-radius:999px;padding:8px 16px;font-size:13px;font-weight:500;font-family:${DEMO_UI};cursor:pointer;background:${CARD};color:${MUTED};white-space:nowrap}
          .bl-mtab.on{background:#FBEDE3;border-color:${ORANGE};color:${INK};font-weight:600}
          @media(max-width:640px){
            .ar-side{display:none}
            .ar-main{padding:16px 14px 48px}
            .ar-page-head{margin-bottom:12px!important}
            .bl-mtabs{display:flex;top:var(--demo-lobby-h, 56px)}
            .bl-mtab{padding:8px 12px;font-size:12px}
            .ar-kpi-row>div{flex:1 1 calc(50% - 6px)!important;min-width:0!important}
          }`}</style>
      </Head>

      <DemoLobby />

      <div className={`ar-shell ${DEMO_PORTAL_ROOT_CLASS}`} style={{ ['--demo-lobby-h']: '56px' }}>
        <aside className="ar-side">
          <div style={{ paddingBottom: '20px' }}>
            <div style={{ fontFamily: DEMO_HEAD, fontSize: '16px', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>Riverside<br />Appliance</div>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '9px', color: ORANGE, letterSpacing: '.18em', marginTop: '4px' }}>REPAIR</div>
          </div>
          <nav style={{ flex: 1 }}>
            {tabs.map(t => (
              <button key={t.id} className={`ar-nav-btn${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </nav>
          <div style={{ borderTop: '1px solid #2A3440', paddingTop: '14px', marginTop: '8px' }}>
            <div style={{ fontFamily: 'DM Mono, monospace', fontSize: '9px', color: '#445058', lineHeight: 1.6 }}>
              SAMPLE DASHBOARD<br /><span style={{ color: ORANGE }}>JK No Jokes Financials</span>
            </div>
            <a href={BOOK} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '10px', background: ORANGE, color: '#fff', textDecoration: 'none', borderRadius: '5px', padding: '7px 12px', fontFamily: 'DM Mono, monospace', fontSize: '10px', letterSpacing: '1px' }}>Book a call</a>
          </div>
        </aside>

        <main className="ar-main">
          <div className="ar-page-head" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px', flexWrap:'wrap', gap:'8px' }}>
            <div>
              <div style={{ fontFamily:'DM Mono, monospace', fontSize:'9px', color:FAINT, letterSpacing:'.1em', textTransform:'uppercase', marginBottom:'3px' }}>December 2026 · as of Dec 15</div>
              <div style={{ fontFamily: DEMO_HEAD, fontSize:'22px', fontWeight:600, color:INK }}>{tabs.find(t=>t.id===tab)?.label || 'Dashboard'}</div>
            </div>
            <div style={{ fontFamily:'DM Mono, monospace', fontSize:'10px', color:FAINT, background:'#EEF1F5', padding:'5px 12px', borderRadius:'20px' }}>Sample · JK No Jokes</div>
          </div>
          <div className="bl-mtabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" className={`bl-mtab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

        {/* JOBS */}
        {tab === 'jobs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {(() => {
              const oak = jobs.find((j) => j.id === 1) || jobs[0]
              const stuck = waiting.reduce((t, j) => t + Number(j.charged || 0), 0)
              const doneJobs = jobs.filter((j) => j.status === 'done')
              const doneTotal = doneJobs.reduce((t, j) => t + Number(j.charged || 0), 0)
              return (
                <OnePortalBrief
                  theme={{ accent: ORANGE, ink: INK, muted: MUTED, border: '#D9DFE7', head: DEMO_HEAD, mono: DEMO_MONO, ui: DEMO_UI, good: GREEN, warn: RED, soft: '#EEF1F5' }}
                  date="Tuesday, December 15 · 7:05 AM"
                  title="Service calls, parts, the books and the phone, on one screen"
                  sources={[
                    { name: 'Job board', synced: 'Live', detail: `${open.length} open jobs, ${jobs.length - open.length} finished this month` },
                    { name: 'Parts supplier invoices', synced: '6:10 AM', detail: 'Each part lands on the job it was bought for' },
                    { name: 'QuickBooks', synced: '6:12 AM', detail: 'November closed. December open.' },
                    { name: 'Phone line', synced: 'Live', detail: '14 calls yesterday, 4 missed' },
                  ]}
                  numbers={[
                    { label: 'Open jobs', value: String(open.length), from: 'on the job board' },
                    { label: 'Waiting on parts', value: String(waiting.length), from: `${usd0(stuck)} you cannot bill yet · parts invoices`, tone: 'warn' },
                    { label: 'Billed this month', value: usd0(billed), from: 'across all jobs · QuickBooks' },
                    { label: 'Profit this month', value: usd0(totalProfit), from: 'after parts and tech hours', tone: 'good' },
                  ]}
                  attention={[
                    { from: 'Phone + jobs', text: "Tony's Diner called twice about the oven and nobody called back", why: 'The job is in progress with Luis. A restaurant with a dead oven calls the next shop on the list.', amount: '$410', tone: 'warn' },
                    { from: 'Parts + jobs', text: `${waiting.length} jobs are stuck waiting for a part`, why: 'The compressor relay and the ice maker assembly were ordered Dec 11. The supplier shows both arriving Thursday.', amount: usd0(stuck) },
                    { from: 'Jobs + books', text: `${doneJobs.length} finished jobs have not been invoiced`, why: 'The work is done and the parts are paid for. The invoices are drafted and waiting for your OK.', amount: usd0(doneTotal) },
                    { from: 'Phone', text: 'Four missed calls after 5 PM yesterday', why: 'Two are numbers you have never serviced, so they are new customers.', amount: '2 new' },
                  ]}
                  chat={{
                    time: 'Today 7:02 AM',
                    q: 'what am I making on the Oakwood job?',
                    a: [`Charged ${usd0(oak.charged)}. Parts ${usd0(partsOf(oak))}, labor ${usd0(laborOf(oak))} so far.`, `Profit right now: ${usd0(profitOf(oak))}.`],
                    source: 'From the job board and parts invoices',
                  }}
                  match={{
                    title: 'Billed this month on this screen agrees with QuickBooks',
                    note: 'The two are compared every night. The Financials tab shows every line.',
                    portal: usd0(billed),
                    books: usd0(billed),
                  }}
                />
              )
            })()}
            <div className="ar-kpi-row" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Kpi k="OPEN JOBS" v={open.length} sub="In the pipeline" />
              <Kpi k="WAITING ON PARTS" v={waiting.length} sub="Need a part ordered" color={ORANGE} />
              <Kpi k="BILLED (MTD)" v={usd0(billed)} sub="Across all jobs" />
              <Kpi k="PROFIT (MTD)" v={usd0(totalProfit)} sub="after parts + labor" color={GREEN} />
            </div>

            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                <div>
                  <div style={{ ...serif, fontSize: '20px', fontWeight: 600, color: INK }}>Job board</div>
                  <div style={{ fontFamily: 'DM Mono, monospace', fontSize: '10px', color: MUTED }}>Tap a job to add parts and hours.</div>
                </div>
                <button onClick={() => setAdding((a) => !a)} style={{ background: adding ? '#E2E7ED' : ORANGE, color: adding ? MUTED : '#fff', border: 'none', borderRadius: '5px', padding: '9px 14px', fontFamily: 'DM Mono, monospace', fontSize: '11px', letterSpacing: '1px', cursor: 'pointer' }}>
                  {adding ? '✕ CANCEL' : '+ NEW JOB'}
                </button>
              </div>

              {adding && (
                <div style={{ background: '#F7F9FB', border: '1px dashed #CFD8E2', borderRadius: '6px', padding: '14px', marginBottom: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '10px' }}>
                    <input style={inp} placeholder="Customer" value={f.customer} onChange={(e) => setF({ ...f, customer: e.target.value })} />
                    <input style={inp} placeholder="Appliance / problem" value={f.appliance} onChange={(e) => setF({ ...f, appliance: e.target.value })} />
                    <select style={inp} value={f.tech} onChange={(e) => setF({ ...f, tech: e.target.value })}>{TECHS.map((t) => <option key={t}>{t}</option>)}</select>
                    <select style={inp} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{STATUS_OPTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
                    <input style={inp} type="number" placeholder="Parts cost $" value={f.parts} onChange={(e) => setF({ ...f, parts: e.target.value })} />
                    <input style={inp} type="number" placeholder="Labor cost $" value={f.labor} onChange={(e) => setF({ ...f, labor: e.target.value })} />
                    <input style={inp} type="number" placeholder="Charged customer $" value={f.charged} onChange={(e) => setF({ ...f, charged: e.target.value })} />
                  </div>
                  <button onClick={addJob} style={{ marginTop: '12px', background: BLUE, color: '#fff', border: 'none', borderRadius: '5px', padding: '10px 18px', fontFamily: 'DM Mono, monospace', fontSize: '11px', letterSpacing: '1px', cursor: 'pointer' }}>ADD JOB →</button>
                </div>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
                  <thead><tr>
                    {['JOB', 'TECH', 'STATUS', 'PARTS', 'LABOR', 'COST', 'CHARGED', 'PROFIT'].map((h, i) => (
                      <th key={h} style={{ ...th, textAlign: i >= 3 ? 'right' : 'left' }}>{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {jobs.map((j) => {
                      const p = profitOf(j), isOpen = expanded === j.id
                      return (
                        <Fragment key={j.id}>
                          <tr>
                            <td style={{ ...td, cursor: 'pointer' }} onClick={() => { setExpanded(isOpen ? null : j.id); setLf({ type: 'part', desc: '', cost: '', hours: '' }) }}>
                              <div style={{ fontWeight: 600 }}><span style={{ color: ORANGE, marginRight: '4px' }}>{isOpen ? '▾' : '▸'}</span>{j.customer}</div>
                              <div style={{ color: MUTED, fontSize: '11px', paddingLeft: '14px' }}>{j.appliance}</div>
                            </td>
                            <td style={{ ...td, color: MUTED }}>{j.tech}</td>
                            <td style={td}><Badge s={j.status} /></td>
                            <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace', color: MUTED }}>{partsOf(j) ? usd0(partsOf(j)) : '—'}</td>
                            <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace', color: MUTED }}>{laborOf(j) ? usd0(laborOf(j)) : '—'}</td>
                            <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace' }}>{usd0(costOf(j))}</td>
                            <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace' }}>{j.charged ? usd0(j.charged) : '—'}</td>
                            <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace', fontWeight: 600, color: p >= 0 ? GREEN : RED }}>
                              {usd0(p)}{j.status !== 'done' && <span style={{ color: FAINT, fontWeight: 400, fontSize: '9px' }}> est</span>}
                            </td>
                          </tr>
                          {isOpen && (
                            <tr>
                              <td colSpan={8} style={{ padding: '0 10px 14px', background: '#F7F9FB' }}>
                                <div style={{ padding: '12px 14px', border: '1px solid #E2E7ED', borderRadius: '6px', background: '#fff' }}>
                                  <div style={{ ...lbl, marginBottom: '6px' }}>LINE ITEMS — parts &amp; labor on this job</div>
                                  {j.lines.length === 0 && <div style={{ fontSize: '12px', color: MUTED, padding: '4px 0 8px' }}>Nothing logged yet — add the first part or labor below.</div>}
                                  {j.lines.map((l, k) => (
                                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #EEF1F5' }}>
                                      <span style={{ fontSize: '12px', color: INK }}>
                                        <span style={{ background: l.type === 'labor' ? '#E1ECF5' : '#F0E6DA', color: l.type === 'labor' ? BLUE : '#9A5A24', fontFamily: 'DM Mono, monospace', fontSize: '8px', letterSpacing: '1px', padding: '2px 6px', borderRadius: '3px', marginRight: '8px' }}>{l.type === 'labor' ? 'LABOR' : 'PART'}</span>
                                        {l.desc}
                                      </span>
                                      <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '12px', color: MUTED }}>{usd0(l.cost)}</span>
                                    </div>
                                  ))}
                                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                                    <select style={inpSm} value={lf.type} onChange={(e) => setLf({ ...lf, type: e.target.value })}>
                                      <option value="part">Add part / item</option>
                                      <option value="labor">Add labor hours</option>
                                    </select>
                                    {lf.type === 'part' ? (
                                      <>
                                        <input style={{ ...inpSm, minWidth: '180px', flex: 1 }} placeholder="Item (e.g. Compressor relay)" value={lf.desc} onChange={(e) => setLf({ ...lf, desc: e.target.value })} />
                                        <input style={{ ...inpSm, width: '110px' }} type="number" placeholder="$ cost" value={lf.cost} onChange={(e) => setLf({ ...lf, cost: e.target.value })} />
                                      </>
                                    ) : (
                                      <>
                                        <input style={{ ...inpSm, width: '120px' }} type="number" placeholder="Hours" value={lf.hours} onChange={(e) => setLf({ ...lf, hours: e.target.value })} />
                                        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '11px', color: MUTED }}>× ${LABOR_RATE}/hr = {usd0((Number(lf.hours) || 0) * LABOR_RATE)}</span>
                                      </>
                                    )}
                                    <button onClick={() => addLine(j.id)} style={{ background: GREEN, color: '#fff', border: 'none', borderRadius: '5px', padding: '8px 16px', fontFamily: 'DM Mono, monospace', fontSize: '11px', letterSpacing: '1px', cursor: 'pointer' }}>+ ADD</button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TECHS */}
        {tab === 'techs' && (
          <div style={card}>
            <div style={{ ...serif, fontSize: '20px', fontWeight: 600, color: INK, marginBottom: '4px' }}>By technician</div>
            <div style={{ fontFamily: 'DM Mono, monospace', fontSize: '10px', color: MUTED, marginBottom: '12px' }}>Tap a tech to see the jobs they're on</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '520px' }}>
                <thead><tr>{['TECH', 'OPEN JOBS', 'BILLED', 'PROFIT'].map((h, i) => <th key={h} style={{ ...th, textAlign: i ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
                <tbody>
                  {TECHS.filter((t) => t !== 'Unassigned').map((t) => {
                    const tj = jobs.filter((j) => j.tech === t)
                    const ob = tj.filter((j) => j.status !== 'done').length
                    const bl = tj.reduce((s, j) => s + Number(j.charged || 0), 0)
                    const pr = tj.reduce((s, j) => s + profitOf(j), 0)
                    const isOpen = expandedTech === t
                    return (
                      <Fragment key={t}>
                        <tr>
                          <td style={{ ...td, fontWeight: 600, cursor: 'pointer' }} onClick={() => setExpandedTech(isOpen ? null : t)}>
                            <span style={{ color: ORANGE, marginRight: '4px' }}>{isOpen ? '▾' : '▸'}</span>{t}
                          </td>
                          <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace' }}>{ob}</td>
                          <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace' }}>{usd0(bl)}</td>
                          <td style={{ ...td, textAlign: 'right', fontFamily: 'DM Mono, monospace', color: GREEN, fontWeight: 600 }}>{usd0(pr)}</td>
                        </tr>
                        {isOpen && (
                          <tr>
                            <td colSpan={4} style={{ padding: '0 10px 14px', background: '#F7F9FB' }}>
                              <div style={{ padding: '10px 14px', border: '1px solid #E2E7ED', borderRadius: '6px', background: '#fff' }}>
                                <div style={{ ...lbl, marginBottom: '6px' }}>{t.toUpperCase()}'S JOBS</div>
                                {tj.length === 0 ? <div style={{ fontSize: '12px', color: MUTED, padding: '4px 0' }}>No jobs assigned.</div> :
                                  tj.map((j) => (
                                    <div key={j.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '7px 0', borderBottom: '1px solid #EEF1F5' }}>
                                      <span style={{ fontSize: '12px', color: INK }}><span style={{ fontWeight: 600 }}>{j.customer}</span> <span style={{ color: MUTED }}>· {j.appliance}</span></span>
                                      <span style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                                        <Badge s={j.status} />
                                        <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '12px', color: profitOf(j) >= 0 ? GREEN : RED, fontWeight: 600, minWidth: '60px', textAlign: 'right' }}>{usd0(profitOf(j))}</span>
                                      </span>
                                    </div>
                                  ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FINANCIALS */}
        {tab === 'financials' && (() => {
          const parts = jobs.reduce((s, j) => s + partsOf(j), 0)
          const labor = jobs.reduce((s, j) => s + laborOf(j), 0)
          const exp = [['Truck / fuel', 1850], ['Tools & equipment', 720], ['Insurance', 540], ['Phone & software', 180]]
          const totalExp = exp.reduce((s, [, v]) => s + v, 0)
          const gross = billed - parts - labor
          const net = gross - totalExp
          const Row = ({ k, v, neg, bold, color }) => (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 2px', borderBottom: '1px solid #EEF1F5' }}>
              <span style={{ fontSize: '13px', color: INK, fontWeight: bold ? 600 : 400 }}>{k}</span>
              <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '13px', color: color || (neg ? RED : INK), fontWeight: bold ? 600 : 400 }}>{neg ? '−' : ''}{usd0(v)}</span>
            </div>
          )
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={card}>
                <div style={{ ...lbl, marginBottom: '6px' }}>PROFIT &amp; LOSS — THIS MONTH</div>
                <Row k="Revenue (jobs billed)" v={billed} color={GREEN} bold />
                <Row k="Parts" v={parts} neg />
                <Row k="Labor paid to techs" v={labor} neg />
                <Row k="Gross Profit" v={gross} color={GREEN} bold />
                {exp.map(([k, v]) => <Row key={k} k={k} v={v} neg />)}
                <Row k="Overhead" v={totalExp} neg bold />
              </div>
              <div style={{ background: '#EAF3EE', border: '1px solid #CBE0D4', borderRadius: '6px', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '13px', letterSpacing: '1px', color: GREEN, fontWeight: 600 }}>NET PROFIT</span>
                <span style={{ ...serif, fontSize: '24px', fontWeight: 700, color: GREEN }}>{usd0(net)}</span>
              </div>
              <div style={card}>
                <div style={{ ...lbl, marginBottom: '8px' }}>QUICKBOOKS STATEMENT (SAMPLE)</div>
                <div style={{ fontSize: '12px', color: MUTED, lineHeight: 1.55, marginBottom: '12px' }}>
                  Synced nightly from QuickBooks.
                </div>
                {[
                  ['Revenue', billed, billed],
                  ['Parts + labor', parts + labor, parts + labor],
                  ['Overhead', totalExp, totalExp],
                  ['Profit', net, net],
                ].map(([label, portal, qbo], i) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: i < 3 ? '1px solid #EEF1F5' : 'none', fontWeight: i === 3 ? 600 : 400 }}>
                    <span style={{ fontSize: '13px', color: INK }}>{label}</span>
                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '12px', color: i === 3 ? GREEN : INK }}>
                      {usd0(portal)} <span style={{ color: FAINT, marginLeft: '8px' }}>QBO {usd0(qbo)} ✓</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}

        <p style={{ marginTop: '28px', fontSize: '14px', color: MUTED, lineHeight: 1.6 }}>
          Want this for your shop?{' '}
          <a href={BOOK} target="_blank" rel="noopener noreferrer" style={{ color: BLUE, fontWeight: 600 }}>Book a call</a>.
        </p>
        </main>
      </div>
    </>
  )
}
