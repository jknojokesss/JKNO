import { useEffect, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import DemoLobby from './DemoLobby'
import { BOOKING_URL } from '../lib/marketing'
import { isDemoEmbedQuery } from '../lib/demoEmbed'
import { DEMO_PORTAL_ROOT_CLASS } from '../lib/demoFonts'
import OpsCenterDesk from './ops-center/OpsCenterDesk'
import { OPS_SAMPLE } from '../data/ops-center-sample.js'
import { runwaySummary } from './ops-center/utils'

// adar-hf portal fonts: hub = Outfit; operations desk = Source Sans 3 + Source Serif 4 (millwork theme).
const ADAR_HUB_UI = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const ADAR_SANS = "'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const ADAR_SERIF = "'Source Serif 4', 'Times New Roman', Georgia, serif"
const ADAR_MONO = "'IBM Plex Mono', ui-monospace, monospace"
const ADAR_FONT_LINK =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Outfit:wght@400;500;600;700&family=Playfair+Display:wght@600;700&family=Source+Sans+3:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,400;600;700&display=swap'

const PORTAL_ROOT_CLASS = `${DEMO_PORTAL_ROOT_CLASS} op-portal-root`

/** Public sample — no real owner name on the hub. */
const BIZ = 'Owner portal'
const HUB_PAGE = '#081627'
const HUB_INK = '#F3F6FB'
const HUB_MUTED = '#A6B5CA'
const HUB_CARD = '#0E2138'
const HUB_BTN = '#F3F6FB'
const NAVY = '#050F1C'
const OPS_BAR = '#A6B5CA'
const ACCENT = '#8DB8FF'
const ACCENT_ACTION = '#8DB8FF'
const BG = '#081627'
const SHEET = '#0E2138'
const BORDER = 'rgba(42, 51, 68, 0.14)'
const INK = '#F3F6FB'
const MUTED = '#A6B5CA'
const OCT_BG = '#081627'
const OCT_INK = '#F3F6FB'
const NOV_BG = '#081627'
const NOV_INK = '#F3F6FB'
const WARN = '#E5B96A'

const money = (n) => '$' + Math.round(n).toLocaleString('en-US')

function HubLogo() {
  return (
    <span className="op-hub__logo-mark" aria-hidden>
      <span className="op-hub__logo-jk">
        JK<span className="op-hub__logo-dot">.</span>
      </span>
    </span>
  )
}

const money0 = (n) => '$' + Math.round(n).toLocaleString('en-US')
const RUNWAY = runwaySummary()
const billsThisMonth = (entity) =>
  OPS_SAMPLE.payables.filter((p) => p.entity === entity && p.due.startsWith('2026-12')).reduce((s, p) => s + p.amount, 0)

/**
 * The hub an owner with several businesses lands on. Each card carries that
 * business's own numbers (the same ones its sample shows when opened) and the
 * tools they come from, so the page reads as one owner's morning, not a menu.
 * The grey clip-art cards this replaced said nothing a prospect could use.
 */
const PORTAL_DESKS = [
  {
    id: 'riverside',
    kicker: 'Tire and auto shop',
    title: 'Riverside Tires',
    reads: ['Register', 'Tire invoices', 'QuickBooks', 'Phone'],
    stats: [
      { k: "Saturday's sales", v: '$1,638' },
      { k: 'Profit on them', v: '$778', good: true },
    ],
    alert: 'The best-selling tire size is down to 23 on the shelf.',
    href: '/riverside-tires',
    enterLabel: 'Open Riverside Tires',
  },
  {
    id: 'harborfield',
    kicker: 'Property management · 57 units',
    title: 'Harborfield Residential',
    reads: ['Rent payments', 'Repair bills', 'QuickBooks', 'Phone'],
    stats: [
      { k: 'December rent in', v: '$115,150', good: true },
      { k: 'Still to come in', v: '$7,350' },
    ],
    alert: 'A tenant called twice yesterday. A call back is due.',
    href: '/harborfield-properties',
    enterLabel: 'Open Harborfield',
  },
  {
    id: 'riverstone',
    kicker: 'Commercial roofing',
    title: 'Riverstone Roofing',
    reads: ['Job software', 'Supplier bills', 'QuickBooks', 'Phone'],
    stats: [
      { k: 'Invoices out to customers', v: money0(OPS_SAMPLE.incoming[0].amount) },
      { k: 'Bills due this month', v: money0(billsThisMonth('Riverstone Roofing')) },
    ],
    alert: 'Summit Ridge Roofing Supply is due Thursday: $48,615.',
    href: '/riverstone-roofing',
    enterLabel: 'Open Riverstone',
  },
  {
    id: 'operations',
    kicker: 'All three businesses and the buildings',
    title: 'Operations Center',
    live: true,
    reads: ['4 bank accounts', '3 sets of books', 'Loans', 'Mortgages'],
    stats: [
      { k: 'Cash in the bank', v: money0(RUNWAY.cashTotal) },
      { k: 'Left after all bills through Feb', v: money0(RUNWAY.left), good: true },
    ],
    alert: `${OPS_SAMPLE.payables.length} bills, ${OPS_SAMPLE.shortTermLoans.length} loans and ${OPS_SAMPLE.obligations.length} mortgages on one schedule.`,
    enterLabel: 'Open the cash picture',
  },
]

export default function OperationsPortalSample() {
  const router = useRouter()
  const [hubOpen, setHubOpen] = useState(true)
  const [mounted, setMounted] = useState(false)
  const embedded = router.isReady && isDemoEmbedQuery(router.query)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!router.isReady) return
    if (router.query.desk === 'operations') setHubOpen(false)
    else if (!router.query.desk) setHubOpen(true)
  }, [router.isReady, router.query.desk])

  const [toast, setToast] = useState('')

  const ping = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  const openDesk = () => {
    setHubOpen(false)
    router.replace({ pathname: '/operations-portal', query: { desk: 'operations' } }, undefined, { shallow: true })
  }

  const hubPick = (desk) => {
    if (desk.id === 'operations') {
      openDesk()
      return
    }
    if (desk.href) {
      router.push(desk.href)
      return
    }
  }

  const renderHints =
    'html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}' +
    `.op-portal-root{font-family:${ADAR_SANS};font-variant-numeric:tabular-nums lining-nums}` +
    `.op-portal-root .op-num{font-family:${ADAR_SANS};font-variant-numeric:tabular-nums lining-nums}` +
    `.op-portal-root .op-lbl,.op-portal-root .op-eyebrow{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:.025em;text-transform:none}`

  if (!mounted) {
    return (
      <div className="op-sample-loading" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: HUB_PAGE, color: HUB_MUTED, fontFamily: ADAR_HUB_UI }}>
        Loading…
      </div>
    )
  }

  return (
    <div className={`op-sample-root${!hubOpen ? ' op-desk-open' : ''}${embedded ? ' op-embed' : ''}`}>
      <Head>
        <title>Three businesses, one login · sample owner portal</title>
        <meta name="description" content="Sample portal for an owner with several businesses: a tire shop, a property manager and a roofer, plus one cash picture across all of them. Made-up names." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={ADAR_FONT_LINK} rel="stylesheet" />
      </Head>
        <style>{`
          .op-sample-root{--jk-gold:#E5B96A;--jk-ink:#F3F6FB;--op-lobby-h:46px;--op-desk-h:58px;min-height:100vh;background:${hubOpen ? HUB_PAGE : BG}}
          .op-sample-root.op-embed{--op-lobby-h:0px}
          *{box-sizing:border-box;margin:0;padding:0}
          ${renderHints}
          .op-portal-root{background:${hubOpen ? HUB_PAGE : BG};color:${INK};min-height:calc(100vh - 52px);position:relative;z-index:1}
          .op-hub{min-height:calc(100vh - 48px);background:linear-gradient(180deg,#0B1B2F 0%,${HUB_PAGE} 120px,${HUB_PAGE} 100%);color:${HUB_INK}}
          .op-hub__bar{background:${HUB_CARD};border-bottom:1px solid #1D3350;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
          .op-hub__brand{display:flex;align-items:center;gap:12px}
          .op-hub__logo-mark{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:4px;background:#0E2138;border:1px solid rgba(42,51,68,.15);flex-shrink:0}
          .op-hub__logo-jk{font-family:'Playfair Display',Georgia,serif;font-size:15px;font-weight:700;color:${HUB_INK};line-height:1;letter-spacing:-.02em}
          .op-hub__logo-dot{color:${ACCENT}}
          .op-hub__brand-name{font-family:${ADAR_HUB_UI};font-size:16px;font-weight:600;letter-spacing:-.01em;color:${HUB_INK}}
          .op-hub__sample{font-family:${ADAR_HUB_UI};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:.025em;text-transform:none;color:${HUB_MUTED};background:#0B1B2F;border:1px solid #1D3350;border-radius:20px;padding:6px 12px}
          .op-hub__intro{text-align:left;padding:28px 24px 0;max-width:920px;margin:0 auto}
          .op-hub__intro h1{font-family:${ADAR_HUB_UI};font-size:clamp(1.6rem,3vw,2.1rem);font-weight:600;color:${HUB_INK};letter-spacing:-.02em;line-height:1.15;margin:0 0 6px}
          .op-hub__intro p{font-family:${ADAR_HUB_UI};font-size:14px;font-weight:500;color:#A6B5CA;line-height:1.45;margin:0;max-width:64ch}
          .op-hub__grid{display:grid;grid-template-columns:1fr;gap:16px;width:100%;max-width:1100px;margin:18px auto 40px;padding:0 24px}
          .op-hub__card-wrap{width:100%;min-width:0}
          @media(min-width:640px){.op-hub__grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;max-width:920px}}
          .op-hub__card{background:${HUB_CARD};border:1px solid #1D3350;border-radius:4px;padding:0 0 16px;display:flex;flex-direction:column;text-align:left;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;box-shadow:none;overflow:hidden;min-height:240px;height:100%}
          .op-hub__card--ops{background:#0E2138;border-color:rgba(42,68,120,.35)}
          .op-hub__card--live{border-color:rgba(201,168,76,.55);box-shadow:none}
          .op-hub__card:hover{transform:translateY(-3px);border-color:#1D3350;box-shadow:none}
          .op-hub__live-tag{align-self:flex-start;margin:12px 20px 0;font-family:${ADAR_HUB_UI};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:.02em;color:#E5B96A;background:rgba(229,185,106,.10);border:1px solid rgba(201,168,76,.45);border-radius:20px;padding:4px 10px}
          .op-hub__card:focus-visible{outline:2px solid ${ACCENT};outline-offset:3px}
          .op-hub__art{padding:4px 12px 0;min-height:100px;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#0E2138 0%,#0E2138 100%)}
          .op-hub__body{padding:20px 20px 0;flex:1;display:flex;flex-direction:column;justify-content:flex-start}
          .op-hub__kicker{font-family:${ADAR_HUB_UI};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:.02em;color:#A6B5CA;margin-top:6px;line-height:1.35}
          .op-hub__title{font-family:${ADAR_HUB_UI};font-size:22px;font-weight:600;color:${HUB_INK};margin-top:4px;line-height:1.12;letter-spacing:-.02em}
          .op-hub__enter{margin:12px 20px 0;width:calc(100% - 40px);background:${HUB_BTN};color:#07142A;border:none;border-radius:4px;padding:11px 14px;font-family:${ADAR_HUB_UI};font-size:var(--fs-m,13px);font-weight:600;letter-spacing:-.01em;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:8px;transition:background .15s}
          .op-hub__card--ops .op-hub__enter{background:${HUB_BTN}}
          .op-hub__card:hover .op-hub__enter{background:#fff}
          .op-hub__date{font-family:${ADAR_MONO};font-size:var(--fs-s,12px);letter-spacing:0;text-transform:none;color:${HUB_MUTED};margin-bottom:8px}
          .op-hub__card--ops .op-hub__title{color:${HUB_INK}}
          .op-hub__reads{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}
          .op-hub__reads span{font-family:${ADAR_MONO};font-size:var(--fs-s,12px);font-weight:500;color:#A6B5CA;background:#0B1B2F;border:1px solid #1D3350;border-radius:4px;padding:2px 6px}
          .op-hub__stats{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid #1D3350}
          .op-hub__stat-k{font-family:${ADAR_HUB_UI};font-size:var(--fs-s,12px);font-weight:500;color:#A6B5CA;line-height:1.3}
          .op-hub__stat-v{font-family:${ADAR_HUB_UI};font-size:24px;font-weight:600;letter-spacing:-.02em;color:${HUB_INK};margin-top:3px;font-variant-numeric:tabular-nums}
          .op-hub__stat-v.is-good{color:#5FD39A}
          .op-hub__stat-v.is-warn{color:${WARN}}
          .op-hub__alert{font-family:${ADAR_HUB_UI};font-size:var(--fs-m,13px);font-weight:500;color:#F3F6FB;line-height:1.45;margin-top:14px;padding:9px 11px;background:rgba(229,185,106,.10);border-left:1px solid #1D3350;border-radius:0 6px 6px 0}
          .op-hub__foot{text-align:center;padding-bottom:32px;font-family:${ADAR_HUB_UI};font-size:var(--fs-s,12px)}
          .op-hub__foot a{color:${HUB_INK};text-decoration:none;font-weight:600}
          html body{background:#081627}
          .op-hub__grid{display:block;max-width:920px;margin:26px auto 40px;padding:0 24px}
          .op-hub__card-wrap{border-top:1px solid rgba(170,200,255,.12)}
          .op-hub__card-wrap:last-child{border-bottom:1px solid rgba(170,200,255,.12)}
          .op-hub__card,.op-hub__card--ops{background:none;border:0;border-radius:0;padding:22px 0 24px;width:100%}
          .op-hub__card:hover{transform:none}
          .op-hub__body{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);column-gap:40px;padding:0;align-content:start}
          .op-hub__kicker,.op-hub__title,.op-hub__reads,.op-hub__alert{grid-column:1}
          .op-hub__kicker{margin-top:0;font-weight:500;letter-spacing:0;color:#8E9CB3}
          .op-hub__title{font-weight:590}
          .op-hub__reads{gap:4px 14px}
          .op-hub__reads span{font-family:${ADAR_HUB_UI};background:none;border:0;padding:0;border-radius:0;font-size:var(--fs-m,13px);color:#C6D1E2;display:inline-flex;align-items:center;gap:6px}
          .op-hub__reads span::before{content:"";width:6px;height:6px;border-radius:50%;background:#5FD39A}
          .op-hub__stats{grid-column:2;grid-row:1 / span 4;margin:0;padding:0;border:0;align-self:start}
          .op-hub__alert{background:none;border:0;padding:0;color:#A6B5CA;margin-top:12px}
          .op-hub__enter,.op-hub__card--ops .op-hub__enter,.op-hub__card:hover .op-hub__enter{background:none;color:#fff;width:auto;margin:14px 0 0;padding:0;text-align:left;font-size:14px}
          .op-hub__card:hover .op-hub__enter{text-decoration:underline;text-underline-offset:3px}
          .op-hub__date{font-family:${ADAR_HUB_UI}}
          .op-hub__card,.op-hub__card--ops{min-height:0;align-items:flex-start;justify-content:flex-start}
          .op-hub__body{flex:none;width:100%}
          .op-hub__enter{align-self:flex-start}
          @media(max-width:639px){.op-hub__body{display:block}.op-hub__stats{margin-top:14px}}
          .op-desk-header{background:${OPS_BAR};color:#fff;padding:14px 22px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:var(--op-lobby-h);z-index:24;box-shadow:none}
          .op-desk-rail-wrap{background:${SHEET};border-bottom:1px solid ${BORDER};position:sticky;top:calc(var(--op-lobby-h) + var(--op-desk-h));z-index:23}
          .op-desk-rail{padding:6px 16px;display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:1100px;margin:0 auto;width:100%}
          .op-desk-back{background:transparent;border:1px solid rgba(255,255,255,.28);color:#fff;border-radius:4px;padding:7px 11px;font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:0;text-transform:none;cursor:pointer;transition:border-color .15s,background .15s}
          .op-desk-back:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.4)}
          .op-desk-title{font-family:${ADAR_SANS};font-size:clamp(1.35rem,2.5vw,1.75rem);font-weight:700;line-height:1.12;letter-spacing:-.02em}
          .op-desk-kicker{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:0;text-transform:none;opacity:.92;margin-top:4px}
          .op-upload-btn{display:inline-flex;align-items:center;gap:8px;background:#F3F6FB;color:#07142A;border:none;border-radius:4px;padding:9px 14px;font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:-.01em;cursor:pointer;box-shadow:none;transition:filter .15s,transform .12s}
          .op-upload-btn:hover{filter:brightness(1.05)}
          .op-upload-btn:active{transform:translateY(1px)}
          .op-desk-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;margin-bottom:16px;padding:0 2px}
          .op-desk-meta p{margin:0;font-family:${ADAR_SANS};font-size:var(--fs-m,13px);font-weight:500;color:${MUTED}}
          .op-desk-meta time{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;color:#A6B5CA}
          .op-desk-meta .op-sample-tag{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:0;text-transform:none;color:${MUTED};background:#0B1B2F;border:1px solid #1D3350;border-radius:20px;padding:5px 10px}
          .op-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:20px}
          .op-summary-item{background:${SHEET};border:1px solid ${BORDER};border-radius:4px;padding:14px 16px;box-shadow:none}
          .op-summary-item strong{display:block;font-family:${ADAR_SANS};font-size:clamp(1.5rem,2.5vw,1.85rem);font-weight:700;letter-spacing:-.03em;margin-top:6px;font-variant-numeric:tabular-nums lining-nums;line-height:1.05}
          .op-summary-item label,.op-summary-item span.op-lbl{font-size:var(--fs-s,12px);font-weight:600;letter-spacing:.02em;color:${MUTED}}
          .op-summary-item--wide{grid-column:span 2}
          @media(max-width:640px){.op-summary-item--wide{grid-column:span 1}}
          .op-summary-meta{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);color:${MUTED};margin-top:6px;line-height:1.35}
          .op-section-title{font-family:${ADAR_SANS};font-size:1.35rem;font-weight:700;letter-spacing:-.02em;color:${INK}}
          .op-panels{display:flex;flex-direction:column;gap:22px}
          .op-panel-card{background:${SHEET};border:1px solid ${BORDER};border-radius:4px;overflow:hidden;box-shadow:none}
          .op-panel-hd{background:${NAVY};color:#fff;padding:16px 20px;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px}
          .op-panel-hd__left{display:flex;align-items:flex-start;gap:12px}
          .op-panel-hd__icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:4px;background:rgba(255,255,255,.08);border:1px solid rgba(201,168,76,.35)}
          .op-panel-hd__kicker{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:0;text-transform:none;opacity:.85}
          .op-panel-hd__title{font-family:${ADAR_SANS};font-size:clamp(1.1rem,2vw,1.45rem);font-weight:700;margin:4px 0 0;line-height:1.15;letter-spacing:-.02em}
          .op-panel-hd__right{text-align:right}
          .op-panel-hd__secondary{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);opacity:.9;margin-bottom:6px}
          .op-panel-hd__total-lbl{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;letter-spacing:0;text-transform:none;opacity:.85}
          .op-panel-hd__total{font-family:${ADAR_SANS};font-size:clamp(1.5rem,2.8vw,2rem);font-weight:700;color:${ACCENT};font-variant-numeric:tabular-nums;line-height:1.05;margin-top:2px}
          .op-panel-body{padding:18px 20px 20px}
          .op-bank-amt{font-family:${ADAR_SANS};font-weight:600;letter-spacing:-.025em;font-variant-numeric:tabular-nums lining-nums;line-height:1.05}
          .op-month-strip{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px}
          .op-month-chip{flex:1;min-width:140px;border-radius:4px;border:1px solid ${BORDER};padding:12px 14px;background:#0E2138;cursor:pointer;text-align:left;border-left-width:4px;transition:border-color .15s,box-shadow .15s}
          .op-month-chip.on{box-shadow:none}
          .op-month-chip__lbl{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;color:${MUTED}}
          .op-month-chip__amt{font-family:${ADAR_SANS};font-size:1.35rem;font-weight:700;margin-top:4px;font-variant-numeric:tabular-nums}
          .op-month-chip__cnt{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);color:${MUTED};margin-top:2px}
          .op-vendor-sub{font-size:var(--fs-s,12px);color:${MUTED};margin-top:3px;line-height:1.35}
          .op-status-tag{display:inline-block;font-size:var(--fs-s,12px);font-weight:600;padding:2px 7px;border-radius:4px;background:#0B1B2F;color:#A6B5CA;margin-left:6px}
          .op-status-tag--soon{background:rgba(229,185,106,.10);color:#E5B96A}
          .op-status-tag--review{background:rgba(240,160,140,.10);color:#F0A08C}
          .op-group-hd{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:700;padding:10px 12px;background:#0E2138;border-bottom:1px solid ${BORDER}}
          .op-loan-foot td{font-weight:700;background:#0E2138}
          .op-queue-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
          .op-queue-col h3{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:700;color:${HUB_INK};margin:0 0 10px;letter-spacing:.02em}
          .op-queue-item{width:100%;text-align:left;border:1px solid ${BORDER};border-radius:4px;padding:12px 14px;background:#0E2138;cursor:pointer;font:inherit;transition:border-color .15s,background .15s}
          .op-queue-item:hover{border-color:#1D3350;background:#0E2138}
          .op-queue-item strong{display:block;font-size:var(--fs-m,13px);font-weight:600;color:${INK};line-height:1.35}
          .op-queue-item span{font-size:var(--fs-s,12px);color:${MUTED};display:block;margin-top:6px}
          .op-outflow-split{display:grid;grid-template-columns:1fr 1fr;gap:18px}
          @media(max-width:900px){.op-outflow-split{grid-template-columns:1fr}}
          .op-scope-note{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);color:${MUTED};margin:0 0 12px;line-height:1.45;max-width:70ch}
          .op-cc-totals{display:flex;flex-wrap:wrap;gap:16px 28px;margin-bottom:14px;padding:12px 14px;background:#0E2138;border:1px solid #1D3350;border-radius:4px;font-family:${ADAR_SANS};font-size:var(--fs-s,12px);color:${MUTED}}
          .op-cc-totals b{color:${INK};font-size:var(--fs-m,13px);margin-left:6px;font-family:${ADAR_SANS};font-weight:600;font-variant-numeric:tabular-nums}
          .op-row-oct{background:${OCT_BG}!important}
          .op-row-nov{background:${NOV_BG}!important}
          .op-rail-btn{flex-shrink:0;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:58px;padding:6px 8px;border-radius:4px;border:1px solid transparent;background:transparent;cursor:pointer;font-family:${ADAR_SANS};color:${MUTED}}
          .op-rail-btn.on{background:#0B1B2F;border-color:rgba(42,68,120,.25);color:${HUB_INK}}
          .op-rail-btn.on svg{stroke:${ACCENT}}
          .op-rail-btn span{font-size:var(--fs-s,12px);font-weight:600;letter-spacing:.01em}
          .op-desk-header,.op-desk-header *{letter-spacing:-.01em}
          .op-main{padding:20px 16px 56px;max-width:1100px;margin:0 auto;background:${BG}}
          .op-banks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
          @media(max-width:720px){.op-banks{grid-template-columns:1fr}}
          .op-bank{background:#0E2138;border:1px solid #1D3350;border-radius:4px;padding:14px 16px}
          .op-summary-item--warn{border-color:rgba(184,74,58,.35);background:#0E2138}
          .op-summary-item--ok{border-color:rgba(30,122,74,.28);background:#0B1B2F}
          .op-panel{scroll-margin-top:calc(var(--op-lobby-h) + var(--op-desk-h) + 48px)}
          .op-section-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px;margin-bottom:14px}
          .op-seg{display:inline-flex;border:1px solid ${BORDER};border-radius:4px;overflow:hidden;background:#0E2138}
          .op-seg button{border:none;background:transparent;padding:8px 16px;font-family:${ADAR_SANS};font-size:var(--fs-s,12px);font-weight:600;color:${MUTED};cursor:pointer}
          .op-seg button.on{background:${NAVY};color:#fff}
          .op-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:16px 0 14px}
          .op-toolbar select,.op-linkbtn{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);padding:8px 12px;border-radius:4px;border:1px solid ${BORDER};background:#0E2138;color:${INK}}
          .op-linkbtn{cursor:pointer}
          .op-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid ${BORDER};border-radius:4px}
          .op-scroll table{width:100%;border-collapse:collapse;min-width:560px}
          .op-due-pill{display:inline-block;padding:3px 8px;border-radius:4px;font-size:var(--fs-s,12px);font-weight:600;font-family:${ADAR_SANS}}
          .op-legend{display:flex;flex-wrap:wrap;gap:12px;font-family:${ADAR_SANS};font-size:var(--fs-s,12px);color:${MUTED};margin-bottom:12px}
          .op-legend span{display:inline-flex;align-items:center;gap:6px}
          .op-legend i{width:12px;height:12px;border-radius:3px;display:inline-block}
          .op-cal-wrap{border:1px solid ${BORDER};border-radius:4px;padding:14px;background:#0E2138}
          .op-cal-head{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:6px}
          .op-cal-head div{font-family:${ADAR_SANS};font-size:var(--fs-s,12px);color:${MUTED};text-align:center}
          .op-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
          .op-cal-grid button{aspect-ratio:1;border:1px solid transparent;background:#0E2138;border-radius:4px;font-family:${ADAR_SANS};font-size:var(--fs-s,12px);cursor:pointer;min-height:42px;position:relative}
          .op-cal-grid button.has-due{background:${OCT_BG};border-color:#1D3350}
          .op-cal-grid button.sel{outline:2px solid ${ACCENT};font-weight:700}
          .op-cal-grid button .dot{position:absolute;bottom:4px;left:50%;transform:translateX(-50%);width:4px;height:4px;border-radius:50%;background:${ACCENT}}
          .op-row-2{display:grid;grid-template-columns:1fr 300px;gap:18px}
          @media(max-width:900px){
            .op-hub__grid{max-width:min(100%,400px)}
            .op-main{padding:16px 14px 48px}
            .op-row-2{grid-template-columns:1fr}
            .op-sample-root.op-desk-open{--op-desk-h:72px}
            #section-calendar.op-cal-layout{grid-template-columns:1fr!important}
          }
        `}</style>

      <DemoLobby />

      {toast && (
        <div style={{ background: '#F3F6FB', color: '#07142A', textAlign: 'center', padding: '10px 16px', fontFamily: ADAR_SANS, fontSize: 'var(--fs-m,13px)', zIndex: 30, position: 'relative' }}>
          {toast}
        </div>
      )}

      <div className={PORTAL_ROOT_CLASS}>
        {hubOpen ? (
          <div className="op-hub">
            <header className="op-hub__bar">
              <div className="op-hub__brand">
                <HubLogo />
                <span className="op-hub__brand-name">{BIZ}</span>
              </div>
              <span className="op-hub__sample">Sample · made-up names</span>
            </header>
            <div className="op-hub__intro">
              <div className="op-hub__date">Tuesday, December 15 · 7:05 AM</div>
              <h1>Three businesses. One login.</h1>
              <p>
                Each business keeps the software it already runs and its own QuickBooks. This is the one screen where
                the owner sees all of them, the Operations Center adds them up, and any of it can be asked on WhatsApp.
              </p>
            </div>
            <div className="op-hub__grid" role="navigation" aria-label="Businesses">
              {PORTAL_DESKS.map((d) => (
                <div key={d.id} className="op-hub__card-wrap">
                  <button
                    type="button"
                    className={`op-hub__card${d.live ? ' op-hub__card--ops' : ''}`}
                    onClick={() => hubPick(d)}
                    style={{ font: 'inherit', width: '100%' }}
                  >
                    <div className="op-hub__body">
                      <div className="op-hub__kicker">{d.kicker}</div>
                      <div className="op-hub__title">{d.title}</div>
                      <div className="op-hub__reads">
                        {d.reads.map((r) => (
                          <span key={r}>{r}</span>
                        ))}
                      </div>
                      <div className="op-hub__stats">
                        {d.stats.map((st) => (
                          <div key={st.k}>
                            <div className="op-hub__stat-k">{st.k}</div>
                            <div className={`op-hub__stat-v${st.good ? ' is-good' : ''}${st.warn ? ' is-warn' : ''}`}>{st.v}</div>
                          </div>
                        ))}
                      </div>
                      <div className="op-hub__alert">{d.alert}</div>
                    </div>
                    <span className="op-hub__enter">{d.enterLabel || 'Enter'} <span aria-hidden="true">›</span></span>
                  </button>
                </div>
              ))}
            </div>
            <div className="op-hub__foot">
              <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer">Built by JK No Jokes Financials →</a>
            </div>
          </div>
        ) : (
          <OpsCenterDesk />
        )}
      </div>
    </div>
  )
}
