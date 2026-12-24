import { useState } from 'react'
import Head from 'next/head'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI, DEMO_HEAD, DEMO_MONO } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'
import OnePortalBrief from '../components/samples/OnePortalBrief'
import { Stages } from '../components/samples/TradePictures'
import { DEMO_EMBED_HIDE_LOBBY_CSS, getDemoEmbedServerProps } from '../lib/demoEmbed'

const BIZ = 'Northline Global'
const SIDEBAR = '#050F1C', ACCENT = '#8DB8FF', BG = '#081627', BORDER = '#1D3350'
const INK = '#F3F6FB', MUTED = '#A6B5CA', GREEN = '#5FD39A', RED = '#F0A08C', AMBER = '#E5B96A'

const money = (n) => '$' + Math.round(n).toLocaleString()
const fmtD = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

const NAV = [
  { id: 'today', label: 'Today' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'pos', label: 'Purchase orders' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'orders', label: 'Orders' },
  { id: 'books', label: 'Books' },
]

// Every landed figure is factory + freight + duty, so the tabs agree with each other.
const PIPELINE = [
  { id: 'PO-2841', vendor: 'Shenzhen Apex', status: 'In transit', eta: '2026-12-22', value: 48200, freight: 2950, duty: 1690, stage: 3 },
  { id: 'PO-2836', vendor: 'Guangzhou Bright', status: 'At port', eta: '2026-12-17', value: 31400, freight: 2010, duty: 1270, stage: 4 },
  { id: 'PO-2830', vendor: 'Ningbo Home Co', status: 'Customs hold', eta: '2026-12-08', value: 22100, freight: 1480, duty: 1220, stage: 4 },
  { id: 'PO-2825', vendor: 'Shenzhen Apex', status: 'Received', eta: '2026-11-30', value: 55600, freight: 3400, duty: 2160, stage: 5 },
  { id: 'PO-2819', vendor: 'Dongguan Pack', status: 'Draft', eta: '—', value: 18900, freight: 1200, duty: 700, stage: 1 },
].map((p) => ({ ...p, landed: p.value + p.freight + p.duty }))

const STAGES = ['Draft', 'Ordered', 'Shipped', 'In transit', 'At port', 'Received']

const INVENTORY = [
  { sku: 'NL-3318', name: 'LED desk lamp, matte black', onHand: 2200, allocated: 340, bin: 'B-04-11', unit: 13 },
  { sku: 'NL-4420', name: 'Ceramic planter set (3pc)', onHand: 840, allocated: 120, bin: 'A-12-03', unit: 20 },
  { sku: 'NL-2291', name: 'Bamboo cutting board 18"', onHand: 1560, allocated: 0, bin: 'A-08-02', unit: 6 },
  { sku: 'NL-5502', name: 'Woven storage basket, large', onHand: 680, allocated: 200, bin: 'B-09-01', unit: 12 },
  { sku: 'NL-1187', name: 'Stainless kitchen scale', onHand: 420, allocated: 80, bin: 'C-02-07', unit: 12 },
].map((i) => ({ ...i, value: i.onHand * i.unit }))

const ORDERS = [
  { id: 'SO-8821', customer: 'Fernhill Home', date: '2026-12-14', lines: 4, total: 8420, margin: 28.4, status: 'Picking' },
  { id: 'SO-8820', customer: 'Harbor & Pine', date: '2026-12-14', lines: 3, total: 4960, margin: 30.2, status: 'Packing' },
  { id: 'SO-8818', customer: 'Lakeside Retail', date: '2026-12-11', lines: 2, total: 3180, margin: 31.2, status: 'Shipped' },
  { id: 'SO-8814', customer: 'Main St Mercantile', date: '2026-12-10', lines: 6, total: 12400, margin: 24.8, status: 'Invoiced' },
  { id: 'SO-8809', customer: 'Saltmarsh Goods', date: '2026-12-08', lines: 3, total: 5640, margin: 29.1, status: 'Paid' },
  { id: 'SO-8803', customer: 'Fernhill Home', date: '2026-12-04', lines: 5, total: 9870, margin: 27.5, status: 'Paid' },
  { id: 'SO-8797', customer: 'Lakeside Retail', date: '2026-12-02', lines: 2, total: 2840, margin: 19.4, status: 'Paid' },
]

const sum = (rows, k) => rows.reduce((t, r) => t + r[k], 0)
const OPEN_POS = PIPELINE.filter((p) => p.stage < 5)
const LANDING = PIPELINE.filter((p) => p.stage >= 3 && p.stage < 5)
const inTransit = sum(LANDING, 'landed')
const openFactory = sum(OPEN_POS, 'value')
const openLanded = sum(OPEN_POS, 'landed')
const inventoryVal = sum(INVENTORY, 'value')
const unitsOnHand = sum(INVENTORY, 'onHand')
const unitsAllocated = sum(INVENTORY, 'allocated')
const OPEN_ORDERS = ORDERS.filter((o) => o.status === 'Picking' || o.status === 'Packing')
const SHIPPED = ORDERS.filter((o) => !OPEN_ORDERS.includes(o))
const shippedTotal = sum(SHIPPED, 'total')
const shippedMargin = (SHIPPED.reduce((t, o) => t + o.total * o.margin, 0) / shippedTotal).toFixed(1) + '%'

export default function NorthlineGlobal({ demoEmbed = false }) {
  const [tab, setTab] = useState('today')
  const [binSearch, setBinSearch] = useState('')

  const hcell = { padding: '8px 12px', fontSize: '12px', color: MUTED, background: '#0B1B2F', fontWeight: 600, letterSpacing: '0', textTransform: 'none', borderBottom: `1px solid ${BORDER}`, fontFamily: DEMO_MONO }
  const cell = (extra = {}) => ({ padding: '10px 12px', borderBottom: `1px solid #1D3350`, color: INK, fontSize: '13.5px', fontWeight: 500, fontFamily: DEMO_UI, ...extra })

  const Kpi = ({ k, v, sub, color }) => (
    <div style={{ padding: '4px 0', flex: 1, minWidth: '140px' }}>
      <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED, letterSpacing: '0', textTransform: 'none', marginBottom: '6px' }}>{k}</div>
      <div style={{ fontFamily: DEMO_HEAD, fontSize: '28px', fontWeight: 700, color: color || INK, lineHeight: 1, letterSpacing: '0.02em' }}>{v}</div>
      {sub && <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED, marginTop: '4px' }}>{sub}</div>}
    </div>
  )

  const stageColor = (stage) => {
    if (stage >= 5) return GREEN
    if (stage === 4) return AMBER
    if (stage >= 2) return ACCENT
    return MUTED
  }

  const filteredInv = binSearch
    ? INVENTORY.filter((i) => i.bin.toLowerCase().includes(binSearch.toLowerCase()) || i.sku.toLowerCase().includes(binSearch.toLowerCase()) || i.name.toLowerCase().includes(binSearch.toLowerCase()))
    : INVENTORY

  return (
    <>
      <Head>
        <title>{BIZ} — Import & Distribution Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        {demoEmbed ? <style>{DEMO_EMBED_HIDE_LOBBY_CSS}</style> : null}
      </Head>
      <style dangerouslySetInnerHTML={{ __html: `
        *{box-sizing:border-box;margin:0;padding:0}
        ${DEMO_RENDER_HINTS}
        html body{background:${BG};color:${INK}}
        .shell{display:flex;min-height:100vh;width:100%;max-width:100%;min-width:0}
        .side{width:210px;flex-shrink:0;background:${SIDEBAR};display:flex;flex-direction:column;padding:22px 12px;position:sticky;top:0;height:100vh;overflow-y:auto}
        .main{flex:1;min-width:0;max-width:100%;padding:28px 32px 60px;overflow-y:auto;overflow-x:visible}
        .table-card{background:#0E2138;border:1px solid ${BORDER};border-radius:4px;max-width:100%;min-width:0}
        .table-scroll{width:100%;max-width:100%;min-width:0;overflow-x:auto;-webkit-overflow-scrolling:touch}
        .nbtn{display:block;width:100%;text-align:left;padding:9px 13px;border-radius:4px;border:none;background:transparent;color:#8492A8;font-family:${DEMO_UI};font-size:13.5px;font-weight:500;cursor:pointer;margin-bottom:2px}
        .nbtn:hover{background:rgba(255,255,255,.06);color:#D3DCE9}
        .nbtn.on{background:rgba(255,255,255,.08);color:#fff}
        .kpi-row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px}
        .stage-bar{display:flex;gap:3px;margin-top:6px}
        .stage-dot{flex:1;height:4px;border-radius:2px;background:#0B1B2F}
        .stage-dot.on{background:${ACCENT}}
        .mobilenav{display:none}
        input.bin-search{width:100%;max-width:280px;padding:9px 12px;border:1px solid ${BORDER};border-radius:4px;font-family:${DEMO_UI};font-size:13px;background:#0E2138;margin-bottom:14px}
        @media(max-width:700px){
          .side{display:none}
          .main{padding:16px 14px 48px}
          .mobilenav{display:flex;overflow-x:auto;gap:2px;padding:8px 10px;background:${SIDEBAR};position:sticky;top:var(--demo-lobby-h, 56px);z-index:9;-webkit-overflow-scrolling:touch;scrollbar-width:none}
          .mobilenav::-webkit-scrollbar{display:none}
          .mobilenav::after{content:"";flex:0 0 8px}
          .mobilenav button{flex-shrink:0;border:none;background:transparent;color:#8492A8;font-family:${DEMO_UI};font-size:12px;font-weight:500;padding:8px 12px;border-radius:4px;cursor:pointer;white-space:nowrap}
          .mobilenav button.on{background:rgba(255,255,255,.1);color:#fff}
        }
      ` }} />

      {!demoEmbed && <DemoLobby />}

      <div className="mobilenav" style={demoEmbed ? undefined : { ['--demo-lobby-h']: '56px' }}>
        {NAV.map((n) => (
          <button key={n.id} type="button" className={tab === n.id ? 'on' : ''} onClick={() => setTab(n.id)}>{n.label}</button>
        ))}
      </div>

      <div className={`shell ${DEMO_PORTAL_ROOT_CLASS}`} id={demoEmbed ? 'jk-embed-app' : undefined}>
        <aside className="side">
          <div style={{ paddingBottom: '20px', borderBottom: '1px solid rgba(255,255,255,.08)', marginBottom: '16px' }}>
            <div style={{ fontFamily: DEMO_HEAD, fontSize: '17px', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>Northline<br />Global</div>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: ACCENT, letterSpacing: '0', marginTop: '5px' }}>Import & distribution</div>
          </div>
          <nav style={{ flex: 1 }}>
            {NAV.map((n) => (
              <button key={n.id} className={`nbtn${tab === n.id ? ' on' : ''}`} onClick={() => setTab(n.id)}>{n.label}</button>
            ))}
          </nav>
          <div style={{ borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: '14px', fontFamily: DEMO_MONO, fontSize: '12px', color: '#A6B5CA', lineHeight: 1.7 }}>
            SAMPLE PORTAL<br /><span style={{ color: ACCENT }}>JK No Jokes Financials</span>
          </div>
        </aside>

        <main className="main">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED, letterSpacing: '0', textTransform: 'none' }}>December 2026 · as of Dec 15</div>
              {tab !== 'today' && <div style={{ fontFamily: DEMO_HEAD, fontSize: '22px', fontWeight: 600 }}>{NAV.find((n) => n.id === tab)?.label}</div>}
            </div>
            <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED, background: '#0B1B2F', padding: '5px 12px', borderRadius: '20px' }}>Sample · JK No Jokes</div>
          </div>

          {tab === 'today' && (
            <OnePortalBrief
              theme={{ accent: ACCENT, ink: INK, muted: MUTED, border: BORDER, head: DEMO_HEAD, mono: DEMO_MONO, ui: DEMO_UI, good: GREEN, warn: RED, soft: '#0B1B2F' }}
              date="Tuesday, December 15 · 7:05 AM"
              title={`${LANDING.length} shipments on the way. ${SHIPPED.length} orders shipped this month.`}
              pictureFirst
              picture={
                <Stages
                  title="Where the goods are"
                  note="From purchase orders, freight bills and the warehouse count"
                  stages={[
                    { name: 'On the water', sub: 'at landed cost', items: PIPELINE.filter((p) => p.status === 'In transit').map((p) => ({ a: `${p.id} · ${p.vendor}`, b: `${money(p.value + p.freight + p.duty)} · lands ${p.eta.slice(5).replace('-', '/')}` })) },
                    { name: 'At port', sub: 'clearing customs', items: PIPELINE.filter((p) => p.stage === 4).map((p) => ({ a: `${p.id} · ${p.vendor}`, b: `${money(p.value + p.freight + p.duty)} · ${p.status.toLowerCase()}` })) },
                    { name: 'In the warehouse', sub: money(inventoryVal), on: true, items: INVENTORY.slice(0, 3).map((i) => ({ a: i.name, b: `${i.onHand.toLocaleString()} on hand, ${i.allocated.toLocaleString()} promised` })) },
                    { name: 'Shipped this month', sub: money(shippedTotal), on: true, items: SHIPPED.slice(0, 3).map((o) => ({ a: `${o.id} · ${o.customer}`, b: money(o.total) })) },
                  ]}
                />
              }
              sources={[
                { name: 'Order system', synced: '6:10 AM', detail: `${ORDERS.length} orders this month, ${OPEN_ORDERS.length} still open` },
                { name: 'Freight and customs bills', synced: '6:10 AM', detail: `${LANDING.length} shipments landing, costs added as bills arrive` },
                { name: 'QuickBooks', synced: '6:12 AM', detail: 'November closed. December open.' },
                { name: 'Phone line', synced: 'Live', detail: '6 calls yesterday, 1 not returned' },
              ]}
              numbers={[
                { label: 'On the water and at port', value: money(inTransit), from: `${LANDING.length} shipments at landed cost · purchase orders + freight bills` },
                { label: 'In the warehouse', value: money(inventoryVal), from: `${INVENTORY.length} products at landed cost` },
                { label: 'Shipped this month', value: money(shippedTotal), from: `${SHIPPED.length} orders · order system`, tone: 'good' },
                { label: 'Margin on shipped', value: shippedMargin, from: 'after factory, freight and duty' },
              ]}
              attention={[
                { from: 'Customs bills', text: 'PO-2830 has been held at customs for 7 days', why: 'Storage at the port is running $140 a day and lands in the cost of every unit on it.', amount: '$980', tone: 'warn' },
                { from: 'Phone + books', text: 'Main St Mercantile called about invoice SO-8814. A call back is due', why: 'Invoiced Dec 10. It is the largest open invoice.', amount: '$12,400' },
                { from: 'Freight + orders', text: 'Freight on PO-2841 came in over the quote', why: 'The next LED desk lamps land at $13.52, not $13.00. Two open orders are priced on the old cost.', amount: '+$1,150' },
                { from: 'Orders + cost', text: 'SO-8797 for Lakeside Retail shipped at 19.4% margin', why: 'It was priced before the last duty increase. Every other order this month is above 24%.', amount: '$2,840' },
              ]}
              chat={{
                time: 'Today 7:02 AM',
                q: "what's my landed cost on the desk lamp?",
                a: ['$13.00 a unit: $11.40 factory, $1.05 freight, $0.55 duty.', '2,200 in the warehouse, 340 already promised to orders.'],
                source: 'From purchase orders and freight bills',
              }}
              match={{
                title: 'Inventory on this screen agrees with QuickBooks',
                note: 'The two are compared every night, line by line. The Books tab shows each one.',
                portal: money(inventoryVal),
                books: money(inventoryVal),
              }}
            />
          )}

          {tab === 'pipeline' && (
            <>
              <div className="kpi-row">
                <Kpi k="On the water and at port" v={money(inTransit)} sub={`${LANDING.length} shipments · landed cost`} color={ACCENT} />
                <Kpi k="Open POs" v={String(OPEN_POS.length)} sub={`${money(openLanded)} landed`} />
                <Kpi k="Customs hold" v="1" sub="PO-2830 · 7 days" color={RED} />
              </div>
              {PIPELINE.map((p) => (
                <div key={p.id} style={{ background: '#0E2138', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '14px 16px', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '15px' }}>{p.id} · {p.vendor}</div>
                      <div style={{ fontSize: '12px', color: MUTED, marginTop: '3px' }}>{p.eta === "—" ? "Not ordered yet" : p.stage >= 5 ? `Received ${fmtD(p.eta)}` : p.status === "Customs hold" ? `Held since ${fmtD(p.eta)}` : `ETA ${fmtD(p.eta)}`}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: DEMO_MONO, fontSize: '12px', color: stageColor(p.stage), fontWeight: 600 }}>{p.status}</div>
                      <div style={{ fontFamily: DEMO_MONO, fontSize: '14px', fontWeight: 600, marginTop: '4px' }}>{money(p.landed)} landed</div>
                    </div>
                  </div>
                  <div className="stage-bar">
                    {STAGES.map((_, i) => (
                      <div key={i} className={`stage-dot${i < p.stage ? ' on' : ''}`} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontFamily: DEMO_MONO, fontSize: '12px', color: MUTED }}>
                    <span>Draft</span><span>Received</span>
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === 'pos' && (
            <>
              <div className="kpi-row">
                <Kpi k="Open POs at factory price" v={money(openFactory)} sub={`${OPEN_POS.length} purchase orders`} />
                <Kpi k="What they really cost landed" v={money(openLanded)} sub={`+${((openLanded / openFactory - 1) * 100).toFixed(1)}% freight and duty`} color={ACCENT} />
              </div>
              <div className="table-card">
                <div className="table-scroll">
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
                  <thead><tr>
                    <th style={hcell}>PO</th>
                    <th style={hcell}>Vendor</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Factory</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Freight</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Duty</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Landed</th>
                    <th style={hcell}>Status</th>
                  </tr></thead>
                  <tbody>
                    {PIPELINE.map((p) => (
                      <tr key={p.id}>
                        <td style={cell({ fontWeight: 600, fontFamily: DEMO_MONO })}>{p.id}</td>
                        <td style={cell()}>{p.vendor}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO })}>{money(p.value)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: MUTED })}>{money(p.freight)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: MUTED })}>{money(p.duty)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 600 })}>{money(p.landed)}</td>
                        <td style={cell({ color: stageColor(p.stage), fontWeight: 600, fontSize: '12px' })}>{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </>
          )}

          {tab === 'inventory' && (
            <>
              <div className="kpi-row">
                <Kpi k="In the warehouse" v={money(inventoryVal)} sub={`${INVENTORY.length} products · landed cost`} />
                <Kpi k="Promised to orders" v={unitsAllocated.toLocaleString()} sub="units already sold, not shipped" />
                <Kpi k="Free to sell" v={(unitsOnHand - unitsAllocated).toLocaleString()} sub={`of ${unitsOnHand.toLocaleString()} units on hand`} color={GREEN} />
              </div>
              <input
                className="bin-search"
                type="search"
                placeholder="Find by SKU, product, or bin…"
                value={binSearch}
                onChange={(e) => setBinSearch(e.target.value)}
              />
              <div className="table-card">
                <div className="table-scroll">
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '680px' }}>
                  <thead><tr>
                    <th style={hcell}>SKU</th>
                    <th style={hcell}>Product</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>On hand</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Allocated</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Landed / unit</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Value</th>
                    <th style={hcell}>Bin</th>
                  </tr></thead>
                  <tbody>
                    {filteredInv.map((i) => (
                      <tr key={i.sku}>
                        <td style={cell({ fontFamily: DEMO_MONO, fontWeight: 600 })}>{i.sku}</td>
                        <td style={cell()}>{i.name}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO })}>{i.onHand.toLocaleString()}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: i.allocated ? AMBER : MUTED })}>{i.allocated || '—'}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO })}>${i.unit.toFixed(2)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 600 })}>{money(i.value)}</td>
                        <td style={cell({ fontFamily: DEMO_MONO, color: MUTED })}>{i.bin}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </>
          )}

          {tab === 'orders' && (
            <>
              <div className="kpi-row">
                <Kpi k="Open orders" v={String(OPEN_ORDERS.length)} sub={`${money(sum(OPEN_ORDERS, 'total'))} · picking and packing`} />
                <Kpi k="Shipped this month" v={money(shippedTotal)} sub={`${SHIPPED.length} orders`} color={GREEN} />
                <Kpi k="Margin on shipped" v={shippedMargin} sub="after factory, freight and duty" color={ACCENT} />
              </div>
              <div className="table-card">
                <div className="table-scroll">
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '560px' }}>
                  <thead><tr>
                    <th style={hcell}>Order</th>
                    <th style={hcell}>Customer</th>
                    <th style={hcell}>Date</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Total</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Margin</th>
                    <th style={hcell}>Status</th>
                  </tr></thead>
                  <tbody>
                    {ORDERS.map((o) => (
                      <tr key={o.id}>
                        <td style={cell({ fontFamily: DEMO_MONO, fontWeight: 600 })}>{o.id}</td>
                        <td style={cell({ fontWeight: 500 })}>{o.customer}</td>
                        <td style={cell({ color: MUTED })}>{fmtD(o.date)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, fontWeight: 600 })}>{money(o.total)}</td>
                        <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: o.margin >= 28 ? GREEN : o.margin < 22 ? RED : INK })}>{o.margin}%</td>
                        <td style={cell({ fontWeight: 600, fontSize: '12px', color: o.status === 'Paid' ? GREEN : o.status === 'Picking' || o.status === 'Packing' ? AMBER : MUTED })}>{o.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </>
          )}

          {tab === 'books' && (
            <div style={{ background: '#0E2138', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '20px 22px', maxWidth: '640px' }}>
              <div style={{ fontFamily: DEMO_HEAD, fontSize: '20px', fontWeight: 600, color: INK, marginBottom: '8px' }}>December so far, checked against QuickBooks</div>
              <p style={{ fontSize: '13px', color: MUTED, lineHeight: 1.6, margin: '0 0 16px' }}>
                Freight and duty are added into each product's cost as the bills arrive, so a sale shows what you really made on it. Each line below is compared with QuickBooks every night.
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th style={hcell}>Line</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>Portal</th>
                    <th style={{ ...hcell, textAlign: 'right' }}>QuickBooks</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Inventory in the warehouse', money(inventoryVal), money(inventoryVal)],
                    ['Shipments on the way, at landed cost', money(inTransit), money(inTransit)],
                    ['Sales shipped in December', money(shippedTotal), money(shippedTotal)],
                    ['Margin on those sales', shippedMargin, shippedMargin],
                  ].map(([label, a, b]) => (
                    <tr key={label}>
                      <td style={cell()}>{label}</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO })}>{a}</td>
                      <td style={cell({ textAlign: 'right', fontFamily: DEMO_MONO, color: GREEN })}>{b} ✓</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </>
  )
}

export const getServerSideProps = ({ query }) => getDemoEmbedServerProps(query)
