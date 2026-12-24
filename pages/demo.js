import { useState, useEffect } from 'react'
import Head from 'next/head'
import DemoFontLinks from '../components/DemoFontLinks'
import DemoLobby from '../components/DemoLobby'
import OnePortalBrief from '../components/samples/OnePortalBrief'
import { Shelves } from '../components/samples/TradePictures'
import { DEMO_EMBED_HIDE_LOBBY_CSS, getDemoEmbedServerProps } from '../lib/demoEmbed'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI } from '../lib/demoFonts'

const CHAR = '#050F1C', SPICE = '#8DB8FF', KRAFT = '#E5B96A', CREAM = '#081627'
const INK = '#F3F6FB', MUTED = '#A6B5CA', GREEN = '#5FD39A', BORDER = '#1D3350', AMBER = '#E5B96A', RED = '#F0A08C'
const CARDBG = '#0E2138'
const BIZ = 'Summit Snacks Co.'

const money = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const m0 = (n) => '$' + Math.round(n).toLocaleString()
const sgn = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString()
const uid = () => Math.random().toString(36).slice(2, 9)
// Sample "as of" date — keeps relationship nudges aligned with the fictitious November dataset.
const DEMO_AS_OF = '2026-11-30'
const fmtAsOfLong = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const SAMPLE_HEADER = `Sample, made-up numbers · as of ${fmtAsOfLong(DEMO_AS_OF)}`
const todayStr = DEMO_AS_OF
const DEMO_MONTH_SHORT = new Date(`${DEMO_AS_OF}T00:00:00`).toLocaleDateString('en-US', { month: 'short' })
const demoLogStamp = () => fmtD(DEMO_AS_OF)
const demoNowMs = () => new Date(`${DEMO_AS_OF}T12:00:00`).getTime()
const fmtD = (s) => s ? new Date(s + 'T00:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' }) : '—'
const daysSince = (s) => s ? Math.round((demoNowMs() - new Date(s + 'T00:00:00').getTime()) / 86400000) : null

// consignment reconciliation
// A store's position is built from its dated visits, the way the live app's
// ledger works: a drop adds to the shelf, "sold" moves pieces from the shelf to
// what the store owes, a payment clears what is owed first, a pickup comes back,
// and a count is checked against what the books say should be there.
const price2 = (n) => '$' + Number(n).toFixed(2)
const piecesFor = (amt, price) => (price > 0 ? Math.round(amt / price) : 0)
const walkVisits = (visits, price) => {
  let shelf = 0, owed = 0, paid = 0, sent = 0, returned = 0, writtenOff = 0, counted = null, countedDate = ''
  const rows = []
  for (const v of visits) {
    let label = ''
    if (v.type === 'drop') { shelf += v.pieces; sent += v.pieces; label = v.note || `Dropped off ${v.pieces}` }
    else if (v.type === 'sold') { shelf -= v.pieces; owed += v.pieces; label = `Store sold ${v.pieces}, not paid yet` }
    else if (v.type === 'pay') { const n = piecesFor(v.amount, price); const fromOwed = Math.min(owed, n); owed -= fromOwed; shelf -= (n - fromOwed); paid += v.amount; label = `Check ${money(v.amount)}, pays for ${n}` }
    else if (v.type === 'pickup') { shelf -= v.pieces; returned += v.pieces; label = `Picked up ${v.pieces}` }
    else if (v.type === 'writeoff') { shelf -= v.pieces; writtenOff += v.pieces; label = `Wrote off ${v.pieces} missing` }
    else if (v.type === 'count') { counted = v.pieces; countedDate = v.date; const gap = shelf - v.pieces; label = gap === 0 ? `Counted ${v.pieces}, matches the books` : gap > 0 ? `Counted ${v.pieces}, ${gap} short` : `Counted ${v.pieces}, ${-gap} over` }
    rows.push({ ...v, label, shelf, owed, paid })
  }
  return { rows, sent, returned, paid, soldUnpaid: owed, writtenOff, counted, countedDate }
}
const withVisits = (c) => { const { rows, ...sum } = walkVisits(c.visits, c.price); return { ...c, ...sum } }
const recon = (c) => {
  const paidUnits = piecesFor(c.paid, c.price)
  const soldUnpaid = c.soldUnpaid || 0
  const expected = c.sent - c.returned - paidUnits - soldUnpaid - (c.writtenOff || 0)   // should still be on the shelf
  const variance = c.counted == null ? 0 : expected - c.counted    // + = missing / shrinkage
  return { paidUnits, soldUnpaid, owedVal: soldUnpaid * c.price, expected, variance, varVal: variance * c.price,
    status: c.counted == null ? 'uncounted' : variance === 0 ? 'reconciled' : variance > 0 ? 'short' : 'over' }
}

const V = (date, type, n) => (type === 'pay' ? { date, type, amount: n } : { date, type, pieces: n })
const SEED_CONSIGN = [
  { id: 'c-midtown', store: 'Midtown Market', region: 'North route', price: 8.5, lastContact: '2026-11-15', restock: 'now', notes: 'Reorders about every two weeks. Wants more of the Original.',
    visits: [V('2026-10-19', 'drop', 36), V('2026-11-02', 'drop', 36), V('2026-11-06', 'pay', 425), V('2026-11-15', 'sold', 16), V('2026-11-15', 'count', 6)] },
  { id: 'c-hillside', store: 'Hillside Grocery', region: 'North route', price: 8.5, lastContact: '2026-11-12', restock: 'now', notes: 'Light on the shelf after a strong week. Promised a delivery this week.',
    billed: { kind: 'invoice', no: '1042', date: '2026-11-16' },
    visits: [V('2026-10-20', 'drop', 30), V('2026-11-03', 'drop', 28), V('2026-11-05', 'pay', 340), V('2026-11-15', 'sold', 12), V('2026-11-15', 'count', 6)] },
  { id: 'c-parkway', store: 'Parkway Foods', region: 'North route', price: 9, lastContact: '2026-11-14', restock: 'good', notes: 'Steady account. Pays by post-dated check.',
    billed: { kind: 'check', no: '2231', date: '2026-12-04' },
    visits: [V('2026-10-19', 'drop', 34), V('2026-11-02', 'drop', 30), V('2026-11-04', 'pay', 360), V('2026-11-14', 'sold', 10), V('2026-11-14', 'count', 14)] },
  { id: 'c-cedar', store: 'Cedar Market', region: 'North route', price: 8, lastContact: '2026-10-30', restock: 'soon', notes: 'A month since you spoke. Check in and recount the shelf.',
    visits: [V('2026-10-12', 'drop', 20), V('2026-10-30', 'drop', 20), V('2026-11-02', 'pay', 200), V('2026-11-16', 'count', 8)] },
  { id: 'c-sunrise', store: 'Sunrise Grocers', region: 'North route', price: 8.5, lastContact: '2026-11-13', restock: 'soon', notes: 'New buyer contact. The trial is going well so far.',
    visits: [V('2026-10-21', 'drop', 36), V('2026-11-03', 'pay', 255), V('2026-11-13', 'count', 4)] },
  { id: 'c-harbor', store: 'Harbor Foods', region: 'South route', price: 8.5, lastContact: '2026-11-13', restock: 'good', notes: 'Clean account, always pays on time.',
    visits: [V('2026-10-14', 'drop', 24), V('2026-10-28', 'drop', 20), V('2026-11-03', 'pay', 340), V('2026-11-13', 'count', 4)] },
  { id: 'c-greenfield', store: 'Greenfield Grocery', region: 'South route', price: 8, lastContact: '2026-11-05', restock: 'soon', notes: 'Slower mover. Try a sampler display by the register.',
    visits: [V('2026-10-22', 'drop', 30), V('2026-11-01', 'pay', 160), V('2026-11-12', 'count', 9)] },
  { id: 'c-mainst', store: 'Main St. Market', region: 'South route', price: 8, lastContact: '2026-11-10', restock: 'good', notes: 'First delivery just landed. Follow up in two weeks.',
    visits: [V('2026-11-10', 'drop', 36), V('2026-11-10', 'count', 36)] },
  { id: 'c-lakeside', store: 'Lakeside Market', region: 'South route', price: 9, lastContact: '2026-11-16', restock: 'now', notes: 'Reorders fast. Strong location, push more here.',
    visits: [V('2026-10-15', 'drop', 26), V('2026-11-01', 'drop', 24), V('2026-11-05', 'pay', 270), V('2026-11-16', 'sold', 12), V('2026-11-16', 'count', 8)] },
].map(c => withVisits({ diagnosis: '', cycle: 1, ...c }))

const SEED_DIRECT = [
  { id: 'd-shopify', who: 'Online store (Shopify)', source: 'Shopify / online', units: 120, rev: 1560 },
  { id: 'd-farmers', who: 'Farmers market, downtown', source: 'Farmers market', units: 45, rev: 585 },
  { id: 'd-acme', who: 'Larkin & Reed, office bulk order', source: 'Wholesale / bulk', units: 60, rev: 540 },
  { id: 'd-popup', who: 'Weekend pop-up', source: 'Pop-up event', units: 30, rev: 390 },
]
const DIRECT_SOURCES = ['Shopify / online', 'Farmers market', 'Pop-up event', 'Wholesale / bulk', 'Other']

const SEED_ADS = [
  { id: 'a-ig', channel: 'Instagram Ads', spend: 600, rev: 1260, track: 'Meta pixel + code IG10', tracked: true },
  { id: 'a-inf', channel: 'Influencer — @njfoodie', spend: 400, rev: 840, track: 'Promo code NJFOODIE', tracked: true },
  { id: 'a-goog', channel: 'Google Search', spend: 300, rev: 390, track: 'Google conversion tag', tracked: true },
  { id: 'a-fb', channel: 'Facebook Ads', spend: 450, rev: 180, track: 'Meta pixel', tracked: true },
  { id: 'a-5k', channel: 'Local 5K Sponsorship', spend: 250, rev: 150, track: 'Estimated — needs a promo code', tracked: false },
  { id: 'a-fly', channel: 'Flyers / print', spend: 120, rev: 90, track: 'Estimated — needs a promo code', tracked: false },
]
const COGS_CATS = ['Ingredients', 'Packaging']
const EXP_CATS = ['Ingredients', 'Packaging', 'Marketing', 'Fees', 'Equipment', 'Travel', 'Other']
const DIAGNOSES = ['', 'Sold but not reported (store owes me)', 'Theft / shrinkage', 'Damaged or expired', 'Free samples given out', 'Miscount — recount needed', 'Unknown — investigating']
const RESTOCK = [{ id: 'good', label: 'Stocked', color: GREEN }, { id: 'soon', label: 'Order soon', color: AMBER }, { id: 'now', label: 'Needs more now', color: RED }]
const RM = Object.fromEntries(RESTOCK.map(r => [r.id, r]))
const verdict = (roas) => roas >= 2 ? { c: GREEN, t: 'Scale' } : roas >= 1 ? { c: AMBER, t: 'Watch' } : { c: RED, t: 'Cut' }

const PAY = [{ id: 'business', label: 'Business acct', color: MUTED }, { id: 'personal', label: 'Personal CC', color: RED }]
const PAYM = Object.fromEntries(PAY.map(p => [p.id, p]))
const SEED_EXPENSES = [
  { id: 'x-ing', vendor: 'Ingredient supplier', cat: 'Ingredients', amt: 1850, pay: 'business' },
  { id: 'x-pkg', vendor: 'Packaging & boxes', cat: 'Packaging', amt: 420, pay: 'personal' },
  { id: 'x-season', vendor: 'Seasoning & supplies', cat: 'Ingredients', amt: 260, pay: 'personal' },
  { id: 'x-booth', vendor: 'Market booth fee', cat: 'Fees', amt: 150, pay: 'personal' },
  { id: 'x-equip', vendor: 'Equipment repair', cat: 'Equipment', amt: 180, pay: 'business' },
  { id: 'x-gas', vendor: 'Gas & deliveries', cat: 'Travel', amt: 220, pay: 'personal' },
  { id: 'x-label', vendor: 'Labels & printing', cat: 'Packaging', amt: 95, pay: 'personal' },
]

// 11 prior months (current month is appended live) for the multi-month P&L
const MONTH_SERIES = [
  { m: 'Dec', directRev: 1200, consignRev: 900, cogs: 945, adSpend: 700, opexNonAd: 480 },
  { m: 'Jan', directRev: 1320, consignRev: 980, cogs: 1035, adSpend: 780, opexNonAd: 500 },
  { m: 'Feb', directRev: 1450, consignRev: 1050, cogs: 1125, adSpend: 850, opexNonAd: 510 },
  { m: 'Mar', directRev: 1600, consignRev: 1150, cogs: 1240, adSpend: 950, opexNonAd: 520 },
  { m: 'Apr', directRev: 1800, consignRev: 1300, cogs: 1395, adSpend: 1200, opexNonAd: 560 },
  { m: 'May', directRev: 2200, consignRev: 1600, cogs: 1710, adSpend: 1500, opexNonAd: 620 },
  { m: 'Jun', directRev: 1500, consignRev: 1100, cogs: 1170, adSpend: 900, opexNonAd: 520 },
  { m: 'Jul', directRev: 1650, consignRev: 1200, cogs: 1285, adSpend: 1050, opexNonAd: 540 },
  { m: 'Aug', directRev: 1820, consignRev: 1380, cogs: 1440, adSpend: 1350, opexNonAd: 600 },
  { m: 'Sep', directRev: 1900, consignRev: 1450, cogs: 1510, adSpend: 1500, opexNonAd: 620 },
  { m: 'Oct', directRev: 1980, consignRev: 1510, cogs: 1570, adSpend: 1650, opexNonAd: 640 },
]
const mLine = (mo) => {
  const rev = mo.directRev + mo.consignRev, gross = rev - mo.cogs, opex = mo.adSpend + mo.opexNonAd
  return { m: mo.m, directRev: mo.directRev, consignRev: mo.consignRev, rev, cogs: mo.cogs, gross, ad: mo.adSpend, otherOpex: mo.opexNonAd, opex, net: gross - opex }
}
const PNL_ROWS = [
  { label: 'Direct sales', key: 'directRev', kind: 'line', cost: false },
  { label: 'Consignment collected', key: 'consignRev', kind: 'line', cost: false },
  { label: 'Total revenue', key: 'rev', kind: 'subtotal', cost: false },
  { label: 'Cost of goods sold', key: 'cogs', kind: 'line', cost: true },
  { label: 'Gross profit', key: 'gross', kind: 'subtotal', cost: false },
  { label: 'Advertising', key: 'ad', kind: 'line', cost: true },
  { label: 'Other operating costs', key: 'otherOpex', kind: 'line', cost: true },
  { label: 'Total operating expenses', key: 'opex', kind: 'subtotal', cost: true },
  { label: 'Net profit / loss', key: 'net', kind: 'total', cost: false },
]

// products sold this month (swap illustrations for real photos anytime)
const PRODUCTS = [
  { name: 'Original Beef Jerky', color: '#F0A08C', icon: 'loaf', week: 35, month: 122 },
  { name: 'Honey BBQ Bites', color: '#E5B96A', icon: 'babka', week: 26, month: 88 },
  { name: 'Sea Salt Crisps', color: '#E5B96A', icon: 'croissant', week: 21, month: 69 },
  { name: 'Trail Mix Singles', color: '#E5B96A', icon: 'muffin', week: 20, month: 63 },
  { name: 'Spicy Sriracha', color: '#F0A08C', icon: 'loaf', week: 18, month: 58 },
  { name: 'Sweet & Smoky', color: '#E5B96A', icon: 'braid', week: 14, month: 51 },
  { name: 'Classic Nut Mix', color: '#E5B96A', icon: 'bagel', week: 12, month: 45 },
  { name: 'Family Size Pouch', color: '#E5B96A', icon: 'baguette', week: 9, month: 34 },
]
// per-period sales for the front-page leaderboards (week vs month)
const STORE_PERF = [
  { store: 'Midtown Market', week: 13, weekRev: 110, month: 50, monthRev: 425 },
  { store: 'Hillside Grocery', week: 10, weekRev: 85, month: 40, monthRev: 340 },
  { store: 'Parkway Foods', week: 11, weekRev: 99, month: 40, monthRev: 360 },
  { store: 'Harbor Foods', week: 10, weekRev: 85, month: 40, monthRev: 340 },
  { store: 'Lakeside Market', week: 9, weekRev: 81, month: 30, monthRev: 270 },
  { store: 'Sunrise Grocers', week: 8, weekRev: 68, month: 30, monthRev: 255 },
  { store: 'Cedar Market', week: 7, weekRev: 56, month: 25, monthRev: 200 },
  { store: 'Greenfield Grocery', week: 6, weekRev: 48, month: 20, monthRev: 160 },
  { store: 'Main St. Market', week: 0, weekRev: 0, month: 0, monthRev: 0 },
]
const DIRECT_PERF = [
  { who: 'Online store (Shopify)', source: 'Shopify / online', week: 31, weekRev: 403, month: 120, monthRev: 1560 },
  { who: 'Weekend pop-up', source: 'Pop-up event', week: 30, weekRev: 390, month: 30, monthRev: 390 },
  { who: 'Farmers market, downtown', source: 'Farmers market', week: 20, weekRev: 260, month: 45, monthRev: 585 },
  { who: 'Larkin & Reed, office bulk', source: 'Wholesale / bulk', week: 0, weekRev: 0, month: 60, monthRev: 540 },
]
const Item = ({ color, type }) => {
  const SH = '#0E2138', DK = '#F3F6FB'
  const W = { display: 'block', margin: '0 auto' }
  if (type === 'bagel') return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <circle cx="32" cy="33" r="22" fill={color} />
      <ellipse cx="32" cy="26" rx="18" ry="11" fill={SH} opacity="0.12" />
      <circle cx="32" cy="33" r="8.5" fill={CREAM} />
      <circle cx="32" cy="33" r="8.5" fill="none" stroke={DK} strokeOpacity="0.1" strokeWidth="2" />
      {[[24, 21], [40, 22], [45, 32], [23, 41], [40, 43], [31, 17]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="1.9" ry="1.3" fill={SH} opacity="0.6" />
      ))}
    </svg>
  )
  if (type === 'croissant') return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <g transform="rotate(20 32 32)">
        <path d="M41 16 A18 18 0 1 0 41 48" fill="none" stroke={color} strokeWidth="15" strokeLinecap="round" />
        <path d="M41 16 A18 18 0 1 0 41 48" fill="none" stroke={SH} strokeOpacity="0.16" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  )
  if (type === 'muffin') return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <path d="M21 35 L25 53 L39 53 L43 35 Z" fill={color} opacity="0.82" />
      <path d="M28 37 L29 52 M34 37 L34 52" stroke={DK} strokeOpacity="0.13" strokeWidth="2" strokeLinecap="round" />
      <path d="M15 36 C15 23 24 17 32 17 C40 17 49 23 49 36 Z" fill={color} />
      <path d="M19 31 C21 24 27 21 32 21" stroke={SH} strokeOpacity="0.3" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {[[25, 28], [34, 25], [40, 31], [30, 33]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill={DK} opacity="0.22" />
      ))}
    </svg>
  )
  if (type === 'braid') return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <ellipse cx="32" cy="33" rx="25" ry="14" fill={color} />
      <ellipse cx="32" cy="28" rx="21" ry="8" fill={SH} opacity="0.1" />
      {[21, 30, 39, 48].map((x, i) => (
        <path key={i} d={`M${x} 21 L${x - 9} 45`} stroke={DK} strokeOpacity="0.14" strokeWidth="2.5" strokeLinecap="round" />
      ))}
    </svg>
  )
  if (type === 'baguette') return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <g transform="rotate(-32 32 32)">
        <rect x="7" y="27" width="50" height="12" rx="6" fill={color} />
        <rect x="11" y="29" width="42" height="3" rx="1.5" fill={SH} opacity="0.2" />
        {[18, 28, 38, 48].map((x, i) => (
          <path key={i} d={`M${x} 28 L${x + 5} 38`} stroke={DK} strokeOpacity="0.16" strokeWidth="2" strokeLinecap="round" />
        ))}
      </g>
    </svg>
  )
  if (type === 'babka') return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <rect x="12" y="14" width="40" height="36" rx="9" fill={color} />
      <rect x="14" y="17" width="36" height="8" rx="6" fill={SH} opacity="0.12" />
      <path d="M32 32 C32 28.5 36 28.5 36 32 C36 37 28 37 28 31 C28 23.5 40 23.5 40 32 C40 41 24 41 24 31" fill="none" stroke={SH} strokeOpacity="0.42" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
  // loaf (default — sourdough / rye)
  return (
    <svg width="56" height="56" viewBox="0 0 64 64" style={W}>
      <path d="M9 41 C9 25 22 19 32 19 C42 19 55 25 55 41 C55 46 52 49 47 49 L17 49 C12 49 9 46 9 41 Z" fill={color} />
      <path d="M14 28 C20 23 26 22 30 22" stroke={SH} strokeOpacity="0.25" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {[[24, 28, 18, 38], [33, 26, 27, 39], [44, 28, 38, 38]].map(([x1, y1, x2, y2], i) => (
        <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} stroke={SH} strokeOpacity="0.38" strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <rect x="11" y="46" width="42" height="3" rx="1.5" fill={DK} opacity="0.1" />
    </svg>
  )
}

const MONO = "'IBM Plex Mono', monospace"

export default function Demo({ demoEmbed = false }) {
  const [tab, setTab] = useState('overview')
  const [consign, setConsign] = useState(SEED_CONSIGN)
  const [direct, setDirect] = useState(SEED_DIRECT)
  const [ads, setAds] = useState(SEED_ADS)
  const [expanded, setExpanded] = useState(null)
  const [draft, setDraft] = useState({})
  const [adding, setAdding] = useState(false)
  const [consignSearch, setConsignSearch] = useState('')
  const [alertOpen, setAlertOpen] = useState(null)
  const [statementFor, setStatementFor] = useState(null)
  const [waFor, setWaFor] = useState(null)
  const [waCopied, setWaCopied] = useState(false)
  const [invNo, setInvNo] = useState(1043)
  const [cf, setCf] = useState({ store: '', price: '', sent: '' })
  const expenses = SEED_EXPENSES
  const [addingD, setAddingD] = useState(false)
  const [df, setDf] = useState({ who: '', source: 'Shopify / online', units: '', rev: '' })
  const [pnlMonths, setPnlMonths] = useState(2)
  const [pnlView, setPnlView] = useState('single')
  const [rangeStart, setRangeStart] = useState(0)
  const [rangeEnd, setRangeEnd] = useState(99)
  const [drill, setDrill] = useState(null)
  const [overviewBack, setOverviewBack] = useState(false)
  const [scrollConsignId, setScrollConsignId] = useState(null)
  const [highlightDirectId, setHighlightDirectId] = useState(null)
  const [pnlSections, setPnlSections] = useState({ revenue: true, cogs: true, opex: true })
  const [period, setPeriod] = useState('month')
  const [costPerBag, setCostPerBag] = useState(4.5)
  const [logoOk, setLogoOk] = useState(true)
  const [addingA, setAddingA] = useState(false)
  const [af, setAf] = useState({ channel: '', spend: '', rev: '', track: '' })
  useEffect(() => {
    if (!demoEmbed) return
    document.documentElement.classList.add('demo-embed')
    window.scrollTo(0, 0)
    return () => document.documentElement.classList.remove('demo-embed')
  }, [demoEmbed])

  useEffect(() => {
    if (!drill) return
    const onKey = (e) => { if (e.key === 'Escape') setDrill(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drill])

  useEffect(() => {
    if (!scrollConsignId || tab !== 'consign') return
    const run = () => {
      const el = document.getElementById(`consign-store-${scrollConsignId}`)
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 72
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
      }
      setScrollConsignId(null)
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(run))
    return () => cancelAnimationFrame(id)
  }, [scrollConsignId, tab, expanded])

  useEffect(() => {
    if (!highlightDirectId || tab !== 'direct') return
    const run = () => {
      const el = document.getElementById(`direct-sale-${highlightDirectId}`)
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 72
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
      }
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(run))
    const tm = setTimeout(() => setHighlightDirectId(null), 2800)
    return () => { cancelAnimationFrame(id); clearTimeout(tm) }
  }, [highlightDirectId, tab])

  const dv = (k) => draft[k] || ''
  const setDv = (k, v) => setDraft({ ...draft, [k]: v })
  const upd = (id, patch) => setConsign(consign.map(c => c.id === id ? { ...c, ...patch } : c))

  const logVisit = (id) => {
    const act = dv(id + '_act') || 'drop', raw = dv(id + '_val'), n = Number(raw), date = dv(id + '_date') || todayStr
    if (raw === '' || (act === 'count' ? n < 0 : !(n > 0))) return
    setConsign(consign.map(c => c.id !== id ? c : withVisits({ ...c, visits: [...c.visits, V(date, act, n)], billed: act === 'pay' ? null : c.billed, lastContact: date > (c.lastContact || '') ? date : c.lastContact })))
    setDraft({ ...draft, [id + '_val']: '' })
  }
  const billStore = (id) => {
    const c = consign.find(x => x.id === id); if (!c) return
    upd(id, { billed: { kind: 'invoice', no: String(invNo), date: todayStr, fresh: true } })
    setInvNo(invNo + 1)
  }
  const addPartner = () => {
    if (!cf.store.trim()) return
    const sent = Number(cf.sent) || 0
    setConsign([withVisits({ id: uid(), store: cf.store.trim(), region: 'New stores', price: Number(cf.price) || 0, diagnosis: '', cycle: 1, lastContact: todayStr, restock: 'good', notes: '', visits: sent > 0 ? [V(todayStr, 'drop', sent)] : [] }), ...consign])
    setCf({ store: '', price: '', sent: '' }); setAdding(false)
  }
  const closeOut = (id) => {
    const c = consign.find(x => x.id === id); if (!c) return
    const { variance } = recon(c)
    const settle = variance > 0 ? [V(todayStr, c.diagnosis === 'Sold but not reported (store owes me)' ? 'sold' : 'writeoff', variance)] : []
    const shelf = c.counted == null ? 0 : c.counted
    setConsign(consign.map(x => x.id !== id ? x : withVisits({ ...x, diagnosis: '', cycle: (x.cycle || 1) + 1,
      visits: [...x.visits, ...settle, { date: todayStr, type: 'count', pieces: shelf }] })))
  }
  const addDirect = () => { if (!df.who.trim()) return; setDirect([{ id: uid(), who: df.who.trim(), source: df.source, units: Number(df.units) || 0, rev: Number(df.rev) || 0 }, ...direct]); setDf({ who: '', source: 'Shopify / online', units: '', rev: '' }); setAddingD(false) }
  const removeDirect = (id) => setDirect(direct.filter(d => d.id !== id))
  const addAd = () => { if (!af.channel.trim()) return; const tr = af.track.trim(); setAds([{ id: uid(), channel: af.channel.trim(), spend: Number(af.spend) || 0, rev: Number(af.rev) || 0, track: tr || 'Estimated — needs a promo code', tracked: !!tr }, ...ads]); setAf({ channel: '', spend: '', rev: '', track: '' }); setAddingA(false) }
  const removeAd = (id) => setAds(ads.filter(a => a.id !== id))
  const setAdField = (id, f, v) => setAds(ads.map(a => a.id !== id ? a : (f === 'track' ? { ...a, track: v, tracked: v.trim().length > 0 } : { ...a, [f]: Number(v) || 0 })))

  // aggregates
  const R = consign.map(c => ({ ...c, ...recon(c) }))
  const cashCollected = consign.reduce((s, c) => s + c.paid, 0)
  const shelfUnits = (c) => (c.counted == null ? Math.max(recon(c).expected, 0) : c.counted)
  const onShelfVal = R.reduce((s, c) => s + shelfUnits(c) * c.price, 0)
  const missUnits = R.reduce((s, c) => s + (c.variance > 0 ? c.variance : 0), 0)
  const missVal = R.reduce((s, c) => s + (c.variance > 0 ? c.varVal : 0), 0)
  const owedUnits = R.reduce((s, c) => s + c.soldUnpaid, 0)
  const owedVal = R.reduce((s, c) => s + c.owedVal, 0)
  const owedStatus = (c) => {
    const b = c.billed
    if (!b) return { text: 'Not billed yet', late: false }
    if (b.kind === 'check') return { text: `Check #${b.no} for ${money(c.owedVal)}, dated ${fmtD(b.date)}. Deposit that day.`, late: false }
    const age = Math.round((new Date(`${DEMO_AS_OF}T00:00:00`) - new Date(`${b.date}T00:00:00`)) / 86400000)
    if (b.fresh) return { text: `QuickBooks invoice #${b.no} · ${money(c.owedVal)} for ${c.soldUnpaid} pieces`, late: false }
    return { text: `Invoice #${b.no} sent ${fmtD(b.date)}, ${age} days ago${age > 10 ? '. Follow up.' : ''}`, late: age > 10 }
  }
  const waMessage = (c) => {
    const lastPay = c.visits.filter(v => v.type === 'pay').slice(-1)[0]
    const lines = [`Hi ${c.store}, this is ${BIZ.replace(' Co.', '')}.`, `At the last count (${fmtD(c.countedDate)}) you had ${c.counted == null ? 0 : c.counted} on the shelf.`]
    if (c.soldUnpaid) lines.push(`${c.soldUnpaid} pieces sold and not paid yet: ${money(c.owedVal)}.`)
    if (lastPay) lines.push(`Last payment: ${money(lastPay.amount)} on ${fmtD(lastPay.date)}. Thank you.`)
    if (c.variance > 0) lines.push(`We are also ${c.variance} short against what was delivered. Can you check the back?`)
    lines.push(c.restock === 'now' ? 'I can bring a restock this week. What day works?' : 'Let me know when you want the next delivery.')
    return lines.join('\n')
  }
  const consignVisible = R.filter(c => !consignSearch.trim() || c.store.toLowerCase().includes(consignSearch.trim().toLowerCase()))
  const worst = R.filter(c => c.variance > 0).sort((a, b) => b.variance - a.variance)[0]
  const directRev = direct.reduce((s, d) => s + d.rev, 0)
  const directUnits = direct.reduce((s, d) => s + d.units, 0)
  const adSpend = ads.reduce((s, a) => s + a.spend, 0)
  const adRev = ads.reduce((s, a) => s + a.rev, 0)
  const redAds = ads.filter(a => a.rev / a.spend < 1)
  const wastedSpend = redAds.reduce((s, a) => s + a.spend, 0)
  const wastedReturn = redAds.reduce((s, a) => s + a.rev, 0)
  const revenue = directRev + cashCollected
  // P&L
  const pct = (n) => revenue ? Math.round(n / revenue * 100) : 0
  const soldBags = directUnits + R.reduce((s, c) => s + c.paidUnits, 0)
  const cogs = soldBags * costPerBag
  const directProfit = directRev - directUnits * costPerBag
  const opexNonAd = expenses.filter(e => !COGS_CATS.includes(e.cat)).reduce((s, e) => s + e.amt, 0)
  const grossProfit = revenue - cogs
  const totalOpex = opexNonAd + adSpend
  const netProfit = grossProfit - totalOpex
  const bagsPeriod = PRODUCTS.reduce((s, p) => s + p[period], 0)
  const overviewWeekRevenue = STORE_PERF.reduce((s, x) => s + x.weekRev, 0) + DIRECT_PERF.reduce((s, x) => s + x.weekRev, 0)
  const overviewRevenue = period === 'week' ? overviewWeekRevenue : revenue
  const bagsOut = R.reduce((s, c) => s + shelfUnits(c), 0)

  // monthly close → QB (Shopify online excluded — it books through Shopify, no double-count)
  const shopifyRev = direct.filter(d => d.source === 'Shopify / online').reduce((s, d) => s + d.rev, 0)
  const offlineDirectRev = direct.filter(d => d.source !== 'Shopify / online').reduce((s, d) => s + d.rev, 0)
  const offlineDirectUnits = direct.filter(d => d.source !== 'Shopify / online').reduce((s, d) => s + d.units, 0)
  const consignUnits = R.reduce((s, c) => s + c.paidUnits, 0)
  const closeIncome = cashCollected + offlineDirectRev
  const closeUnits = consignUnits + offlineDirectUnits
  const closeCogs = closeUnits * costPerBag
  const closeAR = R.filter(c => c.variance > 0 && c.diagnosis === 'Sold but not reported (store owes me)').reduce((s, c) => s + c.varVal, 0)

  // multi-month series — current month appended live so interactivity flows through
  const monthsAll = [...MONTH_SERIES, { m: DEMO_MONTH_SHORT, directRev, consignRev: cashCollected, cogs, adSpend, opexNonAd }]
  const lines = monthsAll.slice(-pnlMonths).map(mLine)
  const lastL = lines[lines.length - 1]
  const baseL = lines[0]
  const tMovers = [
    { label: 'direct sales', key: 'directRev', cost: false },
    { label: 'consignment', key: 'consignRev', cost: false },
    { label: 'cost of goods', key: 'cogs', cost: true },
    { label: 'advertising', key: 'ad', cost: true },
    { label: 'other operating costs', key: 'otherOpex', cost: true },
  ].map(d => ({ ...d, delta: (d.cost ? -lastL[d.key] : lastL[d.key]) - (d.cost ? -baseL[d.key] : baseL[d.key]) }))
  const tBest = tMovers.slice().sort((a, b) => b.delta - a.delta)[0]
  const tWorst = tMovers.slice().sort((a, b) => a.delta - b.delta)[0]
  const tNetDelta = lastL.net - baseL.net
  const tRevDelta = lastL.rev - baseL.rev
  const rangeNet = lines.reduce((s, l) => s + l.net, 0)
  const rangeRev = lines.reduce((s, l) => s + l.rev, 0)

  // date-range aggregation — P&L summed across a chosen month span (e.g. Jan–Mar)
  const rngA = Math.min(rangeStart, monthsAll.length - 1)
  const rngB = Math.min(Math.max(rangeEnd, rngA), monthsAll.length - 1)
  const rngLines = monthsAll.slice(rngA, rngB + 1).map(mLine)
  const rngAgg = {}
  PNL_ROWS.forEach(r => { rngAgg[r.key] = rngLines.reduce((s, l) => s + (l[r.key] || 0), 0) })
  const rngLabel = monthsAll.length ? `${monthsAll[rngA].m}–${monthsAll[rngB].m}` : ''
  const rngPct = (n) => rngAgg.rev ? Math.round(n / rngAgg.rev * 100) : 0
  const rngMonthCount = rngB - rngA + 1
  const demoMonthLabel = new Date(`${DEMO_AS_OF}T00:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

  const navFromOverview = (nextTab, extra) => {
    setOverviewBack(true)
    setTab(nextTab)
    setExpanded(null)
    extra?.()
  }
  const goOverviewPnl = () => navFromOverview('pnl', () => setPnlView('single'))
  const openConsignStore = (storeName) => {
    const c = consign.find(x => x.store === storeName)
    if (!c) { navFromOverview('consign'); return }
    navFromOverview('consign', () => { setExpanded(c.id); setScrollConsignId(c.id) })
  }
  const openDirectPerf = (perf) => {
    const d = direct.find(x => x.who === perf.who || x.source === perf.source)
    navFromOverview('direct', () => { if (d) setHighlightDirectId(d.id) })
  }
  const openDrill = (payload) => setDrill(payload)
  const drillDirectRows = () => direct.map(d => ({ l: d.who, sub: d.source, n: d.rev, v: m0(d.rev) }))
  const drillConsignRows = () => R.filter(c => c.paid > 0).map(c => ({ l: c.store, sub: `${c.paidUnits} sold`, n: c.paid, v: m0(c.paid) }))
  const drillCogsRows = () => [
    { l: 'Direct sales units', sub: `${directUnits} × ${money(costPerBag)}`, n: directUnits * costPerBag, v: `−${m0(directUnits * costPerBag)}` },
    { l: 'Consignment units sold', sub: `${consignUnits} × ${money(costPerBag)}`, n: consignUnits * costPerBag, v: `−${m0(consignUnits * costPerBag)}` },
  ]
  const drillAdRows = () => ads.map(a => ({ l: a.channel, sub: a.spend ? `${(a.rev / a.spend).toFixed(1)}× ROAS` : '', n: a.spend, v: `−${m0(a.spend)}` }))
  const drillExpCatRows = (cat) => {
    const list = expenses.filter(e => e.cat === cat)
    const n = list.reduce((s, e) => s + e.amt, 0)
    return { total: n, rows: list.map(e => ({ l: e.vendor, sub: PAYM[e.pay] ? PAYM[e.pay].label : '', n: e.amt, v: `−${m0(e.amt)}` })) }
  }
  const drillRangeMonths = (key) => rngLines.map(l => {
    const raw = l[key] || 0
    const n = Math.abs(raw)
    const cost = PNL_ROWS.find(r => r.key === key)?.cost
    return { l: l.m, sub: '', n, v: cost ? `−${m0(n)}` : m0(n) }
  })
  const drillCloseIncomeRows = () => [
    { l: 'Consignment collected', sub: '', n: cashCollected, v: m0(cashCollected) },
    { l: 'Direct sales — non-Shopify', sub: '', n: offlineDirectRev, v: m0(offlineDirectRev) },
  ]
  const drillCloseCogsRows = () => [
    { l: 'Consignment units sold', sub: `${consignUnits} × ${money(costPerBag)}`, n: consignUnits * costPerBag, v: `−${m0(consignUnits * costPerBag)}` },
    { l: 'Offline direct units', sub: `${offlineDirectUnits} × ${money(costPerBag)}`, n: offlineDirectUnits * costPerBag, v: `−${m0(offlineDirectUnits * costPerBag)}` },
  ]
  const drillShopifyRows = () => direct.filter(d => d.source === 'Shopify / online').map(d => ({ l: d.who, sub: d.source, n: d.rev, v: m0(d.rev) }))
  const drillARRows = () => R.filter(c => c.variance > 0 && c.diagnosis === 'Sold but not reported (store owes me)').map(c => ({ l: c.store, sub: `${c.variance} items`, n: c.varVal, v: money(c.varVal) }))

  const card = { background: CARDBG, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '20px' }
  const lbl = { fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-s,12px)', fontWeight: 600, letterSpacing: '0.7px', textTransform: 'none', color: '#94A2B8' }
  const inp = { padding: '10px 12px', fontSize: '14px', border: `1px solid ${BORDER}`, borderRadius: '4px', background: CREAM, color: INK, outline: 'none', fontFamily: 'inherit' }
  const big = { fontFamily: "'Inter', sans-serif", fontWeight: 700, letterSpacing: '-0.4px' }
  const btn = { fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: 'var(--fs-m,13px)', letterSpacing: '0.1px', cursor: 'pointer' }

  const tapKey = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e) } }
  const KPI = ({ k, v, sub, accent, onClick }) => (
    <div onClick={onClick} onKeyDown={onClick ? tapKey(onClick) : undefined} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      className={onClick ? 'sm-click' : undefined}
      style={{ ...card, flex: 1, minWidth: '150px', padding: '15px 17px', position: 'relative', ...(onClick ? { cursor: 'pointer' } : {}) }}>
      <div style={lbl}>{k}</div>
      <div style={{ ...big, fontSize: '29px', color: accent || INK, lineHeight: 1.15, marginTop: '4px' }}>{v}</div>
      <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-s,12px)', fontWeight: 400, color: '#94A2B8', marginTop: '3px' }}>{sub}</div>
      {onClick ? <span style={{ position: 'absolute', top: '11px', right: '13px', color: '#94A2B8', fontSize: '15px', lineHeight: 1 }} aria-hidden="true">›</span> : null}
    </div>
  )
  const MiniToggle = ({ value, onChange }) => (
    <div style={{ display: 'inline-flex', border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden', flexShrink: 0 }}>
      {[['week', 'Week'], ['month', 'Month']].map(([p, l]) => (
        <button key={p} onClick={() => onChange(p)} style={{ padding: '4px 11px', border: 'none', background: value === p ? '#F3F6FB' : 'transparent', color: value === p ? '#07142A' : MUTED, fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-s,12px)', fontWeight: 600, cursor: 'pointer' }}>{l}</button>
      ))}
    </div>
  )
  const TieMark = () => <span style={{ color: '#94A2B8', fontSize: 'var(--fs-s,12px)', lineHeight: 1 }} aria-hidden="true">✓</span>
  const Row = ({ l, v, neg, bold, top, tie }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: top ? `1px solid ${BORDER}` : 'none' }}>
      <span style={{ fontSize: 'var(--fs-m,13px)', color: bold ? INK : MUTED, fontWeight: bold ? 600 : 400 }}>{l}</span>
      <span style={{ fontFamily: MONO, fontSize: 'var(--fs-m,13px)', color: neg ? RED : (bold ? INK : MUTED), fontWeight: bold ? 600 : 400, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
        {tie ? <TieMark /> : null}{v}
      </span>
    </div>
  )
  const DrillLine = ({ l, v, onDrill, muted = true }) => (
    <div onClick={onDrill} onKeyDown={tapKey(onDrill)} role="button" tabIndex={0} className="sm-click sm-tap-row"
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '10px 4px', minHeight: '40px', cursor: 'pointer', borderRadius: '4px' }}>
      <span style={{ fontSize: 'var(--fs-m,13px)', color: muted ? MUTED : INK, fontWeight: muted ? 400 : 600 }}>{l}</span>
      <span style={{ fontFamily: MONO, fontSize: 'var(--fs-m,13px)', color: muted ? MUTED : INK, display: 'inline-flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
        {v}<span style={{ color: '#94A2B8', fontSize: '14px' }} aria-hidden="true">›</span>
      </span>
    </div>
  )
  const PnlSectionHead = ({ sectionKey, title }) => (
    <div onClick={() => setPnlSections(s => ({ ...s, [sectionKey]: !s[sectionKey] }))} onKeyDown={tapKey(() => setPnlSections(s => ({ ...s, [sectionKey]: !s[sectionKey] })))}
      role="button" tabIndex={0} className="sm-click sm-tap-row"
      style={{ ...lbl, color: KRAFT, margin: sectionKey === 'revenue' ? '4px 0' : '16px 0 6px', display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', padding: '6px 4px', minHeight: '40px', borderRadius: '4px' }}>
      <span style={{ fontSize: 'var(--fs-s,12px)', color: SPICE }} aria-hidden="true">{pnlSections[sectionKey] ? '▼' : '▶'}</span>
      {title}
    </div>
  )
  const DrillOverlay = () => {
    if (!drill) return null
    const sum = drill.rows.reduce((s, r) => s + (r.n || 0), 0)
    const tied = Math.round(sum * 100) === Math.round((drill.totalN || 0) * 100)
    const totalDisp = drill.totalV || m0(drill.totalN)
    return (
      <div onClick={() => setDrill(null)} role="presentation"
        style={{ position: 'fixed', inset: 0, background: 'rgba(30,42,58,.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 'max(24px, env(safe-area-inset-top)) 16px 24px', zIndex: 80, overflowY: 'auto', overflowX: 'hidden' }}>
        <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="drill-title"
          style={{ background: CARDBG, borderRadius: '4px', border: `1px solid ${BORDER}`, maxWidth: '640px', width: '100%', padding: '18px 18px 16px', boxShadow: 'none', maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexShrink: 0 }}>
            <div id="drill-title" style={{ ...big, fontSize: '17px', color: INK, lineHeight: 1.25, paddingRight: '8px' }}>{drill.title}</div>
            <button type="button" onClick={() => setDrill(null)} aria-label="Close"
              style={{ background: 'none', border: 'none', fontSize: '24px', color: MUTED, cursor: 'pointer', lineHeight: 1, padding: '0 4px', minHeight: '40px' }}>×</button>
          </div>
          <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, margin: '6px 0 12px', flexShrink: 0, display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            <span>{drill.period}</span>
            <span>·</span>
            <span>{drill.rows.length} {drill.rows.length === 1 ? 'entry' : 'entries'}</span>
            <span>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              total <b style={{ color: INK, fontFamily: MONO }}>{totalDisp}</b>
              {tied ? <TieMark /> : null}
            </span>
          </div>
          <div style={{ overflowY: 'auto', flex: 1, minHeight: 0, WebkitOverflowScrolling: 'touch' }}>
            {drill.rows.map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '10px 0', borderTop: i ? `1px solid ${BORDER}` : 'none', minHeight: '40px', alignItems: 'center' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--fs-m,13px)', color: INK }}>{r.l}</div>
                  {r.sub ? <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '2px' }}>{r.sub}</div> : null}
                </div>
                <div style={{ fontFamily: MONO, fontSize: 'var(--fs-m,13px)', whiteSpace: 'nowrap', color: INK, flexShrink: 0 }}>{r.v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }
  const Pill = ({ value, opts, map, onChange }) => (
    <select value={value} onClick={(e) => e.stopPropagation()} onChange={(e) => { e.stopPropagation(); onChange(e.target.value) }}
      style={{ appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer', padding: '6px 26px 6px 12px', borderRadius: '20px', border: 'none',
        fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-s,12px)', fontWeight: 600, letterSpacing: '0.1px', color: '#fff',
        background: `${map[value].color} url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'><path d='M2 3.5L5 6.5L8 3.5' stroke='white' stroke-width='1.4' fill='none'/></svg>") no-repeat right 9px center` }}>
      {opts.map(o => <option key={o.id} value={o.id} style={{ color: INK, background: '#0E2138' }}>{o.label}</option>)}
    </select>
  )

  const TABS = [
    ['overview', 'Overview'],
    ['consign', 'Consignment'],
    ['direct', 'Direct Sales'],
    ['ads', 'Ads'],
    ['pnl', 'Profit & loss'],
    ['close', 'Month-end'],
    ['askai', 'Answers'],
  ]
  const currentLabel = (TABS.find(t => t[0] === tab) || ['', ''])[1]

  return (
    <>
      <Head>
        <title>{`${BIZ} — Packaged snacks & consignment demo`}</title>
        <meta name="description" content="Sample portal for a snack brand: consignment stores, direct channels, and month-end close tied to QuickBooks." />
        <meta property="og:title" content="Summit Snacks Co. — packaged snacks & consignment demo" />
        <meta property="og:description" content="Store partners, shelf counts, collections, and profit by channel, checked against the books every month." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://www.jknojokes.com/demo" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Summit Snacks Co. — packaged snacks & consignment demo" />
        <meta name="twitter:description" content="Store partners, shelf counts, collections, and profit by channel, checked against the books every month." />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#F3F6FB" />
        <DemoFontLinks />
        {demoEmbed ? <style>{DEMO_EMBED_HIDE_LOBBY_CSS}</style> : null}
        <style>{`*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}html,body{overflow-x:hidden;max-width:100vw}html body{background:${CREAM};color:${INK}}::placeholder{color:#94A2B8}
.jm-shell{display:flex;min-height:100vh;align-items:stretch;max-width:100vw;overflow-x:hidden}
.jm-side{width:236px;flex-shrink:0;background:${CHAR};color:#F3F6FB;display:flex;flex-direction:column;padding:22px 14px;position:sticky;top:0;height:100vh}
.jm-nav{display:flex;flex-direction:column;gap:3px}.jm-nav--tabs{flex:1}
.jm-navbtn{display:block;width:100%;text-align:left;padding:11px 14px;border-radius:4px;border:none;background:transparent;color:#94A2B8;font-family:${DEMO_UI};font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s}
.jm-navbtn:hover{background:rgba(255,255,255,.08);color:#fff}
.jm-main{flex:1;min-width:0;max-width:1180px;padding:24px 30px 60px;overflow-x:hidden}
.jm-pnl-scroll{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
.sm-click{transition:box-shadow .12s}.sm-click:hover,.sm-click:active{box-shadow:inset 0 0 0 1.5px ${SPICE}}
@media(max-width:860px){.jm-shell{flex-direction:column}.jm-side{width:auto;height:auto;position:static;flex-direction:column;padding:14px 12px 10px}.jm-nav--tabs{flex-direction:row;overflow-x:auto;gap:6px;padding:4px 4px 10px;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-padding-inline-end:20px}.jm-nav--tabs::after{content:'';flex:0 0 16px}.jm-nav::-webkit-scrollbar{display:none}.jm-navbtn{width:auto;padding:8px 14px;border-radius:4px;background:rgba(255,255,255,.07);flex-shrink:0;font-size:var(--fs-m,13px)}.jm-store-chips{display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px!important}.jm-main{padding:18px 16px 52px;max-width:100%}}
@media(max-width:600px){button,.sm-tap-row{min-height:40px}}`}</style>
      </Head>

      {!demoEmbed && <DemoLobby />}

      <div className={`jm-shell ${DEMO_PORTAL_ROOT_CLASS}`} id={demoEmbed ? 'jk-embed-app' : undefined}>
        {/* Sidebar */}
        <aside className="jm-side jk-rail">
          <div className="jk-rail-brand"><b>Summit Snacks</b><span>Consignment</span></div>
          <nav className="jm-nav jm-nav--tabs" aria-label="Dashboard sections">
            {TABS.map(([id, label]) => {
              const active = tab === id
              return (
                <button key={id} className={`jm-navbtn${active ? ' on' : ''}`} onClick={() => { setTab(id); setExpanded(null); setOverviewBack(false) }}>
                  {label}
                </button>
              )
            })}
          </nav>
          <p className="jk-rail-foot">Sample. Every number is made up.</p>
        </aside>

        {/* Main */}
        <main className="jm-main">
          {/* Top bar */}
          <div style={{ marginBottom: '22px' }}>
            <div style={{ ...lbl, color: SPICE }}>{BIZ}</div>
            <h1 style={{ ...big, fontSize: '28px', color: INK, letterSpacing: '0.3px', lineHeight: 1.1, marginTop: '4px' }}>{currentLabel}</h1>
            <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '6px' }}>{SAMPLE_HEADER}</div>
          </div>

          {overviewBack && tab !== 'overview' && (
            <button type="button" onClick={() => { setTab('overview'); setOverviewBack(false) }}
              style={{ background: 'none', border: 'none', padding: '0 0 14px', margin: '-6px 0 4px', fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-m,13px)', color: MUTED, cursor: 'pointer', textAlign: 'left', minHeight: '40px' }}>
              ‹ Overview
            </button>
          )}

          {/* ===== OVERVIEW ===== */}
          {tab === 'overview' && (
            <>
              {(() => {
                const needNow = consign.filter(c => c.restock === 'now')
                const fb = ads.slice().sort((a, b) => a.rev / a.spend - b.rev / b.spend)[0]
                const lateStore = R.find(c => c.soldUnpaid > 0 && c.billed && owedStatus(c).late)
                const owing = R.filter(c => c.soldUnpaid > 0).sort((a, b) => b.owedVal - a.owedVal)
                const top = R.slice().sort((a, b) => b.paid - a.paid)[0]
                return (
                  <OnePortalBrief
                    theme={{ accent: SPICE, ink: INK, muted: MUTED, border: BORDER, head: "'Inter', sans-serif", mono: MONO, ui: "'Inter', sans-serif", good: GREEN, warn: RED, soft: CREAM }}
                    date="Monday, November 30 · 7:05 AM"
                    title={`${m0(revenue)} in sales this month. ${R.length} stores carry you.`}
                    pictureFirst
                    picture={
                      <Shelves
                        title="On the shelf right now"
                        note="One bar per piece, from your last count in each store"
                        stores={R.map((c) => ({ name: c.store, left: shelfUnits(c), room: 4, note: `${shelfUnits(c)} left · ${c.paidUnits + c.soldUnpaid} sold` }))}
                      />
                    }
                    sources={[
                      { name: 'Store counts', synced: 'Live', detail: `${consign.length} stores, ${bagsOut} items on their shelves` },
                      { name: 'Online shop', synced: '6:10 AM', detail: 'Every order and payout, no retyping' },
                      { name: 'QuickBooks', synced: '6:12 AM', detail: 'October closed. November closes today.' },
                      { name: 'Phone line', synced: 'Live', detail: '9 calls Friday, 2 missed' },
                    ]}
                    numbers={[
                      { label: 'Sales this month', value: m0(revenue), from: 'stores + online + markets · QuickBooks' },
                      { label: 'Sold, to collect', value: m0(owedVal), from: `${owedUnits} pieces sold in stores · store counts` },
                      { label: 'Pieces to recount', value: String(missUnits), from: `${m0(missVal)} at shelf price · store counts` },
                      { label: 'Profit this month', value: sgn(netProfit), from: 'after product, ads and expenses', tone: netProfit >= 0 ? 'good' : 'warn' },
                    ]}
                    attention={[
                      ...(worst ? [{ from: 'Counts + payments', text: `${worst.store} needs a recount: ${worst.variance} pieces`, why: `You sent ${worst.sent}, they paid for ${worst.paidUnits}, and the last count found ${worst.counted} on the shelf. Last spoke ${fmtD(worst.lastContact)}.`, amount: m0(worst.varVal), tone: 'warn' }] : []),
                      { from: 'Counts + sales', text: `${needNow.length} stores are nearly out`, why: `${needNow.map(c => c.store).join(', ')}. They sell fastest, and an empty shelf earns nothing until the next drop-off.`, amount: `${needNow.reduce((s, c) => s + shelfUnits(c), 0)} left` },
                      ...(fb ? [{ from: 'Ads + online shop', text: `${fb.channel} brought back less than it cost`, why: `${m0(fb.spend)} spent this month, ${m0(fb.rev)} in orders traced to it.`, amount: m0(fb.spend), tone: 'warn' }] : []),
                      ...(lateStore ? [{ from: 'Invoices + QuickBooks', text: `Invoice #${lateStore.billed.no} to ${lateStore.store} is ready to collect`, why: `Sent ${fmtD(lateStore.billed.date)} for ${lateStore.soldUnpaid} pieces the store already sold. QuickBooks still shows it open.`, amount: m0(lateStore.owedVal), tone: 'warn' }] : []),
                    ]}
                    chat={{
                      time: 'Today 7:02 AM',
                      q: 'what sold in the stores?',
                      a: owing.length
                        ? [`${owing.length} stores, ${m0(owedVal)} in all.`, owing.slice(0, 3).map(c => `${c.store} ${m0(c.owedVal)}`).join(', ') + (owing.length > 3 ? ', and more.' : '.'), 'Every count matches the payments on file.']
                        : ['Every store is paid up.'],
                      source: 'From store counts and payments',
                    }}
                    match={{
                      title: 'Sales this month on this screen agree with QuickBooks',
                      note: 'The two are compared every night. The Profit & loss tab shows every line.',
                      portal: m0(revenue),
                      books: m0(revenue),
                    }}
                  />
                )
              })()}
              <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {[['week', 'This week'], ['month', 'This month']].map(([v, l]) => (
                  <button key={v} onClick={() => setPeriod(v)} style={{ padding: '8px 16px', borderRadius: '4px', border: `1px solid ${period === v ? '#94A2B8' : BORDER}`, background: period === v ? '#F3F6FB' : CARDBG, color: period === v ? '#07142A' : MUTED, ...btn }}>{l}</button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k={`Items sold this ${period}`} v={bagsPeriod} sub="across all products" accent={INK} onClick={goOverviewPnl} />
                <KPI k={period === 'week' ? 'Revenue / wk' : 'Revenue / mo'} v={m0(overviewRevenue)} sub={`${bagsPeriod} items this ${period}`} accent={SPICE} onClick={goOverviewPnl} />
                <KPI k="Out on consignment" v={m0(onShelfVal)} sub={`${bagsOut} items sitting in stores`} accent={KRAFT} onClick={() => navFromOverview('consign')} />
                <KPI k="Pieces to recount" v={`${missUnits}`} sub={`${m0(missVal)} at shelf price`} accent={missUnits ? RED : GREEN} onClick={() => navFromOverview('consign')} />
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <div style={{ ...card, flex: 1, minWidth: '290px' }}>
                  <div style={{ ...lbl, marginBottom: '14px' }}>Top consignment stores · this {period}</div>
                  {(() => { const pv = s => period === 'week' ? s.weekRev : s.monthRev; const pb = s => period === 'week' ? s.week : s.month; const sorted = STORE_PERF.slice().sort((a, b) => pv(b) - pv(a)).filter((c) => pv(c) > 0); const max = pv(sorted[0]) || 1; return sorted.map((c, i) => (
                    <div key={c.store} className="sm-click sm-tap-row" role="button" tabIndex={0} onClick={() => openConsignStore(c.store)} onKeyDown={tapKey(() => openConsignStore(c.store))}
                      style={{ padding: '10px 8px', borderTop: i ? `1px solid ${CREAM}` : 'none', cursor: 'pointer', borderRadius: '4px', minHeight: '40px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 600, color: INK, fontSize: '14px' }}>{c.store}</span>
                        <span style={{ ...big, fontSize: '15px', color: INK }}>{m0(pv(c))}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', background: CREAM, borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.round(pv(c) / max * 100)}%`, height: '100%', background: KRAFT }} />
                        </div>
                        <span style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, whiteSpace: 'nowrap' }}>{pb(c)} items sold</span>
                      </div>
                    </div>
                  )) })()}
                </div>
                <div style={{ ...card, flex: 1, minWidth: '290px' }}>
                  <div style={{ ...lbl, marginBottom: '14px' }}>Top direct sales · this {period}</div>
                  {(() => { const pv = s => period === 'week' ? s.weekRev : s.monthRev; const pb = s => period === 'week' ? s.week : s.month; const sorted = DIRECT_PERF.slice().sort((a, b) => pv(b) - pv(a)); const max = pv(sorted[0]) || 1; return sorted.map((d, i) => (
                    <div key={d.who} className="sm-click sm-tap-row" role="button" tabIndex={0} onClick={() => openDirectPerf(d)} onKeyDown={tapKey(() => openDirectPerf(d))}
                      style={{ padding: '10px 8px', borderTop: i ? `1px solid ${CREAM}` : 'none', cursor: 'pointer', borderRadius: '4px', minHeight: '40px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 600, color: INK, fontSize: '14px' }}>{d.who}</span>
                        <span style={{ ...big, fontSize: '15px', color: GREEN }}>{m0(pv(d))}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', background: CREAM, borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.round(pv(d) / max * 100)}%`, height: '100%', background: GREEN }} />
                        </div>
                        <span style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, whiteSpace: 'nowrap' }}>{pb(d)} items · {d.source}</span>
                      </div>
                    </div>
                  )) })()}
                </div>
              </div>

              <div style={{ ...card }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                  <div style={{ ...lbl }}>Sold this {period}, by product</div>
                  <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}><b style={{ ...big, fontSize: '18px', color: INK }}>{bagsPeriod}</b> items total</div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(148px, 1fr))', gap: '12px' }}>
                  {PRODUCTS.slice().sort((a, b) => b[period] - a[period]).map(p => (
                    <div key={p.name} style={{ border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '16px 12px 14px', textAlign: 'center', background: CREAM }}>
                      <Item color={p.color} type={p.icon} />
                      <div style={{ fontWeight: 600, color: INK, marginTop: '8px', fontSize: '14px' }}>{p.name}</div>
                      <div style={{ ...big, fontSize: '26px', color: INK, marginTop: '4px' }}>{p[period]}</div>
                      <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED }}>items this {period}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ===== P&L ===== */}
          {tab === 'pnl' && (
            <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
              {[['single', 'This month'], ['range', 'Date range'], ['compare', 'Compare months']].map(([v, l]) => (
                <button key={v} onClick={() => setPnlView(v)} style={{ padding: '8px 16px', borderRadius: '4px', border: `1px solid ${pnlView === v ? '#94A2B8' : BORDER}`, background: pnlView === v ? '#F3F6FB' : CARDBG, color: pnlView === v ? '#07142A' : MUTED, ...btn }}>{l}</button>
              ))}
            </div>
          )}

          {tab === 'pnl' && pnlView === 'single' && (
            <>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k="Revenue" v={m0(revenue)} sub="direct + consignment" accent={GREEN} />
                <KPI k="Gross profit" v={m0(grossProfit)} sub={`${pct(grossProfit)}% margin`} accent={KRAFT} />
                <KPI k={netProfit >= 0 ? 'Net profit' : 'Net loss'} v={m0(netProfit)} sub={netProfit >= 0 ? 'in the black' : 'in the red'} accent={netProfit >= 0 ? GREEN : RED} />
              </div>

              <div style={{ ...card }}>
                <div style={{ ...lbl, marginBottom: '14px' }}>Profit &amp; loss — this month (cash basis)</div>
                <PnlSectionHead sectionKey="revenue" title="Revenue" />
                {pnlSections.revenue && <>
                  <DrillLine l="Direct sales" v={m0(directRev)} onDrill={() => openDrill({ title: 'Direct sales', period: demoMonthLabel, rows: drillDirectRows(), totalN: directRev, totalV: m0(directRev) })} />
                  <DrillLine l="Consignment (collected)" v={m0(cashCollected)} onDrill={() => openDrill({ title: 'Consignment collected', period: demoMonthLabel, rows: drillConsignRows(), totalN: cashCollected, totalV: m0(cashCollected) })} />
                </>}
                <Row l="Total revenue" v={m0(revenue)} bold top tie />
                <PnlSectionHead sectionKey="cogs" title="Cost of goods sold" />
                {pnlSections.cogs && <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 0 8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>Cost to make one item:</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: MUTED }}>$<input value={costPerBag} onChange={e => setCostPerBag(Number(e.target.value) || 0)} type="number" step="0.25" style={{ ...inp, width: '74px', padding: '6px 9px' }} /></span>
                    <span style={{ fontSize: 'var(--fs-s,12px)', color: '#94A2B8' }}>← estimate, set the real number</span>
                  </div>
                  <DrillLine l={`Cost of goods sold (${soldBags} items × ${money(costPerBag)})`} v={`−${m0(cogs)}`}
                    onDrill={() => openDrill({ title: 'Cost of goods sold', period: demoMonthLabel, rows: drillCogsRows(), totalN: cogs, totalV: `−${m0(cogs)}` })} />
                </>}
                <Row l={`Gross profit  ·  ${pct(grossProfit)}% margin`} v={m0(grossProfit)} bold top />
                <PnlSectionHead sectionKey="opex" title="Operating expenses" />
                {pnlSections.opex && <>
                  <DrillLine l="Advertising" v={`−${m0(adSpend)}`} onDrill={() => openDrill({ title: 'Advertising', period: demoMonthLabel, rows: drillAdRows(), totalN: adSpend, totalV: `−${m0(adSpend)}` })} />
                  {[...new Set(expenses.filter(e => !COGS_CATS.includes(e.cat)).map(e => e.cat))].map(cat => {
                    const { total, rows } = drillExpCatRows(cat)
                    return <DrillLine key={cat} l={cat} v={`−${m0(total)}`} onDrill={() => openDrill({ title: cat, period: demoMonthLabel, rows, totalN: total, totalV: `−${m0(total)}` })} />
                  })}
                </>}
                <Row l="Total operating expenses" v={`−${m0(totalOpex)}`} bold top tie />
                <div style={{ marginTop: '12px', padding: '12px 14px', background: netProfit >= 0 ? '#0B1B2F' : 'rgba(240,160,140,.10)', borderRadius: '4px' }}>
                  <Row l={`${netProfit >= 0 ? 'Net profit' : 'Net loss'}  ·  ${pct(netProfit)}% margin`} v={m0(netProfit)} bold neg={netProfit < 0} />
                </div>
              </div>
            </>
          )}

          {/* ===== MONTHS COMPARED (sub-view of P&L) ===== */}
          {tab === 'pnl' && pnlView === 'compare' && (
            <>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ ...lbl }}>Compare</span>
                {[2, 3, 6, 12].map(n => (
                  <button key={n} onClick={() => setPnlMonths(n)} style={{ padding: '7px 15px', borderRadius: '4px', border: `1px solid ${pnlMonths === n ? '#94A2B8' : BORDER}`, background: pnlMonths === n ? '#F3F6FB' : CARDBG, color: pnlMonths === n ? '#07142A' : MUTED, ...btn, fontSize: 'var(--fs-m,13px)' }}>{n} mo</button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                {pnlMonths === 2 ? <>
                  <KPI k={`${baseL.m} net`} v={sgn(baseL.net)} sub="earlier month" accent={baseL.net >= 0 ? GREEN : RED} />
                  <KPI k={`${lastL.m} net`} v={sgn(lastL.net)} sub="latest month" accent={lastL.net >= 0 ? GREEN : RED} />
                  <KPI k="Change" v={`${tNetDelta >= 0 ? '+' : ''}${sgn(tNetDelta)}`} sub={tNetDelta >= 0 ? 'more profit' : 'less profit'} accent={tNetDelta >= 0 ? GREEN : RED} />
                </> : <>
                  <KPI k={`${pnlMonths}-mo revenue`} v={m0(rangeRev)} sub={`${baseL.m}–${lastL.m}`} accent={KRAFT} />
                  <KPI k={`${pnlMonths}-mo net`} v={sgn(rangeNet)} sub="total profit" accent={rangeNet >= 0 ? GREEN : RED} />
                  <KPI k="Avg net / mo" v={sgn(rangeNet / lines.length)} sub="across the range" accent={rangeNet >= 0 ? GREEN : RED} />
                </>}
              </div>

              <div style={{ ...card }}>
                <div style={{ ...lbl, marginBottom: '12px' }}>Profit &amp; loss — {baseL.m} → {lastL.m}</div>
                <div className="jm-pnl-scroll">
                  <div style={{ minWidth: 'min(100%, max-content)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', paddingBottom: '8px', borderBottom: `1px solid ${BORDER}` }}>
                      <span style={{ ...lbl, width: '162px', flexShrink: 0, position: 'sticky', left: 0, background: CARDBG }} />
                      {lines.map((l, i) => <span key={l.m + i} style={{ ...lbl, width: '74px', flexShrink: 0, textAlign: 'right', color: i === lines.length - 1 ? INK : '#94A2B8' }}>{l.m}</span>)}
                      {pnlMonths === 2 && <span style={{ ...lbl, width: '66px', flexShrink: 0, textAlign: 'right' }}>Δ</span>}
                    </div>
                    {PNL_ROWS.map(row => {
                      const strong = row.kind === 'subtotal' || row.kind === 'total', isNet = row.kind === 'total'
                      const val = (l) => row.cost ? -l[row.key] : l[row.key]
                      const delta = val(lastL) - val(baseL)
                      return (
                        <div key={row.key} style={{ display: 'flex', alignItems: 'center', padding: isNet ? '10px 0 2px' : '6px 0', borderTop: strong ? `1px solid ${BORDER}` : `1px solid ${CREAM}` }}>
                          <span style={{ width: '162px', flexShrink: 0, position: 'sticky', left: 0, background: CARDBG, fontSize: isNet ? '14px' : '13px', color: strong ? INK : MUTED, fontWeight: strong ? 700 : 400 }}>{row.label}</span>
                          {lines.map((l, i) => { const cv = val(l); return <span key={l.m + i} style={{ width: '74px', flexShrink: 0, textAlign: 'right', fontFamily: MONO, fontSize: 'var(--fs-s,12px)', fontWeight: strong ? 600 : 400, color: isNet ? (cv >= 0 ? GREEN : RED) : (strong ? INK : '#F3F6FB') }}>{sgn(cv)}</span> })}
                          {pnlMonths === 2 && <span style={{ width: '66px', flexShrink: 0, textAlign: 'right', fontFamily: MONO, fontSize: 'var(--fs-s,12px)', fontWeight: 600, color: delta === 0 ? '#94A2B8' : (delta >= 0 ? GREEN : RED) }}>{delta === 0 ? '—' : (delta > 0 ? '+' : '') + sgn(delta)}</span>}
                        </div>
                      )
                    })}
                  </div>
                </div>
                <p style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '12px' }}>Costs shown negative. {pnlMonths === 2 ? 'Δ green = better for profit, red = worse.' : 'Scroll sideways for the full range.'}</p>
              </div>

              <div style={{ ...card, marginTop: '16px', background: CHAR, borderColor: CHAR, color: CREAM, fontSize: '14px', lineHeight: 1.6 }}>
                <div style={{ ...lbl, color: '#F0A08C', marginBottom: '8px' }}>Why the net moved {tNetDelta >= 0 ? '+' : ''}{sgn(tNetDelta)} ({baseL.m} → {lastL.m})</div>
                <>Revenue {tRevDelta >= 0 ? 'climbed' : 'fell'} <b>{sgn(Math.abs(tRevDelta))}</b>{tBest && tBest.delta > 0 ? <> (mostly <b>{tBest.label}</b>, {sgn(tBest.delta)})</> : null}. But <b>{tWorst.label}</b> moved <b>{sgn(tWorst.delta)}</b> against you. {tNetDelta >= 0
                  ? <>Net came out <b>{sgn(tNetDelta)} better</b> — keep pulling the levers that turned green.</>
                  : <>Net came out <b>{sgn(Math.abs(tNetDelta))} worse</b> — that red line is exactly what ate your gains, and exactly what to fix.</>}</>
              </div>
            </>
          )}

          {tab === 'pnl' && pnlView === 'range' && (
            <>
              <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ ...lbl }}>From</span>
                <select value={rngA} onChange={e => { const v = Number(e.target.value); setRangeStart(v); if (v > rngB) setRangeEnd(v) }} style={{ ...inp, padding: '8px 12px', cursor: 'pointer' }}>
                  {monthsAll.map((m, i) => <option key={i} value={i}>{m.m}</option>)}
                </select>
                <span style={{ ...lbl }}>to</span>
                <select value={rngB} onChange={e => { const v = Number(e.target.value); setRangeEnd(v); if (v < rngA) setRangeStart(v) }} style={{ ...inp, padding: '8px 12px', cursor: 'pointer' }}>
                  {monthsAll.map((m, i) => <option key={i} value={i}>{m.m}</option>)}
                </select>
                <span style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>{rngMonthCount} month{rngMonthCount > 1 ? 's' : ''} combined</span>
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k={`Revenue · ${rngLabel}`} v={m0(rngAgg.rev)} sub={`${rngMonthCount} months combined`} accent={GREEN} />
                <KPI k="Gross profit" v={m0(rngAgg.gross)} sub={`${rngPct(rngAgg.gross)}% margin`} accent={KRAFT} />
                <KPI k={rngAgg.net >= 0 ? 'Net profit' : 'Net loss'} v={m0(rngAgg.net)} sub={rngAgg.net >= 0 ? 'in the black' : 'in the red'} accent={rngAgg.net >= 0 ? GREEN : RED} />
              </div>

              <div style={{ ...card }}>
                <div style={{ ...lbl, marginBottom: '14px' }}>Profit &amp; loss — {rngLabel} (combined)</div>
                {PNL_ROWS.map(row => {
                  const strong = row.kind === 'subtotal' || row.kind === 'total', isNet = row.kind === 'total'
                  const v = row.cost ? -rngAgg[row.key] : rngAgg[row.key]
                  const tapKeys = ['directRev', 'consignRev', 'cogs', 'ad', 'otherOpex']
                  if (!strong && tapKeys.includes(row.key)) {
                    const totalN = rngAgg[row.key]
                    const rows = drillRangeMonths(row.key)
                    return (
                      <DrillLine key={row.key} l={row.label} v={sgn(v)}
                        onDrill={() => openDrill({ title: row.label, period: rngLabel, rows, totalN, totalV: row.cost ? `−${m0(totalN)}` : m0(totalN) })} />
                    )
                  }
                  return <Row key={row.key} l={row.label} v={sgn(v)} bold={strong} top={strong} neg={isNet ? rngAgg.net < 0 : false} />
                })}
                <p style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '12px' }}>Every month from {rngLabel} added together. Costs shown negative.</p>
              </div>
            </>
          )}

          {/* ===== CONSIGNMENT ===== */}
          {tab === 'consign' && (
            <>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k="Out on shelves" v={bagsOut} sub={`${m0(onShelfVal)} of product in ${consign.length} stores`} accent={KRAFT} />
                <KPI k="Collected" v={m0(cashCollected)} sub="checks in the door" accent={GREEN} />
                <KPI k="Sold, to collect" v={m0(owedVal)} sub={`${owedUnits} sold, not paid yet`} accent={owedUnits ? SPICE : GREEN} />
                <KPI k="To recount" v={missUnits} sub={`${m0(missVal)} at shelf price`} accent={missUnits ? RED : GREEN} />
              </div>

              {(owedUnits > 0 || missUnits > 0) && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  {owedUnits > 0 && (
                    <button type="button" onClick={() => setAlertOpen(alertOpen === 'owed' ? null : 'owed')} aria-expanded={alertOpen === 'owed'}
                      style={{ flex: '1 1 260px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', background: CARDBG, border: `1px solid ${alertOpen === 'owed' ? SPICE : BORDER}`, borderRadius: '4px', padding: '9px 14px', cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-m,13px)', color: MUTED, minHeight: '40px', textAlign: 'left' }}>
                      <span><b style={{ color: INK }}>{m0(owedVal)}</b> sold, not paid yet · {R.filter(c => c.soldUnpaid > 0).length} stores{R.some(c => c.soldUnpaid > 0 && owedStatus(c).late) ? <span style={{ color: RED, fontWeight: 600 }}> · 1 to follow up</span> : null}</span>
                      <span style={{ color: SPICE, fontWeight: 600, whiteSpace: 'nowrap' }}>{alertOpen === 'owed' ? 'Hide' : 'Show'}</span>
                    </button>
                  )}
                  {missUnits > 0 && (
                    <button type="button" onClick={() => setAlertOpen(alertOpen === 'miss' ? null : 'miss')} aria-expanded={alertOpen === 'miss'}
                      style={{ flex: '1 1 260px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', background: CARDBG, border: `1px solid ${alertOpen === 'miss' ? RED : BORDER}`, borderRadius: '4px', padding: '9px 14px', cursor: 'pointer', fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-m,13px)', color: MUTED, minHeight: '40px', textAlign: 'left' }}>
                      <span><b style={{ color: INK }}>{missUnits} pieces</b> to recount ({m0(missVal)}) · {R.filter(c => c.variance > 0).length} stores</span>
                      <span style={{ color: SPICE, fontWeight: 600, whiteSpace: 'nowrap' }}>{alertOpen === 'miss' ? 'Hide' : 'Show'}</span>
                    </button>
                  )}
                </div>
              )}

              {alertOpen === 'owed' && owedUnits > 0 && (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                    <div style={{ ...lbl, color: SPICE }}>Sold, not paid yet</div>
                    <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}><b style={{ ...big, fontSize: '18px', color: INK }}>{m0(owedVal)}</b> across {R.filter(c => c.soldUnpaid > 0).length} stores</div>
                  </div>
                  {R.filter(c => c.soldUnpaid > 0).sort((a, b) => b.owedVal - a.owedVal).map((c, i) => {
                    const st = owedStatus(c)
                    return (
                      <div key={c.id} onClick={() => { setExpanded(c.id); setScrollConsignId(c.id) }} onKeyDown={tapKey(() => { setExpanded(c.id); setScrollConsignId(c.id) })} role="button" tabIndex={0} className="sm-click sm-tap-row"
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 6px', borderTop: i ? `1px solid ${CREAM}` : 'none', cursor: 'pointer', gap: '8px 14px', flexWrap: 'wrap', borderRadius: '4px', minHeight: '40px' }}>
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontWeight: 600, color: INK, fontSize: '14px' }}>{c.store}</span>
                          <span style={{ fontSize: 'var(--fs-s,12px)', color: MUTED }}> · {c.soldUnpaid} pieces</span>
                          <div style={{ fontSize: 'var(--fs-s,12px)', color: st.late ? RED : MUTED, marginTop: '2px', fontWeight: st.late ? 600 : 400 }}>{st.text}</div>
                        </div>
                        <span style={{ ...big, fontSize: '15px', color: INK }}>{money(c.owedVal)}</span>
                      </div>
                    )
                  })}
                </div>
              )}

              {alertOpen === 'miss' && R.some(c => c.variance > 0) && (
                <div style={{ ...card, marginBottom: '16px', background: 'rgba(240,160,140,.10)', borderColor: '#1D3350' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                    <div style={{ ...lbl, color: RED }}>To recount</div>
                    <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}><b style={{ ...big, fontSize: '18px', color: RED }}>{missUnits} pieces</b> ({money(missVal)}) · {R.filter(c => c.variance > 0).length} stores short</div>
                  </div>
                  {R.filter(c => c.variance > 0).sort((a, b) => b.varVal - a.varVal).map((c, i) => (
                    <div key={c.id} onClick={() => { setExpanded(c.id); setScrollConsignId(c.id) }} onKeyDown={tapKey(() => { setExpanded(c.id); setScrollConsignId(c.id) })} role="button" tabIndex={0}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: i ? '1px solid #1D3350' : 'none', cursor: 'pointer', gap: '8px', flexWrap: 'wrap', minHeight: '40px' }}>
                      <div>
                        <span style={{ fontWeight: 600, color: INK, fontSize: '14px' }}>{c.store}</span>
                        <span style={{ fontSize: 'var(--fs-s,12px)', color: MUTED }}> · {c.variance} {c.variance === 1 ? 'piece' : 'pieces'} · {c.diagnosis ? c.diagnosis : 'needs a reason'}</span>
                      </div>
                      <span style={{ ...big, fontSize: '15px', color: RED }}>{money(c.varVal)}</span>
                    </div>
                  ))}
                  <p style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '10px', lineHeight: 1.5 }}>Pieces gone from the shelf that nobody paid for. Open a store, pick the reason, then bill the ones the store sold and write off the rest when you close the cycle.</p>
                </div>
              )}

              <input value={consignSearch} onChange={e => setConsignSearch(e.target.value)} placeholder="Find a store…" aria-label="Find a store"
                style={{ ...inp, width: '100%', boxSizing: 'border-box', fontSize: '16px', marginBottom: '12px', background: CARDBG }} />

              {!adding ? (
                <button onClick={() => setAdding(true)} style={{ width: '100%', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '13px', ...btn, marginBottom: '16px' }}>+ Add a consignment partner</button>
              ) : (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ ...lbl, marginBottom: '12px' }}>New consignment partner</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input value={cf.store} onChange={e => setCf({ ...cf, store: e.target.value })} placeholder="Store name *" style={{ ...inp, flex: 2, minWidth: '160px' }} />
                    <input value={cf.price} onChange={e => setCf({ ...cf, price: e.target.value })} type="number" placeholder="$ / piece" style={{ ...inp, flex: 1, minWidth: '90px' }} />
                    <input value={cf.sent} onChange={e => setCf({ ...cf, sent: e.target.value })} type="number" placeholder="Pieces dropped off" style={{ ...inp, flex: 1, minWidth: '100px' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => setAdding(false)} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
                    <button onClick={addPartner} style={{ flex: 2, background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '11px', ...btn }}>+ Add partner</button>
                  </div>
                </div>
              )}

              {consignVisible.length === 0 && <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, padding: '8px 2px 16px' }}>No store matches “{consignSearch}”.</div>}

              {consignVisible.map((c, idx) => {
                const open = expanded === c.id
                const showHeader = idx === 0 || consignVisible[idx - 1].region !== c.region
                const newPartner = c.paid === 0 && c.sent > 0 && (c.cycle || 1) === 1 && !c.soldUnpaid
                const badge = newPartner
                  ? { c: AMBER, t: 'New, not due yet' }
                  : c.status === 'reconciled'
                    ? { c: GREEN, t: 'Count matches' }
                    : c.status === 'short'
                      ? { c: RED, t: `${c.variance} to recount` }
                      : c.status === 'over'
                        ? { c: AMBER, t: `${-c.variance} over` }
                        : { c: MUTED, t: 'Not counted' }
                const onShelf = shelfUnits(c)
                const act = dv(c.id + '_act') || 'drop'
                const val = dv(c.id + '_val')
                const ledger = walkVisits(c.visits, c.price).rows
                const drops = ledger.filter(r => r.type === 'drop')
                const st = owedStatus(c)
                const ACTS = { drop: ['Drop', 'Dropped off product', 'Pieces you left at the store today.', 'Pieces dropped off', 'e.g. 36'], sold: ['Sold', 'Sold, not paid yet', 'Pieces the store says it sold and has not paid for. They come off the shelf and go on what the store owes.', 'Pieces sold', 'e.g. 12'], pay: ['Pay', 'Got paid', 'The check amount. Pieces are worked out from the price per piece.', 'Check amount $', 'e.g. 255'], pickup: ['Pickup', 'Picked up product', 'Pieces the store gave back to you.', 'Pieces picked up', 'e.g. 5'], count: ['Count', 'Shelf count', 'What is physically on the shelf. It is checked against what the books say should be there.', 'Pieces on the shelf', 'e.g. 8'] }
                const payPieces = act === 'pay' && Number(val) > 0 ? piecesFor(Number(val), c.price) : null
                const canSave = val !== '' && (act === 'count' ? Number(val) >= 0 : Number(val) > 0)
                const mini = { background: CARDBG, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '9px 13px', ...btn, fontSize: 'var(--fs-s2,12.5px)', color: INK, minHeight: '40px' }
                const Metric = ({ k, v, sub, color }) => (
                  <div style={{ background: CREAM, borderRadius: '4px', padding: '10px 12px', minWidth: 0 }}>
                    <div style={{ ...lbl, fontSize: 'var(--fs-s,12px)' }}>{k}</div>
                    <div style={{ ...big, fontSize: '20px', color: color || INK, marginTop: '2px' }}>{v}</div>
                    <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '1px' }}>{sub}</div>
                  </div>
                )
                return (
                  <div key={c.id}>
                    {showHeader && <div style={{ ...lbl, color: SPICE, fontSize: 'var(--fs-s,12px)', margin: idx === 0 ? '2px 0 10px' : '24px 0 10px', display: 'flex', alignItems: 'center', gap: '10px' }}>{c.region || 'Other'}<span style={{ flex: 1, height: '1px', background: BORDER }} /></div>}
                    <div id={`consign-store-${c.id}`} style={{ ...card, padding: 0, marginBottom: '12px', overflow: 'hidden', borderColor: open ? CHAR : (c.status === 'short' ? '#1D3350' : BORDER) }}>
                      <div onClick={() => setExpanded(open ? null : c.id)} style={{ padding: '15px 18px', cursor: 'pointer' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ ...big, fontSize: '20px', color: INK }}>{c.store}</div>
                            <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '3px' }}>{price2(c.price)}/piece · last spoke {fmtD(c.lastContact)}</div>
                          </div>
                          <div className="jm-store-chips" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-s,12px)', fontWeight: 600, color: '#fff', background: badge.c, padding: '5px 11px', borderRadius: '20px', whiteSpace: 'nowrap' }}>{badge.t}</span>
                            {c.restock && c.restock !== 'good' && <span style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 600, color: RM[c.restock].color, background: RM[c.restock].color + '1A', padding: '3px 10px', borderRadius: '20px', whiteSpace: 'nowrap' }}>{RM[c.restock].label}</span>}
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', marginTop: '12px' }}>
                          <Metric k="On shelf" v={onShelf} sub={`${m0(onShelf * c.price)} of product`} />
                          <Metric k="Sold, not paid" v={c.soldUnpaid} sub={c.soldUnpaid ? `${money(c.owedVal)} to collect` : 'all paid'} color={c.soldUnpaid ? SPICE : INK} />
                          <Metric k="Paid" v={c.paidUnits} sub={`${m0(c.paid)} collected`} color={GREEN} />
                        </div>
                        <div onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px', alignItems: 'center' }}>
                          <button type="button" style={mini} onClick={() => setStatementFor(c.id)}>Store statement</button>
                          <button type="button" style={{ ...mini, color: '#5FD39A', borderColor: '#1D3350' }} onClick={() => { setWaCopied(false); setWaFor(c.id) }}>WhatsApp message</button>
                          {c.soldUnpaid > 0 && (
                            c.billed
                              ? <span style={{ fontSize: 'var(--fs-s2,12.5px)', color: st.late ? RED : GREEN, fontWeight: 600 }}>{st.text}</span>
                              : <button type="button" style={{ ...mini, background: '#F3F6FB', color: '#07142A', borderColor: SPICE }} onClick={() => billStore(c.id)}>Bill {money(c.owedVal)} in QuickBooks</button>
                          )}
                        </div>
                        {c.variance > 0 && c.diagnosis && (
                          <div style={{ marginTop: '10px', fontSize: 'var(--fs-s2,12.5px)', color: c.diagnosis.includes('owes') ? RED : INK, background: c.diagnosis.includes('owes') ? 'rgba(240,160,140,.10)' : CREAM, border: `1px solid ${c.diagnosis.includes('owes') ? '#1D3350' : BORDER}`, borderRadius: '4px', padding: '8px 11px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: c.diagnosis.includes('owes') ? RED : KRAFT, flexShrink: 0 }} />
                            <span>Reason: <b>{c.diagnosis}</b></span>
                          </div>
                        )}
                      </div>

                      {open && (
                        <div style={{ padding: '0 18px 18px', borderTop: `1px solid ${CREAM}` }}>
                          <div style={{ ...lbl, margin: '14px 0 8px' }}>Log a visit</div>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {Object.entries(ACTS).map(([id, a]) => (
                              <button key={id} type="button" onClick={() => setDraft({ ...draft, [c.id + '_act']: id, [c.id + '_val']: '' })}
                                style={{ padding: '9px 16px', borderRadius: '20px', border: `1px solid ${act === id ? '#94A2B8' : BORDER}`, background: act === id ? '#F3F6FB' : CARDBG, color: act === id ? '#07142A' : MUTED, ...btn, minHeight: '40px' }}>{a[0]}</button>
                            ))}
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 700, color: INK, margin: '14px 0 4px' }}>{ACTS[act][1]}</div>
                          <p style={{ fontSize: 'var(--fs-s2,12.5px)', color: MUTED, margin: '0 0 8px', lineHeight: 1.45 }}>{ACTS[act][2]}</p>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                            <label style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, fontWeight: 600, flex: '1 1 130px' }}>Visit date
                              <input type="date" value={dv(c.id + '_date') || todayStr} onChange={e => setDv(c.id + '_date', e.target.value)} style={{ ...inp, display: 'block', width: '100%', boxSizing: 'border-box', marginTop: '4px' }} />
                            </label>
                            <label style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, fontWeight: 600, flex: '1 1 130px' }}>{ACTS[act][3]}
                              <input type="number" inputMode="decimal" value={val} onChange={e => setDv(c.id + '_val', e.target.value)} placeholder={ACTS[act][4]} style={{ ...inp, display: 'block', width: '100%', boxSizing: 'border-box', marginTop: '4px' }} />
                            </label>
                            <button type="button" disabled={!canSave} onClick={() => logVisit(c.id)} style={{ flex: '1 1 150px', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '12px 14px', ...btn, opacity: canSave ? 1 : 0.45, minHeight: '42px' }}>{act === 'pay' ? 'Log payment' : 'Log this visit'}</button>
                          </div>
                          {payPieces != null && <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: MUTED, marginTop: '8px' }}>Covers {payPieces} pieces at {price2(c.price)} each.</div>}

                          <div style={{ ...lbl, margin: '18px 0 6px' }}>Count against the books</div>
                          <div style={{ background: CREAM, borderRadius: '4px', padding: '14px 16px' }}>
                            <Row l="Dropped off" v={c.sent} />
                            <Row l={`− Paid for (${money(c.paid)} ÷ ${price2(c.price)})`} v={`−${c.paidUnits}`} />
                            <Row l="− Sold, not paid yet" v={c.soldUnpaid ? `−${c.soldUnpaid}` : '0'} />
                            <Row l="− Picked up" v={c.returned ? `−${c.returned}` : '0'} />
                            <Row l="Books say on the shelf" v={Math.max(c.expected, 0)} bold top />
                            <Row l={`Your count (${fmtD(c.countedDate)})`} v={c.counted == null ? 'not counted' : c.counted} />
                            <Row
                              l={c.variance > 0 ? 'To recount' : c.variance < 0 ? 'Over, recount' : 'Count matches the books'}
                              v={c.variance > 0 ? `${c.variance}  (${money(c.varVal)})` : c.variance < 0 ? `${-c.variance}` : '0'}
                              neg={c.variance > 0} bold top />
                          </div>

                          {c.variance > 0 && (
                            <div style={{ marginTop: '14px' }}>
                              <div style={{ ...lbl, marginBottom: '6px' }}>Where did {c.variance} go?</div>
                              <select value={c.diagnosis} onChange={e => upd(c.id, { diagnosis: e.target.value })} style={{ ...inp, width: '100%', cursor: 'pointer' }}>
                                {DIAGNOSES.map(d => <option key={d} value={d}>{d || 'Pick a reason…'}</option>)}
                              </select>
                              {c.diagnosis === 'Sold but not reported (store owes me)' && (
                                <div style={{ marginTop: '8px', fontSize: 'var(--fs-m,13px)', color: RED, background: 'rgba(240,160,140,.10)', borderRadius: '4px', padding: '9px 12px' }}>
                                  Then <b>{c.store}</b> pays you <b>{money(c.varVal)}</b>. Closing the cycle bills them for the {c.variance} pieces.
                                </div>
                              )}
                            </div>
                          )}

                          {drops.length > 0 && (
                            <>
                              <div style={{ ...lbl, margin: '18px 0 8px' }}>Drop-offs</div>
                              <div style={{ border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden' }}>
                                {drops.map((r, i) => (
                                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderTop: i ? `1px solid ${CREAM}` : 'none', fontSize: 'var(--fs-m,13px)' }}>
                                    <span style={{ fontFamily: MONO, color: INK }}>{fmtD(r.date)}</span>
                                    <span style={{ color: MUTED, flex: 1 }}>{r.label}</span>
                                    <span style={{ fontFamily: MONO, fontWeight: 600, color: KRAFT }}>{r.pieces}</span>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}

                          <div style={{ ...lbl, margin: '18px 0 8px' }}>Activity</div>
                          <div style={{ border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden' }}>
                            {ledger.slice().reverse().map((r, i) => (
                              <div key={i} style={{ padding: '10px 12px', borderTop: i ? `1px solid ${CREAM}` : 'none' }}>
                                <div style={{ display: 'flex', gap: '10px', fontSize: 'var(--fs-m,13px)' }}>
                                  <span style={{ fontFamily: MONO, color: MUTED, flexShrink: 0, width: '52px' }}>{fmtD(r.date)}</span>
                                  <span style={{ color: INK, fontWeight: 500 }}>{r.label}</span>
                                </div>
                                <div style={{ fontFamily: MONO, fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '3px', paddingLeft: '62px' }}>Shelf {r.shelf} · To collect {money(r.owed * c.price)} · Paid {money(r.paid)}</div>
                              </div>
                            ))}
                          </div>

                          <div style={{ ...lbl, margin: '18px 0 8px' }}>Store relationship</div>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                            <span style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>Last spoke: <b style={{ color: INK }}>{fmtD(c.lastContact)}</b>{c.lastContact ? ` · ${daysSince(c.lastContact)}d ago` : ''}</span>
                            <button type="button" onClick={() => upd(c.id, { lastContact: todayStr })} style={{ background: KRAFT, color: '#fff', border: '2px solid #E5B96A', borderRadius: '4px', padding: '6px 14px', ...btn, fontSize: 'var(--fs-s,12px)', fontWeight: 600 }}>Log a call today</button>
                          </div>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                            <span style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>Do they need more?</span>
                            <select value={c.restock || 'good'} onChange={e => upd(c.id, { restock: e.target.value })} style={{ ...inp, cursor: 'pointer', maxWidth: '200px' }}>
                              {RESTOCK.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                            </select>
                          </div>
                          <textarea value={c.notes || ''} onChange={e => upd(c.id, { notes: e.target.value })} rows={2} placeholder="Notes: who you talk to, what they like, what they said…" style={{ ...inp, width: '100%', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }} />

                          <div style={{ ...lbl, margin: '18px 0 6px' }}>End of cycle</div>
                          <button onClick={() => closeOut(c.id)} style={{ width: '100%', background: 'none', border: `1px solid ${BORDER}`, color: INK, borderRadius: '4px', padding: '12px', ...btn }}>Close cycle {c.cycle || 1} and start a fresh count</button>
                          <p style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '7px', lineHeight: 1.5 }}>
                            {c.variance > 0
                              ? <>Settles the <b>{c.variance} missing</b> {c.diagnosis === 'Sold but not reported (store owes me)' ? <>by <b style={{ color: RED }}>billing the store {money(c.varVal)}</b></> : <>as a <b>write-off</b></>}, then starts cycle {(c.cycle || 1) + 1} from what is on the shelf now.</>
                              : <>Starts cycle {(c.cycle || 1) + 1} from what is on the shelf now. Old gaps do not carry forward.</>}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}

              {(() => {
                const c = R.find(x => x.id === statementFor)
                if (!c) return null
                const rows = walkVisits(c.visits, c.price).rows
                return (
                  <div onClick={() => setStatementFor(null)} role="presentation" style={{ position: 'fixed', inset: 0, background: 'rgba(30,42,58,.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 'max(24px, env(safe-area-inset-top)) 16px 24px', zIndex: 80, overflowY: 'auto' }}>
                    <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" style={{ background: '#0E2138', borderRadius: '4px', maxWidth: '560px', width: '100%', padding: '22px 22px 18px', boxShadow: 'none' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                        <div>
                          <div style={{ ...lbl, color: SPICE }}>{BIZ} · Consignment statement</div>
                          <div style={{ ...big, fontSize: '22px', color: INK, marginTop: '4px' }}>{c.store}</div>
                          <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '3px' }}>As of {fmtAsOfLong(DEMO_AS_OF)} · {price2(c.price)} per piece</div>
                        </div>
                        <button type="button" onClick={() => setStatementFor(null)} aria-label="Close" style={{ background: 'none', border: 'none', fontSize: '24px', color: MUTED, cursor: 'pointer', lineHeight: 1, minHeight: '40px' }}>×</button>
                      </div>
                      <div style={{ margin: '16px 0 6px', borderTop: `1px solid ${BORDER}` }}>
                        {rows.map((r, i) => (
                          <div key={i} style={{ display: 'flex', gap: '10px', padding: '9px 0', borderBottom: `1px solid ${CREAM}`, fontSize: 'var(--fs-m,13px)' }}>
                            <span style={{ fontFamily: MONO, color: MUTED, width: '52px', flexShrink: 0 }}>{fmtD(r.date)}</span>
                            <span style={{ color: INK, flex: 1 }}>{r.label}</span>
                            <span style={{ fontFamily: MONO, color: MUTED, whiteSpace: 'nowrap' }}>shelf {r.shelf}</span>
                          </div>
                        ))}
                      </div>
                      <Row l="Dropped off" v={c.sent} />
                      <Row l="Paid for" v={`${c.paidUnits}  (${money(c.paid)})`} />
                      <Row l="Picked up" v={c.returned} />
                      <Row l="On the shelf at last count" v={c.counted == null ? 'not counted' : c.counted} />
                      {c.variance > 0 && <Row l="Not on the shelf and not paid for" v={`${c.variance}  (${money(c.varVal)})`} neg />}
                      <Row l="Sold and due now" v={`${c.soldUnpaid} pieces · ${money(c.owedVal)}`} bold top />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                        <button type="button" onClick={() => window.print()} style={{ flex: 1, background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '12px', ...btn }}>Print or save as PDF</button>
                        <button type="button" onClick={() => { setStatementFor(null); setWaCopied(false); setWaFor(c.id) }} style={{ flex: 1, background: '#16304F', color: '#fff', border: 'none', borderRadius: '4px', padding: '12px', ...btn }}>Send on WhatsApp</button>
                      </div>
                    </div>
                  </div>
                )
              })()}

              {(() => {
                const c = R.find(x => x.id === waFor)
                if (!c) return null
                const text = waMessage(c)
                return (
                  <div onClick={() => setWaFor(null)} role="presentation" style={{ position: 'fixed', inset: 0, background: 'rgba(30,42,58,.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 'max(24px, env(safe-area-inset-top)) 16px 24px', zIndex: 80, overflowY: 'auto' }}>
                    <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" style={{ background: '#0E2138', borderRadius: '4px', maxWidth: '440px', width: '100%', overflow: 'hidden', boxShadow: 'none' }}>
                      <div style={{ background: '#16304F', color: '#fff', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '15px' }}>{c.store}</div>
                          <div style={{ fontSize: 'var(--fs-s,12px)', opacity: 0.85 }}>WhatsApp message, ready to send</div>
                        </div>
                        <button type="button" onClick={() => setWaFor(null)} aria-label="Close" style={{ background: 'none', border: 'none', fontSize: '24px', color: '#fff', cursor: 'pointer', lineHeight: 1, minHeight: '40px' }}>×</button>
                      </div>
                      <div style={{ background: '#0B1B2F', padding: '18px' }}>
                        <div style={{ background: 'rgba(95,211,154,.10)', borderRadius: '12px 12px 2px 12px', padding: '11px 13px', fontSize: '14px', color: '#F3F6FB', lineHeight: 1.5, whiteSpace: 'pre-wrap', marginLeft: '28px' }}>{text}</div>
                      </div>
                      <div style={{ padding: '14px 18px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button type="button" onClick={() => { try { navigator.clipboard && navigator.clipboard.writeText(text) } catch (e) {} setWaCopied(true) }} style={{ flex: 1, background: '#16304F', color: '#fff', border: 'none', borderRadius: '4px', padding: '12px', ...btn }}>{waCopied ? 'Copied' : 'Copy message'}</button>
                        <span style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, flex: 1, lineHeight: 1.4 }}>Written from this store&rsquo;s counts and payments.</span>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </>
          )}

          {/* ===== DIRECT ===== */}
          {tab === 'direct' && (
            <>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k="Direct revenue" v={m0(directRev)} sub="cash in hand" accent={GREEN} />
                <KPI k="Direct profit" v={m0(directProfit)} sub={`after $${costPerBag}/item cost`} accent={SPICE} />
                <KPI k="Units sold" v={directUnits} sub="direct channel" />
                <KPI k="Avg $ / unit" v={directUnits ? money(directRev / directUnits) : '—'} sub="$13 retail vs ~$8.5 consignment" accent={KRAFT} />
              </div>
              {!addingD ? (
                <button onClick={() => setAddingD(true)} style={{ width: '100%', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '13px', ...btn, marginBottom: '16px' }}>+ Log a direct sale</button>
              ) : (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ ...lbl, marginBottom: '12px' }}>New direct sale</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input value={df.who} onChange={e => setDf({ ...df, who: e.target.value })} placeholder="Customer / event *" style={{ ...inp, flex: 2, minWidth: '160px' }} />
                    <select value={df.source} onChange={e => setDf({ ...df, source: e.target.value })} style={{ ...inp, flex: 1, minWidth: '150px', cursor: 'pointer' }}>
                      {DIRECT_SOURCES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                    <input value={df.units} onChange={e => setDf({ ...df, units: e.target.value })} type="number" placeholder="Units" style={{ ...inp, flex: 1, minWidth: '100px' }} />
                    <input value={df.rev} onChange={e => setDf({ ...df, rev: e.target.value })} type="number" placeholder="$ total" style={{ ...inp, flex: 1, minWidth: '100px' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => setAddingD(false)} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
                    <button onClick={addDirect} style={{ flex: 2, background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '11px', ...btn }}>+ Log sale</button>
                  </div>
                </div>
              )}
              {direct.map(d => (
                <div key={d.id} id={`direct-sale-${d.id}`} style={{ ...card, marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', ...(highlightDirectId === d.id ? { boxShadow: `inset 0 0 0 2px ${SPICE}`, background: '#0E2138' } : {}) }}>
                  <div>
                    <div style={{ ...big, fontSize: '18px', color: INK }}>{d.who}</div>
                    <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginTop: '2px' }}>
                      <span style={{ fontWeight: 600, color: KRAFT }}>{d.source}</span> · {d.units} units · {d.units ? money(d.rev / d.units) : '$0'}/unit · <span style={{ color: GREEN, fontWeight: 600 }}>{m0(d.rev - d.units * costPerBag)} profit</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ ...big, fontSize: '22px', color: GREEN }}>{m0(d.rev)}</span>
                    <button onClick={() => removeDirect(d.id)} style={{ background: 'none', border: 'none', color: '#94A2B8', fontSize: '18px', cursor: 'pointer', lineHeight: 1 }}>×</button>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* ===== ADVERTISING ===== */}
          {tab === 'ads' && (
            <>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k="Ad spend / mo" v={m0(adSpend)} sub="all channels" />
                <KPI k="Return" v={m0(adRev)} sub={`${(adRev / adSpend).toFixed(1)}x overall`} accent={GREEN} />
                <KPI k="Wasted" v={m0(wastedSpend)} sub="on losing channels" accent={RED} />
              </div>
              {!addingA ? (
                <button onClick={() => setAddingA(true)} style={{ width: '100%', background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '13px', ...btn, marginBottom: '16px' }}>+ Add a channel</button>
              ) : (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ ...lbl, marginBottom: '12px' }}>New ad channel</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input value={af.channel} onChange={e => setAf({ ...af, channel: e.target.value })} placeholder="Channel (e.g. TikTok Ads) *" style={{ ...inp, flex: 2, minWidth: '170px' }} />
                    <input value={af.track} onChange={e => setAf({ ...af, track: e.target.value })} placeholder="Promo code / how tracked" style={{ ...inp, flex: 1, minWidth: '150px' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                    <input value={af.spend} onChange={e => setAf({ ...af, spend: e.target.value })} type="number" placeholder="$ spent / mo" style={{ ...inp, flex: 1, minWidth: '120px' }} />
                    <input value={af.rev} onChange={e => setAf({ ...af, rev: e.target.value })} type="number" placeholder="$ sales it drove" style={{ ...inp, flex: 1, minWidth: '120px' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => setAddingA(false)} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
                    <button onClick={addAd} style={{ flex: 2, background: '#F3F6FB', color: '#07142A', border: 'none', borderRadius: '4px', padding: '11px', ...btn }}>+ Add channel</button>
                  </div>
                </div>
              )}

              {ads.slice().sort((a, b) => (b.spend ? b.rev / b.spend : 0) - (a.spend ? a.rev / a.spend : 0)).map(a => {
                const roas = a.spend ? a.rev / a.spend : 0, vd = verdict(roas), open = expanded === a.id
                return (
                  <div key={a.id} style={{ ...card, marginBottom: '10px', padding: 0, overflow: 'hidden', borderColor: open ? '#94A2B8' : BORDER }}>
                    <div onClick={() => setExpanded(open ? null : a.id)} style={{ padding: '16px 18px', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <div style={{ ...big, fontSize: '18px', color: INK }}>{a.channel}</div>
                          <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: MUTED, marginTop: '3px' }}>{m0(a.spend)} spent → {m0(a.rev)} back · <b style={{ color: vd.c }}>{roas.toFixed(1)}x{a.tracked ? '' : ' est.'}</b></div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 'var(--fs-s,12px)', color: a.tracked ? KRAFT : AMBER, marginTop: '5px' }}><span style={{ width: '6px', height: '6px', borderRadius: '50%', background: a.tracked ? KRAFT : AMBER, flexShrink: 0 }} />{a.track}</div>
                        </div>
                        <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 'var(--fs-s,12px)', fontWeight: 600, color: '#fff', background: vd.c, padding: '5px 12px', borderRadius: '20px' }}>{vd.t}</span>
                      </div>
                      <div style={{ marginTop: '12px', height: '8px', background: CREAM, borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
                        <div style={{ width: `${Math.min(roas / 4 * 100, 100)}%`, background: vd.c }} />
                      </div>
                    </div>
                    {open && (
                      <div style={{ padding: '0 18px 18px', borderTop: `1px solid ${CREAM}` }}>
                        <div style={{ ...lbl, margin: '14px 0 8px' }}>Update this month</div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: '130px' }}>
                            <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginBottom: '4px' }}>$ spent</div>
                            <input value={a.spend} onChange={e => setAdField(a.id, 'spend', e.target.value)} type="number" style={{ ...inp, width: '100%' }} />
                          </div>
                          <div style={{ flex: 1, minWidth: '130px' }}>
                            <div style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, marginBottom: '4px' }}>$ sales driven</div>
                            <input value={a.rev} onChange={e => setAdField(a.id, 'rev', e.target.value)} type="number" style={{ ...inp, width: '100%' }} />
                          </div>
                        </div>
                        <div style={{ ...lbl, margin: '14px 0 6px' }}>How it's tracked</div>
                        <input value={a.track} onChange={e => setAdField(a.id, 'track', e.target.value)} placeholder="Promo code / pixel — leave blank if untracked" style={{ ...inp, width: '100%' }} />
                        <div style={{ display: 'flex', marginTop: '14px' }}>
                          <button onClick={() => removeAd(a.id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#F0A08C', fontSize: 'var(--fs-m,13px)', fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter', sans-serif" }}>Delete channel</button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          )}

          {/* ===== MONTHLY CLOSE ===== */}
          {tab === 'close' && (
            <>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <KPI k="Income to post" v={m0(closeIncome)} sub="consignment + offline direct" accent={GREEN}
                  onClick={() => openDrill({ title: 'Income to post', period: demoMonthLabel, rows: drillCloseIncomeRows(), totalN: closeIncome, totalV: m0(closeIncome) })} />
                <KPI k="Cost of goods to book" v={m0(closeCogs)} sub={`${closeUnits} items × ${money(costPerBag)}`} accent={KRAFT}
                  onClick={() => openDrill({ title: 'Cost of goods to book', period: demoMonthLabel, rows: drillCloseCogsRows(), totalN: closeCogs, totalV: m0(closeCogs) })} />
                <KPI k="AR to invoice" v={m0(closeAR)} sub="sold in stores, ready to bill" accent={closeAR ? RED : MUTED}
                  onClick={closeAR > 0 ? () => openDrill({ title: 'AR to invoice', period: demoMonthLabel, rows: drillARRows(), totalN: closeAR, totalV: m0(closeAR) }) : undefined} />
              </div>

              <div style={{ ...card }}>
                <div style={{ ...lbl, color: KRAFT, margin: '2px 0 4px' }}>Income to post</div>
                <DrillLine l="Consignment collected" v={m0(cashCollected)} onDrill={() => openDrill({ title: 'Consignment collected', period: demoMonthLabel, rows: drillConsignRows(), totalN: cashCollected, totalV: m0(cashCollected) })} />
                <DrillLine l="Direct sales — non-Shopify (market, pop-up, cash, wholesale)" v={m0(offlineDirectRev)}
                  onDrill={() => openDrill({ title: 'Direct sales — non-Shopify', period: demoMonthLabel, rows: direct.filter(x => x.source !== 'Shopify / online').map(d => ({ l: d.who, sub: d.source, n: d.rev, v: m0(d.rev) })), totalN: offlineDirectRev, totalV: m0(offlineDirectRev) })} />
                <Row l="Total income to post" v={m0(closeIncome)} bold top tie />

                <div style={{ ...lbl, color: KRAFT, margin: '16px 0 4px' }}>Cost of goods sold</div>
                <DrillLine l={`${closeUnits} items sold × ${money(costPerBag)}/item`} v={`−${m0(closeCogs)}`} muted={false}
                  onDrill={() => openDrill({ title: 'Cost of goods sold', period: demoMonthLabel, rows: drillCloseCogsRows(), totalN: closeCogs, totalV: `−${m0(closeCogs)}` })} />

                <div style={{ ...lbl, color: KRAFT, margin: '16px 0 4px' }}>Accounts receivable</div>
                {closeAR > 0 ? (
                  <DrillLine l="Invoice stores for sold-not-reported items" v={m0(closeAR)} muted={false}
                    onDrill={() => openDrill({ title: 'AR to invoice', period: demoMonthLabel, rows: drillARRows(), totalN: closeAR, totalV: m0(closeAR) })} />
                ) : (
                  <Row l="Invoice stores for sold-not-reported items" v={m0(closeAR)} bold top />
                )}

                <div style={{ marginTop: '16px', padding: '12px 14px', background: CREAM, borderRadius: '4px', border: `1px dashed ${BORDER}` }}>
                  <div style={{ ...lbl, marginBottom: '4px' }}>Booked elsewhere — do NOT re-enter</div>
                  <DrillLine l="Shopify online sales" v={m0(shopifyRev)}
                    onDrill={() => openDrill({ title: 'Shopify online sales', period: demoMonthLabel, rows: drillShopifyRows(), totalN: shopifyRev, totalV: m0(shopifyRev) })} />
                </div>

                <div style={{ ...lbl, color: KRAFT, margin: '16px 0 6px' }}>What gets booked</div>
                {[
                  { memo: 'Consignment + offline direct income', debit: 'Bank / clearing', credit: 'Sales income', amount: closeIncome },
                  { memo: 'Cost of goods sold', debit: 'COGS', credit: 'Inventory', amount: closeCogs },
                  ...(closeAR > 0 ? [{ memo: 'Sold not reported — AR', debit: 'Accounts receivable', credit: 'Sales income', amount: closeAR }] : []),
                ].map((je, i) => (
                  <div key={i} style={{ fontSize: 'var(--fs-s,12px)', color: MUTED, padding: '6px 0', borderTop: i ? `1px solid ${CREAM}` : 'none' }}>
                    <span style={{ color: INK, fontWeight: 600 }}>{je.memo}</span> · Dr {je.debit} / Cr {je.credit} · {money(je.amount)}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ===== Answers (computed, not a chatbot) ===== */}
          {tab === 'askai' && (
            <>
              {[
                { q: 'Which store should I bill first?', a: <>Your counts show <b>Cedar Market</b> has the biggest gap: <b>7 pieces sold and not reported yet</b> (~$56). Across all stores that comes to about <b>{m0(missVal)}</b>, ready to bill.</>, go: () => { const c = consign.find(x => x.store === 'Cedar Market'); setOverviewBack(false); setTab('consign'); setExpanded(c?.id || null); if (c) setScrollConsignId(c.id) } },
                { q: 'Where am I wasting ad money?', a: <>Three channels are underwater — <b>Facebook, the 5K, and flyers</b>. Together they cost <b>{m0(wastedSpend)}/mo</b> and return only <b>{m0(wastedReturn)}</b>. Move that budget to Instagram and your influencer (both ~2x).</>, go: () => { setOverviewBack(false); setTab('ads'); setExpanded(null) } },
                { q: 'Did I actually make money this month?', a: <>Net profit is already <b>{m0(netProfit)}</b> after revenue of <b>{m0(revenue)}</b>. Fixing ad waste and billing the <b>{m0(missVal)}</b> sold on consignment would add about <b>{m0(wastedSpend - wastedReturn)}</b> plus <b>{m0(missVal)}</b> on top of that.</>, go: () => { setOverviewBack(false); setTab('pnl'); setPnlView('single'); setExpanded(null) } },
              ].map((m, i) => (
                <div key={i} style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                    <div style={{ background: '#F3F6FB', color: '#07142A', padding: '10px 14px', borderRadius: '14px 14px 4px 14px', maxWidth: '80%', fontSize: '14px' }}>{m.q}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '4px', background: '#F3F6FB', color: '#07142A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...big, fontSize: 'var(--fs-s,12px)' }}>JK</div>
                    <div onClick={m.go} onKeyDown={tapKey(m.go)} role="button" tabIndex={0} className="sm-click"
                      style={{ ...card, padding: '13px 15px', fontSize: '14px', lineHeight: 1.55, maxWidth: '85%', position: 'relative', cursor: 'pointer', flex: 1 }}>
                      {m.a}
                      <span style={{ position: 'absolute', top: '11px', right: '12px', color: '#94A2B8', fontSize: '15px', lineHeight: 1 }} aria-hidden="true">›</span>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

        </main>
      </div>
      <DrillOverlay />
    </>
  )
}

export const getServerSideProps = ({ query }) => getDemoEmbedServerProps(query)
