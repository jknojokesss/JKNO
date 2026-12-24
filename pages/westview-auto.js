import React, { useState, useEffect, useMemo } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import DemoLobby from '../components/DemoLobby'
import DemoBooksPanel from '../components/DemoBooksPanel'
import { DEMO_EMBED_HIDE_LOBBY_CSS, getDemoEmbedServerProps, isDemoEmbedQuery } from '../lib/demoEmbed'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS } from '../lib/demoFonts'

const FONT_LINK = 'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap'
const sans = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"

// ─────────────────────────────────────────────────────────────────────────
// Westview Auto Group — fictitious NJ store. Lease-heavy sales desk sample.
// Share clean: /westview-auto?embed=1
// ─────────────────────────────────────────────────────────────────────────

const BIZ = 'Westview Auto Group'
const AS_OF = '2026-12-10'

// Fictitious store — warm neutral desk UI (not a copy of any one dealer site)
const SIGNAL = '#E5B96A'
const INK = '#F3F6FB'
const SLATE = '#F3F6FB'
const MUTED = '#A6B5CA'
const FAINT = '#94A2B8'
const PAPER = '#081627'
const WHITE = '#0E2138'
const RULE = '#1D3350'
const RED = '#F0A08C'
const AMBER = '#E5B96A'
const GREEN = '#5FD39A'
const SIDEBAR = '#050F1C'

const dt = (s) => new Date(s + 'T12:00:00')
const fmtD = (s) => (s ? dt(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—')
const money0 = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US')

const NAV = [
  { id: 'funding', label: 'Getting paid' },
  { id: 'desk', label: 'Pipeline' },
  { id: 'gross', label: 'Your month' },
  { id: 'books', label: 'Books' },
]

const dealTypeLabel = (t) => (t === 'lease' ? 'Lease' : t === 'finance' ? 'Loan' : t)

function dealStatusNote(d) {
  if (d.stage !== 'funded') return 'Bank has not paid yet'
  if (d.mini) return 'Low-pay lease'
  return 'In your check'
}

/** @type {import('react').CSSProperties} */
const tabNums = { fontVariantNumeric: 'tabular-nums' }

const DEALS = [
  {
    id: 'D-44102',
    customer: 'Weiss family',
    stock: 'STK 8841 · 2026 RAV4 LE',
    type: 'lease',
    sold: '2026-12-08',
    funded: null,
    front: 180,
    back: 420,
    mini: true,
    fundingDays: 2,
    tier: 100,
    stips: ['Proof of insurance — binder not uploaded'],
    stage: 'cit',
    delivery: '2026-12-11',
  },
  {
    id: 'D-44088',
    customer: 'David Kramer',
    stock: 'STK 9012 · 2025 Camry SE',
    type: 'finance',
    sold: '2026-12-06',
    funded: null,
    front: 1240,
    back: 980,
    mini: false,
    fundingDays: 4,
    tier: 100,
    stips: ['Odometer statement not signed'],
    stage: 'cit',
    delivery: '2026-12-09',
  },
  {
    id: 'D-44071',
    customer: 'Rachel & Eli Goldberg',
    stock: 'STK 8770 · 2026 CR-V EX',
    type: 'lease',
    sold: '2026-12-03',
    funded: null,
    front: 95,
    back: 310,
    mini: true,
    fundingDays: 7,
    tier: 75,
    stips: ['Paystub illegible', 'Co-buyer ID expired'],
    stage: 'cit',
    delivery: null,
  },
  {
    id: 'D-44055',
    customer: 'Michael Rosen',
    stock: 'STK 8899 · 2024 Tacoma TRD',
    type: 'finance',
    sold: '2026-11-28',
    funded: null,
    front: 1580,
    back: 720,
    mini: false,
    fundingDays: 12,
    tier: 50,
    stips: ['Lender callback — verify employment'],
    stage: 'cit',
    delivery: null,
  },
  {
    id: 'D-44041',
    customer: 'Sarah Feldman',
    stock: 'STK 9104 · 2026 Civic Sport',
    type: 'lease',
    sold: '2026-11-25',
    funded: '2026-12-02',
    front: 120,
    back: 0,
    mini: true,
    fundingDays: 7,
    tier: 75,
    stips: [],
    stage: 'funded',
    delivery: '2026-11-27',
  },
  {
    id: 'D-44022',
    customer: 'Robert Klein',
    stock: 'STK 8655 · 2025 Accord LX',
    type: 'lease',
    sold: '2026-11-22',
    funded: '2026-12-01',
    front: 75,
    back: 180,
    mini: true,
    fundingDays: 9,
    tier: 75,
    stips: [],
    stage: 'funded',
    delivery: '2026-11-24',
  },
  {
    id: 'D-44010',
    customer: 'Deborah Levy',
    stock: 'STK 9022 · 2026 Highlander',
    type: 'finance',
    sold: '2026-11-20',
    funded: '2026-11-26',
    front: 1420,
    back: 1100,
    mini: false,
    fundingDays: 6,
    tier: 100,
    stips: [],
    stage: 'funded',
    delivery: '2026-11-22',
  },
  {
    id: 'D-43998',
    customer: 'Josh & Shira Friedman',
    stock: 'STK 8811 · 2026 HR-V',
    type: 'lease',
    sold: '2026-12-09',
    funded: null,
    front: 210,
    back: 390,
    mini: true,
    fundingDays: 1,
    tier: 100,
    stips: [],
    stage: 'fi',
    delivery: null,
  },
  {
    id: 'D-43990',
    customer: 'Aaron Stein',
    stock: 'STK 8701 · 2025 Pilot',
    type: 'finance',
    sold: '2026-12-07',
    funded: null,
    front: 980,
    back: 640,
    mini: false,
    fundingDays: 3,
    tier: 100,
    stips: [],
    stage: 'fi',
    delivery: null,
  },
  {
    id: 'D-43981',
    customer: 'Walk-in',
    stock: 'STK 9200 · 2026 Corolla',
    type: 'lease',
    sold: '2026-12-10',
    funded: null,
    front: 0,
    back: 0,
    mini: true,
    fundingDays: 0,
    tier: 100,
    stips: [],
    stage: 'quote',
    delivery: null,
  },
  {
    id: 'D-43970',
    customer: 'Miriam Cohen',
    stock: 'STK 8933 · 2026 Tucson',
    type: 'lease',
    sold: '2026-12-01',
    funded: '2026-12-08',
    front: 140,
    back: 260,
    mini: true,
    fundingDays: 7,
    tier: 75,
    stips: [],
    stage: 'funded',
    delivery: '2026-12-04',
  },
  {
    id: 'D-43955',
    customer: 'Jonathan Shapiro',
    stock: 'STK 8880 · 2025 Outback',
    type: 'finance',
    sold: '2026-11-18',
    funded: '2026-11-24',
    front: 1100,
    back: 890,
    mini: false,
    fundingDays: 6,
    tier: 100,
    stips: [],
    stage: 'funded',
    delivery: '2026-11-20',
  },
]

const GL_SNAPSHOT = {
  citBalance: 487200,
  citOver10: 142800,
  floorPlan: 3124000,
  mtdVehicleGross: 68400,
  mtdFiIncome: 22100,
  commissionAccrued: 21700,
  commissionPaid: 38100,
}

function commissionOnDeal(d) {
  const base = d.mini ? 125 : Math.round(d.front * 0.22 + d.back * 0.05)
  return Math.round(base * (d.tier / 100))
}

function buildModel() {
  const asOf = dt(AS_OF)
  const openCit = DEALS.filter((d) => d.stage === 'cit')
  const withStips = openCit.filter((d) => d.stips.length > 0)
  const tierRisk = openCit.filter((d) => d.fundingDays >= 6)
  const commissionAtRisk = tierRisk.reduce((s, d) => {
    const full = commissionOnDeal({ ...d, tier: 100 })
    const now = commissionOnDeal(d)
    return s + (full - now)
  }, 0)
  const mtd = DEALS.filter((d) => d.stage !== 'quote' && dt(d.sold) >= dt('2026-12-01'))
  const mtdLeases = mtd.filter((d) => d.type === 'lease')
  const mtdFinance = mtd.filter((d) => d.type === 'finance')
  const unitsMtd = mtd.length
  const frontMtd = mtd.reduce((s, d) => s + d.front, 0)
  const leaseFrontAvg = mtdLeases.length ? mtdLeases.reduce((s, d) => s + d.front, 0) / mtdLeases.length : 0
  const finFrontAvg = mtdFinance.length ? mtdFinance.reduce((s, d) => s + d.front, 0) / mtdFinance.length : 0
  const fundedThisMonth = DEALS.filter(
    (d) => d.stage === 'funded' && d.funded && dt(d.funded) >= dt('2026-12-01'),
  )
  const commissionMtd = fundedThisMonth.reduce((s, d) => s + commissionOnDeal(d), 0)
  const pendingCommission = openCit.reduce((s, d) => s + commissionOnDeal(d), 0)

  return {
    openCit,
    withStips,
    tierRisk,
    commissionAtRisk,
    pendingCommission,
    mtd,
    mtdLeases,
    mtdFinance,
    unitsMtd,
    frontMtd,
    leaseFrontAvg,
    finFrontAvg,
    commissionMtd,
    fundedThisMonth,
    asOf,
  }
}

export default function WestviewAutoPortal({ demoEmbed = false }) {
  const router = useRouter()
  const embedded =
    demoEmbed
    || router.asPath.includes('embed=1')
    || (router.isReady && isDemoEmbedQuery(router.query))

  const [tab, setTab] = useState('funding')
  const [expanded, setExpanded] = useState(null)
  /** @type {'attention' | 'all' | 'missing' | 'slow'} */
  const [fundingFilter, setFundingFilter] = useState('attention')

  const M = useMemo(() => buildModel(), [])

  useEffect(() => {
    if (!embedded) return
    document.documentElement.classList.add('demo-embed')
    return () => document.documentElement.classList.remove('demo-embed')
  }, [embedded])

  const citVisible = useMemo(() => {
    switch (fundingFilter) {
      case 'all':
        return M.openCit
      case 'missing':
        return M.withStips
      case 'slow':
        return M.tierRisk
      default:
        return M.openCit.filter((d) => d.stips.length > 0 || d.fundingDays >= 6)
    }
  }, [M, fundingFilter])

  const fundingTableTitle = {
    attention: 'Waiting on the bank',
    all: 'Waiting on bank',
    missing: 'Lender still needs paperwork',
    slow: 'Slow — commission reduced',
  }[fundingFilter]

  const lbl = { fontFamily: sans, fontSize: 'var(--fs-s,12px)', fontWeight: 600, color: MUTED }
  const card = { background: WHITE, border: `1px solid ${RULE}`, borderRadius: '4px', padding: '18px 20px', boxShadow: 'none' }
  const th = { fontFamily: sans, fontSize: 'var(--fs-s,12px)', fontWeight: 500, color: FAINT, textAlign: 'left', padding: '10px 10px' }
  const td = { fontSize: '14px', color: INK, padding: '11px 10px', verticalAlign: 'top', ...tabNums }

  return (
    <>
      <Head>
        <title>{BIZ} — Sales desk</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Westview Auto Group sales desk — funding, lender paperwork, and QuickBooks in one read-only view." />
        <meta property="og:title" content="Westview Auto Group — Sales desk" />
        <meta property="og:description" content="Which deals are holding your commission check?" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
        {embedded ? <style>{DEMO_EMBED_HIDE_LOBBY_CSS}</style> : null}
        <style>{`
          *{box-sizing:border-box;margin:0;padding:0}
          ${DEMO_RENDER_HINTS.replace(/font-family:[^;]+;/, `font-family:${sans};`)}
          html body{background:${PAPER};font-family:${sans};color:${INK}}
          .bl-shell{display:flex;flex-direction:column;min-height:calc(100vh - ${embedded ? 0 : 72}px);font-family:${sans};width:100%;max-width:100%;min-width:0}
          .bl-body{display:flex;flex:1;min-width:0;width:100%;max-width:100%}
          .bl-side{width:232px;flex-shrink:0;background:${SIDEBAR};border-right:1px solid ${RULE};display:flex;flex-direction:column;padding:24px 16px 20px;position:sticky;top:${embedded ? 0 : 72}px;height:calc(100vh - ${embedded ? 0 : 72}px)}
          .bl-nav{width:100%;text-align:left;padding:10px 12px;border-radius:4px;border:none;background:transparent;color:${MUTED};font-size:14px;font-weight:500;cursor:pointer;margin-bottom:4px;font-family:${sans}}
          .bl-nav:hover{background:${PAPER};color:${INK}}
          .bl-nav.on{background:#0B1B2F;color:${INK};font-weight:600}
          .bl-main{flex:1;min-width:0;padding:32px 32px 56px;max-width:1100px;width:100%}
          .bl-page-meta-mobile{display:none}
          .bl-mtabs{display:none;position:sticky;z-index:18;background:${WHITE};border-bottom:1px solid ${RULE};padding:8px 12px;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;width:100%;max-width:100%;scrollbar-width:none}
          .bl-mtabs::-webkit-scrollbar{display:none}
          .bl-mtabs::after{content:'';flex:0 0 8px}
          .bl-mtab{flex-shrink:0;border:1px solid ${RULE};border-radius:999px;padding:8px 16px;font-size:var(--fs-m,13px);font-weight:500;font-family:${sans};cursor:pointer;background:${WHITE};color:${MUTED};white-space:nowrap}
          .bl-mtab.on{background:#0B1B2F;border-color:${SIGNAL};color:${INK};font-weight:600}
          .bl-chev{transition:transform .15s;display:inline-block;color:${FAINT}}
          .bl-chev.open{transform:rotate(90deg)}
          .bl-card-panel{min-width:0;max-width:100%;width:100%}
          @media(max-width:760px){.bl-cit{min-width:0!important}.bl-cit th:nth-child(3),.bl-cit td:nth-child(3),.bl-cit th:nth-child(4),.bl-cit td:nth-child(4){display:none}.bl-cit th:nth-child(2),.bl-cit td:nth-child(2){width:58%}.bl-cit th:first-child,.bl-cit td:first-child{width:22px;padding-left:0!important;padding-right:0!important}.bl-mtabs{margin-bottom:16px}}
          .bl-table-scroll{width:100%;max-width:100%;min-width:0;overflow-x:auto;-webkit-overflow-scrolling:touch}
          .bl-stage-grid{display:grid;gap:14px;min-width:0;width:100%;max-width:100%}
          @media(max-width:820px){
            .bl-side{display:none}
            .bl-page-meta-mobile{display:block;padding:4px 0 12px}
            .bl-page-meta-desktop{display:none!important}
            .bl-mtabs{display:flex;top:${embedded ? 0 : 'var(--demo-lobby-h, 56px)'}}
            .bl-main{padding:16px 16px 48px}
            .bl-kpi-row .bl-kpi-card{flex:1 1 calc(50% - 6px);min-width:0}
            .bl-mtab{padding:8px 12px;font-size:var(--fs-s,12px)}
          }
        `}</style>
      </Head>

      {!embedded && <DemoLobby />}

      <div
        className={`bl-shell ${DEMO_PORTAL_ROOT_CLASS}`}
        style={embedded ? undefined : { ['--demo-lobby-h']: '56px' }}
      >
        <div className="bl-body">
        <aside className="bl-side jk-rail">
          <div className="jk-rail-brand"><b>{BIZ}</b><span>Sales desk</span></div>
          <nav style={{ flex: 1 }}>
            {NAV.map((n) => (
              <button key={n.id} type="button" className={`bl-nav${tab === n.id ? ' on' : ''}`} onClick={() => setTab(n.id)}>
                {n.label}
              </button>
            ))}
          </nav>
          <p className="jk-rail-foot">Sample. Every number is made up.</p>
        </aside>

        <main className="bl-main">
          <div className="bl-page-meta-mobile">
            <p style={{ fontSize: 'var(--fs-s,12px)', color: FAINT, marginBottom: '8px' }}>Sample, made-up numbers</p>
            <p style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, lineHeight: 1.5, margin: 0 }}>Deals come from the store&apos;s systems. QuickBooks syncs nightly.</p>
          </div>
          <div className="bl-mtabs" role="tablist">
            {NAV.map((n) => (
              <button key={n.id} type="button" role="tab" className={`bl-mtab${tab === n.id ? ' on' : ''}`} onClick={() => setTab(n.id)}>
                {n.label}
              </button>
            ))}
          </div>
          <header style={{ marginBottom: '24px' }}>
            <div className="bl-page-meta-desktop">
              <p style={{ fontSize: 'var(--fs-s,12px)', color: FAINT, marginBottom: '10px' }}>Sample, made-up numbers</p>
              <p style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginBottom: '14px', lineHeight: 1.5 }}>Deals come from the store&apos;s systems. QuickBooks syncs nightly.</p>
            </div>
            <h1 style={{ fontSize: '26px', fontWeight: 700, color: INK, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {tab === 'funding' && `${money0(M.commissionMtd)} in your check this month.`}
              {tab === 'desk' && 'Where each deal stands'}
              {tab === 'gross' && 'Cars sold vs money you earn'}
              {tab === 'books' && 'What QuickBooks shows'}
            </h1>
            {tab === 'funding' && (
              <p style={{ marginTop: '8px', fontSize: '15px', color: MUTED, maxWidth: '40rem', lineHeight: 1.5 }}>
                {M.fundedThisMonth.length} deals paid. {money0(M.pendingCommission)} more comes in when the bank pays the store on {M.openCit.length} open deals.
                The sooner the paperwork is complete, the more of each commission you keep.
              </p>
            )}
            {tab === 'gross' && (
              <p style={{ marginTop: '8px', fontSize: '15px', color: MUTED, maxWidth: '40rem', lineHeight: 1.5 }}>
                <strong style={{ color: INK, fontWeight: 600 }}>Desk profit</strong> is what the store makes on the car before expenses — not your whole paycheck.
                Leases often show a full unit on the board but less profit per car.
              </p>
            )}
          </header>

          {tab === 'funding' && (
            <>
              <div className="bl-kpi-row" style={{ display: 'flex', gap: '12px 44px', flexWrap: 'wrap', marginBottom: '24px', borderBottom: '1px solid rgba(170,200,255,.10)' }}>
                {[
                  { id: 'all', k: 'With the bank', v: M.openCit.length, sub: money0(M.pendingCommission) + ' commission coming' },
                  { id: 'missing', k: 'Paperwork to finish', v: M.withStips.length, sub: 'The lender asked for it' },
                  { id: 'slow', k: '6 days or more', v: M.tierRisk.length, sub: 'Worth a push today' },
                  {
                    id: 'paid',
                    k: 'Paid this month',
                    v: M.fundedThisMonth.length,
                    sub: money0(M.commissionMtd) + ' in your check',
                  },
                ].map((x) => {
                  const active = x.id === 'paid' ? false : fundingFilter === x.id
                  return (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => {
                        if (x.id === 'paid') {
                          setTab('desk')
                          return
                        }
                        setFundingFilter(x.id)
                        setExpanded(null)
                      }}
                      className="bl-kpi-card"
                      style={{
                        ...card,
                        flex: '1 1 140px',
                        minWidth: '0',
                        textAlign: 'left',
                        cursor: 'pointer',
                        border: 'none',
                        borderBottom: active ? '2px solid #F3F6FB' : '2px solid transparent',
                        borderRadius: 0,
                        padding: '4px 0 12px',
                        background: 'none',
                        fontFamily: sans,
                      }}
                    >
                      <div style={lbl}>{x.k}</div>
                      <div style={{ fontSize: '28px', fontWeight: 700, color: x.color || INK, marginTop: '4px', ...tabNums }}>{x.v}</div>
                      <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginTop: '4px' }}>{x.sub}</div>
                    </button>
                  )
                })}
              </div>

              <div className="bl-card-panel" style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ fontSize: '17px', fontWeight: 700, color: INK }}>{fundingTableTitle}</div>
                  {fundingFilter !== 'attention' && (
                    <button
                      type="button"
                      onClick={() => setFundingFilter('attention')}
                      style={{ fontSize: 'var(--fs-m,13px)', fontWeight: 600, color: SIGNAL, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Back to main list
                    </button>
                  )}
                </div>
                <div className="bl-table-scroll">
                  <table className="bl-cit" style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
                    <thead>
                      <tr>
                        {['', 'Customer', 'Days waiting', 'You get', 'Paperwork', 'Commission'].map((h) => (
                          <th key={h || 'x'} style={{ ...th, textAlign: h === 'Commission' || h === 'Days waiting' || h === 'You get' ? 'right' : 'left' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {citVisible.length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ ...td, color: MUTED, textAlign: 'center', padding: '24px' }}>
                            No deals in this filter.
                          </td>
                        </tr>
                      )}
                      {citVisible.map((d) => {
                        const open = expanded === d.id
                        return (
                          <React.Fragment key={d.id}>
                            <tr
                              style={{ cursor: 'pointer', background: open ? PAPER : undefined }}
                              onClick={() => setExpanded(open ? null : d.id)}
                            >
                              <td style={{ ...td, width: 28 }}>
                                <span className={`bl-chev${open ? ' open' : ''}`}>›</span>
                              </td>
                              <td style={td}>
                                <div style={{ fontWeight: 600 }}>{d.customer}</div>
                                <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED }}>{d.stock}</div>
                              </td>
                              <td style={{ ...td, textAlign: 'right', color: d.fundingDays >= 6 ? RED : INK }}>{d.fundingDays}</td>
                              <td style={{ ...td, textAlign: 'right', color: d.tier < 100 ? AMBER : INK }}>{d.tier}%</td>
                              <td style={{ ...td, color: d.stips.length ? RED : MUTED }}>{d.stips.length ? d.stips.length + ' open' : '—'}</td>
                              <td style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{money0(commissionOnDeal(d))}</td>
                            </tr>
                            {open && (
                              <tr>
                                <td colSpan={6} style={{ ...td, background: PAPER, borderBottom: `1px solid ${RULE}` }}>
                                  <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginBottom: '8px' }}>Sold {fmtD(d.sold)} · {dealTypeLabel(d.type)} · {d.delivery ? `Delivery ${fmtD(d.delivery)}` : 'Not scheduled'}</div>
                                  {d.stips.length ? (
                                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--fs-m,13px)', color: SLATE }}>
                                      {d.stips.map((s) => (
                                        <li key={s}>{s}</li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>Waiting on the lender. The file is complete. F&amp;I last touched {fmtD(d.sold)}.</div>
                                  )}
                                  <div style={{ marginTop: '10px', fontSize: 'var(--fs-s,12px)', color: MUTED }}>
                                    Desk profit {money0(d.front)} · Finance products {money0(d.back)}
                                    {d.mini ? ' · Low-pay lease' : ''}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <p style={{ margin: '14px 0 0', fontSize: 'var(--fs-m,13px)', color: MUTED, lineHeight: 1.55 }}>
                  Example pay plan: full commission if the bank pays within 5 business days, then 75%, 50%, and nothing after day 15. Slow bank = smaller check even if you already delivered the car.
                </p>
              </div>
            </>
          )}

          {tab === 'desk' && (
            <>
              <p style={{ margin: '0 0 8px', fontSize: '15px', color: MUTED }}>{M.unitsMtd} cars sold this month — from first quote to bank paid.</p>
              <div className="bl-stage-grid">
                {['quote', 'fi', 'cit', 'funded'].map((stage) => {
                  const label = { quote: 'Working the deal', fi: 'In finance office', cit: 'Sold — waiting on bank', funded: 'Bank paid this month' }[stage]
                  const rows = DEALS.filter((d) => {
                    if (d.stage !== stage) return false
                    if (stage === 'funded') return d.funded && dt(d.funded) >= dt('2026-12-01')
                    return true
                  })
                  if (!rows.length) return null
                  return (
                    <div key={stage} className="bl-card-panel" style={card}>
                      <div style={{ fontSize: '16px', fontWeight: 700, color: INK, marginBottom: '10px' }}>{label}</div>
                      <div className="bl-table-scroll">
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '520px' }}>
                          <thead>
                            <tr>
                              {['Customer', 'Vehicle', 'Lease or loan', 'Desk profit', 'Status'].map((h, i) => (
                                <th key={h} style={{ ...th, textAlign: i >= 3 ? 'right' : 'left' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((d) => (
                              <tr key={d.id}>
                                <td style={{ ...td, fontWeight: 600 }}>{d.customer}</td>
                                <td style={{ ...td, fontSize: 'var(--fs-s,12px)', color: MUTED }}>{d.stock.replace(/^STK \d+ · /, '')}</td>
                                <td style={td}>{dealTypeLabel(d.type)}</td>
                                <td style={{ ...td, textAlign: 'right', fontWeight: 600, color: d.front < 200 ? AMBER : INK }}>{money0(d.front)}</td>
                                <td style={{ ...td, textAlign: 'right', fontSize: 'var(--fs-m,13px)', color: MUTED }}>
                                  {d.stage === 'cit' ? `${d.fundingDays} days · bank` : d.stage === 'fi' ? 'Finance office' : d.stage === 'quote' ? 'Quoting' : `Paid ${fmtD(d.funded)}`}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                })}
              </div>
              <p style={{ marginTop: '16px', fontSize: 'var(--fs-m,13px)', color: MUTED, maxWidth: '40rem', lineHeight: 1.55 }}>
                Every deal from first quote to bank paid.
              </p>
            </>
          )}

          {tab === 'gross' && (
            <>
              <p style={{ margin: '0 0 8px', fontSize: '15px', color: MUTED }}>
                Desk profit this month: <strong style={{ color: INK }}>{money0(M.frontMtd)}</strong> (mostly leases — lower dollars per car).
              </p>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
                <div style={{ ...card, flex: 1, minWidth: '200px' }}>
                  <div style={lbl}>Avg desk profit · lease</div>
                  <div style={{ fontSize: '26px', fontWeight: 700, color: SIGNAL, ...tabNums }}>{money0(M.leaseFrontAvg)}</div>
                  <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginTop: '4px' }}>{M.mtdLeases.length} leases</div>
                </div>
                <div style={{ ...card, flex: 1, minWidth: '200px' }}>
                  <div style={lbl}>Avg desk profit · loan</div>
                  <div style={{ fontSize: '26px', fontWeight: 700, color: INK, ...tabNums }}>{money0(M.finFrontAvg)}</div>
                  <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginTop: '4px' }}>{M.mtdFinance.length} loans</div>
                </div>
                <div style={{ ...card, flex: 1, minWidth: '200px' }}>
                  <div style={lbl}>Cars sold</div>
                  <div style={{ fontSize: '26px', fontWeight: 700, color: GREEN, ...tabNums }}>{M.unitsMtd} / 18</div>
                  <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginTop: '4px' }}>On pace for unit goal</div>
                </div>
              </div>
              <div className="bl-card-panel" style={card}>
                <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>December deals</div>
                <p style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginBottom: '12px', lineHeight: 1.45 }}>
                  Commission is paid on desk profit and finance products, after the bank pays.
                </p>
                <div className="bl-table-scroll">
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '620px' }}>
                    <thead>
                      <tr>
                        {['Customer', 'Lease or loan', 'Desk profit', 'Finance products', 'Your commission', 'Status'].map((h, i) => (
                          <th key={h} style={{ ...th, textAlign: i >= 2 && i <= 4 ? 'right' : 'left' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {M.mtd.map((d) => (
                        <tr key={d.id} style={d.mini && d.front < 200 ? { background: '#0E2138' } : undefined}>
                          <td style={td}>{d.customer}</td>
                          <td style={td}>{dealTypeLabel(d.type)}</td>
                          <td style={{ ...td, textAlign: 'right' }}>{money0(d.front)}</td>
                          <td style={{ ...td, textAlign: 'right' }}>{money0(d.back)}</td>
                          <td style={{ ...td, textAlign: 'right', fontWeight: 600, color: d.stage === 'funded' ? GREEN : MUTED }}>
                            {d.stage === 'funded' ? money0(commissionOnDeal(d)) : '—'}
                          </td>
                          <td style={{ ...td, fontSize: 'var(--fs-m,13px)', color: MUTED }}>{dealStatusNote(d)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'books' && (
            <>
              <p style={{ margin: '0 0 16px', fontSize: '15px', color: MUTED }}>
                Sold but bank has not paid the store yet (QuickBooks): <strong style={{ color: INK }}>{money0(GL_SNAPSHOT.citBalance)}</strong>
              </p>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
                {[
                  { k: 'Sold · bank not paid', v: money0(GL_SNAPSHOT.citBalance), sub: `${money0(GL_SNAPSHOT.citOver10)} over 10 days` },
                  { k: 'Inventory loan balance', v: money0(GL_SNAPSHOT.floorPlan), sub: 'What you owe on cars on the lot' },
                  { k: 'Sales profit (month)', v: money0(GL_SNAPSHOT.mtdVehicleGross), sub: 'From the books' },
                  { k: 'Finance product income', v: money0(GL_SNAPSHOT.mtdFiIncome), sub: 'Warranties, gap, etc.' },
                ].map((x) => (
                  <div key={x.k} style={{ ...card, flex: '1 1 160px' }}>
                    <div style={lbl}>{x.k}</div>
                    <div style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px', ...tabNums }}>{x.v}</div>
                    <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, marginTop: '4px' }}>{x.sub}</div>
                  </div>
                ))}
              </div>
              <DemoBooksPanel
                headFont={sans}
                monoFont={sans}
                ink={INK}
                muted={MUTED}
                green={GREEN}
                border={RULE}
                title="Sales desk vs QuickBooks"
                intro="Cars sold vs what accounting shows."
                rows={[
                  { label: 'Still waiting on bank', portal: money0(M.openCit.reduce((s, d) => s + d.front + d.back, 0)), qbo: money0(GL_SNAPSHOT.citBalance) },
                  { label: 'Commission due to sales', portal: money0(M.commissionMtd + M.pendingCommission), qbo: money0(GL_SNAPSHOT.commissionAccrued) },
                  { label: 'Commission paid this month', portal: money0(M.commissionMtd), qbo: money0(GL_SNAPSHOT.commissionPaid) },
                  { label: 'Total sales profit (books)', portal: money0(M.frontMtd + M.mtd.reduce((s, d) => s + d.back, 0)), qbo: money0(GL_SNAPSHOT.mtdVehicleGross + GL_SNAPSHOT.mtdFiIncome) },
                ]}
                footnote="Small gaps are normal until the bank pays. Large gaps mean a car was delivered but never booked, or a deal was unwound."
                bullets={[
                  'You can be “done” with the customer before the bank pays the store — your commission usually waits on that',
                  'Leases and loans hit different lines in QuickBooks than the number on your desk board',
                ]}
              />
            </>
          )}

        </main>
        </div>
      </div>
    </>
  )
}

export async function getServerSideProps({ query }) {
  return getDemoEmbedServerProps(query)
}
