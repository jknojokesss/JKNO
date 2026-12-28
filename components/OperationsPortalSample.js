import Link from 'next/link'
import DemoLobby from './DemoLobby'
import { DEMO_PORTAL_ROOT_CLASS } from '../lib/demoFonts'
import OpsCenterDesk from './ops-center/OpsCenterDesk'
import { OPS_SAMPLE } from '../data/ops-center-sample.js'
import { money, runwaySummary, total } from './ops-center/utils'

const RUNWAY = runwaySummary()
const roofingBills = OPS_SAMPLE.payables.filter((p) => p.entity === 'Stroud & Sons Roofing' && p.due.startsWith('2026-12'))

/**
 * What an owner with several businesses lands on: four boxes, which Jonathan
 * asked to have back after a plain list replaced them. Each box carries that
 * business's own numbers (the same ones its sample shows when opened) and the
 * tools they come from, so it reads as one owner's morning, not a menu.
 */
const BUSINESSES = [
  {
    kind: 'Tire and auto shop',
    title: 'Hobart Tire',
    reads: ['Register', 'Tire invoices', 'QuickBooks', 'Phone'],
    stats: [["Saturday's sales", '$1,638'], ['Profit on them', '$778']],
    note: 'The best-selling tire size is down to 23 on the shelf.',
    href: '/hobart-tire',
    open: 'Open Hobart Tire',
  },
  {
    kind: 'Property management, 57 units',
    title: 'Quimby Property Management',
    reads: ['Rent payments', 'Repair bills', 'QuickBooks', 'Phone'],
    stats: [['December rent in', '$115,150'], ['Still to come in', '$7,350']],
    note: 'A tenant called twice yesterday. A call back is due.',
    href: '/quimby-property-management',
    open: 'Open Quimby',
  },
  {
    kind: 'Commercial roofing',
    title: 'Stroud & Sons Roofing',
    reads: ['Job software', 'Supplier bills', 'QuickBooks', 'Phone'],
    stats: [['Expected in by February', money(OPS_SAMPLE.incoming[0].amount)], ['Bills due this month', money(total(roofingBills, 'amount'))]],
    note: 'Haskett Building Products is due Thursday, $48,615.',
    href: '/stroud-roofing',
    open: 'Open Stroud & Sons',
  },
  {
    kind: 'All three businesses and the buildings',
    title: 'Operations Center',
    reads: ['3 sets of books', 'Loans', 'Mortgages'],
    stats: [['Cash in the bank', money(RUNWAY.cash)], ['Left after bills through Feb', money(RUNWAY.left)]],
    note: `${OPS_SAMPLE.payables.length} bills, ${OPS_SAMPLE.shortTermLoans.length} loans and ${OPS_SAMPLE.obligations.length} mortgages on one page.`,
    href: '/operations-portal?desk=operations',
    open: 'Open the cash picture',
  },
]

const CSS = `
html body{background:#081627}
.op{min-height:100vh;background:#081627;color:#B7C4D8;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.5;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
.op *{box-sizing:border-box;margin:0;padding:0}
.op a{color:#F3F6FB}
.op h1,.op h2,.op b{color:#F3F6FB;font-weight:590}
.op h1{font-size:34px;line-height:1.14;letter-spacing:-.028em;max-width:20em}
.op h2{font-size:21px;letter-spacing:-.018em;margin-bottom:12px}
.op small{display:block;font-size:14px;color:#A6B5CA}
.op-wrap{max-width:1040px;margin:0 auto;padding:32px 24px 56px}
.op-meta{font-size:15px;color:#A6B5CA;margin-bottom:10px}
.op-lead,.oc-lead{font-size:16px;max-width:38em;margin-top:12px!important}
.op-boxes{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:28px 0 22px!important}
.op-box{display:flex;flex-direction:column;padding:22px 24px 24px!important;background:#0E2138;border:1px solid #2B4567;border-radius:8px;text-decoration:none;transition:border-color .15s}
.op-box:hover{border-color:#5B7BA8}
.op-box__t{font-size:22px;font-weight:590;letter-spacing:-.02em;line-height:1.25;color:#F3F6FB}
.op-box__k{color:#A6B5CA}
.op-box__r{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:12px!important;font-size:14px;color:#C6D1E2}
.op-box__r span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.op-box__r span:before{content:"";width:6px;height:6px;border-radius:50%;background:#5FD39A}
.op-box__s{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:end;margin-top:18px!important}
.op-box__s b{display:block;font-size:27px;line-height:1.2;letter-spacing:-.025em;margin-top:3px}
.op-box__n{margin:14px 0 18px!important;color:#C6D1E2}
.op-box__o{margin-top:auto!important;padding:11px 14px!important;border-radius:5px;background:#F3F6FB;color:#07142A;font-weight:590;text-align:center;transition:background .15s}
.op-box:hover .op-box__o{background:#fff}
.oc{max-width:960px;margin:0 auto!important;padding:28px 24px 72px!important}
.oc-back{display:inline-block;margin-bottom:22px!important;font-size:15px;text-underline-offset:4px;text-decoration-color:#4A648A}
.oc section{margin-top:52px}
.oc-note{color:#A6B5CA;max-width:40em}
.oc-small{color:#A6B5CA;margin-top:4px!important}
.oc-cash{display:grid;grid-template-columns:1fr 1fr;gap:0 56px}
.oc-line{display:flex;justify-content:space-between;gap:20px;padding:5px 0!important}
.oc-line span:last-child{color:#F3F6FB;white-space:nowrap}
.oc-strong{color:#F3F6FB;font-weight:590;margin-top:12px!important}
.oc-sum{margin-top:18px!important;font-size:16px;color:#D3DCE9}
.oc-weeks{display:flex;gap:10px;align-items:flex-end;margin:22px 0 24px!important}
.oc-weeks button{flex:1;min-width:0;background:none;border:0;cursor:pointer;font:inherit;color:#A6B5CA;display:flex;flex-direction:column;align-items:stretch;gap:6px;text-align:center}
.oc-weeks i{display:block;background:#33527C;border-radius:3px 3px 0 0}
.oc-weeks button:hover i{background:#4A6EA3}
.oc-weeks button.on i{background:#A9C6F5}
.oc-weeks button.on span{color:#F3F6FB}
.oc-weeks__amt{font-size:14px;color:#D3DCE9}
.oc-weeks__day{font-size:14px;white-space:nowrap}
.oc-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:8px!important}
.oc-tools select{appearance:none;font:inherit;color:#F3F6FB;background:#0E2138 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%23A6B5CA' stroke-width='1.5'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E") no-repeat right 12px center;border:1px solid #2B4567;border-radius:5px;padding:8px 32px 8px 12px!important}
.oc-text{background:none;border:0;font:inherit;color:#F3F6FB;text-decoration:underline;text-underline-offset:4px;cursor:pointer;padding:8px 4px!important}
.oc-bill{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:14px;padding:9px 0!important}
.oc-bill__amt{color:#F3F6FB}
.oc-item{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);gap:8px 40px;padding:12px 0!important}
.oc-facts{display:flex;flex-wrap:wrap;gap:8px 0}
.oc-facts>div{width:33.33%}
.oc-facts dt{font-size:14px;color:#A6B5CA}
.oc-facts dd{color:#F3F6FB}
.op a:focus-visible,.op button:focus-visible,.op select:focus-visible{outline:2px solid #8DB8FF;outline-offset:3px;border-radius:4px}
@media(max-width:760px){
  .op{font-size:16px}
  .op h1{font-size:29px}
  .op-wrap,.oc{padding-left:18px!important;padding-right:18px!important}
  .op-wrap{padding-top:26px}
  .op-boxes{grid-template-columns:1fr;gap:14px;margin-top:22px!important}
  .op-box{padding:18px 18px 20px!important}
  .op-box__s b{font-size:25px}
  .op-box__o{padding:12px 14px!important}
  .oc-cash,.oc-item{display:block}
  .oc-item .oc-facts{margin-top:8px}
  .oc-item{padding:14px 0!important}
  .oc-weeks{gap:4px}
  .oc-weeks__amt{font-size:12px}
  .oc-weeks__day{font-size:12px;white-space:normal;line-height:1.2;min-height:2.4em}
  .oc-tools select{flex:1 1 45%;min-width:0;min-height:44px}
  .oc-bill{grid-template-columns:56px minmax(0,1fr) auto;gap:10px}
}
`

function Hub() {
  return (
    <main className="op-wrap">
      <p className="op-meta">Tuesday, December 15, 7:05 AM</p>
      <h1>Three businesses, one login.</h1>
      <p className="op-lead">
        Each business keeps its own software and its own QuickBooks. The owner sees all of them here, and can ask about
        any of them on WhatsApp.
      </p>
      <nav className="op-boxes" aria-label="Businesses">
        {BUSINESSES.map((b) => (
          <Link key={b.title} href={b.href} className="op-box">
            <div className="op-box__t">{b.title}</div>
            <div className="op-box__k">{b.kind}</div>
            <div className="op-box__r">{b.reads.map((r) => <span key={r}>{r}</span>)}</div>
            <div className="op-box__s">
              {b.stats.map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}
            </div>
            <div className="op-box__n">{b.note}</div>
            <span className="op-box__o">{b.open}</span>
          </Link>
        ))}
      </nav>
      <p className="op-meta">Sample. The names and numbers are made up.</p>
    </main>
  )
}

export default function OperationsPortalSample({ desk }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <DemoLobby />
      <div className={`${DEMO_PORTAL_ROOT_CLASS} op`}>{desk === 'operations' ? <OpsCenterDesk /> : <Hub />}</div>
    </>
  )
}
