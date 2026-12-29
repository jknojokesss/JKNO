import { useState, useRef, useEffect, useMemo, Fragment } from 'react'
import Head from 'next/head'
import { jerkySupabase } from '../lib/supabaseJerky'
import { buildPnl, buildBalanceSheet, buildCashFlow, periodPnl, buildAdSpend } from '../lib/jerkyGL'
import { loadQboStatements, balanceSheetAsOf, monthLabel } from '../lib/qboStatements'
import { recon, missingSummary, buildActivityLedger, buildConsignMetrics, buildDropReport, dropsSincePaidMonth, todayInNewYork, safeOnShelf, hasDropActivity, hasShelfBooks, hasLoggedConsignmentActivity, paymentPiecesFromCheck, partnerStateAfterLogDelete, partnerStateAfterLogReplace, parseLogEvent, formatDropLogNote, buildPayLogNote, formatPayLogNote, defaultPayMonth, payMonthLabel, formatPickupLogNote, formatStartingCountLogNote, formatCountLogNote, formatSoldLogNote, formatCalendarDate, isoDateOnly, consignStoreRenameError, partnerDeliveryMode, consignVerbs } from '../lib/consignmentRecon'
import { buildConsignWhatsAppSummary, buildConsignStoreStatementPrintHtml } from '../lib/consignStatement'
import { mergeJerkyPreviewConsignOverlays, isJerkyPreviewOverlayLogId } from '../lib/jerkyPreviewConsignOverlay'
import { jerkyChangeRequestStatusLabel, jerkyChangeRequestStatusPillStyle } from '../lib/jerkyChangeRequests'
import { jerkyChangeRequestPreviewMockEnabled, JERKY_PREVIEW_CHANGE_REQUEST_SAMPLES } from '../lib/jerkyPreviewChangeRequests'
import { formatJerkyMoney } from '../lib/jerkyMoney'
import { BOOKS_TZ, isoDateInTimeZone } from '../lib/jerkyBooksTz'
import { roasMultiplier, roasLabel } from '../lib/jerkyRoas'
import { storeDisplayName } from '../lib/jerkyStoreName'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts'

// JK No Jokes navy. BTN is a main button's fill, BTNT the text on it (and on colored pills).
const BTN = '#F3F6FB', BTNT = '#07142A', HAIR = 'rgba(170,200,255,.10)', PIE = ['#8DB8FF', '#4F6C93', '#5FD39A', '#D3DCE9', '#E5B96A']
const CHAR = '#050F1C', SPICE = '#D3DCE9', KRAFT = '#F3F6FB', CREAM = '#081627'
const INK = '#F3F6FB', MUTED = '#A6B5CA', GREEN = '#5FD39A', BORDER = '#1D3350', AMBER = '#E5B96A', RED = '#F0A08C'
const CARDBG = '#0E2138'
const BIZ = 'Jerky Munch'

const money = formatJerkyMoney
const money2 = formatJerkyMoney
const m0 = (n) => '$' + Math.round(n).toLocaleString()
const sgn = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString()
const fmtD = (s) => formatCalendarDate(s)
const daysSince = (s) => s ? Math.round((Date.now() - new Date(s + 'T00:00:00')) / 86400000) : null
const NUMBERS_DONT_ADD_UP = "Numbers don't add up. Check bags sent, checks and pickups."

const SANS = "'Inter', sans-serif"
const NUM = { fontFamily: SANS, fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum","cv01","ss03","cv11"' }
const formatDecimal2 = (n) => {
  const v = Number(String(n).replace(/[$,]/g, ''))
  if (!Number.isFinite(v)) return ''
  return (Math.round(v * 100) / 100).toFixed(2)
}

const consignCompactPillStyle = (color, bg) => ({
  display: 'inline-flex',
  alignItems: 'center',
  alignSelf: 'flex-end',
  flexShrink: 0,
  fontFamily: SANS,
  fontVariantNumeric: 'tabular-nums',
  fontFeatureSettings: '"tnum","cv01","ss03","cv11"',
  fontSize: '12px',
  fontWeight: 590,
  color,
  background: bg,
  padding: '4px 8px',
  borderRadius: '4px',
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
})

const consignBadge = (c) => {
  const v = consignVerbs(partnerDeliveryMode(c))
  if (!hasShelfBooks(c)) return { kind: 'empty', text: v.emptySent }
  if (c.status === 'invalid') return { kind: 'pill', text: NUMBERS_DONT_ADD_UP, color: BTNT, bg: RED }
  if (c.status === 'reconciled') return { kind: 'pill', text: 'Count matches', color: BTNT, bg: GREEN }
  if (c.status === 'short') return { kind: 'pill', text: `${c.variance} missing vs count`, color: BTNT, bg: RED }
  if (c.status === 'over') return { kind: 'pill', text: `${-c.variance} over vs count`, color: INK, bg: AMBER + '33' }
  return { kind: 'metrics' }
}


const ConsignStoreMetrics = ({ c }) => {
  const m = buildConsignMetrics(c)
  const price = Number(c.price) || 0
  const unpaidVal = m.soldUnpaid * price
  const today = todayInNewYork()
  const drops = dropsSincePaidMonth(c, today)
  const year = today.slice(0, 4)
  // Never counted: what's left is pieces not paid for, and some have already sold, so don't call it "On shelf".
  const counted = !!(m.lastCountDate || c.countedDate)
  return (
    <div
      data-testid="consign-store-metrics"
      className="jm-consign-store-metrics"
    >
      <div className="jm-consign-metrics-grid">
        <div className="jm-consign-metric-col">
          <span className="jm-consign-metric-label" data-testid="consign-shelf-label">{counted ? 'On shelf' : 'Not paid for yet'}</span>
          <div className="jm-consign-metric-val-wrap jm-consign-metric-val-wrap--solo">
            <span className="jm-consign-metric-val" style={{ ...NUM, color: KRAFT }}>{safeOnShelf(counted ? m.onShelf : drops.unpaid)}</span>
          </div>
        </div>
        <div className="jm-consign-metric-col">
          <span className="jm-consign-metric-label">Sold, not paid</span>
          <div className="jm-consign-metric-val-wrap">
            <span className="jm-consign-metric-val" style={{ ...NUM, color: m.soldUnpaid ? RED : INK }}>{m.soldUnpaid}</span>
            <span className="jm-consign-metric-sub" style={{ ...NUM, color: m.soldUnpaid ? RED : MUTED }}>{money(unpaidVal)}</span>
          </div>
        </div>
        <div className="jm-consign-metric-col">
          <span className="jm-consign-metric-label">Paid</span>
          <div className="jm-consign-metric-val-wrap jm-consign-metric-val-wrap--solo">
            <span className="jm-consign-metric-val" style={{ ...NUM, color: GREEN }}>{m.paidPieces}</span>
          </div>
        </div>
      </div>
      {m.totalDropped > 0 ? (
        <div data-testid="consign-since-paid" className="jm-consign-metric-footer" style={{ ...NUM, color: INK }}>
          {drops.since
            ? <><b style={{ fontWeight: 590 }}>{drops.sincePieces}</b> put in since {formatCalendarDate(drops.since)} · paid through {payMonthLabel(drops.paidThrough).split(' ')[0]}</>
            : 'No payment yet'}
          {drops.since.slice(0, 7) !== today.slice(0, 7) ? <>{' · '}<b style={{ fontWeight: 590 }}>{drops.thisMonth}</b> put in this month</> : null}
        </div>
      ) : null}
      {drops.olderUnpaid > 0 ? (
        <div data-testid="consign-older-unpaid" className="jm-consign-metric-footer" style={NUM}>
          {drops.olderUnpaid} from before {formatCalendarDate(drops.since)} not paid for yet
        </div>
      ) : null}
      {(m.totalDropped > 0 || m.openingShelf > 0) ? (
        <div data-testid="consign-total-dropped" className="jm-consign-metric-footer" style={NUM}>
          {m.openingShelf > 0
            ? `Started with ${m.openingShelf} · Total dropped ${m.totalDropped}`
            : `Total dropped ${m.totalDropped}`}
          {` · Sold in ${year}: ${m.soldByYear[year] || 0}`}
        </div>
      ) : null}
    </div>
  )
}

const ConsignShelfPill = ({ badge }) => (
  <span style={consignCompactPillStyle(badge.color || MUTED, badge.bg || BORDER)} data-testid="consign-shelf-badge">
    {badge.text}
  </span>
)

const ChangeRequestStatusPill = ({ status }) => {
  const style = jerkyChangeRequestStatusPillStyle(status)
  return (
    <span style={consignCompactPillStyle(style.color, style.bg)} data-testid="jerky-change-status-pill">
      {jerkyChangeRequestStatusLabel(status)}
    </span>
  )
}

const fmtChangeWhen = (iso) => {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' })
  } catch {
    return ''
  }
}

const CONSIGN_INP = {
  padding: '10px 12px',
  fontSize: '14px',
  border: `1px solid ${BORDER}`,
  borderRadius: '4px',
  background: CREAM,
  color: INK,
  outline: 'none',
  fontFamily: SANS,
  fontVariantNumeric: 'tabular-nums',
  fontFeatureSettings: '"tnum","cv01","ss03","cv11"',
}
const CONSIGN_INPUT_FULL = { ...CONSIGN_INP, width: '100%', maxWidth: '100%', boxSizing: 'border-box', display: 'block', minWidth: 0 }
const CONSIGN_FIELD_LBL = { fontSize: '12px', fontWeight: 590, color: MUTED, marginBottom: '-4px' }
// Module-level so React keeps the same component type across draft keystrokes (inline defs remount inputs).
const ConsignLabeledInput = ({ label, ...props }) => (
  <label style={{ display: 'block', width: '100%', maxWidth: '100%', minWidth: 0 }}>
    <div style={CONSIGN_FIELD_LBL}>{label}</div>
    <input {...props} style={CONSIGN_INPUT_FULL} />
  </label>
)

// Set only by `npm run test:e2e` — mock consignment stores for focus tests; compiled out of production builds.
const E2E = process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_E2E === '1'
const E2E_CONSIGN = [
  {
    id: 'e2e-active',
    store: 'E2E Active Store',
    region: 'Kansas City',
    type: 'consignment',
    price: 4.5,
    sent: 50,
    returned: 0,
    paid: 360,
    counted: 20,
    countedDate: '2026-12-10',
    diagnosis: '',
    cycle: 1,
    lastContact: null,
    restock: 'good',
    notes: '',
    qbCustomerId: null,
    log: [
      { logId: 'e2e-log-drop', at: 'Nov 1', atIso: '2026-11-01', t: 'Dropped off 50 pieces on 2026-11-01 (drop-off)' },
      { logId: 'e2e-log-pay', at: 'Dec 3', atIso: '2026-12-03', t: 'Paid 2026-12-03: $360.00 for 80 pieces' },
      { logId: 'e2e-log-count', at: 'Dec 10', atIso: '2026-12-10', t: 'Counted 20 on shelf (Dec 10)' },
    ],
  },
  {
    id: 'e2e-first',
    store: 'E2E First Visit',
    region: 'Kansas City',
    type: 'consignment',
    price: 0,
    sent: 0,
    returned: 0,
    paid: 0,
    counted: null,
    countedDate: '',
    diagnosis: '',
    cycle: 1,
    lastContact: null,
    restock: 'good',
    notes: '',
    qbCustomerId: null,
    log: [],
  },
  {
    id: 'e2e-linked',
    store: 'E2E Linked QB Store',
    region: 'Kansas City',
    type: 'consignment',
    price: 4.5,
    sent: 10,
    returned: 0,
    paid: 0,
    counted: null,
    countedDate: '',
    diagnosis: '',
    cycle: 1,
    lastContact: null,
    restock: 'good',
    notes: '',
    qbCustomerId: 'qb-mock-customer-1',
    log: [{ logId: 'e2e-log-linked', at: 'Nov 2', atIso: '2026-11-02', t: 'Dropped off 10 pieces on 2026-11-02 (drop-off)' }],
  },
  {
    id: 'e2e-ship',
    store: 'Grand and Essex',
    region: 'Bergenfield',
    type: 'consignment',
    deliveryMode: 'ship',
    price: 4.5,
    sent: 97,
    returned: 0,
    paid: 0,
    counted: null,
    countedDate: '',
    diagnosis: '',
    cycle: 1,
    lastContact: null,
    restock: 'good',
    notes: '',
    qbCustomerId: null,
    log: [
      { logId: 'e2e-log-start-ge', at: 'Nov 1', atIso: '2026-11-01', t: 'Starting count 10 on 2026-11-01' },
      { logId: 'e2e-log-ship-ge', at: 'Nov 3', atIso: '2026-11-03', t: 'Shipped 97 pieces on 2026-11-03 (shipment)' },
    ],
  },
  {
    id: 'e2e-evergreen-lakewood',
    store: 'Evergreen Lakewood',
    region: 'Lakewood',
    type: 'consignment',
    price: 4.5,
    sent: 231,
    returned: 0,
    paid: 0,
    counted: null,
    countedDate: '',
    diagnosis: '',
    cycle: 1,
    lastContact: null,
    restock: 'good',
    notes: '',
    qbCustomerId: null,
    log: [
      { logId: 'e2e-log-eg-lw-1', at: 'Nov 1', atIso: '2026-11-01', t: 'Dropped off 105 pieces on 2026-11-01 (stocked shelf)' },
      { logId: 'e2e-log-eg-lw-2', at: 'Nov 9', atIso: '2026-11-09', t: 'Dropped off 126 pieces on 2026-11-09 (drop-off)' },
    ],
  },
  {
    id: 'e2e-invoice',
    store: 'E2E Invoice Store',
    region: 'Kansas City',
    type: 'invoice',
    price: 4.5,
    sent: 0,
    returned: 0,
    paid: 500,
    counted: null,
    countedDate: '',
    diagnosis: '',
    cycle: 1,
    lastContact: null,
    restock: 'good',
    notes: '',
    qbCustomerId: 'qb-mock-invoice-1',
    log: [],
  },
]


const DIRECT_SOURCES = ['Shopify / online', 'Farmers market', 'Pop-up event', 'Wholesale / bulk', 'Other']

const COGS_CATS = ['Ingredients', 'Packaging']
const EXP_CATS = ['Ingredients', 'Packaging', 'Marketing', 'Fees', 'Equipment', 'Travel', 'Other']
const DIAGNOSES = ['', 'Sold but not reported (store owes me)', 'Theft or loss', 'Damaged or expired', 'Free samples given out', 'Miscount — recount needed', 'Unknown — still checking']
const RESTOCK = [{ id: 'good', label: 'Stocked', color: GREEN }, { id: 'soon', label: 'Order soon', color: AMBER }, { id: 'now', label: 'Needs more now', color: RED }]
const RM = Object.fromEntries(RESTOCK.map(r => [r.id, r]))
const verdict = (roas) => roas >= 2 ? { c: GREEN, t: 'Scale' } : roas >= 1 ? { c: AMBER, t: 'Watch' } : { c: RED, t: 'Cut' }

const PAY = [{ id: 'business', label: 'Business acct', color: MUTED }, { id: 'personal', label: 'Personal CC', color: RED }]
const PAYM = Object.fromEntries(PAY.map(p => [p.id, p]))

const mLine = (mo) => {
  const boardRev = mo.boardRev || 0, campRev = mo.campRev || 0, boardCogs = mo.boardCogs || 0, campCogs = mo.campCogs || 0
  const bcRev = boardRev + campRev, bcCogs = boardCogs + campCogs
  const rev = mo.directRev + mo.consignRev + bcRev, cogs = mo.cogs + bcCogs
  const gross = rev - cogs, opex = mo.adSpend + mo.opexNonAd
  return { m: mo.m, directRev: mo.directRev, consignRev: mo.consignRev, boardRev, campRev, bcRev, rev, cogs, gross, ad: mo.adSpend, otherOpex: mo.opexNonAd, opex, net: gross - opex }
}
const PNL_ROWS = [
  { label: 'Direct sales', key: 'directRev', kind: 'line', cost: false },
  { label: 'Consignment collected', key: 'consignRev', kind: 'line', cost: false },
  { label: 'Boards & camp packages', key: 'bcRev', kind: 'line', cost: false },
  { label: 'Total revenue', key: 'rev', kind: 'subtotal', cost: false },
  { label: 'Cost of goods sold', key: 'cogs', kind: 'line', cost: true },
  { label: 'Gross profit', key: 'gross', kind: 'subtotal', cost: false },
  { label: 'Advertising', key: 'ad', kind: 'line', cost: true },
  { label: 'Other operating costs', key: 'otherOpex', kind: 'line', cost: true },
  { label: 'Total operating expenses', key: 'opex', kind: 'subtotal', cost: true },
  { label: 'Net profit / loss', key: 'net', kind: 'total', cost: false },
]

const MONO = "'Inter', sans-serif"

// Month choices for "Payment is for": the payment's month and the 11 before it.
function payMonthOptions(dateIso) {
  const out = []
  let [y, m] = String(dateIso || new Date().toISOString()).slice(0, 7).split('-').map(Number)
  for (let k = 0; k < 12; k++) {
    const v = `${y}-${String(m).padStart(2, '0')}`
    out.push({ v, label: payMonthLabel(v) })
    m -= 1; if (m === 0) { m = 12; y -= 1 }
  }
  out.push({ v: 'none', label: 'Not for a specific month' })
  return out
}

export default function JerkyMunch() {
  const [tab, setTab] = useState('overview')
  const landingSetRef = useRef(false)  // choose the landing tab once per page load
  const [consign, setConsign] = useState([])
  const [direct, setDirect] = useState([])
  const [ads, setAds] = useState([])
  const [PRODUCTS, setPRODUCTS] = useState([])
  const [MONTH_SERIES, setMONTH_SERIES] = useState([])
  const [expanded, setExpanded] = useState(null)
  const [draft, setDraft] = useState({})
  const [stepMsg, setStepMsg] = useState({})
  const stepMsgTimers = useRef({})
  const notesSaveTimers = useRef({})
  const priceSaveTimers = useRef({})
  const partnerWriteLock = useRef({})
  const [notesSaved, setNotesSaved] = useState({})
  const [updBusy, setUpdBusy] = useState({})
  const [updErr, setUpdErr] = useState({})
  const [addPartnerErr, setAddPartnerErr] = useState('')
  const [priceErr, setPriceErr] = useState({})
  const [adding, setAdding] = useState(false)
  const [cf, setCf] = useState({ store: '', price: '', sent: '' })
  const [expenses, setExpenses] = useState([])
  const [storeInvoices, setStoreInvoices] = useState([])
  const [pricing, setPricing] = useState({})          // partnerId -> { loading, loaded, customer, last, items, matchError, error }
  const [invForm, setInvForm] = useState({})          // partnerId -> { txnDate, dueDate, memo, send, lines:[{itemId,item,unitPrice,qty,description}] }
  const [invBusy, setInvBusy] = useState({})          // partnerId -> submitting
  const [invResult, setInvResult] = useState({})      // partnerId -> { ok, msg } | { error }
  const [qbCustomers, setQbCustomers] = useState(null) // QB customer list for manual mapping
  const [qbAllCustomers, setQbAllCustomers] = useState({ loading: false, loaded: false, error: null, customers: null })
  const [invSearch, setInvSearch] = useState('')
  const [consignSearch, setConsignSearch] = useState('')
  const consignCardRefs = useRef({})
  const [qbOnlyLimit, setQbOnlyLimit] = useState(50)
  const [linkPick, setLinkPick] = useState({})        // partnerId -> typed customer name in the mapping box
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [addingE, setAddingE] = useState(false)
  const [ef, setEf] = useState({ vendor: '', amt: '', cat: 'Other', pay: 'personal' })
  const [addingD, setAddingD] = useState(false)
  const [df, setDf] = useState({ who: '', source: 'Shopify / online', units: '', rev: '' })
  const [pnlMonths, setPnlMonths] = useState(2)
  const [pnlView, setPnlView] = useState('single')
  const [rangeStart, setRangeStart] = useState(0)
  const [rangeEnd, setRangeEnd] = useState(99)
  // Financials tab (real books): which statement + P&L view mode + month pickers
  const [finView, setFinView] = useState('pnl')       // 'pnl' | 'bs' | 'cf'
  const [finFrom, setFinFrom] = useState(null)        // P&L range: first month index (null = newest booked month)
  const [finTo, setFinTo] = useState(null)            // P&L range: last month index (null = newest booked month)
  const [finCmpOn, setFinCmpOn] = useState(false)     // comparison on/off
  const [finCmpFrom, setFinCmpFrom] = useState(0)     // comparison range start
  const [finCmpTo, setFinCmpTo] = useState(99)        // comparison range end
  const [finExpand, setFinExpand] = useState({ income: true, cogs: true, expense: true })
  const [ovFrom, setOvFrom] = useState(null)          // Overview range (null = newest booked month)
  const [ovTo, setOvTo] = useState(null)
  const [costPerBag, setCostPerBag] = useState(4.5)
  const [boardsProducts, setBoardsProducts] = useState([])
  const [campProducts, setCampProducts] = useState([])
  const [boardCost, setBoardCost] = useState(75)
  const [campCost, setCampCost] = useState(25)
  const [logoOk, setLogoOk] = useState(true)
  const [addingA, setAddingA] = useState(false)
  const [af, setAf] = useState({ channel: '', spend: '', rev: '', track: '' })
  const [glTx, setGlTx] = useState([])          // real QuickBooks GL rows from Supabase
  const [coaTx, setCoaTx] = useState([])        // real Chart of Accounts rows from Supabase
  const [qbo, setQbo] = useState(null)          // QuickBooks' own P&L + balance sheet
  const fileRef = useRef(null)

  // ── auth gate ──────────────────────────────────────────────────────
  const [session, setSession] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(false)
  const [booksLoadError, setBooksLoadError] = useState(null) // GL fetch failed — don't show "import books" empty state
  const [role, setRole] = useState(null)              // 'owner' | 'counter' (staff shelf-count-only)
  const [drill, setDrill] = useState(null)            // P&L drill-down: { title, rows, total }
  const [drillSort, setDrillSort] = useState({ key: 'date', dir: 'desc' }) // date: desc=newest; amount: desc=largest |abs|
  // /login already asked for the email; carry it over so it is typed once.
  const [loginEmail, setLoginEmail] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('email') || ''
  })
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [showChangePw, setShowChangePw] = useState(false)
  const [newPw, setNewPw] = useState('')
  const [newPw2, setNewPw2] = useState('')
  const [changePwMsg, setChangePwMsg] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [editLog, setEditLog] = useState(null)
  const [renameStore, setRenameStore] = useState(null)
  const [renameErr, setRenameErr] = useState('')
  const [changeScreen, setChangeScreen] = useState(null) // null | 'form' | 'mine'
  const [changeText, setChangeText] = useState('')
  const [changeBusy, setChangeBusy] = useState(false)
  const [changeMsg, setChangeMsg] = useState('')
  const [changeRequests, setChangeRequests] = useState([])
  const [changeLoadErr, setChangeLoadErr] = useState('')
  const [consignCopied, setConsignCopied] = useState({})
  const consignCopiedTimers = useRef({})
  const [consignBillBusy, setConsignBillBusy] = useState({})
  const [consignBillResult, setConsignBillResult] = useState({})
  const [consignBillLock, setConsignBillLock] = useState({})

  const acquirePartnerWrite = (id) => {
    if (partnerWriteLock.current[id]) return false
    partnerWriteLock.current[id] = true
    return true
  }
  const releasePartnerWrite = (id) => { delete partnerWriteLock.current[id] }

  // ── data loaders (Supabase → the UI object shapes the page already uses) ──
  const loadConsign = async () => {
    try {
      const [{ data: partners }, { data: logs }] = await Promise.all([
        jerkySupabase.from('consignment_partners').select('*').order('store'),
        jerkySupabase.from('consignment_log').select('*').order('at', { ascending: false }),
      ])
      const byPartner = {}
      ;(logs || []).forEach(l => { (byPartner[l.partner_id] = byPartner[l.partner_id] || []).push(l) })
      setConsign((partners || []).map(p => mergeJerkyPreviewConsignOverlays({
        id: p.id, store: p.store, price: p.price, sent: p.sent, returned: p.returned, paid: p.paid,
        counted: p.counted, countedDate: p.counted_date || '', diagnosis: p.diagnosis || '',
        cycle: p.cycle, lastContact: p.last_contact, restock: p.restock, notes: p.notes,
        type: p.type || 'consignment', region: p.region || '', qbCustomerId: p.qb_customer_id || null,
        deliveryMode: p.delivery_mode === 'ship' ? 'ship' : 'drop_off',
        log: (byPartner[p.id] || []).map(l => {
          const iso = isoDateOnly(l.at)
          return { logId: l.id, at: iso ? fmtD(iso) : '', atIso: iso, t: l.note, createdAt: l.created_at || '' }
        }),
      })))
    } catch (e) { console.error('loadConsign failed', e) }
  }
  const loadDirect = async () => {
    try {
      const { data } = await jerkySupabase.from('direct_sales').select('*').order('sale_date', { ascending: false })
      setDirect((data || []).map(d => ({ id: d.id, who: d.who, source: d.source, units: d.units, rev: d.rev })))
    } catch (e) { console.error('loadDirect failed', e) }
  }
  const loadAds = async () => {
    try {
      const { data } = await jerkySupabase.from('ad_channels').select('*')
      setAds((data || []).map(a => ({ id: a.id, channel: a.channel, spend: a.spend, rev: a.rev, track: a.track, tracked: a.tracked })))
    } catch (e) { console.error('loadAds failed', e) }
  }
  const loadExpenses = async () => {
    try {
      const { data } = await jerkySupabase.from('expenses').select('*').order('exp_date', { ascending: false })
      setExpenses((data || []).map(e => ({ id: e.id, vendor: e.vendor, cat: e.cat, amt: e.amt, pay: e.pay })))
    } catch (e) { console.error('loadExpenses failed', e) }
  }
  const loadInvoices = async () => {
    try {
      const { data } = await jerkySupabase.from('store_invoices').select('*').order('inv_date', { ascending: false })
      setStoreInvoices((data || []).map(i => ({ id: i.id, partnerId: i.partner_id, date: i.inv_date, units: i.units, unitPrice: i.unit_price, amount: Number(i.amount) || 0, description: i.description || '', dueDate: i.due_date, status: i.status, paidDate: i.paid_date, qbInvoiceId: i.qb_invoice_id || null, qbDocNumber: i.qb_doc_number || null, sentAt: i.sent_at || null })))
    } catch (e) { console.error('loadInvoices failed', e); setStoreInvoices([]) }
  }

  // ── QuickBooks invoice pipe (server routes, authorized with the Jerky session) ──
  const todayISO = () => new Date().toISOString().slice(0, 10)
  const jerkyApi = async (path, opts = {}) => {
    const { data: sess } = await jerkySupabase.auth.getSession()
    const token = sess && sess.session ? sess.session.access_token : ''
    return fetch(path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    })
  }
  const changePageLabel = (activeTab) => {
    const labels = {
      overview: 'Overview',
      consign: 'Consignment',
      invoices: 'Invoice Stores',
      ads: 'Advertising',
      financials: 'Financials',
      expenses: 'Import expenses',
      quickbooks: 'QuickBooks sync',
    }
    return labels[activeTab] || 'Dashboard'
  }
  const loadChangeRequests = async () => {
    setChangeLoadErr('')
    if (jerkyChangeRequestPreviewMockEnabled()) {
      setChangeRequests(JERKY_PREVIEW_CHANGE_REQUEST_SAMPLES)
      return
    }
    try {
      const { data, error } = await jerkySupabase
        .from('jerky_change_requests')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setChangeRequests(data || [])
    } catch (e) {
      setChangeLoadErr(String(e.message || e))
      setChangeRequests([])
    }
  }
  const submitChangeRequest = async (pageLabel) => {
    const text = changeText.trim()
    if (!text) {
      setChangeMsg('Describe what you want changed.')
      return
    }
    setChangeBusy(true)
    setChangeMsg('')
    if (jerkyChangeRequestPreviewMockEnabled()) {
      setChangeMsg('Saved (preview sample — not sent to the database).')
      setChangeText('')
      setChangeBusy(false)
      return
    }
    try {
      const res = await jerkyApi('/api/jerky/change-requests', { method: 'POST', body: { text, page: pageLabel } })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        setChangeMsg(j.error || 'Could not send your request.')
        return
      }
      setChangeMsg('Sent — we’ll post updates under My requests.')
      setChangeText('')
    } catch (e) {
      setChangeMsg(String(e.message || e))
    } finally {
      setChangeBusy(false)
    }
  }
  // fetch the store's QB customer + last-invoice prices when its panel opens
  const ensurePricing = async (partnerId, storeName, force = false, qbCustomerId = null) => {
    if (!force && pricing[partnerId] && (pricing[partnerId].loading || pricing[partnerId].loaded)) return
    setPricing(p => ({ ...p, [partnerId]: { loading: true } }))
    const blank = [{ itemId: '', item: '', unitPrice: '', qty: '', description: '' }]
    const pricingQ = qbCustomerId ? `customer=${encodeURIComponent(qbCustomerId)}` : `partner=${encodeURIComponent(partnerId)}`
    try {
      const res = await jerkyApi(`/api/jerky/store-pricing?${pricingQ}`)
      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPricing(p => ({ ...p, [partnerId]: { loaded: true, error: j.error || 'Could not load pricing.' } }))
        setInvForm(f => f[partnerId] ? f : ({ ...f, [partnerId]: { txnDate: todayISO(), dueDate: '', memo: '', send: true, lines: blank } }))
        return
      }
      setPricing(p => ({ ...p, [partnerId]: { loaded: true, ...j } }))
      if (!j.customer) loadQbCustomers()   // offer the manual mapping picker
      // one line only — reuse the item + price from the store's last invoice, just enter qty
      const first = (j.last && j.last.lines && j.last.lines[0]) || null
      const lines = first
        ? [{ itemId: first.itemId || '', item: first.item || '', unitPrice: first.unitPrice != null ? first.unitPrice : '', qty: '', description: '' }]
        : blank
      setInvForm(f => ({ ...f, [partnerId]: { txnDate: todayISO(), dueDate: '', memo: '', send: true, lines } }))
    } catch (e) {
      setPricing(p => ({ ...p, [partnerId]: { loaded: true, error: String(e.message || e) } }))
      setInvForm(f => f[partnerId] ? f : ({ ...f, [partnerId]: { txnDate: todayISO(), dueDate: '', memo: '', send: true, lines: blank } }))
    }
  }
  const setLine = (partnerId, idx, patch) => setInvForm(f => {
    const cur = f[partnerId]; if (!cur) return f
    const lines = cur.lines.map((l, i) => i === idx ? { ...l, ...patch } : l)
    return { ...f, [partnerId]: { ...cur, lines } }
  })
  const setFormField = (partnerId, patch) => setInvForm(f => ({ ...f, [partnerId]: { ...(f[partnerId] || {}), ...patch } }))
  const submitInvoice = async (c) => {
    const form = invForm[c.id]; if (!form) return
    const lines = form.lines.filter(l => l.itemId && Number(l.qty) > 0).map(l => ({ itemId: l.itemId, item: l.item, unitPrice: Number(l.unitPrice) || 0, qty: Number(l.qty), description: l.description || undefined }))
    if (!lines.length) { setInvResult(r => ({ ...r, [c.id]: { error: 'Pick an item and enter a quantity.' } })); return }
    const pr = pricing[c.id] || {}
    if (form.send) {
      const to = form.email || (pr.customer && pr.customer.email) || "the store's QuickBooks email"
      if (!window.confirm(`This will EMAIL the invoice to ${to}.\n\nFor a test, put your own address in the "Send to" box, or uncheck the email box.\n\nSend it now?`)) return
    }
    setInvBusy(b => ({ ...b, [c.id]: true })); setInvResult(r => ({ ...r, [c.id]: null }))
    try {
      const virtualQb = String(c.id).startsWith('qb_')
      const res = await jerkyApi('/api/jerky/create-invoice', { method: 'POST', body: {
        partnerId: virtualQb ? null : c.id, storeName: c.store, customerId: (pr.customer && pr.customer.id) || null,
        txnDate: form.txnDate || todayISO(), dueDate: form.dueDate || null, memo: form.memo || null,
        send: !!form.send, email: form.email || null, lines,
      } })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { setInvResult(r => ({ ...r, [c.id]: { error: j.error || 'Could not create the invoice.' } })); return }
      setInvResult(r => ({ ...r, [c.id]: { ok: true, msg: `Invoice ${j.docNumber ? '#' + j.docNumber : ''} created in QuickBooks${j.sent ? ' & emailed to the store' : ''}.${j.sendError ? ' (but the email failed: ' + j.sendError + ')' : ''}` } }))
      if (j.partnerId && String(c.id).startsWith('qb_')) setExpanded(j.partnerId)
      await loadConsign()
      await loadInvoices()
    } catch (e) { setInvResult(r => ({ ...r, [c.id]: { error: String(e.message || e) } })) }
    finally { setInvBusy(b => ({ ...b, [c.id]: false })) }
  }
  const copyTextToClipboard = async (text) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text)
        return true
      }
    } catch (_) { /* iOS / restricted clipboard — fallback below */ }
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      document.body.removeChild(ta)
    }
  }
  const flashConsignCopied = (partnerId) => {
    setConsignCopied((p) => ({ ...p, [partnerId]: true }))
    clearTimeout(consignCopiedTimers.current[partnerId])
    consignCopiedTimers.current[partnerId] = setTimeout(() => {
      setConsignCopied((p) => {
        const n = { ...p }
        delete n[partnerId]
        return n
      })
    }, 2200)
  }
  const copyConsignWhatsApp = async (c, e) => {
    e?.stopPropagation?.()
    const text = buildConsignWhatsAppSummary(c)
    const ok = await copyTextToClipboard(text)
    if (ok) flashConsignCopied(c.id)
    else if (typeof window !== 'undefined' && window.prompt) window.prompt('Copy this summary:', text)
  }
  const openConsignStatement = (c, e) => {
    e?.stopPropagation?.()
    const html = buildConsignStoreStatementPrintHtml(c, todayISO())
    const w = typeof window !== 'undefined' ? window.open('', '_blank', 'noopener,noreferrer') : null
    if (!w) {
      alert('Allow pop-ups to open the store statement.')
      return
    }
    w.document.open()
    w.document.write(html)
    w.document.close()
  }
  // Creates a QuickBooks invoice only — never writes consignment_partners / consignment_log.
  const billConsignSoldBalance = async (c, e) => {
    e?.stopPropagation?.()
    const metrics = buildConsignMetrics(c)
    const qty = metrics.soldUnpaid
    const unitPrice = Number(c.price) || 0
    if (!(qty > 0) || !(unitPrice > 0)) return
    const lock = consignBillLock[c.id]
    if (lock && lock.soldUnpaid === qty && lock.price === unitPrice) return
    if (consignBillBusy[c.id]) return
    if (!window.confirm(
      `Create a QuickBooks invoice for ${storeDisplayName(c.store)}?\n\n${qty} bags × ${money2(unitPrice)} = ${money2(qty * unitPrice)}\n\nThis only creates the invoice. Shelf counts and consignment history stay exactly as they are.`,
    )) return
    setConsignBillBusy((b) => ({ ...b, [c.id]: true }))
    setConsignBillResult((r) => ({ ...r, [c.id]: null }))
    try {
      const pricingQ = c.qbCustomerId
        ? `customer=${encodeURIComponent(c.qbCustomerId)}`
        : `partner=${encodeURIComponent(c.id)}`
      const res = await jerkyApi(`/api/jerky/store-pricing?${pricingQ}`)
      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        setConsignBillResult((r) => ({ ...r, [c.id]: { error: j.error || 'Could not load QuickBooks pricing.' } }))
        return
      }
      if (!j.customer) {
        setConsignBillResult((r) => ({
          ...r,
          [c.id]: { error: 'No QuickBooks customer for this store. Open store settings and link the customer first.' },
        }))
        return
      }
      const first = (j.last && j.last.lines && j.last.lines[0]) || null
      const fallbackItem = (j.items || [])[0]
      const itemId = (first && first.itemId) || (fallbackItem && fallbackItem.id) || ''
      const itemName = (first && first.item) || (fallbackItem && fallbackItem.name) || 'Jerky bags'
      if (!itemId) {
        setConsignBillResult((r) => ({
          ...r,
          [c.id]: { error: 'No QuickBooks product on file — add an active item in QuickBooks first.' },
        }))
        return
      }
      const memo = `Consignment sold not paid — ${qty} bags @ ${money2(unitPrice)} (${todayISO()})`
      const invRes = await jerkyApi('/api/jerky/create-invoice', {
        method: 'POST',
        body: {
          partnerId: c.id,
          storeName: c.store,
          customerId: j.customer.id,
          txnDate: todayISO(),
          memo,
          send: false,
          lines: [{ itemId, item: itemName, qty, unitPrice, description: `Consignment — ${qty} bags sold, not paid` }],
        },
      })
      const inv = await invRes.json().catch(() => ({}))
      if (!invRes.ok) {
        setConsignBillResult((r) => ({ ...r, [c.id]: { error: inv.error || 'Could not create the invoice.' } }))
        return
      }
      setConsignBillLock((l) => ({
        ...l,
        [c.id]: { soldUnpaid: qty, price: unitPrice, docNumber: inv.docNumber, qbId: inv.qbId },
      }))
      setConsignBillResult((r) => ({
        ...r,
        [c.id]: { ok: true, docNumber: inv.docNumber, total: inv.total, qty },
      }))
      await loadInvoices()
    } catch (err) {
      setConsignBillResult((r) => ({ ...r, [c.id]: { error: String(err.message || err) } }))
    } finally {
      setConsignBillBusy((b) => ({ ...b, [c.id]: false }))
    }
  }
  const openInvoicePdf = async (invId) => {
    const w = window.open('', '_blank')
    try {
      const res = await jerkyApi(`/api/jerky/invoice-pdf?id=${invId}`)
      if (!res.ok) { const j = await res.json().catch(() => ({})); if (w) w.close(); alert(j.error || 'Could not load the PDF.'); return }
      const url = URL.createObjectURL(await res.blob())
      if (w) w.location = url; else window.location = url
    } catch (e) { if (w) w.close(); alert('Could not load the PDF.') }
  }
  const emailInvoice = async (invId) => {
    const res = await jerkyApi('/api/jerky/invoice-send', { method: 'POST', body: { id: invId } })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) { alert(j.error || 'Send failed.'); return }
    await loadInvoices(); alert('Emailed to the store.')
  }
  const voidInvoice = async (invId) => {
    if (!window.confirm('Void this invoice? It will be deleted from QuickBooks (and any payment reversed). This cannot be undone.')) return
    const res = await jerkyApi('/api/jerky/void-invoice', { method: 'POST', body: { id: invId } })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) { alert(j.error || 'Void failed.'); return }
    await loadInvoices()
  }
  // pull the truth from QuickBooks: adds QB-made invoices, updates paid/amount, drops deleted ones
  const syncInvoices = async (silent) => {
    if (syncing) return
    setSyncing(true); if (!silent) setSyncMsg('Syncing with QuickBooks…')
    try {
      const res = await jerkyApi('/api/jerky/sync-invoices', { method: 'POST', body: {} })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { setSyncMsg(j.error || 'Sync failed.'); return }
      await loadInvoices()
      setSyncMsg(`Up to date with QuickBooks${j.removed ? ` · ${j.removed} removed` : ''}${j.unmatched && j.unmatched.length ? ` · not matched: ${j.unmatched.join(', ')}` : ''}`)
    } catch (e) { setSyncMsg('Sync failed.') }
    finally { setSyncing(false) }
  }
  // load QB customers once, for mapping a store that didn't auto-match
  const loadQbCustomers = async () => {
    if (qbCustomers) return
    try {
      const res = await jerkyApi('/api/jerky/customers')
      const j = await res.json().catch(() => ({}))
      if (res.ok) setQbCustomers(j.customers || [])
    } catch (e) { /* leave null; the box shows a retry */ }
  }
  const loadQbAllCustomers = async () => {
    if (qbAllCustomers.loading || qbAllCustomers.loaded) return
    setQbAllCustomers(s => ({ ...s, loading: true, error: null }))
    try {
      const res = await jerkyApi('/api/jerky/customers?active=1')
      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        setQbAllCustomers({ loading: false, loaded: true, error: j.error || 'Could not load QuickBooks customers.', customers: null })
        return
      }
      setQbAllCustomers({ loading: false, loaded: true, error: null, customers: j.customers || [] })
    } catch (e) {
      setQbAllCustomers({ loading: false, loaded: true, error: 'Could not load QuickBooks customers.', customers: null })
    }
  }
  const linkCustomer = async (partnerId, storeName) => {
    const typed = (linkPick[partnerId] || '').trim()
    const match = (qbCustomers || []).find(c => c.name.toLowerCase() === typed.toLowerCase())
    if (!match) { alert('Pick a customer from the list.'); return }
    try {
      await jerkySupabase.from('consignment_partners').update({ qb_customer_id: match.id }).eq('id', partnerId)
      await ensurePricing(partnerId, storeName, true)  // re-pull with the mapping in place
    } catch (e) { alert('Could not save the mapping: ' + (e.message || e)) }
  }
  const loadProducts = async () => {
    try {
      const { data } = await jerkySupabase.from('products').select('*').order('sort')
      const rows = data || []
      const mapP = p => ({ name: p.name, color: p.color, week: p.week_units, month: p.month_units, price: p.price })
      setPRODUCTS(rows.filter(p => p.line === 'bags').map(mapP))       // flavor grid stays bags-only
      setBoardsProducts(rows.filter(p => p.line === 'boards').map(mapP))
      setCampProducts(rows.filter(p => p.line === 'camp').map(mapP))
    } catch (e) { console.error('loadProducts failed', e) }
  }
  const loadMonthSeries = async () => {
    try {
      const { data } = await jerkySupabase.from('monthly_financials').select('*').order('sort').order('period')
      setMONTH_SERIES((data || []).map(m => ({ m: m.label, directRev: m.direct_rev, consignRev: m.consign_rev, cogs: m.cogs, adSpend: m.ad_spend, opexNonAd: m.opex_non_ad, boardRev: m.board_rev || 0, campRev: m.camp_rev || 0, boardCogs: m.board_cogs || 0, campCogs: m.camp_cogs || 0 })))
    } catch (e) { console.error('loadMonthSeries failed', e) }
  }
  const loadSettings = async () => {
    try {
      const { data } = await jerkySupabase.from('settings').select('*')
      const rows = data || []
      const num = k => { const r = rows.find(x => x.key === k); return r != null && r.value != null ? Number(r.value) : null }
      const cpb = num('cost_per_bag'); if (cpb != null) setCostPerBag(cpb)
      const bc = num('board_cost'); if (bc != null) setBoardCost(bc)
      const cc = num('camp_cost'); if (cc != null) setCampCost(cc)
    } catch (e) { console.error('loadSettings failed', e) }
  }
  const loadGL = async () => {
    try {
      // Supabase caps a select at 1000 rows — page through until exhausted.
      const all = []
      const size = 1000
      for (let from = 0; ; from += size) {
        const { data, error } = await jerkySupabase
          .from('gl_transactions').select('*').order('txn_date').range(from, from + size - 1)
        if (error) throw error
        all.push(...(data || []))
        if (!data || data.length < size) break
      }
      setGlTx(all)
      setBooksLoadError(null)
    } catch (e) {
      console.error('loadGL failed', e)
      setGlTx([])
      setBooksLoadError(String(e.message || e))
    }
  }
  const loadCoA = async () => {
    try {
      const { data } = await jerkySupabase.from('coa_accounts').select('*')
      setCoaTx(data || [])
    } catch (e) { console.error('loadCoA failed', e); setCoaTx([]) }
  }
  // QuickBooks' own statements, as the nightly sync pulled them. The derived
  // statements are reconciled against these — a silent drift in the ledger
  // shows as a mismatch instead of going unnoticed.
  const loadQbo = async () => {
    try {
      const res = await loadQboStatements(jerkySupabase, 'jerky')
      setQbo(res.error ? null : res)
    } catch (e) { console.error('loadQbo failed', e); setQbo(null) }
  }
  const loadRole = async () => {
    try {
      const email = (await jerkySupabase.auth.getUser()).data.user?.email
      if (!email) { setRole('owner'); return }
      // Client sign-ins open on Consignment; JK No Jokes sign-ins still open on Overview.
      if (!landingSetRef.current) {
        landingSetRef.current = true
        if (!/@jknojokes\.com$/i.test(email)) setTab((t) => (t === 'overview' ? 'consign' : t))
      }
      const { data } = await jerkySupabase.from('user_roles').select('role').ilike('email', email).maybeSingle()
      setRole(data?.role === 'counter' ? 'counter' : 'owner')
    } catch (e) { console.error('loadRole failed', e); setRole('owner') }
  }
  const saveShelfCount = async (partnerId, count) => {
    try {
      if (!E2E) await jerkySupabase.rpc('set_shelf_count', { p_partner: partnerId, p_count: Number(count) || 0 })
      setConsign(prev => prev.map(c => c.id === partnerId ? { ...c, counted: Number(count) || 0 } : c))
    } catch (e) { console.error('saveShelfCount failed', e) }
  }
  const loadAll = async () => {
    await Promise.all([loadRole(), loadConsign(), loadDirect(), loadAds(), loadExpenses(), loadInvoices(), loadProducts(), loadMonthSeries(), loadSettings(), loadGL(), loadCoA(), loadQbo()])
    setDataLoaded(true)
  }
  const retryLoadAll = async () => {
    setDataLoaded(false)
    setBooksLoadError(null)
    await loadAll()
  }

  useEffect(() => {
    if (E2E) {
      setSession({ user: { email: 'e2e@jerkymunch.com' } })
      setAuthChecked(true)
      setRole('owner')
      setConsign(E2E_CONSIGN)
      setExpanded('e2e-active')
      setDirect([{ id: 'e2e-d1', who: 'Sunday market', source: 'Farmers market', units: 24, rev: 312 }])
      setAds([
        { id: 'e2e-ad1', channel: 'Meta Ads', spend: 200, rev: 480, track: 'IG10', tracked: true },
        { id: 'e2e-ad2', channel: 'New channel', spend: 0, rev: 0, track: '', tracked: false },
      ])
      setExpenses([{ id: 'e2e-exp1', vendor: 'Restaurant depot', amt: 86.5, cat: 'Ingredients', pay: 'personal' }])
      setPRODUCTS([{ name: 'Original', color: '#8DB8FF', week: 8, month: 32 }])
      setStoreInvoices([])
      // Invented ledger: last month plus the current, half-filled month.
      const etMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).slice(0, 7)
      const [ey, em] = etMonth.split('-').map(Number)
      const prevMonth = em === 1 ? `${ey - 1}-12` : `${ey}-${String(em - 1).padStart(2, '0')}`
      setGlTx([
        { txn_date: `${prevMonth}-10`, account: 'Sales', amount: 1000 },
        { txn_date: `${prevMonth}-11`, account: 'Supplies', amount: 400 },
        { txn_date: `${etMonth}-01`, account: 'Sales', amount: 700 },
        { txn_date: `${etMonth}-01`, account: 'Supplies', amount: 200 },
      ])
      setDataLoaded(true)
      return
    }
    jerkySupabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthChecked(true) })
    const { data: sub } = jerkySupabase.auth.onAuthStateChange((_evt, s) => { setSession(s) })
    return () => { sub.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/jerky-munch' }).catch(() => {})
    }
  }, [])
  useEffect(() => {
    if (E2E) return
    if (session) loadAll()
    else setDataLoaded(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])
  useEffect(() => {
    if (drill) setDrillSort({ key: 'date', dir: 'desc' })
  }, [drill])
  const drillRowsSorted = useMemo(() => {
    if (!drill?.rows?.length) return []
    const rows = [...drill.rows]
    const { key, dir } = drillSort
    const mul = dir === 'desc' ? -1 : 1
    if (key === 'amount') {
      rows.sort((a, b) => mul * (Math.abs(Number(a.amount) || 0) - Math.abs(Number(b.amount) || 0)))
    } else {
      rows.sort((a, b) => {
        const da = a.txn_date || ''
        const db = b.txn_date || ''
        if (da === db) return 0
        return mul * (da < db ? -1 : 1)
      })
    }
    return rows
  }, [drill, drillSort])
  // reconcile the invoice list with QuickBooks once, when the owner opens the tab
  const invSyncedRef = useRef(false)
  useEffect(() => {
    if (tab === 'invoices' && session && role === 'owner' && !invSyncedRef.current) {
      invSyncedRef.current = true
      syncInvoices(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, session, role])
  useEffect(() => {
    if (tab === 'invoices' && session && role === 'owner') loadQbAllCustomers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, session, role])
  useEffect(() => {
    if (changeScreen === 'mine' && session) loadChangeRequests()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changeScreen, session])

  const doLogin = async () => {
    setLoginError('')
    const { error } = await jerkySupabase.auth.signInWithPassword({ email: loginEmail.trim(), password: loginPassword })
    if (error) setLoginError('Incorrect email or password.')
  }
  const doSignOut = async () => { try { await jerkySupabase.auth.signOut() } catch (e) { console.error('signOut failed', e) } }
  const doChangePw = async () => {
    setChangePwMsg('')
    if ((newPw || '').length < 6) { setChangePwMsg('Use at least 6 characters.'); return }
    if (newPw !== newPw2) { setChangePwMsg('Passwords do not match.'); return }
    try {
      const { error } = await jerkySupabase.auth.updateUser({ password: newPw })
      if (error) { setChangePwMsg(error.message); return }
      setChangePwMsg('Password updated ✓'); setNewPw(''); setNewPw2('')
      setTimeout(() => { setShowChangePw(false); setChangePwMsg('') }, 1800)
    } catch (e) { setChangePwMsg('Something went wrong — try again.') }
  }

  const todayStr = isoDateInTimeZone(new Date(), BOOKS_TZ)

  const dv = (k) => draft[k] || ''
  const setDv = (k, v) => setDraft(prev => ({ ...prev, [k]: v }))
  const dateVal = (k) => {
    const v = draft[k]
    return v !== undefined && v !== '' ? v : todayStr
  }
  const flashStep = (key, msg) => {
    setStepMsg(s => ({ ...s, [key]: msg }))
    if (stepMsgTimers.current[key]) clearTimeout(stepMsgTimers.current[key])
    stepMsgTimers.current[key] = setTimeout(() => {
      setStepMsg(s => {
        const next = { ...s }
        delete next[key]
        return next
      })
    }, 4000)
  }
  const attachPersistedLogIds = (partnerId, pendingIds, serverIds) => {
    if (!pendingIds.length || !serverIds.length) return
    setConsign(prev => prev.map(c => {
      if (c.id !== partnerId) return c
      const idByPending = Object.fromEntries(pendingIds.map((pid, i) => [pid, serverIds[i]]))
      return {
        ...c,
        log: (c.log || []).map(entry => (entry.logId && idByPending[entry.logId]
          ? { ...entry, logId: idByPending[entry.logId] }
          : entry)),
      }
    }))
  }

  // core consignment mutation — optimistic setState, then persist to Supabase.
  const upd = async (id, patch, logEntry, logAtIso, { pendingLogId } = {}) => {
    const before = consign.find(c => c.id === id)
    if (!before || !acquirePartnerWrite(id)) return false
    setUpdErr(e => { const next = { ...e }; delete next[id]; return next })
    setUpdBusy(b => ({ ...b, [id]: true }))
    if (E2E && logEntry) await new Promise(r => setTimeout(r, 400))
    const evtIso = logAtIso || todayStr
    const tempLogId = logEntry ? (pendingLogId || `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`) : null
    setConsign(prev => prev.map(c => c.id === id
      ? {
        ...c,
        ...patch,
        log: logEntry
          ? [{ logId: tempLogId, at: fmtD(evtIso), atIso: evtIso, t: logEntry }, ...(c.log || [])]
          : c.log,
      }
      : c))
    try {
      if (E2E) return true
      const colMap = { countedDate: 'counted_date', lastContact: 'last_contact', deliveryMode: 'delivery_mode' }
      const dbPatch = {}
      Object.keys(patch || {}).forEach(k => { dbPatch[colMap[k] || k] = patch[k] })
      if (Object.keys(dbPatch).length) {
        const { error } = await jerkySupabase.from('consignment_partners').update(dbPatch).eq('id', id)
        if (error) throw error
      }
      if (logEntry) {
        const { data: inserted, error: logErr } = await jerkySupabase
          .from('consignment_log')
          .insert({ partner_id: id, note: logEntry, at: evtIso })
          .select('id')
          .single()
        if (logErr) throw logErr
        if (inserted?.id && tempLogId) attachPersistedLogIds(id, [tempLogId], [inserted.id])
      }
      return true
    } catch (e) {
      console.error('upd failed', e)
      setConsign(prev => prev.map(c => c.id === id ? before : c))
      setUpdErr(e => ({ ...e, [id]: "Didn't save. Try again." }))
      return false
    } finally {
      releasePartnerWrite(id)
      setUpdBusy(b => { const next = { ...b }; delete next[id]; return next })
    }
  }

  const updVisit = async (id, patch, logEntries) => {
    const before = consign.find(c => c.id === id)
    if (!before || !acquirePartnerWrite(id)) return false
    const entries = (logEntries || []).filter(e => e && e.note)
    if (!Object.keys(patch || {}).length && !entries.length) return false
    setUpdErr(e => { const next = { ...e }; delete next[id]; return next })
    setUpdBusy(b => ({ ...b, [id]: true }))
    if (E2E && entries.length) await new Promise(r => setTimeout(r, 400))
    const pending = entries.map((e, i) => ({
      pendingLogId: `pending-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      atIso: e.atIso,
      note: e.note,
    }))
    setConsign(prev => prev.map(c => {
      if (c.id !== id) return c
      const newLogs = pending.map(p => ({
        logId: p.pendingLogId,
        at: fmtD(p.atIso),
        atIso: p.atIso,
        t: p.note,
      }))
      return { ...c, ...patch, log: [...newLogs, ...(c.log || [])] }
    }))
    try {
      if (E2E) return true
      const colMap = { countedDate: 'counted_date', lastContact: 'last_contact', deliveryMode: 'delivery_mode' }
      const dbPatch = {}
      Object.keys(patch || {}).forEach(k => { dbPatch[colMap[k] || k] = patch[k] })
      if (Object.keys(dbPatch).length) {
        const { error } = await jerkySupabase.from('consignment_partners').update(dbPatch).eq('id', id)
        if (error) throw error
      }
      if (pending.length) {
        const { data: inserted, error: logErr } = await jerkySupabase
          .from('consignment_log')
          .insert(pending.map(p => ({ partner_id: id, note: p.note, at: p.atIso })))
          .select('id')
        if (logErr) throw logErr
        const ids = (inserted || []).map(r => r.id)
        attachPersistedLogIds(id, pending.map(p => p.pendingLogId), ids)
      }
      return true
    } catch (e) {
      console.error('updVisit failed', e)
      setConsign(prev => prev.map(c => c.id === id ? before : c))
      setUpdErr(e => ({ ...e, [id]: "Didn't save. Try again." }))
      return false
    } finally {
      releasePartnerWrite(id)
      setUpdBusy(b => { const next = { ...b }; delete next[id]; return next })
    }
  }

  const scheduleNotesSave = (id, notes) => {
    if (notesSaveTimers.current[id]) clearTimeout(notesSaveTimers.current[id])
    notesSaveTimers.current[id] = setTimeout(async () => {
      notesSaveTimers.current[id] = null
      const ok = await upd(id, { notes })
      if (ok) {
        setNotesSaved(s => ({ ...s, [id]: true }))
        setTimeout(() => setNotesSaved(s => { const next = { ...s }; delete next[id]; return next }), 2000)
      }
    }, 600)
  }
  const flushNotesSave = (id, notes) => {
    if (notesSaveTimers.current[id]) {
      clearTimeout(notesSaveTimers.current[id])
      notesSaveTimers.current[id] = null
    }
    return upd(id, { notes }).then(ok => {
      if (ok) {
        setNotesSaved(s => ({ ...s, [id]: true }))
        setTimeout(() => setNotesSaved(s => { const next = { ...s }; delete next[id]; return next }), 2000)
      }
      return ok
    })
  }

  const schedulePriceSave = (id, rawValue, currentPrice) => {
    if (priceSaveTimers.current[id]) clearTimeout(priceSaveTimers.current[id])
    priceSaveTimers.current[id] = setTimeout(async () => {
      priceSaveTimers.current[id] = null
      const v = Number(formatDecimal2(rawValue))
      if (!(v > 0) || v === Number(currentPrice)) return
      const ok = await upd(id, { price: v }, `Set price to ${money2(v)}/bag`)
      if (ok) setDv(`price_${id}`, formatDecimal2(v))
    }, 600)
  }
  const flushPriceSave = async (id, rawValue, currentPrice) => {
    if (priceSaveTimers.current[id]) {
      clearTimeout(priceSaveTimers.current[id])
      priceSaveTimers.current[id] = null
    }
    const v = Number(formatDecimal2(rawValue))
    if (!(v > 0)) {
      setPriceErr(p => ({ ...p, [id]: 'Price per bag must be greater than $0.' }))
      return false
    }
    setPriceErr(p => { const n = { ...p }; delete n[id]; return n })
    if (v === Number(currentPrice)) return true
    const ok = await upd(id, { price: v }, `Set price to ${money2(v)}/bag`)
    if (ok) setDv(`price_${id}`, formatDecimal2(v))
    return ok
  }

  const resolvePayPieces = (id, c, payAmt) => {
    const price = Number(c.price)
    if (!(price > 0) || !(Number(payAmt) > 0)) return null
    const calc = paymentPiecesFromCheck(payAmt, price)
    if (!calc) return null
    if (dv(id + '_payPiecesOverride') === '1') {
      const pieces = Number(dv(id + '_payPieces'))
      return pieces > 0 ? { pieces, calc, uneven: !calc.even } : null
    }
    if (calc.even) return { pieces: calc.rounded, calc, uneven: false }
    if (dv(id + '_payUnevenOk') === '1') return { pieces: calc.rounded, calc, uneven: true }
    return { pieces: null, calc, uneven: true, needsConfirm: true }
  }

  // Month a payment covers. Defaults to the month before the payment date
  // (stores pay for last month's sales); '' = not for a specific month.
  const payMonthSel = (id, dateIso) => dv(id + '_payMonth') || defaultPayMonth(dateIso)
  const payMonthVal = (id, dateIso) => { const v = payMonthSel(id, dateIso); return v === 'none' ? null : v }
  const logVisit = async (id) => {
    const c = consign.find(x => x.id === id)
    if (!c || updBusy[id] || partnerWriteLock.current[id]) return
    const visitDate = dateVal(id + '_visitDate')
    const dropPieces = Number(dv(id + '_dropPieces'))
    const payAmt = Number(dv(id + '_payAmt'))
    const pickupPieces = Number(dv(id + '_pickup'))
    const cntRaw = dv(id + '_cnt')
    const soldPieces = Number(dv(id + '_soldPieces'))
    const startCntRaw = dv(id + '_startCnt')
    const showFirstVisit = !hasLoggedConsignmentActivity(c) && !hasDropActivity(c)
    const payResolved = resolvePayPieces(id, c, payAmt)
    if (payResolved?.needsConfirm) return

    const logs = []
    let sent = c.sent
    let paid = c.paid
    let returned = c.returned
    let counted = c.counted
    let countedDate = c.countedDate

    if (showFirstVisit && startCntRaw !== '' && Number(startCntRaw) >= 0) {
      logs.push({ atIso: visitDate, note: formatStartingCountLogNote(Number(startCntRaw), visitDate) })
    }
    if (dropPieces > 0) {
      sent += dropPieces
      logs.push({ atIso: visitDate, note: formatDropLogNote(dropPieces, visitDate, partnerDeliveryMode(c)) })
    }
    if (payResolved?.pieces > 0) {
      paid += payAmt
      logs.push({ atIso: visitDate, note: buildPayLogNote(visitDate, payAmt, c.price, money, payMonthVal(id, visitDate)) })
    }
    if (pickupPieces > 0) {
      returned += pickupPieces
      logs.push({ atIso: visitDate, note: formatPickupLogNote(pickupPieces, visitDate) })
    }
    if (soldPieces > 0) {
      logs.push({ atIso: visitDate, note: formatSoldLogNote(soldPieces, visitDate) })
    }
    if (cntRaw !== '') {
      counted = Number(cntRaw)
      countedDate = visitDate
      logs.push({ atIso: visitDate, note: formatCountLogNote(Number(cntRaw), fmtD(visitDate)) })
    }

    if (!logs.length) return

    const patch = {}
    if (sent !== c.sent) patch.sent = sent
    if (paid !== c.paid) patch.paid = paid
    if (returned !== c.returned) patch.returned = returned
    if (counted !== c.counted || countedDate !== c.countedDate) {
      patch.counted = counted
      patch.countedDate = countedDate
    }

    const ok = await updVisit(id, patch, logs)
    if (!ok) return

    setDv(id + '_dropPieces', '')
    setDv(id + '_payAmt', '')
    setDv(id + '_payPieces', '')
    setDv(id + '_payPiecesOverride', '')
    setDv(id + '_payUnevenOk', '')
    setDv(id + '_payMonth', '')
    setDv(id + '_pickup', '')
    setDv(id + '_soldPieces', '')
    setDv(id + '_cnt', '')
    setDv(id + '_startCnt', '')
    const parts = []
    if (dropPieces > 0) parts.push(`${partnerDeliveryMode(c) === 'ship' ? 'Shipped' : 'Dropped off'} ${dropPieces}`)
    if (payResolved?.pieces > 0) parts.push(`paid ${money(payAmt)}`)
    if (pickupPieces > 0) parts.push(`picked up ${pickupPieces}`)
    if (soldPieces > 0) parts.push(`sold ${soldPieces}`)
    if (cntRaw !== '') parts.push(`counted ${cntRaw} on shelf`)
    if (showFirstVisit && startCntRaw !== '') parts.push(`starting count ${startCntRaw}`)
    const savedPayment = payResolved?.pieces > 0
    const savedVisit =
      dropPieces > 0 ||
      pickupPieces > 0 ||
      soldPieces > 0 ||
      cntRaw !== '' ||
      (showFirstVisit && startCntRaw !== '')
    let savedPrefix = 'Logged visit'
    if (savedPayment && !savedVisit) savedPrefix = 'Logged payment'
    else if (savedPayment && savedVisit) savedPrefix = 'Logged visit & payment'
    flashStep(`${id}_visit`, `${savedPrefix} (${fmtD(visitDate)}): ${parts.join(' · ')}`)
  }

  const logDropoff = async (id) => {
    const pieces = Number(dv(id + '_dropPieces'))
    if (!(pieces > 0)) return
    const c = consign.find(x => x.id === id)
    if (!c || updBusy[id] || partnerWriteLock.current[id]) return
    const date = dateVal(id + '_dropDate')
    const mode = partnerDeliveryMode(c)
    const note = formatDropLogNote(pieces, date, mode)
    const ok = await upd(id, { sent: c.sent + pieces }, note, date)
    if (!ok) return
    setDv(id + '_dropPieces', '')
    flashStep(`${id}_drop`, `${mode === 'ship' ? 'Shipped' : 'Dropped off'} ${pieces} pieces on ${fmtD(date)}`)
  }
  const logPayment = async (id) => {
    const dollars = Number(dv(id + '_payAmt'))
    if (!(dollars > 0)) return
    const c = consign.find(x => x.id === id)
    if (!c || updBusy[id]) return
    const price = Number(c.price)
    if (!(price > 0)) return
    const calc = paymentPiecesFromCheck(dollars, price)
    if (!calc) return
    let pieces
    if (dv(id + '_payPiecesOverride') === '1') {
      pieces = Number(dv(id + '_payPieces'))
      if (!(pieces > 0)) return
    } else if (calc.even) {
      pieces = calc.rounded
    } else if (dv(id + '_payUnevenOk') !== '1') {
      return
    } else {
      pieces = calc.rounded
    }
    const date = dateVal(id + '_payDate')
    const note = formatPayLogNote(date, money(dollars), pieces, payMonthVal(id, date))
    const ok = await upd(id, { paid: c.paid + dollars }, note, date)
    if (!ok) return
    setDv(id + '_payAmt', '')
    setDv(id + '_payPieces', '')
    setDv(id + '_payPiecesOverride', '')
    flashStep(`${id}_pay`, `Paid ${money(dollars)} for ${pieces} pieces on ${fmtD(date)}`)
  }
  const logCount = async (id) => {
    const n = dv(id + '_cnt')
    if (n === '') return
    const c = consign.find(x => x.id === id)
    if (!c || updBusy[id]) return
    const date = dateVal(id + '_cntDate')
    const expectedBefore = Math.max(recon(c).expected, 0)
    const newCount = Number(n)
    const ok = await upd(id, { counted: newCount, countedDate: date }, `Counted ${n} on shelf (${fmtD(date)})`, date)
    if (!ok) return
    setDv(id + '_cnt', '')
    let tail
    if (newCount === expectedBefore) tail = 'matches'
    else if (expectedBefore > newCount) tail = `so ${expectedBefore - newCount} missing`
    else tail = `so ${newCount - expectedBefore} over — recount?`
    flashStep(`${id}_count`, `Saved: ${n} bags on ${fmtD(date)}. Expected ${expectedBefore}, ${tail}`)
  }
  const logPickup = async (id) => {
    const n = Number(dv(id + '_pickup'))
    if (!(n > 0)) return
    const c = consign.find(x => x.id === id)
    if (!c || updBusy[id]) return
    const date = dateVal(id + '_pickupDate')
    const note = `Picked up ${n} bags on ${date}`
    const ok = await upd(id, { returned: c.returned + n }, note, date)
    if (!ok) return
    setDv(id + '_pickup', '')
    flashStep(`${id}_pickup`, `Picked up ${n} bags on ${fmtD(date)}`)
  }
  const logStartingCount = async (id) => {
    const n = Number(dv(id + '_startCnt'))
    if (!(n >= 0) || dv(id + '_startCnt') === '') return
    const c = consign.find(x => x.id === id)
    if (!c || updBusy[id]) return
    const date = dateVal(id + '_startDate')
    const note = `Starting count ${n} on ${date}`
    const ok = await upd(id, {}, note, date)
    if (!ok) return
    setDv(id + '_startCnt', '')
    flashStep(`${id}_start`, `Starting count ${n} on ${fmtD(date)}`)
  }

  const openEditLog = (partnerId, logId, rowType) => {
    const c = consign.find(x => x.id === partnerId)
    const entry = c?.log?.find(e => e.logId === logId)
    if (!entry) return
    const ev = parseLogEvent(entry.t)
    if (!ev) return
    const dateIso = (entry.atIso || ev.dateIso || todayStr).slice(0, 10)
    let value = ''
    if (ev.type === 'pay') value = String(ev.dollars ?? '')
    else value = String(ev.pieces ?? '')
    setEditLog({ partnerId, logId, type: rowType || ev.type, dateIso, value, forMonth: ev.type === 'pay' ? (ev.forMonth || '') : '' })
  }

  const saveEditLog = async () => {
    if (!editLog) return
    const { partnerId, logId, type, dateIso, value, forMonth } = editLog
    const before = consign.find(c => c.id === partnerId)
    if (!before || !acquirePartnerWrite(partnerId)) return
    const oldEntry = (before.log || []).find(e => e.logId === logId)
    if (!oldEntry) { releasePartnerWrite(partnerId); return }
    const date = (dateIso || todayStr).slice(0, 10)
    let note = oldEntry.t
    if (type === 'drop') {
      const pieces = Number(value)
      if (!(pieces > 0)) { releasePartnerWrite(partnerId); return }
      note = formatDropLogNote(pieces, date, partnerDeliveryMode(before))
    } else if (type === 'pay') {
      const dollars = Number(value)
      if (!(dollars > 0) || !(Number(before.price) > 0)) { releasePartnerWrite(partnerId); return }
      note = buildPayLogNote(date, dollars, before.price, money, forMonth && forMonth !== 'none' ? forMonth : null)
    } else if (type === 'pickup') {
      const pieces = Number(value)
      if (!(pieces > 0)) { releasePartnerWrite(partnerId); return }
      note = formatPickupLogNote(pieces, date)
    } else if (type === 'starting') {
      const pieces = Number(value)
      if (!(pieces >= 0) || value === '') { releasePartnerWrite(partnerId); return }
      note = formatStartingCountLogNote(pieces, date)
    } else if (type === 'count') {
      const pieces = Number(value)
      if (value === '' || !Number.isFinite(pieces)) { releasePartnerWrite(partnerId); return }
      note = formatCountLogNote(pieces, fmtD(date))
    } else if (type === 'sold') {
      const pieces = Number(value)
      if (!(pieces > 0)) { releasePartnerWrite(partnerId); return }
      note = formatSoldLogNote(pieces, date)
    } else { releasePartnerWrite(partnerId); return }
    const newEntry = { ...oldEntry, t: note, atIso: date, at: fmtD(date) }
    const updatedLog = (before.log || []).map(e => e.logId === logId ? newEntry : e)
    const patch = partnerStateAfterLogReplace(before, oldEntry, newEntry, updatedLog)
    setUpdErr(e => { const next = { ...e }; delete next[partnerId]; return next })
    setUpdBusy(b => ({ ...b, [partnerId]: true }))
    setConsign(prev => prev.map(c => c.id !== partnerId ? c : { ...c, ...patch, log: updatedLog }))
    try {
      if (!E2E) {
        const { error: logErr } = await jerkySupabase.from('consignment_log').update({ note, at: date }).eq('id', logId)
        if (logErr) throw logErr
        const colMap = { countedDate: 'counted_date', deliveryMode: 'delivery_mode' }
        const dbPatch = {}
        Object.keys(patch).forEach(k => { dbPatch[colMap[k] || k] = patch[k] })
        if (Object.keys(dbPatch).length) {
          const { error } = await jerkySupabase.from('consignment_partners').update(dbPatch).eq('id', partnerId)
          if (error) throw error
        }
      }
      setEditLog(null)
    } catch (e) {
      console.error('saveEditLog failed', e)
      setConsign(prev => prev.map(c => c.id === partnerId ? before : c))
      setUpdErr(e => ({ ...e, [partnerId]: "Couldn't save that edit. Try again." }))
    } finally {
      releasePartnerWrite(partnerId)
      setUpdBusy(b => { const next = { ...b }; delete next[partnerId]; return next })
    }
  }

  const saveStoreRename = async () => {
    if (!renameStore) return
    const { partnerId, name } = renameStore
    const trimmed = String(name || '').trim()
    const err = consignStoreRenameError(trimmed, partnerId, consign)
    if (err) { setRenameErr(err); return }
    const before = consign.find(c => c.id === partnerId)
    if (!before || !acquirePartnerWrite(partnerId)) return
    if (trimmed === String(before.store || '').trim()) {
      releasePartnerWrite(partnerId)
      setRenameStore(null)
      setRenameErr('')
      return
    }
    setRenameErr('')
    setUpdErr(e => { const next = { ...e }; delete next[partnerId]; return next })
    setUpdBusy(b => ({ ...b, [partnerId]: true }))
    setConsign(prev => prev.map(c => c.id === partnerId ? { ...c, store: trimmed } : c))
    try {
      if (E2E) await new Promise(r => setTimeout(r, 300))
      else {
        const { error } = await jerkySupabase.from('consignment_partners').update({ store: trimmed }).eq('id', partnerId)
        if (error) throw error
      }
      setRenameStore(null)
    } catch (e) {
      console.error('saveStoreRename failed', e)
      setConsign(prev => prev.map(c => c.id === partnerId ? before : c))
      setRenameErr("Couldn't save the new name. Try again.")
    } finally {
      releasePartnerWrite(partnerId)
      setUpdBusy(b => { const next = { ...b }; delete next[partnerId]; return next })
    }
  }

  const deleteLogEntry = async (partnerId, logId) => {
    const before = consign.find(c => c.id === partnerId)
    if (!before || updBusy[partnerId] || !acquirePartnerWrite(partnerId)) return
    const entry = (before.log || []).find(e => e.logId === logId)
    if (!entry || !parseLogEvent(entry.t)) {
      releasePartnerWrite(partnerId)
      return
    }
    const remainingLog = (before.log || []).filter(e => e.logId !== logId)
    const patch = partnerStateAfterLogDelete(before, entry, remainingLog)
    setUpdErr(e => { const next = { ...e }; delete next[partnerId]; return next })
    setUpdBusy(b => ({ ...b, [partnerId]: true }))
    setConsign(prev => prev.map(c => c.id !== partnerId
      ? c
      : { ...c, ...patch, log: remainingLog }))
    try {
      if (E2E) await new Promise(r => setTimeout(r, 400))
      if (!E2E) {
        const { error: delErr } = await jerkySupabase.from('consignment_log').delete().eq('id', logId)
        if (delErr) throw delErr
        const colMap = { countedDate: 'counted_date', deliveryMode: 'delivery_mode' }
        const dbPatch = {}
        Object.keys(patch).forEach(k => { dbPatch[colMap[k] || k] = patch[k] })
        if (Object.keys(dbPatch).length) {
          const { error } = await jerkySupabase.from('consignment_partners').update(dbPatch).eq('id', partnerId)
          if (error) throw error
        }
      }
      setDeleteConfirm(null)
      return true
    } catch (e) {
      console.error('deleteLogEntry failed', e)
      setConsign(prev => prev.map(c => c.id === partnerId ? before : c))
      setUpdErr(e => ({ ...e, [partnerId]: "Couldn't delete that entry. Try again." }))
      return false
    } finally {
      releasePartnerWrite(partnerId)
      setUpdBusy(b => { const next = { ...b }; delete next[partnerId]; return next })
    }
  }

  const addPartner = async () => {
    setAddPartnerErr('')
    if (!cf.store.trim()) return
    const price = Number(cf.price)
    if (!(price > 0)) { setAddPartnerErr('Price per bag must be greater than $0.'); return }
    const row = { store: cf.store.trim(), price, sent: Number(cf.sent) || 0, returned: 0, paid: 0, counted: null, cycle: 1, restock: 'good' }
    setCf({ store: '', price: '', sent: '' }); setAdding(false)
    try {
      const { data, error } = await jerkySupabase.from('consignment_partners').insert(row).select().single()
      if (error) throw error
      if (data) await jerkySupabase.from('consignment_log').insert({ partner_id: data.id, note: 'Added consignment partner' })
      await loadConsign()
    } catch (e) { console.error('addPartner failed', e) }
  }
  const closeOut = async (id) => {
    const c = consign.find(x => x.id === id); if (!c) return
    const { variance, varVal, expected } = recon(c)
    if (variance > 0 && !c.diagnosis) return
    const shelf = c.counted != null ? c.counted : Math.max(expected, 0)
    let note
    if (variance > 0) note = c.diagnosis === 'Sold but not reported (store owes me)'
      ? `Closed cycle — marked ${money(varVal)} owed for ${variance} bags the store sold but didn't report (send them an invoice from the Invoices tab). New cycle opens at ${shelf} on the shelf.`
      : `Closed cycle — wrote off ${variance} bags (${money(varVal)})${c.diagnosis ? ` as ${c.diagnosis.toLowerCase()}` : ''}. New cycle opens at ${shelf} on the shelf.`
    else note = `Closed cycle — counts matched. New cycle opens at ${shelf} on the shelf.`
    const ok = await upd(id, { sent: shelf, paid: 0, returned: 0, counted: shelf, diagnosis: '', cycle: (c.cycle || 1) + 1 }, note)
    if (ok) setExpanded(null)
  }
  const addExpense = async () => {
    if (!ef.vendor.trim()) return
    const row = { vendor: ef.vendor.trim(), cat: ef.cat || 'Other', amt: Number(ef.amt) || 0, pay: 'personal' }
    setEf({ vendor: '', amt: '', cat: 'Other', pay: 'personal' }); setAddingE(false)
    try { await jerkySupabase.from('expenses').insert(row); await loadExpenses() } catch (e) { console.error('addExpense failed', e) }
  }
  const removeExpense = async (id) => { try { await jerkySupabase.from('expenses').delete().eq('id', id); await loadExpenses() } catch (e) { console.error('removeExpense failed', e) } }
  const [payBusy, setPayBusy] = useState({})
  const markInvoicePaid = async (id, paid) => {
    setPayBusy(b => ({ ...b, [id]: true }))
    try {
      const res = await jerkyApi('/api/jerky/mark-paid', { method: 'POST', body: { id, paid } })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { alert(j.error || 'Could not update payment.'); return }
      await loadInvoices()
    } catch (e) { alert('Could not update payment: ' + (e.message || e)) }
    finally { setPayBusy(b => ({ ...b, [id]: false })) }
  }
  const exportPersonal = () => {
    const rows = [['Vendor', 'Category', 'Amount', 'Paid with']]
    expenses.filter(e => e.pay === 'personal').forEach(e => rows.push([e.vendor, e.cat, e.amt, 'Personal card']))
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'personal-card-expenses.csv'
    a.click()
  }
  const exportClose = () => {
    const rows = [['Account', 'Amount'],
      ['Consignment income', cashCollected],
      ['Direct income (non-Shopify)', offlineDirectRev],
      ['Cost of goods sold', -closeCogs],
      ['Invoice stores owe you (sold, not reported)', closeAR],
      ['(Shopify online — booked via Shopify, do NOT re-enter)', shopifyRev]]
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'monthly-close-to-quickbooks.csv'
    a.click()
  }
  const importCSV = (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const rows = String(ev.target.result || '').split(/\r?\n/).map(r => r.trim()).filter(Boolean)
      const out = []
      rows.forEach((r, i) => {
        const cols = r.split(',').map(c => c.trim().replace(/^"|"$/g, ''))
        if (i === 0 && /vendor|name|descr|item/i.test(cols[0] || '')) return
        const vendor = cols[0], amt = Number((cols[1] || '').replace(/[$,]/g, ''))
        if (!vendor || !amt) return
        out.push({ vendor, cat: cols[2] || 'Other', amt, pay: 'personal' })
      })
      if (out.length) { try { await jerkySupabase.from('expenses').insert(out); await loadExpenses() } catch (err) { console.error('importCSV failed', err) } }
      e.target.value = ''
    }
    reader.readAsText(file)
  }
  const importBook = (e, setter) => { const file = e.target.files && e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = ev => { const rows = String(ev.target.result || '').split(/\r?\n/).filter(r => r.trim()).length; setter({ name: file.name, rows: Math.max(rows - 1, 0) }) }; reader.readAsText(file); e.target.value = '' }
  const addDirect = async () => {
    if (!df.who.trim()) return
    const row = { who: df.who.trim(), source: df.source, units: Number(df.units) || 0, rev: Number(df.rev) || 0 }
    setDf({ who: '', source: 'Shopify / online', units: '', rev: '' }); setAddingD(false)
    try { await jerkySupabase.from('direct_sales').insert(row); await loadDirect() } catch (e) { console.error('addDirect failed', e) }
  }
  const removeDirect = async (id) => { try { await jerkySupabase.from('direct_sales').delete().eq('id', id); await loadDirect() } catch (e) { console.error('removeDirect failed', e) } }
  const addAd = async () => {
    if (!af.channel.trim()) return
    const tr = af.track.trim()
    const row = { channel: af.channel.trim(), spend: Number(af.spend) || 0, rev: Number(af.rev) || 0, track: tr || 'Estimated — needs a promo code', tracked: !!tr }
    setAf({ channel: '', spend: '', rev: '', track: '' }); setAddingA(false)
    try { await jerkySupabase.from('ad_channels').insert(row); await loadAds() } catch (e) { console.error('addAd failed', e) }
  }
  const removeAd = async (id) => { try { await jerkySupabase.from('ad_channels').delete().eq('id', id); await loadAds() } catch (e) { console.error('removeAd failed', e) } }
  const changeCostPerBag = async (v) => {
    const n = Number(v) || 0
    setCostPerBag(n)
    try { await jerkySupabase.from('settings').upsert({ key: 'cost_per_bag', value: n }, { onConflict: 'key' }) } catch (e) { console.error('changeCostPerBag failed', e) }
  }
  const changeBoardCost = async (v) => {
    const n = Number(v) || 0
    setBoardCost(n)
    try { await jerkySupabase.from('settings').upsert({ key: 'board_cost', value: n }, { onConflict: 'key' }) } catch (e) { console.error('changeBoardCost failed', e) }
  }
  const changeCampCost = async (v) => {
    const n = Number(v) || 0
    setCampCost(n)
    try { await jerkySupabase.from('settings').upsert({ key: 'camp_cost', value: n }, { onConflict: 'key' }) } catch (e) { console.error('changeCampCost failed', e) }
  }
  // optimistic field edit on keystroke — persist without a reload so the input keeps focus/caret
  const setAdField = async (id, f, v) => {
    setAds(prev => prev.map(a => a.id !== id ? a : (f === 'track' ? { ...a, track: v, tracked: v.trim().length > 0 } : { ...a, [f]: Number(v) || 0 })))
    try {
      const patch = f === 'track' ? { track: v, tracked: v.trim().length > 0 } : { [f]: Number(v) || 0 }
      await jerkySupabase.from('ad_channels').update(patch).eq('id', id)
    } catch (e) { console.error('setAdField failed', e) }
  }

  // aggregates
  const R = consign.filter(c => (c.type || 'consignment') === 'consignment').map(c => ({ ...c, ...recon(c) }))
    .sort((a, b) => (a.region || '').localeCompare(b.region || '') || (a.store || '').localeCompare(b.store || ''))
  const consignSearchQ = consignSearch.trim().toLowerCase()
  const consignJumpMatches = consignSearchQ
    ? R.filter(c => (c.store || '').toLowerCase().includes(consignSearchQ) || (c.region || '').toLowerCase().includes(consignSearchQ)).slice(0, 8)
    : []
  const consignVisible = consignSearchQ ? R.filter(c => (c.store || '').toLowerCase().includes(consignSearchQ) || (c.region || '').toLowerCase().includes(consignSearchQ)) : R
  const openConsignStore = (id) => {
    setExpanded(id)
    setConsignSearch('')
    requestAnimationFrame(() => {
      const el = consignCardRefs.current[id]
      if (el?.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  }
  const cashCollected = R.reduce((s, c) => s + (Number(c.paid) || 0), 0)
  const invUnpaid = storeInvoices.filter(i => i.status === 'unpaid')
  const isOverdue = (i) => i.status === 'unpaid' && i.dueDate && i.dueDate < todayStr
  const totalAR = invUnpaid.reduce((s, i) => s + i.amount, 0)
  const overdueAR = storeInvoices.filter(isOverdue).reduce((s, i) => s + i.amount, 0)
  const collectedAR = storeInvoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0)
  const onShelfVal = R.reduce((s, c) => s + safeOnShelf(c.expected) * (Number(c.price) || 0), 0)
  const missing = missingSummary(R)
  const missKpiSub = missing.bags
    ? `${money(missing.unaccountedVal)} unaccounted · ${money(missing.owedVal)} confirmed owed · ${missing.stores} store${missing.stores === 1 ? '' : 's'} short`
    : 'Every counted store matches the shelf'
  const missOverviewSub = missing.bags
    ? `${money(missing.unaccountedVal)} in missing bags · ${missing.stores} store${missing.stores === 1 ? '' : 's'}`
    : 'Nothing missing from shelves'
  const directRev = direct.reduce((s, d) => s + d.rev, 0)
  const directUnits = direct.reduce((s, d) => s + d.units, 0)
  const adSpend = ads.reduce((s, a) => s + a.spend, 0)
  const adRev = ads.reduce((s, a) => s + a.rev, 0)
  const redAds = ads.filter(a => (Number(a.spend) > 0) && (Number(a.rev) / Number(a.spend) < 1))
  const wastedSpend = redAds.reduce((s, a) => s + a.spend, 0)
  const wastedReturn = redAds.reduce((s, a) => s + a.rev, 0)
  const revenue = directRev + cashCollected
  const totalExp = expenses.reduce((s, e) => s + e.amt, 0)
  const personalExp = expenses.filter(e => e.pay === 'personal').reduce((s, e) => s + e.amt, 0)
  const personalItems = expenses.filter(e => e.pay === 'personal').length
  const businessExp = totalExp - personalExp

  // P&L
  const pct = (n) => revenue ? Math.round(n / revenue * 100) : 0
  const soldBags = directUnits + R.reduce((s, c) => s + c.paidUnits, 0)
  const cogs = soldBags * costPerBag
  const directProfit = directRev - directUnits * costPerBag
  const opexNonAd = expenses.filter(e => !COGS_CATS.includes(e.cat)).reduce((s, e) => s + e.amt, 0)
  const grossProfit = revenue - cogs
  const totalOpex = opexNonAd + adSpend
  const netProfit = grossProfit - totalOpex
  const bagsMonth = PRODUCTS.reduce((s, p) => s + (p.month || 0), 0)
  const onShelfPiecesTotal = R.reduce((s, c) => s + safeOnShelf(c.expected), 0)
  const bagsOut = onShelfPiecesTotal

  // ── Boards & Camp product lines (live current-month figures) ──
  // Revenue = Σ(month_units × price); COGS = Σ(month_units × per-unit cost setting)
  const boardsUnitsM = boardsProducts.reduce((s, p) => s + (p.month || 0), 0)
  const campUnitsM = campProducts.reduce((s, p) => s + (p.month || 0), 0)
  const boardsRevM = boardsProducts.reduce((s, p) => s + (p.month || 0) * (p.price || 0), 0)
  const campRevM = campProducts.reduce((s, p) => s + (p.month || 0) * (p.price || 0), 0)
  const boardsCogsM = boardsUnitsM * boardCost
  const campCogsM = campUnitsM * campCost
  const bcRevM = boardsRevM + campRevM
  const bcCogsM = boardsCogsM + campCogsM

  // Revenue by product line: bags (live) + premium boards + camp packages
  const productMix = [
    { line: 'Jerky bags', units: bagsMonth, unit: 'bags', rev: revenue, color: KRAFT, to: 'direct' },
    { line: 'Jerky boards', units: boardsUnitsM, unit: 'boards', rev: boardsRevM, color: SPICE, to: 'direct' },
    { line: 'Camp packages', units: campUnitsM, unit: 'packages', rev: campRevM, color: '#A6B5CA', to: 'direct' },
  ]
  const totalRevenue = productMix.reduce((s, p) => s + p.rev, 0)   // bags + boards + camp
  // P&L totals that include boards + camp (bag vars above stay bag-only for the
  // consignment/close tabs; board & camp per-unit cost are editable settings)
  const pnlCogs = cogs + bcCogsM
  const pnlGross = totalRevenue - pnlCogs
  const pnlNet = pnlGross - totalOpex
  const pnlPct = (n) => totalRevenue ? Math.round(n / totalRevenue * 100) : 0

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
  const thisMonth = new Date().toLocaleString('en-US', { month: 'short' })
  const monthsAll = [...MONTH_SERIES, { m: thisMonth, directRev, consignRev: cashCollected, cogs, adSpend, opexNonAd, boardRev: boardsRevM, campRev: campRevM, boardCogs: boardsCogsM, campCogs: campCogsM }]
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

  // real books, derived from the imported QuickBooks GL + Chart of Accounts
  const glPnl = glTx.length ? buildPnl(glTx, coaTx) : null
  const glBS = glTx.length ? buildBalanceSheet(glTx, coaTx) : null
  const qbBS = qbo ? balanceSheetAsOf(qbo.bs) : null
  const glCF = glTx.length ? buildCashFlow(glTx, coaTx) : null
  const glAds = glTx.length ? buildAdSpend(glTx, coaTx) : null
  const glAsOf = glPnl && glPnl.lastDate ? new Date(glPnl.lastDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''
  // Financials P&L: pick any month range, optionally compare to another range
  const finM = glPnl ? glPnl.months : []
  const finN = finM.length
  const finClamp = (i) => Math.min(Math.max(i, 0), Math.max(finN - 1, 0))
  // Default period for Overview AND Financials: the newest month with booked entries,
  // including the current, still-filling month. They must match: Financials used to open
  // on the last complete month, so clicking through from Overview jumped back a month.
  const nowKeyET = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).slice(0, 7)
  let latestBookedIdx = Math.max(finN - 1, 0)
  for (let i = finN - 1; i >= 0; i--) { if (finM[i].key <= nowKeyET) { latestBookedIdx = i; break } }
  const aFrom = finClamp(finFrom == null ? latestBookedIdx : finFrom), aTo = finClamp(finTo == null ? latestBookedIdx : finTo)
  const bFrom = finClamp(finCmpFrom), bTo = finClamp(finCmpTo)
  const finKeys = (i, j) => { const lo = Math.min(i, j), hi = Math.max(i, j); return [finM[lo] && finM[lo].key, finM[hi] && finM[hi].key] }
  const finRangeLabel = (i, j) => { if (!finN) return ''; const lo = Math.min(i, j), hi = Math.max(i, j); return lo === hi ? finM[lo].label : `${finM[lo].label} – ${finM[hi].label}` }
  const cmpOn = finCmpOn && finN > 0
  const stmtA = glPnl ? periodPnl(glTx, coaTx, ...finKeys(aFrom, aTo)) : null
  const stmtB = (glPnl && cmpOn) ? periodPnl(glTx, coaTx, ...finKeys(bFrom, bTo)) : null
  const ovDefault = latestBookedIdx
  const ovF = finClamp(ovFrom == null ? ovDefault : ovFrom)
  const ovT = finClamp(ovTo == null ? ovDefault : ovTo)
  const ovStmt = glPnl ? periodPnl(glTx, coaTx, ...finKeys(ovF, ovT)) : null
  const rngPct = (n) => rngAgg.rev ? Math.round(n / rngAgg.rev * 100) : 0
  const rngMonthCount = rngB - rngA + 1

  const card = { background: CARDBG, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '20px' }
  const lbl = { fontFamily: "'Inter', sans-serif", fontSize: '13px', fontWeight: 400, color: '#A6B5CA' }
  const hd = { fontFamily: "'Inter', sans-serif", fontSize: '15px', fontWeight: 590, letterSpacing: '-0.01em', color: INK }
  // a section that sits straight on the page under a hairline, the way the site lays them out
  const sec = { borderTop: `1px solid ${BORDER}`, padding: '24px 0 8px' }
  const inp = { padding: '10px 12px', fontSize: '14px', border: `1px solid ${BORDER}`, borderRadius: '4px', background: CREAM, color: INK, outline: 'none', fontFamily: 'inherit', fontVariantNumeric: 'tabular-nums' }
  const consignInp = { ...inp, fontFamily: SANS, fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum","cv01","ss03","cv11"' }
  const big = { fontFamily: SANS, fontWeight: 590, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }
  const btn = { fontFamily: "'Inter', sans-serif", fontWeight: 590, fontSize: '13px', cursor: 'pointer' }

  // ── auth gate render paths ─────────────────────────────────────────
  const centered = { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif" }
  const FontHead = (
    <Head>
      <title>{`${BIZ} — Dashboard`}</title>
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet" />
      <link rel="manifest" href="/jerky-munch.webmanifest" />
      {/* `html body`, not `body`: styles/globals.css also paints body (cream paper, black ink) and is
          loaded after this tag in production, so an equal-strength rule here loses to it. */}
      <style>{`html,html body{background:${CREAM}}html body{color:${INK};font-feature-settings:"cv01","ss03","cv11"}html{color-scheme:dark}`}</style>
      <meta name="theme-color" content="#050F1C" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="Jerky Munch" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      <link rel="icon" type="image/png" sizes="192x192" href="/jerky-icon-192.png" />
      <link rel="icon" href="/jerky-icon.svg" />
    </Head>
  )
  if (!authChecked) return (<>{FontHead}<div style={{ ...centered, background: CREAM, color: MUTED }}>Loading…</div></>)
  if (!session) return (
    <>
      {FontHead}
      <div style={{ ...centered, background: CHAR, padding: '20px' }}>
        <div style={{ width: '100%', maxWidth: '360px', background: CARDBG, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '32px 28px' }}>
          <div style={{ ...big, fontSize: '28px', letterSpacing: '-0.5px', lineHeight: 1 }}>
            <span style={{ color: INK }}>Jerky</span> <span style={{ color: '#FFFFFF' }}>Munch</span>
          </div>
          <div style={{ ...lbl, color: '#A6B5CA', marginTop: '9px' }}>Sign in to your dashboard</div>
          <div style={{ marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input value={loginEmail} onChange={e => setLoginEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') doLogin() }} type="email" placeholder="Email" autoComplete="email" style={{ ...inp, width: '100%' }} />
            <input value={loginPassword} onChange={e => setLoginPassword(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') doLogin() }} type="password" placeholder="Password" autoComplete="current-password" style={{ ...inp, width: '100%' }} />
            {loginError && <div style={{ color: RED, fontSize: '13px' }}>{loginError}</div>}
            <button onClick={doLogin} style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '12px', ...btn, marginTop: '4px' }}>Sign in</button>
          </div>
          <div style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '12px', color: '#94A2B8', marginTop: '22px', lineHeight: 1.6 }}>Built &amp; maintained by <span style={{ color: SPICE, fontWeight: 590 }}>JK No Jokes Financials</span></div>
        </div>
      </div>
    </>
  )
  if (!dataLoaded) return (<>{FontHead}<div style={{ ...centered, background: CREAM, color: MUTED }}>Loading your data…</div></>)

  // ── count-only staff view: shelf counts, nothing else ──
  if (role === 'counter') {
    const stores = consign.filter(c => (c.type || 'consignment') === 'consignment')
      .sort((a, b) => (a.region || 'zz').localeCompare(b.region || 'zz') || a.store.localeCompare(b.store))
    return (
      <>
        {FontHead}
        <div style={{ minHeight: '100vh', background: CREAM, padding: '20px 16px 60px', maxWidth: '620px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <div style={{ ...big, fontSize: '22px' }}><span style={{ color: INK }}>Jerky</span> <span style={{ color: '#FFFFFF' }}>Munch</span></div>
            <button onClick={doSignOut} style={{ background: 'none', border: 'none', color: MUTED, fontSize: '12px', fontWeight: 590, cursor: 'pointer' }}>Sign out</button>
          </div>
          <div style={{ ...big, fontSize: '18px', color: INK }}>Shelf counts</div>
          <p style={{ fontSize: '13px', color: MUTED, lineHeight: 1.5, margin: '4px 0 18px' }}>For each store, type how many bags are on the shelf right now and tap Save.</p>
          {stores.length === 0 && <div style={{ ...card, color: MUTED, fontSize: '13px' }}>No consignment stores yet.</div>}
          {stores.map((c, i) => {
            const showHeader = i === 0 || stores[i - 1].region !== c.region
            const key = 'ct_' + c.id
            const val = draft[key] !== undefined ? draft[key] : (c.counted == null ? '' : String(c.counted))
            const saved = draft[key + '_ok']
            return (
              <Fragment key={c.id}>
                {showHeader && <div style={{ ...lbl, color: SPICE, fontSize: '12px', margin: i === 0 ? '2px 0 8px' : '20px 0 8px' }}>{c.region || 'Other'}</div>}
                <div style={{ ...card, padding: '14px 16px', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 590, color: INK, fontSize: '16px' }}>{storeDisplayName(c.store)}</div>
                    <div style={{ fontSize: '11.5px', color: MUTED, marginTop: '2px' }}>{c.countedDate ? `last counted ${fmtD(c.countedDate)}` : 'never counted'}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input value={val} onChange={e => setDraft(d => ({ ...d, [key]: e.target.value, [key + '_ok']: false }))} type="number" inputMode="numeric" placeholder="on shelf" style={{ ...inp, width: '92px', textAlign: 'center', fontSize: '16px' }} />
                    <button onClick={async () => { await saveShelfCount(c.id, val); setDraft(d => ({ ...d, [key + '_ok']: true })) }} style={{ background: saved ? GREEN : BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px 16px', ...btn }}>{saved ? 'Saved ✓' : 'Save'}</button>
                  </div>
                </div>
              </Fragment>
            )
          })}
        </div>
      </>
    )
  }

  // headline numbers sit in a row between two hairlines; white unless something is wrong
  const KPI = ({ k, v, sub, accent, onClick }) => (
    <div onClick={onClick} className={onClick ? 'jm-stat jm-click' : 'jm-stat'} style={onClick ? { cursor: 'pointer' } : undefined}>
      <div style={lbl}>{k}</div>
      <div style={{ ...big, fontSize: '26px', color: accent === RED ? RED : INK, lineHeight: 1.2, marginTop: '4px' }}>{v}</div>
      <div style={{ fontFamily: "'Inter', sans-serif", fontSize: '12.5px', color: '#94A2B8', marginTop: '3px', lineHeight: 1.45 }}>{sub}</div>
    </div>
  )
  const StatRow = ({ k, v, sub, accent, onClick }) => (
    <div onClick={onClick} className="jm-statrow jm-click" style={{ cursor: 'pointer' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '14px', color: '#D3DCE9' }}><span>{k}</span> <span style={{ color: '#94A2B8' }}>›</span></div>
        <div style={{ fontSize: '12.5px', color: '#94A2B8', marginTop: '3px', lineHeight: 1.45 }}>{sub}</div>
      </div>
      <div style={{ ...big, fontSize: '17px', color: accent === RED ? RED : INK, whiteSpace: 'nowrap' }}>{v}</div>
    </div>
  )
  const MiniToggle = ({ value, onChange }) => (
    <div style={{ display: 'inline-flex', border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden', flexShrink: 0 }}>
      {[['week', 'Week'], ['month', 'Month']].map(([p, l]) => (
        <button key={p} onClick={() => onChange(p)} style={{ padding: '4px 11px', border: 'none', background: value === p ? BTN : 'transparent', color: value === p ? BTNT : MUTED, fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, cursor: 'pointer' }}>{l}</button>
      ))}
    </div>
  )
  const Row = ({ l, v, neg, bold, top }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: top ? `1px solid ${BORDER}` : 'none' }}>
      <span style={{ fontSize: '13px', color: bold ? INK : MUTED, fontWeight: bold ? 600 : 400 }}>{l}</span>
      <span style={{ ...NUM, fontSize: '13px', color: neg ? RED : (bold ? INK : MUTED), fontWeight: bold ? 600 : 400 }}>{v}</span>
    </div>
  )
  const Pill = ({ value, opts, map, onChange }) => (
    <select value={value} onClick={(e) => e.stopPropagation()} onChange={(e) => { e.stopPropagation(); onChange(e.target.value) }}
      style={{ appearance: 'none', WebkitAppearance: 'none', cursor: 'pointer', padding: '6px 26px 6px 12px', borderRadius: '4px', border: 'none',
        fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, color: BTNT,
        background: `${map[value].color} url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'><path d='M2 3.5L5 6.5L8 3.5' stroke='%2307142A' stroke-width='1.4' fill='none'/></svg>") no-repeat right 9px center` }}>
      {opts.map(o => <option key={o.id} value={o.id} style={{ color: INK, background: CREAM }}>{o.label}</option>)}
    </select>
  )

  const TABS = [['overview', 'Overview'], ['consign', 'Consignment'], ['invoices', 'Invoice Stores'], ['ads', 'Advertising'], ['financials', 'Financials']]
  const EXTRA = [['expenses', 'Import expenses'], ['quickbooks', 'QuickBooks sync']]
  const currentLabel = ([...TABS, ...EXTRA].find(t => t[0] === tab) || ['', ''])[1]
  const booksLoaded = glTx.length > 0 && coaTx.length > 0

  return (
    <>
      <Head>
        <title>{`${BIZ} — Dashboard`}</title>
        <meta name="description" content="Every consignment store, every sale, your real profit — one screen." />
        <meta property="og:title" content="Jerky Munch — Dashboard" />
        <meta property="og:description" content="Every consignment store, every sale, your real profit — one screen." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://www.jknojokes.com/jerky-munch" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Jerky Munch — Dashboard" />
        <meta name="twitter:description" content="Every consignment store, every sale, your real profit — one screen." />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="manifest" href="/jerky-munch.webmanifest" />
        <meta name="theme-color" content="#050F1C" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Jerky Munch" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap" rel="stylesheet" />
        <style>{`*{box-sizing:border-box;margin:0;padding:0}html{background:${CREAM};color-scheme:dark;scrollbar-color:#2B4567 ${CREAM};-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}html body{background:${CREAM};font-family:'Inter',sans-serif;color:${INK};font-feature-settings:"cv01","ss03","cv11"}::placeholder{color:#94A2B8}
.jm-shell{display:flex;min-height:100vh;align-items:stretch}
.jm-side{width:214px;flex-shrink:0;background:#050F1C;border-right:1px solid ${BORDER};color:#fff;display:flex;flex-direction:column;padding:20px 12px;position:sticky;top:0;height:100vh}
.jm-nav{display:flex;flex-direction:column;gap:2px;flex:1}
.jm-navbtn{display:block;width:100%;text-align:left;padding:9px 10px;border-radius:4px;border:none;background:transparent;color:#C6D1E2;font-family:'Inter',sans-serif;font-size:14.5px;line-height:1.3;font-weight:450;cursor:pointer;white-space:nowrap;transition:background .15s}
.jm-navbtn:hover{background:rgba(190,215,255,.06);color:#fff}
.jm-main{flex:1;min-width:0;max-width:1140px;padding:28px 30px 60px}
.jm-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:18px 28px;border-top:1px solid ${BORDER};border-bottom:1px solid ${BORDER};padding:18px 0;margin-bottom:24px}
.jm-stat{min-width:0}
.jm-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px 56px;align-items:end;margin:20px 0 34px}
.jm-statrow{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:11px 0;border-top:1px solid ${HAIR}}
.jm-statrow:first-child{border-top:none}
.jm-addbtn{display:block;background:transparent;color:${INK};border:1px solid ${BORDER};border-radius:4px;padding:10px 16px;margin-bottom:20px}.jm-addbtn:hover{border-color:#4F6C93}
@media(max-width:760px){.jm-hero{grid-template-columns:minmax(0,1fr);margin-top:10px}.jm-consign .jm-consign-chip{font-size:12px;min-width:0;padding:9px 2px}.jm-addbtn{width:100%;padding:13px 16px}}
.jm-click{transition:background .12s}.jm-click:hover{background:rgba(190,215,255,.06)}
@media(max-width:860px){.jm-shell{flex-direction:column}.jm-side{width:auto;height:auto;position:static;border-right:none;border-bottom:1px solid ${BORDER};flex-direction:column;padding:14px 12px}.jm-nav{flex-direction:row;overflow-x:auto;gap:6px;padding-bottom:4px}.jm-navbtn{width:auto;padding:8px 15px;border-radius:4px;background:rgba(255,255,255,.07)}.jm-main{padding:18px 16px 52px;max-width:100%}}
@media(max-width:600px){input,select,textarea{font-size:16px!important}button{min-height:40px}}
.jm-consign input,.jm-consign select,.jm-consign textarea{font-family:'Inter',sans-serif!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum","cv01","ss03","cv11"!important}
.jm-consign input[type=date],.jm-consign input[type=date]::-webkit-datetime-edit,.jm-consign input[type=date]::-webkit-datetime-edit-fields-wrapper,.jm-consign input[type=date]::-webkit-datetime-edit-text,.jm-consign input[type=date]::-webkit-datetime-edit-month-field,.jm-consign input[type=date]::-webkit-datetime-edit-day-field,.jm-consign input[type=date]::-webkit-datetime-edit-year-field{font-family:'Inter',sans-serif!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum","cv01","ss03","cv11"!important}
.jm-consign input[type=number],.jm-consign input[type=text],.jm-consign input[inputmode=decimal],.jm-consign input[inputmode=numeric]{font-family:'Inter',sans-serif!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum","cv01","ss03","cv11"!important}
.jm-consign-sticky{position:sticky;top:0;z-index:6;background:${CREAM};padding:8px 0 14px;margin-bottom:4px;border-bottom:1px solid ${BORDER}}
.jm-consign-jump{margin-top:8px;display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto}
.jm-consign-jump button{text-align:left;padding:10px 12px;border:1px solid ${BORDER};border-radius:4px;background:${CREAM};font-family:'Inter',sans-serif;font-size:14px;font-weight:590;color:${INK};cursor:pointer}
.jm-consign-chips{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 12px}
.jm-consign-chip{flex:1 1 calc(20% - 7px);min-width:58px;min-height:44px;border-radius:4px;border:1px solid ${BORDER};background:${CREAM};font-family:'Inter',sans-serif;font-size:13px;font-weight:590;cursor:pointer;padding:9px 4px;color:${INK}}
.jm-consign-chip[data-active="1"]{border-color:${BTN};background:${BTN};color:${BTNT}}
.jm-consign-card-head{display:flex;flex-direction:column;align-items:stretch;gap:10px}
.jm-consign-card-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.jm-consign-card-aside{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:0 0 auto;align-self:flex-start}
.jm-consign-store-metrics{display:flex;flex-direction:column;align-items:stretch;gap:6px;width:100%;flex:0 0 auto;align-self:stretch}
.jm-consign-metric-footer{font-size:12.5px;font-weight:400;color:${MUTED};text-align:center;line-height:1.35}
.jm-consign-metric-label{font-size:12.5px;font-weight:400;color:${MUTED};line-height:1.2;text-align:center;white-space:nowrap;max-width:100%}
.jm-consign-metrics-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;align-items:end}
.jm-consign-metric-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;min-width:0;text-align:center}
.jm-consign-metric-val-wrap{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;width:100%}
.jm-consign-metric-val-wrap--solo{padding-bottom:14px}
.jm-consign-metric-val{font-size:20px;font-weight:590;line-height:1.1}
.jm-consign-metric-sub{font-size:12px;font-weight:400;line-height:1.15;white-space:nowrap}
.jm-consign-ledger{border:1px solid ${BORDER};border-radius:4px;overflow:hidden;margin-bottom:16px}
.jm-consign-ledger-row{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-top:1px solid ${HAIR};font-size:13px}
.jm-consign-ledger-mainline{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;line-height:1.35}
.jm-consign-ledger-date{font-family:'Inter',sans-serif;font-variant-numeric:tabular-nums;font-weight:590;color:${INK};font-size:13px;flex-shrink:0}
.jm-consign-ledger-event{color:${INK};font-weight:500;font-size:13px}
.jm-consign-ledger-running{font-size:11px;font-weight:500;color:${MUTED};line-height:1.4}
.jm-consign-ledger-actions{display:flex;gap:6px;margin-top:2px}
.jm-consign-ledger-actions button{min-height:30px;padding:5px 10px!important;font-size:11px!important;font-weight:590!important;border-radius:4px;cursor:pointer;line-height:1.2}
.jm-consign-visit-field,.jm-consign-visit-field label{width:100%;max-width:100%;min-width:0;overflow:hidden;display:block}
.jm-consign input[type=date]{width:100%!important;max-width:100%!important;min-width:0!important;display:block;-webkit-min-logical-width:0;min-height:44px}
.jm-consign input[type=date]::-webkit-date-and-time-value{text-align:left;min-width:0}
.jm-consign-quick-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.jm-consign-quick-actions button{flex:1 1 calc(33.33% - 6px);min-width:96px;min-height:44px;padding:10px 10px;border-radius:4px;border:1px solid ${BORDER};background:${CREAM};color:${INK};font-family:'Inter',sans-serif;font-size:13px;font-weight:590;line-height:1.25;cursor:pointer}
.jm-consign-quick-actions button[data-variant="primary"]{background:${BTN};color:${BTNT};border-color:${BTN}}
.jm-consign-quick-actions button:disabled{opacity:.45;cursor:not-allowed}
.jm-consign-quick-note{width:100%;font-size:11.5px;line-height:1.4;margin-top:2px}
.jm-change textarea{font-family:'Inter',sans-serif;font-size:15px;line-height:1.45;resize:vertical;min-height:140px;width:100%;padding:12px 14px;border:1px solid ${BORDER};border-radius:4px;background:${CREAM};color:${INK};outline:none}
.jm-change-list{border:1px solid ${BORDER};border-radius:4px;overflow:hidden}
.jm-change-row{padding:14px 16px;border-top:1px solid ${HAIR};display:flex;flex-direction:column;gap:8px}
.jm-change-row:first-child{border-top:none}
.jm-change-row-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px}
.jm-change-row-page{font-size:12px;font-weight:590;color:${MUTED}}
.jm-change-row-when{font-size:12px;color:${MUTED};font-variant-numeric:tabular-nums}
.jm-change-row-text{font-size:14px;line-height:1.45;color:${INK}}
.jm-change-reply{font-size:13px;line-height:1.45;color:${INK};background:#0B1B2F;border:1px solid ${BORDER};border-radius:4px;padding:10px 12px}
.jm-change-reply-lbl{font-size:12.5px;font-weight:590;color:${MUTED};margin-bottom:4px}`}</style>
      </Head>

      <div className="jm-shell">
        {/* Sidebar */}
        <aside className="jm-side">
          <div style={{ padding: '2px 10px 18px', marginBottom: '12px', borderBottom: `1px solid ${HAIR}` }}>
            <div style={{ ...big, fontSize: '17px', letterSpacing: '-0.015em', lineHeight: 1.25 }}>
              <span style={{ color: INK }}>Jerky</span> <span style={{ color: '#FFFFFF' }}>Munch</span>
            </div>
            <div style={{ ...lbl, marginTop: '4px' }}>Dashboard</div>
          </div>
          <nav className="jm-nav">
            {TABS.map(([id, label]) => {
              const active = tab === id
              return (
                <button key={id} className="jm-navbtn" onClick={() => { setTab(id); setExpanded(null) }}
                  style={active ? { background: 'rgba(190,215,255,.11)', color: '#FFFFFF', fontWeight: 590 } : undefined}>
                  {label}
                </button>
              )
            })}
            <div style={{ ...lbl, color: '#94A2B8', fontSize: '12.5px', margin: '18px 10px 6px' }}>Tools</div>
            {EXTRA.map(([id, label]) => {
              const active = tab === id
              return (
                <button key={id} className="jm-navbtn" onClick={() => { setTab(id); setExpanded(null) }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', ...(active ? { background: 'rgba(190,215,255,.11)', color: '#FFFFFF', fontWeight: 590 } : {}) }}>
                  <span>{label}</span>
                  {id === 'quickbooks'
                    ? <span title={booksLoaded ? 'Books loaded' : 'Import books to sync'} style={{ width: '7px', height: '7px', borderRadius: '50%', background: booksLoaded ? '#5FD39A' : '#94A2B8', flexShrink: 0 }} />
                    : id === 'askai'
                      ? <span style={{ fontSize: '9px', fontWeight: 590, color: BTNT, background: SPICE, padding: '2px 6px', borderRadius: '4px', flexShrink: 0 }}>NEW</span>
                      : null}
                </button>
              )
            })}
          </nav>
          <div style={{ padding: '12px 10px 0', borderTop: `1px solid ${HAIR}`, marginTop: '8px' }}>
            <div style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '12px', color: '#94A2B8', lineHeight: 1.6 }}>Built &amp; maintained by<br /><span style={{ color: SPICE, fontWeight: 590 }}>JK No Jokes Financials</span></div>
            <div style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '12px', color: '#94A2B8', lineHeight: 1.5, marginTop: '10px' }}>
              <span style={{ wordBreak: 'break-all' }}>{session?.user?.email}</span>
              <button onClick={doSignOut} style={{ display: 'block', marginTop: '4px', background: 'none', border: 'none', color: SPICE, fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, cursor: 'pointer', padding: 0 }}>Sign out</button>
              <button onClick={() => { setShowChangePw(v => !v); setChangePwMsg(''); setNewPw(''); setNewPw2('') }} style={{ display: 'block', marginTop: '8px', background: 'none', border: 'none', color: '#94A2B8', fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, cursor: 'pointer', padding: 0 }}>{showChangePw ? 'Cancel' : 'Change password'}</button>
              {showChangePw && (
                <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="New password" style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.15)', borderRadius: '4px', color: INK, padding: '6px 8px', fontSize: '12px', outline: 'none', fontFamily: 'inherit' }} />
                  <input type="password" value={newPw2} onChange={e => setNewPw2(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') doChangePw() }} placeholder="Confirm new password" style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.15)', borderRadius: '4px', color: INK, padding: '6px 8px', fontSize: '12px', outline: 'none', fontFamily: 'inherit' }} />
                  <button onClick={doChangePw} style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '7px', fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, cursor: 'pointer' }}>Save new password</button>
                  {changePwMsg && <div style={{ fontSize: '12px', color: changePwMsg.includes('✓') ? '#5FD39A' : '#F0A08C', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', lineHeight: 1.4 }}>{changePwMsg}</div>}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="jm-main">
          {/* Top bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
            <div>
              <div style={{ ...lbl, marginBottom: '4px' }}>Jerky Munch</div>
              <h1 style={{ ...big, fontSize: '28px', color: INK, letterSpacing: '-0.025em', lineHeight: 1.15 }}>
                {changeScreen === 'form' ? 'Request a change' : changeScreen === 'mine' ? 'My requests' : currentLabel}
              </h1>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              {!changeScreen ? (
                <>
                  <button
                    type="button"
                    data-testid="jerky-change-request-btn"
                    onClick={() => { setChangeScreen('form'); setChangeMsg('') }}
                    style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '10px 14px', ...btn }}
                  >
                    Request a change
                  </button>
                  <button
                    type="button"
                    data-testid="jerky-my-change-requests-btn"
                    onClick={() => setChangeScreen('mine')}
                    style={{ background: CARDBG, color: INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '10px 14px', ...btn }}
                  >
                    My requests
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  data-testid="jerky-change-back-btn"
                  onClick={() => { setChangeScreen(null); setChangeMsg('') }}
                  style={{ background: 'transparent', color: KRAFT, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '10px 14px', ...btn }}
                >
                  Back to dashboard
                </button>
              )}
            </div>
          </div>

          {changeScreen === 'form' && (
            <div className="jm-change" data-testid="jerky-change-form" style={{ ...card, maxWidth: '640px', padding: '20px 18px' }}>
              <p style={{ fontSize: '14px', color: MUTED, lineHeight: 1.5, marginBottom: '14px' }}>
                Tell us what to tweak on this portal. We’ll track it here and reply when it’s done.
              </p>
              <div style={{ fontSize: '12px', fontWeight: 590, color: MUTED, marginBottom: '6px' }}>From tab</div>
              <div style={{ ...NUM, fontSize: '14px', fontWeight: 590, color: INK, marginBottom: '14px' }} data-testid="jerky-change-from-page">{changePageLabel(tab)}</div>
              <div style={{ fontSize: '12px', fontWeight: 590, color: MUTED, marginBottom: '6px' }}>What should change?</div>
              <textarea
                value={changeText}
                onChange={(e) => setChangeText(e.target.value)}
                placeholder="Be specific — which screen, what you want different, and why it helps."
                maxLength={4000}
                data-testid="jerky-change-text"
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginTop: '14px' }}>
                <button
                  type="button"
                  disabled={changeBusy}
                  onClick={() => submitChangeRequest(changePageLabel(tab))}
                  data-testid="jerky-change-submit"
                  style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '12px 18px', ...btn, opacity: changeBusy ? 0.65 : 1 }}
                >
                  {changeBusy ? 'Sending…' : 'Send request'}
                </button>
                <button
                  type="button"
                  onClick={() => setChangeScreen('mine')}
                  style={{ background: 'transparent', color: KRAFT, border: 'none', padding: '12px 10px', ...btn, textDecoration: 'underline' }}
                >
                  View my requests
                </button>
              </div>
              {changeMsg ? (
                <div style={{ marginTop: '12px', fontSize: '13px', color: changeMsg.includes('Sent') || changeMsg.includes('Saved') ? GREEN : RED, lineHeight: 1.45 }} data-testid="jerky-change-form-msg">
                  {changeMsg}
                </div>
              ) : null}
            </div>
          )}

          {changeScreen === 'mine' && (
            <div className="jm-change" data-testid="jerky-change-list-wrap" style={{ maxWidth: '720px' }}>
              {jerkyChangeRequestPreviewMockEnabled() ? (
                <div style={{ ...card, marginBottom: '12px', padding: '12px 14px', background: '#0B1B2F', borderColor: AMBER + '66', fontSize: '13px', color: INK, lineHeight: 1.45 }} data-testid="jerky-change-sample-banner">
                  Preview sample rows — not stored in the database.
                </div>
              ) : null}
              {changeLoadErr ? (
                <div style={{ ...card, color: RED, fontSize: '13px', marginBottom: '12px' }}>{changeLoadErr}</div>
              ) : null}
              {!changeLoadErr && changeRequests.length === 0 ? (
                <div style={{ ...card, color: MUTED, fontSize: '14px', lineHeight: 1.5 }}>No requests yet. Use Request a change when something needs a fix.</div>
              ) : (
                <div className="jm-change-list" data-testid="jerky-change-list">
                  {changeRequests.map((r) => (
                    <div key={r.id} className="jm-change-row" data-testid={`jerky-change-row-${r.id}`}>
                      <div className="jm-change-row-meta">
                        <ChangeRequestStatusPill status={r.status} />
                        <span className="jm-change-row-page">{r.page_label}</span>
                        <span className="jm-change-row-when" style={NUM}>{fmtChangeWhen(r.created_at)}</span>
                        {r.isSample ? (
                          <span style={consignCompactPillStyle(INK, BORDER)} data-testid="jerky-change-sample-pill">Sample</span>
                        ) : null}
                      </div>
                      <div className="jm-change-row-text">{r.request_text}</div>
                      {r.reply_note ? (
                        <div className="jm-change-reply" data-testid="jerky-change-reply">
                          <div className="jm-change-reply-lbl">Reply</div>
                          {r.reply_note}
                        </div>
                      ) : (
                        <div style={{ fontSize: '12px', color: MUTED }}>No reply yet.</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => { setChangeScreen('form'); setChangeMsg('') }}
                style={{ marginTop: '16px', background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px 16px', ...btn }}
              >
                Request a change
              </button>
            </div>
          )}

          {/* ===== OVERVIEW ===== */}
          {!changeScreen && tab === 'overview' && (
            <>
              {glPnl ? (
                <>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '14px' }}>
                    <span style={{ ...lbl }}>Showing</span>
                    <select value={ovF} onChange={e => setOvFrom(+e.target.value)} style={{ ...inp }}>{finM.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
                    <span style={{ color: MUTED, fontSize: '13px' }}>to</span>
                    <select value={ovT} onChange={e => setOvTo(+e.target.value)} style={{ ...inp }}>{finM.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
                    <span style={{ fontSize: '12px', color: MUTED }}>· from your books</span>
                  </div>

                  <div className="jm-hero">
                  <div>
                    <div style={{ ...lbl }}>Net profit · {finRangeLabel(ovF, ovT)}</div>
                    <div style={{ ...big, fontSize: 'clamp(44px,5.5vw,60px)', letterSpacing: '-0.03em', color: ovStmt.net >= 0 ? INK : RED, lineHeight: 1.05, margin: '6px 0 12px' }}>{ovStmt.net < 0 ? `(${m0(Math.abs(ovStmt.net))})` : m0(ovStmt.net)}</div>
                    <div style={{ fontSize: '15px', color: MUTED, maxWidth: '640px', lineHeight: 1.5 }}>
                      On <b style={{ color: INK }}>{m0(ovStmt.income.total)}</b> of revenue you kept <b style={{ color: ovStmt.net >= 0 ? GREEN : RED }}>{ovStmt.net < 0 ? `(${m0(Math.abs(ovStmt.net))})` : m0(ovStmt.net)}</b>, at a <b style={{ color: INK }}>{ovStmt.income.total ? Math.round(ovStmt.gross / ovStmt.income.total * 100) : 0}%</b> gross margin.
                    </div>
                  </div>

                  <div>
                    <StatRow k="Revenue" v={m0(ovStmt.income.total)} sub={finRangeLabel(ovF, ovT)} accent={GREEN} onClick={() => setTab('financials')} />
                    <StatRow k="Gross profit" v={m0(ovStmt.gross)} sub={`${ovStmt.income.total ? Math.round(ovStmt.gross / ovStmt.income.total * 100) : 0}% margin`} accent={KRAFT} onClick={() => setTab('financials')} />
                    <StatRow k="Net profit" v={m0(ovStmt.net)} sub="after all costs" accent={ovStmt.net >= 0 ? GREEN : RED} onClick={() => setTab('financials')} />
                    <StatRow k="Out on consignment" v={m0(onShelfVal)} sub={`${bagsOut} bags in stores`} accent={KRAFT} onClick={() => setTab('consign')} />
                    <StatRow k="Bags missing" v={missing.bags} sub={missOverviewSub} accent={missing.bags ? RED : GREEN} onClick={() => setTab('consign')} />
                  </div>
                  </div>

                  <div style={{ ...sec, marginBottom: '16px' }}>
                    <div style={{ ...hd, marginBottom: '12px' }}>Revenue &amp; net profit by month</div>
                    <div style={{ width: '100%', height: '260px' }}>
                      <ResponsiveContainer>
                        <ComposedChart data={glPnl.months.map(mm => ({ name: mm.label.replace(/ \d{4}$/, ''), Revenue: mm.income, Net: mm.net }))} margin={{ top: 6, right: 8, left: 4, bottom: 0 }}>
                          <CartesianGrid stroke={BORDER} vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 12, fill: MUTED }} axisLine={{ stroke: BORDER }} tickLine={false} />
                          <YAxis tickFormatter={(v) => '$' + Math.round(v / 1000) + 'k'} tick={{ fontSize: 11, fill: MUTED }} axisLine={false} tickLine={false} width={44} />
                          <Tooltip formatter={(v) => m0(v)} itemStyle={{ color: INK }} labelStyle={{ color: MUTED }} cursor={{ fill: 'rgba(190,215,255,.06)' }} contentStyle={{ background: '#0B1B2F', fontSize: '12px', borderRadius: '4px', border: `1px solid ${BORDER}` }} />
                          <Bar dataKey="Revenue" fill="#4F6C93" radius={[2, 2, 0, 0]} maxBarSize={40} />
                          <Line dataKey="Net" stroke={GREEN} strokeWidth={2.5} dot={{ r: 3, fill: GREEN }} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div style={{ ...sec, marginBottom: '16px' }}>
                    <div style={{ ...hd, marginBottom: '10px' }}>Revenue by channel · {finRangeLabel(ovF, ovT)}</div>
                    <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <div style={{ width: '180px', height: '180px', flexShrink: 0 }}>
                        <ResponsiveContainer>
                          <PieChart>
                            <Pie data={[['Invoiced wholesale', ovStmt.income.channels.invoiced], ['Private / Zelle', ovStmt.income.channels.private], ['Shopify (online)', ovStmt.income.channels.shopify], ['Consignment stores', ovStmt.income.channels.consignment], ['Store deposits', ovStmt.income.channels.deposits]].filter(d => d[1] > 0).map(d => ({ name: d[0], value: d[1] }))} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2} stroke="none">
                              {PIE.map((c, i) => <Cell key={i} fill={c} />)}
                            </Pie>
                            <Tooltip formatter={(v) => m0(v)} itemStyle={{ color: INK }} labelStyle={{ color: MUTED }} cursor={{ fill: 'rgba(190,215,255,.06)' }} contentStyle={{ background: '#0B1B2F', fontSize: '12px', borderRadius: '4px', border: `1px solid ${BORDER}` }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div style={{ flex: 1, minWidth: '220px' }}>
                        {[['Invoiced wholesale', ovStmt.income.channels.invoiced, PIE[0]], ['Private / Zelle', ovStmt.income.channels.private, PIE[1]], ['Shopify (online)', ovStmt.income.channels.shopify, PIE[2]], ['Consignment stores', ovStmt.income.channels.consignment, PIE[3]], ['Store deposits', ovStmt.income.channels.deposits, PIE[4]]].map(([label, val, col]) => (
                          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', fontSize: '13px' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: INK }}><span style={{ width: '10px', height: '10px', borderRadius: '2px', background: col, flexShrink: 0 }} />{label}</span>
                            <span style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{m0(val)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontSize: '11.5px', color: MUTED, marginTop: '8px' }}>Figures from your QuickBooks books · synced nightly, current through {glAsOf} (the current month is still filling in).</div>
                  </div>
                </>
              ) : booksLoadError ? (
                <div style={{ ...card, marginBottom: '16px', background: 'rgba(240,160,140,.08)', borderColor: 'rgba(240,160,140,.35)', fontSize: '13.5px', color: INK, lineHeight: 1.55 }}>
                  Could not load your QuickBooks ledger — {booksLoadError}.{' '}
                  <button type="button" onClick={retryLoadAll} style={{ background: 'none', border: 'none', padding: 0, color: SPICE, fontWeight: 590, cursor: 'pointer', font: 'inherit' }}>Try again</button>
                </div>
              ) : (
                <div style={{ ...card, marginBottom: '16px', background: 'rgba(95,211,154,.08)', borderColor: 'rgba(95,211,154,.3)', fontSize: '13.5px', color: INK, lineHeight: 1.55 }}>
                  Import your books on the <b style={{ cursor: 'pointer', color: SPICE }} onClick={() => setTab('quickbooks')}>QuickBooks</b> tab and your numbers show up here.
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <div style={{ ...sec, flex: 1, minWidth: '290px' }}>
                  <div style={{ ...hd, marginBottom: '14px' }}>Top consignment stores · collected</div>
                  {(() => {
                    const rows = consign.filter(c => (c.type || 'consignment') === 'consignment').map(c => ({ store: c.store, rev: c.paid || 0, units: c.price ? Math.round((c.paid || 0) / c.price) : 0 })).filter(s => s.rev > 0).sort((a, b) => b.rev - a.rev)
                    if (!rows.length) return <div style={{ fontSize: '13px', color: MUTED, padding: '8px 0' }}>No consignment payments recorded yet.</div>
                    const max = rows[0].rev || 1
                    return rows.slice(0, 6).map((c, i) => (
                    <div key={c.store} className="jm-click" onClick={() => setTab('consign')} style={{ padding: '9px 8px', borderTop: i ? `1px solid ${HAIR}` : 'none', cursor: 'pointer', borderRadius: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 590, color: INK, fontSize: '14px' }}>{storeDisplayName(c.store)}</span>
                        <span style={{ ...big, fontSize: '15px', color: INK }}>{m0(c.rev)}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', background: '#1D3350', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.round(c.rev / max * 100)}%`, height: '100%', background: '#8DB8FF' }} />
                        </div>
                        <span style={{ fontSize: '12px', color: MUTED, whiteSpace: 'nowrap' }}>{c.units} bags paid</span>
                      </div>
                    </div>
                  )) })()}
                </div>
                <div style={{ ...sec, flex: 1, minWidth: '290px' }}>
                  <div style={{ ...hd, marginBottom: '14px' }}>Top direct sales</div>
                  {(() => {
                    const rows = direct.map(d => ({ who: d.who, source: d.source, rev: d.rev || 0, units: d.units || 0 })).filter(d => d.rev > 0).sort((a, b) => b.rev - a.rev)
                    if (!rows.length) return <div style={{ fontSize: '13px', color: MUTED, padding: '8px 0' }}>No direct sales recorded yet.</div>
                    const max = rows[0].rev || 1
                    return rows.map((d, i) => (
                    <div key={d.who + i} style={{ padding: '9px 8px', borderTop: i ? `1px solid ${HAIR}` : 'none', borderRadius: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 590, color: INK, fontSize: '14px' }}>{d.who}</span>
                        <span style={{ ...big, fontSize: '15px', color: GREEN }}>{m0(d.rev)}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', background: '#1D3350', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.round(d.rev / max * 100)}%`, height: '100%', background: GREEN }} />
                        </div>
                        <span style={{ fontSize: '12px', color: MUTED, whiteSpace: 'nowrap' }}>{d.units} bags · {d.source}</span>
                      </div>
                    </div>
                  )) })()}
                </div>
              </div>
            </>
          )}

          {/* ===== CONSIGNMENT ===== */}
          {!changeScreen && tab === 'consign' && (
            <div className="jm-consign">
            <>
              <div className="jm-stats">
                <KPI k="Partners" v={R.length} sub="consignment stores" />
                <KPI k="Out on shelves" v={onShelfPiecesTotal} sub={`${m0(onShelfVal)} of product`} accent={KRAFT} />
                <KPI k="Collected" v={m0(cashCollected)} sub="checks in the door" accent={GREEN} />
                <KPI k="Bags missing" v={missing.bags} sub={missKpiSub} accent={missing.bags ? RED : GREEN} />
              </div>

              {R.some(c => c.variance > 0) && (
                <div style={{ ...card, marginBottom: '16px', background: 'rgba(240,160,140,.08)', borderColor: 'rgba(240,160,140,.35)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                    <div style={{ ...lbl, color: RED }}>Missing from shelves</div>
                    <div style={{ fontSize: '13px', color: MUTED, lineHeight: 1.45, textAlign: 'right' }}>
                      <b style={{ ...big, fontSize: '18px', color: RED }}>{missing.bags} bags</b> ({money(missing.unaccountedVal)})
                      <span style={{ display: 'block', fontSize: '12px', marginTop: '2px' }}>{money(missing.owedVal)} confirmed owed · {missing.stores} store{missing.stores === 1 ? '' : 's'} short</span>
                    </div>
                  </div>
                  {R.filter(c => c.variance > 0).sort((a, b) => b.varVal - a.varVal).map((c, i) => (
                    <div key={c.id} onClick={() => setExpanded(c.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: i ? '1px solid rgba(240,160,140,.18)' : 'none', cursor: 'pointer', gap: '8px', flexWrap: 'wrap' }}>
                      <div>
                        <span style={{ fontWeight: 590, color: INK, fontSize: '14px' }}>{storeDisplayName(c.store)}</span>
                        <span style={{ fontSize: '12px', color: MUTED }}> · {c.variance} bags · {c.diagnosis ? c.diagnosis : 'needs a diagnosis'}</span>
                      </div>
                      <span style={{ ...big, fontSize: '15px', color: RED }}>{money(c.varVal)}</span>
                    </div>
                  ))}
                  <p style={{ fontSize: '12px', color: MUTED, marginTop: '10px', lineHeight: 1.5 }}>Bags gone from shelves you haven't been paid for. Tap a store to find out why — then invoice the ones the store sold and didn't report, or write off the rest at close-out.</p>
                </div>
              )}

              <div className="jm-consign-sticky">
                <input
                  data-testid="consign-store-search"
                  value={consignSearch}
                  onChange={e => setConsignSearch(e.target.value)}
                  placeholder="Find a store…"
                  style={{ ...inp, width: '100%', boxSizing: 'border-box', fontSize: '16px' }}
                />
                {consignJumpMatches.length > 0 && (
                  <div className="jm-consign-jump" data-testid="consign-store-jump">
                    {consignJumpMatches.map(c => (
                      <button key={c.id} type="button" onClick={() => openConsignStore(c.id)}>
                        {storeDisplayName(c.store)}{c.region ? ` · ${c.region}` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!adding ? (
                <button className="jm-addbtn" onClick={() => setAdding(true)} style={btn}>+ Add a consignment partner</button>
              ) : (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ ...hd, marginBottom: '12px' }}>New consignment partner</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input value={cf.store} onChange={e => setCf({ ...cf, store: e.target.value })} placeholder="Store name *" style={{ ...inp, flex: 2, minWidth: '160px' }} />
                    <input value={cf.price} onChange={e => setCf({ ...cf, price: e.target.value })} type="number" placeholder="$ / unit" style={{ ...inp, flex: 1, minWidth: '90px' }} />
                    <input value={cf.sent} onChange={e => setCf({ ...cf, sent: e.target.value })} type="number" placeholder="Units sent" style={{ ...inp, flex: 1, minWidth: '100px' }} />
                  </div>
                  {addPartnerErr && <div style={{ color: RED, fontSize: '13px', marginTop: '10px' }}>{addPartnerErr}</div>}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => { setAdding(false); setAddPartnerErr('') }} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
                    <button onClick={addPartner} style={{ flex: 2, background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px', ...btn }}>+ Add partner</button>
                  </div>
                </div>
              )}

              {consignVisible.map((c, idx) => {
                const open = expanded === c.id
                const showHeader = idx === 0 || (consignVisible[idx - 1] && consignVisible[idx - 1].region !== c.region)
                const badge = consignBadge(c)
                const deliveryCopy = consignVerbs(partnerDeliveryMode(c))
                const saving = !!updBusy[c.id]
                const quickMetrics = buildConsignMetrics(c)
                const billLock = consignBillLock[c.id]
                const billLocked = !!(billLock && billLock.soldUnpaid === quickMetrics.soldUnpaid && billLock.price === Number(c.price))
                const billRes = consignBillResult[c.id]
                const canBillConsign = quickMetrics.soldUnpaid > 0 && Number(c.price) > 0
                return (
                  <Fragment key={c.id}>
                  {showHeader && <div style={{ ...hd, margin: idx === 0 ? '2px 0 10px' : '24px 0 10px', display: 'flex', alignItems: 'center', gap: '10px' }}>{c.region || 'Other'}<span style={{ flex: 1, height: '1px', background: BORDER }} /></div>}
                  <div ref={el => { if (el) consignCardRefs.current[c.id] = el; else delete consignCardRefs.current[c.id] }} data-testid={`consign-card-${c.id}`} style={{ ...card, padding: 0, marginBottom: '12px', overflow: 'hidden', borderColor: open ? '#4F6C93' : (c.status === 'short' ? 'rgba(240,160,140,.35)' : BORDER) }}>
                    <div onClick={() => setExpanded(open ? null : c.id)} style={{ padding: '15px 18px', cursor: 'pointer' }}>
                      <div className="jm-consign-card-head">
                        <div className="jm-consign-card-top">
                          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                            <div style={{ ...big, fontSize: '20px', color: INK }}>{storeDisplayName(c.store)}</div>
                            <div style={{ fontSize: '12px', color: MUTED, marginTop: '3px', lineHeight: 1.45 }}>
                              <span data-testid={`consign-price-${c.id}`}>{money2(c.price)}/bag</span>
                            </div>
                          </div>
                          {(badge.kind === 'empty' || badge.kind === 'pill') && (
                            <div className="jm-consign-card-aside">
                              <ConsignShelfPill badge={badge} />
                              {c.restock && c.restock !== 'good' && <span style={{ fontSize: '12px', fontWeight: 590, color: RM[c.restock].color, background: RM[c.restock].color + '1A', padding: '3px 10px', borderRadius: '4px', whiteSpace: 'nowrap' }}>{RM[c.restock].label}</span>}
                            </div>
                          )}
                        </div>
                        {(badge.kind === 'metrics' || badge.kind === 'pill') && <ConsignStoreMetrics c={c} />}
                        {badge.kind === 'metrics' && c.restock && c.restock !== 'good' && (
                          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <span style={{ fontSize: '12px', fontWeight: 590, color: RM[c.restock].color, background: RM[c.restock].color + '1A', padding: '3px 10px', borderRadius: '4px', whiteSpace: 'nowrap' }}>{RM[c.restock].label}</span>
                          </div>
                        )}
                        <div className="jm-consign-quick-actions" data-testid={`consign-quick-${c.id}`} onClick={(e) => e.stopPropagation()}>
                          <button type="button" data-testid={`consign-statement-${c.id}`} onClick={(e) => openConsignStatement(c, e)}>Store statement</button>
                          <button type="button" data-testid={`consign-whatsapp-${c.id}`} onClick={(e) => copyConsignWhatsApp(c, e)}>
                            {consignCopied[c.id] ? 'Copied' : 'Copy WhatsApp'}
                          </button>
                          {canBillConsign && (
                            <button
                              type="button"
                              data-testid={`consign-bill-${c.id}`}
                              data-variant="primary"
                              disabled={!!consignBillBusy[c.id] || billLocked}
                              onClick={(e) => billConsignSoldBalance(c, e)}
                            >
                              {consignBillBusy[c.id] ? 'Billing…' : billLocked ? `Invoiced #${billLock.docNumber || '…'}` : 'Bill in QBO'}
                            </button>
                          )}
                          {billRes?.error && <div className="jm-consign-quick-note" style={{ color: RED }}>{billRes.error}</div>}
                          {billRes?.ok && !billRes.error && (
                            <div className="jm-consign-quick-note" style={{ color: GREEN }}>
                              QuickBooks invoice{billRes.docNumber ? ` #${billRes.docNumber}` : ''} · {money(billRes.total)} for {billRes.qty} bags
                            </div>
                          )}
                        </div>
                      </div>
                      {c.variance > 0 && c.diagnosis && (
                        <div style={{ marginTop: '10px', fontSize: '12.5px', color: c.diagnosis.includes('owes') ? RED : INK, background: c.diagnosis.includes('owes') ? 'rgba(240,160,140,.08)' : CREAM, border: `1px solid ${c.diagnosis.includes('owes') ? 'rgba(240,160,140,.35)' : BORDER}`, borderRadius: '4px', padding: '8px 11px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: c.diagnosis.includes('owes') ? RED : KRAFT, flexShrink: 0 }} />
                          <span>Diagnosed: <b>{c.diagnosis}</b></span>
                        </div>
                      )}
                    </div>

                    {open && (
                      <div style={{ padding: '0 18px 18px', borderTop: `1px solid ${HAIR}`, maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', overflow: 'hidden' }}>
                        {(() => {
                          const ledger = buildActivityLedger(c)
                          const dropVal = dv(c.id + '_dropPieces')
                          const payAmt = dv(c.id + '_payAmt')
                          const payPieces = dv(c.id + '_payPieces')
                          const pickupVal = dv(c.id + '_pickup')
                          const soldVal = dv(c.id + '_soldPieces')
                          const startCntVal = dv(c.id + '_startCnt')
                          const cntVal = dv(c.id + '_cnt')
                          const dropReport = buildDropReport(c)
                          const visitAction = dv(c.id + '_visitAction') || 'drop'
                          const showFirstVisit = !hasLoggedConsignmentActivity(c) && !hasDropActivity(c)
                          const stepTitle = { fontSize: '14px', fontWeight: 590, color: INK, margin: '0 0 4px' }
                          const stepHint = { fontSize: '12.5px', color: MUTED, margin: '0 0 8px', lineHeight: 1.45 }
                          const stepConfirm = { fontSize: '12px', color: GREEN, marginTop: '8px', lineHeight: 1.45 }
                          const fieldRow = { display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '100%', minWidth: 0 }
                          const actionBtn = { width: '100%', maxWidth: '100%', boxSizing: 'border-box', border: 'none', borderRadius: '4px', padding: '13px 14px', ...btn, fontSize: '15px' }
                          const bagPrice = Number(c.price) || 0
                          const priceOk = bagPrice > 0
                          const payOverride = dv(c.id + '_payPiecesOverride') === '1'
                          const payResolved = resolvePayPieces(c.id, c, payAmt)
                          const payCalc = payResolved?.calc || (Number(payAmt) > 0 && priceOk ? paymentPiecesFromCheck(payAmt, c.price) : null)
                          const payCoverLine = (() => {
                            if (!priceOk) return 'Set price per bag in store settings below'
                            if (!(Number(payAmt) > 0) || !payCalc) return null
                            const ppb = money2(c.price)
                            if (payCalc.even) return `Covers ${payCalc.rounded} pieces at ${ppb}/bag`
                            const frac = Math.round(payCalc.exact * 10) / 10
                            return `Covers ${frac} pieces at ${ppb}/bag, doesn't divide evenly`
                          })()
                          const visitHasData = (showFirstVisit && startCntVal !== '') || Number(dropVal) > 0 || Number(payAmt) > 0 || Number(pickupVal) > 0 || Number(soldVal) > 0 || cntVal !== ''
                          const hasPayEntry = Number(payAmt) > 0
                          const hasVisitEntry =
                            (showFirstVisit && startCntVal !== '') ||
                            Number(dropVal) > 0 ||
                            Number(pickupVal) > 0 ||
                            Number(soldVal) > 0 ||
                            cntVal !== ''
                          const visitDateLabel = hasPayEntry && !hasVisitEntry ? 'Payment date' : 'Visit date'
                          const logSubmitLabel =
                            hasPayEntry && !hasVisitEntry
                              ? 'Log payment'
                              : hasPayEntry && hasVisitEntry
                                ? 'Log visit & payment'
                                : 'Log this visit'
                          const visitBlocked = Number(payAmt) > 0 && payResolved?.needsConfirm
                          const visitCanSave = visitHasData && !saving && !visitBlocked && !(Number(payAmt) > 0 && !priceOk) && !(payOverride && !(Number(payPieces) > 0))
                          const chip = (id, label) => (
                            <button
                              type="button"
                              key={id}
                              data-testid={`consign-chip-${id}-${c.id}`}
                              data-active={visitAction === id ? '1' : '0'}
                              className="jm-consign-chip"
                              onClick={() => setDv(c.id + '_visitAction', id)}
                            >
                              {label}
                            </button>
                          )
                          return (
                            <>
                              <div className="jm-consign-chips" data-testid="consign-action-chips">
                                {chip('drop', partnerDeliveryMode(c) === 'ship' ? 'Ship' : 'Drop')}
                                {chip('sold', 'Sold')}
                                {chip('pay', 'Pay')}
                                {chip('pickup', 'Pickup')}
                                {chip('count', 'Count')}
                              </div>

                              <div className="jm-consign-visit-field">
                                <ConsignLabeledInput label={visitDateLabel} value={dateVal(c.id + '_visitDate')} onChange={e => setDv(c.id + '_visitDate', e.target.value)} type="date" />
                              </div>

                              {updErr[c.id] && <div style={{ color: RED, fontSize: '13px', margin: '10px 0' }}>{updErr[c.id]}</div>}

                              {visitAction === 'drop' && (
                                <div style={{ marginTop: '14px', marginBottom: '8px' }}>
                                  <div style={stepTitle}>{deliveryCopy.sentStepTitle}</div>
                                  <p style={stepHint}>{deliveryCopy.sentStepHint}</p>
                                  <div style={fieldRow}>
                                    <ConsignLabeledInput label={deliveryCopy.sentPiecesLabel} value={dropVal} onChange={e => setDv(c.id + '_dropPieces', e.target.value)} type="text" inputMode="numeric" placeholder="e.g. 100" />
                                  </div>
                                </div>
                              )}

                              {visitAction === 'pay' && (
                                <div style={{ marginTop: '14px', marginBottom: '8px' }}>
                                  <div style={stepTitle}>Got paid</div>
                                  <p style={stepHint}>Check amount — pieces come from price per bag.</p>
                                  <div style={fieldRow}>
                                    <ConsignLabeledInput label="Check amount $" value={payAmt} onChange={e => { setDv(c.id + '_payAmt', e.target.value); setDv(c.id + '_payUnevenOk', '') }} type="text" inputMode="decimal" placeholder="e.g. 360" />
                                    {payCoverLine && (
                                      <div style={{ fontSize: '12.5px', color: priceOk ? MUTED : RED, lineHeight: 1.45 }}>
                                        {payCoverLine}
                                        {priceOk && payCalc && !payCalc.even && !payOverride && dv(c.id + '_payUnevenOk') !== '1' && (
                                          <div style={{ marginTop: '8px' }}>
                                            <button
                                              type="button"
                                              data-testid={`consign-pay-uneven-${c.id}`}
                                              onClick={() => setDv(c.id + '_payUnevenOk', '1')}
                                              style={{ background: CREAM, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '10px 12px', ...btn, fontSize: '13px', color: INK, width: '100%' }}
                                            >
                                              Save as {payCalc.rounded} pieces?
                                            </button>
                                          </div>
                                        )}
                                        {priceOk && payCalc && !payCalc.even && !payOverride && (
                                          <> {' '}
                                            <button type="button" onClick={() => { setDv(c.id + '_payPiecesOverride', '1'); setDv(c.id + '_payPieces', String(payCalc.rounded)) }} style={{ background: 'none', border: 'none', padding: 0, color: KRAFT, fontWeight: 590, cursor: 'pointer', textDecoration: 'underline', fontSize: 'inherit' }}>enter different piece count</button>
                                          </>
                                        )}
                                        {payOverride && (
                                          <> {' '}
                                            <button type="button" onClick={() => { setDv(c.id + '_payPiecesOverride', ''); setDv(c.id + '_payPieces', ''); setDv(c.id + '_payUnevenOk', '') }} style={{ background: 'none', border: 'none', padding: 0, color: MUTED, fontWeight: 590, cursor: 'pointer', textDecoration: 'underline', fontSize: 'inherit' }}>use calculated</button>
                                          </>
                                        )}
                                      </div>
                                    )}
                                    {payOverride && (
                                      <ConsignLabeledInput label="Pieces paid for (override)" value={payPieces} onChange={e => setDv(c.id + '_payPieces', e.target.value)} type="text" inputMode="numeric" placeholder="e.g. 80" />
                                    )}
                                    <label style={{ display: 'block', fontSize: '12px', color: MUTED, fontWeight: 590 }}>
                                      Payment is for
                                      <select
                                        data-testid={`consign-pay-month-${c.id}`}
                                        value={payMonthSel(c.id, dateVal(c.id + '_visitDate'))}
                                        onChange={e => setDv(c.id + '_payMonth', e.target.value)}
                                        style={{ display: 'block', width: '100%', marginTop: '4px', padding: '10px', fontSize: '15px', border: `1px solid ${BORDER}`, borderRadius: '4px', background: CREAM, color: INK }}
                                      >
                                        {payMonthOptions(dateVal(c.id + '_visitDate')).map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
                                      </select>
                                    </label>
                                  </div>
                                </div>
                              )}

                              {visitAction === 'pickup' && (
                                <div style={{ marginTop: '14px', marginBottom: '8px' }}>
                                  <div style={stepTitle}>Picked up bags</div>
                                  <p style={stepHint}>Bags they gave back to you.</p>
                                  <div style={fieldRow}>
                                    <ConsignLabeledInput label="Pieces picked up" value={pickupVal} onChange={e => setDv(c.id + '_pickup', e.target.value)} type="text" inputMode="numeric" placeholder="e.g. 5" />
                                  </div>
                                </div>
                              )}

                              {visitAction === 'sold' && (
                                <div style={{ marginTop: '14px', marginBottom: '8px' }}>
                                  <div style={stepTitle}>Sold (not paid yet)</div>
                                  <p style={stepHint}>Pieces the store sold before they paid you — lowers on shelf and adds to sold, not paid.</p>
                                  <div style={fieldRow}>
                                    <ConsignLabeledInput label="Pieces sold" value={soldVal} onChange={e => setDv(c.id + '_soldPieces', e.target.value)} type="text" inputMode="numeric" placeholder="e.g. 12" />
                                  </div>
                                </div>
                              )}

                              {visitAction === 'count' && (
                                <div style={{ marginTop: '14px', marginBottom: '8px' }}>
                                  {showFirstVisit && (
                                    <>
                                      <div style={stepTitle}>First visit — what&apos;s on the shelf?</div>
                                      <p style={stepHint}>Opening count for this store — {deliveryCopy.startingHintTail} build from here.</p>
                                      <div style={{ ...fieldRow, marginBottom: '12px' }}>
                                        <ConsignLabeledInput label="Pieces on shelf (starting count)" value={startCntVal} onChange={e => setDv(c.id + '_startCnt', e.target.value)} type="text" inputMode="numeric" placeholder="e.g. 40" />
                                      </div>
                                    </>
                                  )}
                                  <div style={stepTitle}>{showFirstVisit ? 'Shelf count today' : 'Shelf count'}</div>
                                  <p style={stepHint}>Physical count on the shelf — used to spot gaps vs the books.</p>
                                  <div style={fieldRow}>
                                    <ConsignLabeledInput label="Bags on shelf" value={cntVal} onChange={e => setDv(c.id + '_cnt', e.target.value)} type="text" inputMode="numeric" placeholder="bags on shelf" />
                                  </div>
                                  {c.countActive && c.counted != null && (
                                    <div style={{ marginTop: '10px', background: CREAM, borderRadius: '4px', padding: '12px 14px' }}>
                                      <Row l="Books say on shelf" v={c.expected < 0 ? 'Invalid' : safeOnShelf(c.expected)} />
                                      <Row l={`Your count (${fmtD(c.countedDate)})`} v={c.counted} />
                                      {c.status === 'invalid' ? (
                                        <Row l={NUMBERS_DONT_ADD_UP} v="" neg bold top />
                                      ) : c.variance !== 0 ? (
                                        <Row l={c.variance > 0 ? 'Gap vs count' : 'Over vs count'} v={c.variance > 0 ? `${c.variance} (${money(c.varVal)})` : `${-c.variance}`} neg={c.variance > 0} bold top />
                                      ) : (
                                        <Row l="Count matches books" v="0" bold top />
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}

                              <button
                                type="button"
                                data-testid={`consign-log-visit-${c.id}`}
                                disabled={!visitCanSave}
                                onClick={() => logVisit(c.id)}
                                style={{ ...actionBtn, marginTop: '12px', background: BTN, color: BTNT, opacity: !visitCanSave ? 0.45 : 1 }}
                              >
                                {saving ? 'Saving…' : logSubmitLabel}
                              </button>
                              {stepMsg[`${c.id}_visit`] && <div style={stepConfirm}>{stepMsg[`${c.id}_visit`]}</div>}

                              {dropReport.length > 0 && (
                                <div data-testid="consign-drop-report" style={{ marginTop: '20px', marginBottom: '6px' }}>
                                  <div style={{ ...lbl, marginBottom: '8px' }}>Drop-offs (report)</div>
                                  <div style={{ border: `1px solid ${BORDER}`, borderRadius: '4px', overflow: 'hidden' }}>
                                    {dropReport.map((row, i) => (
                                      <div key={row.logId || `${row.dateIso}-${row.pieces}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderTop: i ? `1px solid ${HAIR}` : 'none', fontSize: '13px' }}>
                                        <span style={{ ...NUM, fontWeight: 590, color: INK }}>{row.dateIso ? fmtD(row.dateIso) : '—'}</span>
                                        <span style={{ color: MUTED, flex: 1 }}>{row.label}</span>
                                        <span style={{ ...NUM, fontWeight: 590, color: KRAFT }}>{row.pieces}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div style={{ ...lbl, margin: '20px 0 8px' }}>Activity</div>
                              {ledger.length === 0 ? (
                                <div style={{ fontSize: '13px', color: MUTED, marginBottom: '14px', lineHeight: 1.45 }}>
                                  No dated entries yet — log a visit above.{hasShelfBooks(c) ? <> Books show <b style={{ color: INK }}>{safeOnShelf(c.expected)}</b> on shelf from totals.</> : null}
                                </div>
                              ) : (
                                <div className="jm-consign-ledger" data-testid="consign-activity-ledger">
                                  {ledger.map((row) => {
                                    const owed = (row.soldUnpaid ?? 0) * bagPrice
                                    const paidRunning = (row.paidPieces ?? 0) * bagPrice
                                    return (
                                      <div key={row.logId || row.label + row.dateIso} className="jm-consign-ledger-row">
                                        <div className="jm-consign-ledger-mainline">
                                          <span className="jm-consign-ledger-date">{row.dateIso ? fmtD(row.dateIso) : 'Undated'}</span>
                                          <span className="jm-consign-ledger-event">{row.label}</span>
                                        </div>
                                        <div className="jm-consign-ledger-running" style={NUM}>
                                          Shelf {row.onShelf} · Owed {money(owed)} · Paid {money(paidRunning)}
                                        </div>
                                        {row.logId && !isJerkyPreviewOverlayLogId(row.logId) ? (
                                          <div className="jm-consign-ledger-actions">
                                            <button type="button" disabled={saving} onClick={() => openEditLog(c.id, row.logId, row.type)} style={{ background: CREAM, border: `1px solid ${BORDER}`, color: KRAFT }}>Edit</button>
                                            <button type="button" disabled={saving} onClick={() => setDeleteConfirm({ partnerId: c.id, logId: row.logId, label: row.label, dateIso: row.dateIso })} style={{ background: 'rgba(240,160,140,.08)', border: `1px solid rgba(240,160,140,.35)`, color: RED }}>Delete</button>
                                          </div>
                                        ) : null}
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </>
                          )
                        })()}

                        {c.countActive && c.variance > 0 && (
                          <div style={{ marginTop: '4px', marginBottom: '14px' }}>
                            <div style={{ ...lbl, marginBottom: '6px' }}>Why are {c.variance} missing vs count?</div>
                            <select value={c.diagnosis} disabled={saving} onChange={e => {
                              const v = e.target.value
                              const logEntry = v && v !== c.diagnosis ? `Diagnosed missing units: ${v}` : undefined
                              upd(c.id, { diagnosis: v }, logEntry)
                            }} style={{ ...inp, width: '100%', cursor: 'pointer' }}>
                              {DIAGNOSES.map(d => <option key={d} value={d}>{d || 'Pick a reason…'}</option>)}
                            </select>
                          </div>
                        )}

                        <details data-testid={`consign-settings-${c.id}`} style={{ marginTop: '18px', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '12px 14px', background: '#0B1B2F' }}>
                          <summary style={{ cursor: 'pointer', fontSize: '13px', fontWeight: 590, color: INK }}>Store settings &amp; relationship</summary>
                          <div style={{ marginTop: '14px' }}>
                            {!c.qbCustomerId && (
                              <button type="button" data-testid={`consign-rename-${c.id}`} disabled={saving} onClick={() => { setRenameErr(''); setRenameStore({ partnerId: c.id, name: c.store }) }} style={{ background: 'none', border: 'none', padding: 0, color: KRAFT, fontSize: '12px', fontWeight: 590, cursor: saving ? 'default' : 'pointer', textDecoration: 'underline', opacity: saving ? 0.45 : 1, marginBottom: '12px', display: 'block' }}>Rename store</button>
                            )}
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: MUTED, marginBottom: '14px' }}>
                              <span style={{ fontWeight: 590 }}>Delivery (drop-off vs ship)</span>
                              <select
                                data-testid={`consign-delivery-${c.id}`}
                                value={c.deliveryMode || 'drop_off'}
                                disabled={saving}
                                onChange={async (e) => {
                                  const deliveryMode = e.target.value === 'ship' ? 'ship' : 'drop_off'
                                  if (deliveryMode === (c.deliveryMode || 'drop_off')) return
                                  await upd(c.id, { deliveryMode })
                                }}
                                style={{ ...CONSIGN_INP, padding: '10px 12px', fontSize: '16px', width: '100%' }}
                              >
                                <option value="drop_off">Drop off</option>
                                <option value="ship">Ship</option>
                              </select>
                            </label>
                            {(() => {
                              const priceDraftKey = `price_${c.id}`
                              const priceFieldValue = dv(priceDraftKey) !== '' ? dv(priceDraftKey) : (Number(c.price) > 0 ? formatDecimal2(c.price) : '')
                              return (
                                <div style={{ marginBottom: '14px' }}>
                                  <div style={{ ...lbl, margin: '0 0 6px' }}>Price per bag</div>
                                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <span style={{ color: MUTED }}>$</span>
                                    <input
                                      data-testid={`consign-price-${c.id}`}
                                      value={priceFieldValue}
                                      onChange={e => { setDv(priceDraftKey, e.target.value); setPriceErr(p => { const n = { ...p }; delete n[c.id]; return n }); schedulePriceSave(c.id, e.target.value, c.price) }}
                                      onBlur={e => { const f = formatDecimal2(e.target.value); if (f) setDv(priceDraftKey, f); flushPriceSave(c.id, e.target.value, c.price) }}
                                      type="text"
                                      inputMode="decimal"
                                      autoComplete="off"
                                      style={{ ...consignInp, flex: 1, minWidth: '120px', fontSize: '16px' }}
                                    />
                                  </div>
                                  <div style={{ fontSize: '11.5px', color: MUTED, marginTop: '6px' }}>Saves on blur · drives check → pieces</div>
                                  {priceErr[c.id] && <div style={{ color: RED, fontSize: '13px', marginTop: '6px' }}>{priceErr[c.id]}</div>}
                                </div>
                              )
                            })()}
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                              <span style={{ fontSize: '13px', color: MUTED }}>
                                Last talked to store:{' '}
                                {c.lastContact
                                  ? <><b style={{ color: INK }}>{fmtD(c.lastContact)}</b> ({daysSince(c.lastContact)} days ago)</>
                                  : <b style={{ color: INK }}>Haven&apos;t talked yet</b>}
                              </span>
                              <button type="button" disabled={saving} onClick={() => upd(c.id, { lastContact: todayStr }, 'Spoke with the store')} style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '8px 13px', ...btn, fontSize: '12px', opacity: saving ? 0.5 : 1 }}>I talked to them today</button>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
                              <span style={{ fontSize: '13px', color: MUTED }}>Do they need more?</span>
                              <select value={c.restock || 'good'} onChange={e => upd(c.id, { restock: e.target.value })} style={{ ...inp, cursor: 'pointer', maxWidth: '200px' }}>
                                {RESTOCK.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                              </select>
                            </div>
                            <textarea value={dv(`notes_${c.id}`) !== undefined ? dv(`notes_${c.id}`) : (c.notes || '')} onChange={e => { setDv(`notes_${c.id}`, e.target.value); scheduleNotesSave(c.id, e.target.value) }} onBlur={e => flushNotesSave(c.id, e.target.value)} rows={2} placeholder="Notes — who you talk to, what they like, what they said…" style={{ ...inp, width: '100%', resize: 'vertical', fontFamily: 'inherit' }} />
                            {notesSaved[c.id] && <div style={{ fontSize: '12px', color: GREEN, marginTop: '6px' }}>Saved</div>}

                            <div style={{ ...lbl, margin: '18px 0 6px' }}>End of cycle</div>
                            {(() => {
                              const closeNeedDx = c.status === 'short' && !c.diagnosis
                              const closeDisabled = closeNeedDx || saving
                              const shelfNow = c.counted != null ? c.counted : safeOnShelf(c.expected)
                              return (
                                <>
                                  <button type="button" disabled={closeDisabled} onClick={() => {
                                    if (closeDisabled) return
                                    if (window.confirm(`Close out cycle ${c.cycle || 1} for ${storeDisplayName(c.store)}? This settles the ${c.variance > 0 ? c.variance + ' missing vs count' : 'books'} and starts fresh at ${shelfNow} on the shelf.`)) closeOut(c.id)
                                  }} style={{ width: '100%', background: 'none', color: closeDisabled ? MUTED : INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '12px', ...btn, cursor: closeDisabled ? 'not-allowed' : 'pointer', opacity: closeDisabled ? 0.55 : 1 }}>Close out this cycle →</button>
                                  {closeNeedDx && <p style={{ fontSize: '12px', color: AMBER, marginTop: '7px' }}>Pick a reason for the gap vs your shelf count before closing out.</p>}
                                </>
                              )
                            })()}
                            <p style={{ fontSize: '12px', color: MUTED, marginTop: '7px', lineHeight: 1.5 }}>
                              {c.variance > 0
                                ? <>Settles the <b>{c.variance} missing</b> {c.diagnosis === 'Sold but not reported (store owes me)' ? <>by marking <b style={{ color: RED }}>{money(c.varVal)} owed by the store</b> (send them an invoice from the Invoices tab)</> : <>as a <b>write-off</b></>}, then resets the count clean for the next delivery — so old gaps never bleed into the new cycle.</>
                                : <>Reconciles clean and resets the count for the next delivery — so old numbers never bleed into the new cycle.</>}
                            </p>
                          </div>
                        </details>

                      </div>
                    )}
                  </div>
                  </Fragment>
                )
              })}
            </>
            </div>
          )}

          {/* ===== INVOICE STORES (A/R ledger) ===== */}
          {!changeScreen && tab === 'invoices' && (
            <>
              <div className="jm-stats">
                <KPI k="Owed to you" v={m0(totalAR)} sub={`${invUnpaid.length} unpaid invoices`} accent={KRAFT} />
                <KPI k="Overdue" v={m0(overdueAR)} sub="past due date" accent={overdueAR > 0 ? RED : GREEN} />
                <KPI k="Collected" v={m0(collectedAR)} sub="invoices paid" accent={GREEN} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <button disabled={syncing} onClick={() => syncInvoices(false)} style={{ background: 'none', color: INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '9px 15px', ...btn, fontSize: '13px', cursor: syncing ? 'default' : 'pointer' }}>{syncing ? 'Syncing…' : '↻ Sync with QuickBooks'}</button>
                {syncMsg && <span style={{ fontSize: '12px', color: MUTED }}>{syncMsg}</span>}
              </div>
              <input value={invSearch} onChange={e => { setInvSearch(e.target.value); setQbOnlyLimit(50) }} placeholder="Search customers" style={{ ...inp, width: '100%', marginBottom: '14px', boxSizing: 'border-box' }} />

              {(() => {
                const inv = consign.filter(c => c.type === 'invoice').slice().sort((a, b) => (a.region || '').localeCompare(b.region || '') || (a.store || '').localeCompare(b.store || ''))
                const searchQ = invSearch.trim().toLowerCase()
                const qbCatalog = (qbAllCustomers.customers || []).slice().sort((a, b) => a.name.localeCompare(b.name))
                const partnerForQbCustomer = (qc) => {
                  const qbId = String(qc.id)
                  const qbName = String(qc.name || '').trim().toLowerCase()
                  return consign.find(c =>
                    (c.qbCustomerId && String(c.qbCustomerId) === qbId) ||
                    String(c.store || '').trim().toLowerCase() === qbName
                  ) || null
                }
                const linkedAppStore = (qc) => {
                  const p = partnerForQbCustomer(qc)
                  if (!p) return false
                  if (p.type === 'invoice') return true
                  if ((p.type || 'consignment') === 'consignment') return true
                  if (p.log && p.log.length > 0) return true
                  return false
                }
                const qbFiltered = searchQ
                  ? qbCatalog.filter(qc => qc.name.toLowerCase().includes(searchQ) || (qc.email && qc.email.toLowerCase().includes(searchQ)))
                  : qbCatalog.filter(qc => qc.hasInvoice && !linkedAppStore(qc))
                const qbVisible = searchQ ? qbFiltered : qbFiltered.slice(0, qbOnlyLimit)

                const renderNewInvoiceForm = (c, { qbOnly = false } = {}) => {
                  const pr = pricing[c.id] || {}
                  const form = invForm[c.id]
                  if (pr.loading || !form) return <div style={{ fontSize: '13px', color: MUTED }}>Loading this store's last invoice…</div>
                  const items = pr.items || []
                  const lineTotal = form.lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unitPrice) || 0), 0)
                  return (
                    <>
                      {pr.customer
                        ? <div style={{ fontSize: '12px', color: MUTED, marginBottom: '10px', lineHeight: 1.5 }}>QuickBooks customer: <b style={{ color: INK }}>{pr.customer.name}</b>{pr.last ? <> · prices prefilled from invoice{pr.last.docNumber ? ` #${pr.last.docNumber}` : ''} — just set the qty</> : ' · no prior invoice, pick a product'}</div>
                        : !qbOnly && <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontSize: '12px', color: AMBER, marginBottom: '8px', lineHeight: 1.5 }}>{pr.error || pr.matchError || 'Not matched to a QuickBooks customer'} — link this store to its QuickBooks customer once:</div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <input list={`qbc_${c.id}`} value={linkPick[c.id] || ''} onChange={e => setLinkPick(v => ({ ...v, [c.id]: e.target.value }))} onFocus={loadQbCustomers} placeholder={qbCustomers ? 'Type a QuickBooks customer…' : 'Loading customers…'} style={{ ...inp, flex: '2 1 180px' }} />
                              <datalist id={`qbc_${c.id}`}>{(qbCustomers || []).map(qc => <option key={qc.id} value={qc.name} />)}</datalist>
                              <button onClick={() => linkCustomer(c.id, c.store)} style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '10px 16px', ...btn }}>Link</button>
                            </div>
                          </div>}
                      {(() => {
                        const l = form.lines[0] || { itemId: '', item: '', unitPrice: '', qty: '' }
                        const showLabel = l.item && (l.itemId || !items.length)
                        return (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '10px' }}>
                            {showLabel
                              ? <div style={{ flex: '2 1 150px', fontWeight: 590, color: INK, fontSize: '14px' }}>{l.item}</div>
                              : <select value={l.itemId} onChange={e => { const it = items.find(x => x.id === e.target.value); setLine(c.id, 0, { itemId: e.target.value, item: it ? it.name : '', unitPrice: (l.unitPrice !== '' && l.unitPrice != null) ? l.unitPrice : (it && it.unitPrice != null ? it.unitPrice : '') }) }} style={{ ...inp, flex: '2 1 150px' }}>
                                  <option value="">Choose product…</option>
                                  {items.map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
                                </select>}
                            <input value={l.unitPrice} onChange={e => setLine(c.id, 0, { unitPrice: e.target.value })} type="number" inputMode="decimal" placeholder="$ / bag" style={{ ...inp, flex: '1 1 90px', minWidth: '80px' }} />
                            <input value={l.qty} onChange={e => setLine(c.id, 0, { qty: e.target.value })} type="number" inputMode="numeric" placeholder="Qty" style={{ ...inp, flex: '1 1 80px', minWidth: '70px', fontWeight: 590, fontSize: '16px' }} autoFocus />
                          </div>
                        )
                      })()}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <label style={{ flex: '1 1 130px' }}><span style={{ fontSize: '12px', color: MUTED }}>Invoice date</span><input value={form.txnDate} onChange={e => setFormField(c.id, { txnDate: e.target.value })} type="date" style={{ ...inp, width: '100%', marginTop: '2px' }} /></label>
                        <label style={{ flex: '1 1 130px' }}><span style={{ fontSize: '12px', color: MUTED }}>Due date (optional)</span><input value={form.dueDate} onChange={e => setFormField(c.id, { dueDate: e.target.value })} type="date" style={{ ...inp, width: '100%', marginTop: '2px' }} /></label>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontSize: '13px', color: INK, cursor: 'pointer' }}>
                        <input type="checkbox" checked={form.send} onChange={e => setFormField(c.id, { send: e.target.checked })} style={{ width: '16px', height: '16px' }} />
                        Email it from accounting@jerkymunch.com{!form.email && pr.customer && pr.customer.email ? ` (to ${pr.customer.email})` : ''}
                      </label>
                      {form.send && (
                        <input value={form.email || ''} onChange={e => setFormField(c.id, { email: e.target.value })} type="email" inputMode="email" placeholder="Send to (blank = the store's email) — put your address here to test" style={{ ...inp, width: '100%', marginTop: '8px' }} />
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '14px' }}>
                        <span style={{ fontSize: '14px', color: INK }}>Total <b>{m0(lineTotal)}</b></span>
                        <button disabled={invBusy[c.id]} onClick={() => submitInvoice(c)} style={{ marginLeft: 'auto', background: invBusy[c.id] ? MUTED : BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '13px 20px', ...btn, cursor: invBusy[c.id] ? 'default' : 'pointer' }}>{invBusy[c.id] ? 'Creating…' : (form.send ? 'Create in QuickBooks & email' : 'Create in QuickBooks')}</button>
                      </div>
                      {invResult[c.id] && (invResult[c.id].error
                        ? <div style={{ fontSize: '12.5px', color: RED, marginTop: '10px', lineHeight: 1.5 }}>{invResult[c.id].error}</div>
                        : <div style={{ fontSize: '12.5px', color: GREEN, marginTop: '10px', lineHeight: 1.5 }}>✓ {invResult[c.id].msg}</div>)}
                      {!qbOnly && <p style={{ fontSize: '12px', color: '#94A2B8', marginTop: '10px', lineHeight: 1.5 }}>Creates a real invoice in Efraim's QuickBooks and lists it here. “Mark paid” updates this view only — record the actual payment in QuickBooks.</p>}
                    </>
                  )
                }

                const storeBlocks = inv.map((c, idx) => {
                  const open = expanded === c.id
                  const showHeader = idx === 0 || inv[idx - 1].region !== c.region
                  const mine = storeInvoices.filter(i => i.partnerId === c.id).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                  const balance = mine.filter(i => i.status === 'unpaid').reduce((s, i) => s + i.amount, 0)
                  const anyOverdue = mine.some(isOverdue)
                  return (
                    <Fragment key={c.id}>
                      {showHeader && <div style={{ ...hd, margin: idx === 0 ? '2px 0 10px' : '24px 0 10px', display: 'flex', alignItems: 'center', gap: '10px' }}>{c.region || 'Other'}<span style={{ flex: 1, height: '1px', background: BORDER }} /></div>}
                      <div style={{ ...card, padding: 0, marginBottom: '12px', overflow: 'hidden', borderColor: open ? '#4F6C93' : (anyOverdue ? 'rgba(240,160,140,.35)' : BORDER) }}>
                        <div onClick={() => { const willOpen = !open; setExpanded(willOpen ? c.id : null); if (willOpen) ensurePricing(c.id, c.store) }} style={{ padding: '15px 18px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ ...big, fontSize: '20px', color: INK }}>{storeDisplayName(c.store)}</div>
                            <div style={{ fontSize: '12px', color: MUTED, marginTop: '3px' }}>{mine.length} invoice{mine.length === 1 ? '' : 's'} · {mine.filter(i => i.status === 'unpaid').length} open</div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                            <div style={{ ...big, fontSize: '20px', color: balance > 0 ? KRAFT : GREEN }}>{m0(balance)}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontSize: '12px', color: MUTED }}>outstanding</span>
                              {anyOverdue && <span style={{ fontSize: '12px', fontWeight: 590, color: BTNT, background: RED, padding: '3px 9px', borderRadius: '4px', whiteSpace: 'nowrap' }}>Overdue</span>}
                            </div>
                          </div>
                        </div>

                        {open && (
                          <div style={{ padding: '0 18px 18px', borderTop: `1px solid ${HAIR}` }}>
                            <div style={{ ...lbl, margin: '14px 0 8px' }}>Invoices</div>
                            {mine.length === 0
                              ? <div style={{ fontSize: '13px', color: MUTED, padding: '4px 0 6px' }}>No invoices yet.</div>
                              : mine.map((i, ii) => {
                                const od = isOverdue(i)
                                const pill = i.status === 'paid' ? { c: GREEN, t: 'Paid' } : od ? { c: RED, t: 'Overdue' } : { c: AMBER, t: 'Unpaid' }
                                return (
                                  <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', padding: '10px 0', borderTop: ii ? `1px solid ${HAIR}` : 'none' }}>
                                    <div style={{ minWidth: '140px' }}>
                                      <div style={{ fontWeight: 590, color: INK, fontSize: '14px' }}>{m0(i.amount)}<span style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '12px', color: '#94A2B8', marginLeft: '8px' }}>{fmtD(i.date)}</span></div>
                                      <div style={{ fontSize: '12px', color: MUTED, marginTop: '2px' }}>{i.description || (i.units && i.unitPrice ? `${i.units} × ${money(i.unitPrice)}` : '—')}{i.dueDate ? ` · due ${fmtD(i.dueDate)}` : ''}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                      {i.qbDocNumber && <span style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '12px', color: '#94A2B8' }}>#{i.qbDocNumber}</span>}
                                      <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, color: BTNT, background: pill.c, padding: '4px 10px', borderRadius: '4px', whiteSpace: 'nowrap' }}>{pill.t}</span>
                                      {i.qbInvoiceId && <button onClick={() => openInvoicePdf(i.id)} style={{ background: 'none', color: INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '6px 10px', ...btn, fontSize: '12px' }}>PDF</button>}
                                      {i.qbInvoiceId && <button onClick={() => emailInvoice(i.id)} style={{ background: 'none', color: INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '6px 10px', ...btn, fontSize: '12px' }}>{i.sentAt ? 'Re-email' : 'Email'}</button>}
                                      <button disabled={payBusy[i.id]} onClick={() => markInvoicePaid(i.id, i.status !== 'paid')} style={{ background: i.status === 'paid' ? 'none' : GREEN, color: i.status === 'paid' ? MUTED : BTNT, border: i.status === 'paid' ? `1px solid ${BORDER}` : 'none', borderRadius: '4px', padding: '6px 12px', ...btn, fontSize: '12px', cursor: payBusy[i.id] ? 'default' : 'pointer' }}>{payBusy[i.id] ? '…' : (i.status === 'paid' ? 'Mark unpaid' : 'Mark paid')}</button>
                                      {i.qbInvoiceId && i.status !== 'paid' && <button onClick={() => voidInvoice(i.id)} style={{ background: 'none', color: MUTED, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '6px 10px', ...btn, fontSize: '12px' }}>Void</button>}
                                    </div>
                                  </div>
                                )
                              })}

                            <div style={{ ...lbl, margin: '18px 0 8px' }}>New invoice</div>
                            <div style={{ background: CREAM, borderRadius: '4px', padding: '14px 16px' }}>
                              {renderNewInvoiceForm(c)}
                            </div>
                          </div>
                        )}
                      </div>
                    </Fragment>
                  )
                })

                const qbBlocks = qbVisible.map(qc => {
                  const existing = partnerForQbCustomer(qc)
                  const rowId = existing ? existing.id : `qb_${qc.id}`
                  const c = { id: rowId, store: existing ? existing.store : qc.name }
                  const open = expanded === rowId
                  const bal = Number(qc.balance) || 0
                  return (
                    <div key={`${rowId}_${qc.id}`} style={{ ...card, padding: 0, marginBottom: '8px', overflow: 'hidden', borderColor: open ? '#4F6C93' : BORDER }}>
                      <div onClick={() => {
                        const willOpen = !open
                        setExpanded(willOpen ? rowId : null)
                        if (willOpen) {
                          if (existing) ensurePricing(existing.id, existing.store)
                          else ensurePricing(rowId, qc.name, false, qc.id)
                        }
                      }} style={{ padding: '12px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                          <div style={{ fontWeight: 590, color: INK, fontSize: '15px', wordBreak: 'break-word' }}>{storeDisplayName(qc.name)}</div>
                          {qc.email && <div style={{ fontSize: '12px', color: MUTED, marginTop: '2px', wordBreak: 'break-word' }}>{qc.email}</div>}
                        </div>
                        {bal > 0 && <div style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '13px', color: KRAFT, whiteSpace: 'nowrap' }}>{m0(bal)} open in QuickBooks</div>}
                      </div>
                      {open && (
                        <div style={{ padding: '0 16px 16px', borderTop: `1px solid ${HAIR}` }}>
                          <div style={{ ...lbl, margin: '14px 0 8px' }}>New invoice</div>
                          <div style={{ background: CREAM, borderRadius: '4px', padding: '14px 16px' }}>
                            {renderNewInvoiceForm(c, { qbOnly: !existing })}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })

                return (
                  <>
                    {inv.length === 0 && <div style={{ ...card, color: MUTED, fontSize: '13px', marginBottom: '12px' }}>No invoice stores saved yet. Pick a QuickBooks customer below to invoice them.</div>}
                    {storeBlocks}
                    {qbAllCustomers.loading && <div style={{ fontSize: '13px', color: MUTED, margin: '16px 0 8px' }}>Loading QuickBooks customers</div>}
                    {qbAllCustomers.error && <div style={{ fontSize: '13px', color: RED, margin: '8px 0 12px', lineHeight: 1.5 }}>{qbAllCustomers.error}</div>}
                    {!qbAllCustomers.loading && !qbAllCustomers.error && searchQ && (
                      <>
                        {qbBlocks}
                        {qbFiltered.length === 0 && <div style={{ fontSize: '13px', color: MUTED, padding: '8px 0' }}>No matching QuickBooks customers.</div>}
                      </>
                    )}
                    {!qbAllCustomers.loading && !qbAllCustomers.error && !searchQ && qbFiltered.length > 0 && (
                      <>
                        <div style={{ ...lbl, color: MUTED, fontSize: '12px', margin: inv.length ? '24px 0 10px' : '8px 0 10px' }}>QuickBooks stores</div>
                        {qbBlocks}
                        {qbFiltered.length > qbOnlyLimit && (
                          <button type="button" onClick={() => setQbOnlyLimit(n => n + 50)} style={{ background: 'none', color: INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '10px 16px', ...btn, fontSize: '13px', width: '100%', marginTop: '4px', cursor: 'pointer' }}>Show more</button>
                        )}
                      </>
                    )}
                  </>
                )
              })()}
            </>
          )}

          {/* ===== EXPENSES ===== */}
          {!changeScreen && tab === 'expenses' && (
            <>
              <div style={{ ...card, marginBottom: '16px' }}>
                <div style={{ ...big, fontSize: '18px', color: INK, marginBottom: '6px' }}>Personal-card expenses only</div>
                <p style={{ fontSize: '13.5px', color: MUTED, lineHeight: 1.55 }}>Anything on a <b style={{ color: INK }}>business card</b> already flows in through <b style={{ color: INK }}>QuickBooks</b>. This is just for what you put on your <b style={{ color: INK }}>personal card</b> — import a statement or add them by hand. Each one <b style={{ color: INK }}>hits your P&L</b> here, and <b style={{ color: INK }}>I post them into QuickBooks for you at the monthly close</b> — you never touch QB.</p>
              </div>
              <div className="jm-stats">
                <KPI k="On your personal card" v={m0(personalExp)} sub="the business owes you this back" accent={RED} />
                <KPI k="Items this month" v={personalItems} sub="all flow into your P&L" accent={KRAFT} />
              </div>

              {!addingE ? (
                <>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    <button onClick={() => fileRef.current && fileRef.current.click()} style={{ flex: 2, minWidth: '180px', background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '13px', ...btn }}>Import expenses (CSV)</button>
                    <button onClick={() => setAddingE(true)} style={{ flex: 1, minWidth: '150px', background: CARDBG, color: INK, border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '13px', ...btn }}>Add one manually</button>
                    <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={importCSV} style={{ display: 'none' }} />
                  </div>
                  <p style={{ fontSize: '12px', color: MUTED, marginBottom: '16px' }}>Drop in your personal-card statement (CSV: vendor, amount, category) and every line loads at once.</p>
                </>
              ) : (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ ...lbl, marginBottom: '12px' }}>New personal-card expense</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input value={ef.vendor} onChange={e => setEf({ ...ef, vendor: e.target.value })} placeholder="What was it? *" style={{ ...inp, flex: 2, minWidth: '160px' }} />
                    <input value={ef.amt} onChange={e => setEf({ ...ef, amt: e.target.value })} type="number" placeholder="$ amount" style={{ ...inp, flex: 1, minWidth: '100px' }} />
                    <select value={ef.cat} onChange={e => setEf({ ...ef, cat: e.target.value })} style={{ ...inp, flex: 1, minWidth: '140px', cursor: 'pointer' }}>
                      {EXP_CATS.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => setAddingE(false)} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
                    <button onClick={addExpense} style={{ flex: 2, background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px', ...btn }}>Add expense</button>
                  </div>
                </div>
              )}
              {expenses.filter(e => e.pay === 'personal').map(e => (
                <div key={e.id} style={{ ...card, marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ ...big, fontSize: '17px', color: INK }}>{e.vendor}</div>
                    <div style={{ fontSize: '12px', color: MUTED, marginTop: '3px' }}>{e.cat}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{ ...big, fontSize: '19px', color: RED }}>{m0(e.amt)}</span>
                    <button onClick={() => removeExpense(e.id)} style={{ background: 'none', border: 'none', color: '#94A2B8', fontSize: '18px', cursor: 'pointer', lineHeight: 1 }}>×</button>
                  </div>
                </div>
              ))}
              {personalItems > 0 && (
                <div style={{ marginTop: '6px' }}>
                  <button onClick={exportPersonal} style={{ background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '9px 14px', ...btn, color: MUTED }}>⤓ Export for books (CSV)</button>
                  <p style={{ fontSize: '12px', color: MUTED, marginTop: '7px', lineHeight: 1.5 }}>The raw file, for your accountant if they want it — but you don't need this. I post these into QuickBooks for you at close.</p>
                </div>
              )}
            </>
          )}

          {/* ===== ADVERTISING ===== */}
          {!changeScreen && tab === 'ads' && (
            <>
              {glAds && glAds.months && glAds.months.length > 1 && (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                    <div style={{ ...big, fontSize: '16px', color: INK }}>What you paid each advertiser, by month</div>
                    <div style={{ fontSize: '11.5px', color: MUTED }}>Total <b style={{ color: INK, fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{m0(glAds.total)}</b> · tap any amount to see the transactions</div>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '12.5px' }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: 'left', padding: '6px 8px', position: 'sticky', left: 0, background: CARDBG, ...lbl, color: KRAFT }}>Advertiser</th>
                          {glAds.months.map(m => <th key={m.key} style={{ textAlign: 'right', padding: '6px 8px', ...lbl, color: KRAFT, whiteSpace: 'nowrap' }}>{m.label}</th>)}
                          <th style={{ textAlign: 'right', padding: '6px 8px', ...lbl, color: INK, whiteSpace: 'nowrap' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {glAds.matrix.map(v => (
                          <tr key={v.name} style={{ borderTop: `1px solid ${BORDER}` }}>
                            <td style={{ padding: '6px 8px', position: 'sticky', left: 0, background: CARDBG, color: INK, whiteSpace: 'nowrap' }}>
                              {v.name}{v.steady && <span style={{ marginLeft: '6px', fontSize: '12px', color: GREEN, fontWeight: 590 }}>steady</span>}
                            </td>
                            {glAds.months.map(m => {
                              const c = v.byMonth[m.key]
                              return (
                                <td key={m.key} onClick={c ? () => setDrill({ title: `${v.name} — ${m.label}`, period: `${v.name} · ${m.label}`, rows: c.rows, total: c.amt }) : undefined}
                                  className={c ? 'jm-click' : undefined}
                                  style={{ padding: '6px 8px', textAlign: 'right', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', color: c ? INK : '#4F6C93', cursor: c ? 'pointer' : 'default', whiteSpace: 'nowrap' }}>
                                  {c ? m0(c.amt) : '—'}
                                </td>
                              )
                            })}
                            <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontWeight: 590, color: INK, whiteSpace: 'nowrap' }}>{m0(v.total)}</td>
                          </tr>
                        ))}
                        <tr style={{ borderTop: `2px solid ${BORDER}` }}>
                          <td style={{ padding: '6px 8px', position: 'sticky', left: 0, background: CARDBG, ...lbl, color: INK }}>Monthly total</td>
                          {glAds.months.map(m => <td key={m.key} style={{ padding: '6px 8px', textAlign: 'right', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontWeight: 590, color: INK, whiteSpace: 'nowrap' }}>{m0(glAds.monthTotals[m.key] || 0)}</td>)}
                          <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontWeight: 590, color: INK }}>{m0(glAds.total)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div style={{ fontSize: '11.5px', color: MUTED, marginTop: '10px', lineHeight: 1.5 }}>“<span style={{ color: GREEN, fontWeight: 590 }}>steady</span>” = same amount every month it appears. A blank (—) means no payment that month. Scan a row across to spot a place whose amount jumps. Pulled from your General Ledger (Advertising/Marketing); “Other / uncategorized” are payments whose memo didn’t name a vendor.</div>
                </div>
              )}
              <div className="jm-stats">
                <KPI k="Ad spend / mo" v={m0(adSpend)} sub="all channels" />
                <KPI k="Return" v={m0(adRev)} sub={roasLabel(adSpend, adRev)} accent={GREEN} />
                <KPI k="Wasted" v={m0(wastedSpend)} sub="on losing channels" accent={RED} />
              </div>
              <div style={{ ...card, marginBottom: '16px', fontSize: '13px', color: MUTED, lineHeight: 1.55 }}>
                <b style={{ color: INK }}>How each sale is traced to a channel:</b> a unique promo code per channel (IG10, NJFOODIE), the Meta/Google pixel on your Shopify store, or a “how’d you hear about us?” at checkout. Channels marked <b style={{ color: AMBER }}>“est.”</b> have no code yet — their ROI is a guess.
              </div>
              {!addingA ? (
                <button className="jm-addbtn" onClick={() => setAddingA(true)} style={btn}>+ Add a channel</button>
              ) : (
                <div style={{ ...card, marginBottom: '16px' }}>
                  <div style={{ ...hd, marginBottom: '12px' }}>New ad channel</div>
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
                    <button onClick={addAd} style={{ flex: 2, background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px', ...btn }}>+ Add channel</button>
                  </div>
                </div>
              )}

              {ads.length === 0 && (
                <div style={{ ...card, color: MUTED, fontSize: '13px', marginBottom: '16px' }}>No ad channels yet — add one to track spend and return.</div>
              )}
              {ads.slice().sort((a, b) => (roasMultiplier(b.spend, b.rev) || 0) - (roasMultiplier(a.spend, a.rev) || 0)).map(a => {
                const roas = roasMultiplier(a.spend, a.rev) || 0, vd = verdict(roas), open = expanded === a.id
                return (
                  <div key={a.id} style={{ ...card, marginBottom: '10px', padding: 0, overflow: 'hidden', borderColor: open ? '#4F6C93' : BORDER }}>
                    <div onClick={() => setExpanded(open ? null : a.id)} style={{ padding: '16px 18px', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <div style={{ ...big, fontSize: '18px', color: INK }}>{a.channel}</div>
                          <div style={{ fontSize: '12.5px', color: MUTED, marginTop: '3px' }}>{m0(a.spend)} spent → {m0(a.rev)} back · <b style={{ color: vd.c }}>{roas.toFixed(1)}x{a.tracked ? '' : ' est.'}</b></div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: a.tracked ? KRAFT : AMBER, marginTop: '5px' }}><span style={{ width: '6px', height: '6px', borderRadius: '50%', background: a.tracked ? KRAFT : AMBER, flexShrink: 0 }} />{a.track}</div>
                        </div>
                        <span style={{ fontFamily: "'Inter', sans-serif", fontSize: '12px', fontWeight: 590, color: BTNT, background: vd.c, padding: '5px 12px', borderRadius: '4px' }}>{vd.t}</span>
                      </div>
                      <div style={{ marginTop: '12px', height: '8px', background: '#1D3350', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
                        <div style={{ width: `${Math.min(roas / 4 * 100, 100)}%`, background: vd.c }} />
                      </div>
                    </div>
                    {open && (
                      <div style={{ padding: '0 18px 18px', borderTop: `1px solid ${HAIR}` }}>
                        <div style={{ ...lbl, margin: '14px 0 8px' }}>Update this month</div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: '130px' }}>
                            <div style={{ fontSize: '12px', color: MUTED, marginBottom: '4px' }}>$ spent</div>
                            <input value={a.spend} onChange={e => setAdField(a.id, 'spend', e.target.value)} type="number" style={{ ...inp, width: '100%' }} />
                          </div>
                          <div style={{ flex: 1, minWidth: '130px' }}>
                            <div style={{ fontSize: '12px', color: MUTED, marginBottom: '4px' }}>$ sales driven</div>
                            <input value={a.rev} onChange={e => setAdField(a.id, 'rev', e.target.value)} type="number" style={{ ...inp, width: '100%' }} />
                          </div>
                        </div>
                        <div style={{ ...lbl, margin: '14px 0 6px' }}>How it's tracked</div>
                        <input value={a.track} onChange={e => setAdField(a.id, 'track', e.target.value)} placeholder="Promo code / pixel — leave blank if untracked" style={{ ...inp, width: '100%' }} />
                        <div style={{ display: 'flex', marginTop: '14px' }}>
                          <button onClick={() => removeAd(a.id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#F0A08C', fontSize: '13px', fontWeight: 590, cursor: 'pointer', fontFamily: "'Inter', sans-serif" }}>Delete channel</button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          )}

          {/* ===== QUICKBOOKS SYNC (drop in GL + COA) ===== */}
          {!changeScreen && tab === 'quickbooks' && (
            <>
              <div style={{ ...card, marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '4px', background: '#2CA01C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', ...big, fontSize: '19px' }}>qb</div>
                  <div>
                    <div style={{ ...big, fontSize: '18px', color: INK }}>Your books, from QuickBooks</div>
                    <div style={{ fontSize: '12.5px', color: MUTED, marginTop: '2px' }}>Read straight from QuickBooks — your statements live on the Financials tab.</div>
                  </div>
                  {glAsOf && (
                    <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                      <div style={{ ...lbl, color: MUTED }}>As of</div>
                      <div style={{ ...big, fontSize: '15px', color: INK, fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{glAsOf}</div>
                    </div>
                  )}
                </div>
                <p style={{ fontSize: '13.5px', color: MUTED, lineHeight: 1.55 }}>Your <b style={{ color: INK }}>General Ledger</b> and <b style={{ color: INK }}>Chart of Accounts</b> are read directly from QuickBooks every night — nothing to export, nothing to upload. Whatever your bookkeeper posts shows up here the next morning.</p>
              </div>

              <div style={{ ...card, marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ fontWeight: 590, color: INK, fontSize: '16px' }}>QuickBooks Online</div>
                  <div style={{ fontSize: '12.5px', color: MUTED, marginTop: '2px' }}>Connected — reads your ledger and chart of accounts every night</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', color: GREEN, marginTop: '9px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: GREEN, flexShrink: 0 }} />
                    {glTx.length.toLocaleString()} transactions · {coaTx.length} accounts
                  </div>
                </div>
              </div>

              {glPnl ? (
                <>
                  <div style={{ ...card, background: '#0B1B2F', borderColor: '#1D3350', fontSize: '12.5px', color: INK, lineHeight: 1.5, marginBottom: '14px' }}>
                    Ledger synced nightly from QuickBooks · current through <b>{glAsOf}</b> · {glPnl.rowCount.toLocaleString()} transactions · {coaTx.length} accounts. The current month is still filling in{glPnl.usedCoA ? '' : ' — and no Chart of Accounts is loaded yet, so categorization is best-guess'}.
                  </div>
                  {glPnl.unclassified.length > 0 && (
                    <div style={{ ...card, marginBottom: '14px', background: 'rgba(240,160,140,.08)', borderColor: 'rgba(240,160,140,.35)', fontSize: '12.5px', color: INK }}>
                      {glPnl.unclassified.length} account(s) not in the Chart of Accounts — import an updated CoA to categorize them: <span style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{glPnl.unclassified.map(u => u.account).join(', ')}</span>
                    </div>
                  )}
                  <button onClick={() => setTab('financials')} style={{ background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '13px 20px', ...btn }}>View P&amp;L, Balance Sheet &amp; Cash Flow →</button>
                </>
              ) : (
                <div style={{ ...card, background: 'rgba(95,211,154,.08)', borderColor: 'rgba(95,211,154,.3)', fontSize: '13.5px', color: INK, lineHeight: 1.55 }}>
                  Drop your Chart of Accounts and General Ledger in above. Your P&amp;L, Balance Sheet, and Cash Flow then live on the <b>Financials</b> tab.
                </div>
              )}
            </>
          )}

          {/* ===== FINANCIALS (real statements from the GL) ===== */}
          {!changeScreen && tab === 'financials' && (
            <>
              {!glPnl ? (
                <div style={{ ...card, background: 'rgba(95,211,154,.08)', borderColor: 'rgba(95,211,154,.3)', fontSize: '13.5px', color: INK, lineHeight: 1.55 }}>
                  No books loaded yet. Import your Chart of Accounts and General Ledger on the <b style={{ cursor: 'pointer', color: SPICE }} onClick={() => setTab('quickbooks')}>QuickBooks</b> tab, then your statements appear here.
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
                    {[['pnl', 'Profit & Loss'], ['bs', 'Balance Sheet'], ['cf', 'Cash Flow']].map(([id, label]) => (
                      <button key={id} onClick={() => setFinView(id)} style={{ background: finView === id ? BTN : CARDBG, color: finView === id ? BTNT : INK, border: `1px solid ${finView === id ? BTN : BORDER}`, borderRadius: '4px', padding: '9px 16px', ...btn }}>{label}</button>
                    ))}
                  </div>

                  <div style={{ ...card, background: '#0B1B2F', borderColor: '#1D3350', fontSize: '12px', color: INK, lineHeight: 1.5, marginBottom: '14px' }}>
                    As of <b>{glAsOf}</b> · synced nightly from QuickBooks (the current month is still filling in).
                  </div>

                  {/* ---- Profit & Loss ---- */}
                  {finView === 'pnl' && stmtA && (() => {
                    const B = stmtB
                    const cmp = !!B
                    // kind: 'income' (money in, dark), 'cost' (subtracts, shown negative in red), 'result' (green/red)
                    const fmtv = (v, kind) => (kind === 'cost' || v < 0) ? `(${m0(Math.abs(v))})` : m0(v)
                    const colv = (v, kind) => kind === 'cost' ? RED : kind === 'result' ? (v >= 0 ? GREEN : RED) : (v < 0 ? RED : INK)
                    const cells = (a, b, kind, strong) => (
                      <span style={{ display: 'flex', gap: '14px', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: strong ? '14px' : '13px' }}>
                        <span style={{ width: '104px', textAlign: 'right', color: colv(a, kind), fontWeight: strong ? 590 : 400 }}>{fmtv(a, kind)}</span>
                        {cmp && <span style={{ width: '104px', textAlign: 'right', color: colv(b, kind), fontWeight: strong ? 590 : 400 }}>{fmtv(b, kind)}</span>}
                        {cmp && (() => {
                          const chg = a - b
                          let tone = 'neutral'
                          if (chg !== 0) {
                            if (kind === 'cost') tone = Math.abs(a) > Math.abs(b) ? 'bad' : 'good'
                            else tone = chg > 0 ? 'good' : 'bad'
                          }
                          const toneColor = tone === 'good' ? GREEN : tone === 'bad' ? RED : MUTED
                          const chgText = chg === 0 ? m0(0) : `${chg >= 0 ? '+' : '-'}${m0(Math.abs(chg))}`
                          return <span data-change-tone={tone} style={{ width: '92px', textAlign: 'right', color: toneColor, fontWeight: 590 }}>{chgText}</span>
                        })()}
                      </span>
                    )
                    const [dFK, dTK] = finKeys(aFrom, aTo)
                    const consignAccts = (coaTx && coaTx.length)
                      ? coaTx.filter(c => /^Consignment Sales:/.test(c.account)).map(c => c.leaf || c.account.split(':').pop().trim())
                      : ['Aisle 9 Jackson', 'Aisle 9 Lakewood', 'Chick Chock', 'Evergreen Lakewood', 'Evergreen Monsey - 59', 'Evergreen Pomona', 'Gourmet Glatt Jackson', 'Gourmet Glatt South', "Khasky's - Snackify Deal", 'Nutmeg', 'The Cookie Corner', 'The Fishing Line', 'Vineyard North - Madison']
                    const openDrill = (title, accts) => {
                      const set = new Set(accts)
                      const rows = glTx.filter(r => r.txn_date && set.has(r.account) && r.txn_date.slice(0, 7) >= (dFK || '0') && r.txn_date.slice(0, 7) <= (dTK || '9'))
                        .sort((x, y) => x.txn_date < y.txn_date ? -1 : 1)
                      setDrill({ title, rows, total: rows.reduce((s, r) => s + (Number(r.amount) || 0), 0) })
                    }
                    const line = (label, a, b, opts = {}) => {
                      const drillable = opts.accounts && !cmp
                      return (
                        <div key={label} onClick={drillable ? () => openDrill(label, opts.accounts) : undefined} className={drillable ? 'jm-click' : undefined} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: opts.indent ? '4px 6px 4px 16px' : '6px', borderTop: opts.top ? `1px solid ${BORDER}` : 'none', borderRadius: '4px', cursor: drillable ? 'pointer' : 'default' }}>
                          <span style={{ fontSize: '13px', color: opts.indent ? MUTED : INK, fontWeight: opts.bold ? 700 : 400 }}>{label}{drillable && <span style={{ color: '#94A2B8', fontSize: '12px' }}> ›</span>}</span>
                          {cells(a, b, opts.kind, opts.bold)}
                        </div>
                      )
                    }
                    const catHeader = (key, label, a, b, kind) => (
                      <div onClick={() => setFinExpand(s => ({ ...s, [key]: !s[key] }))} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', cursor: 'pointer', borderTop: `2px solid ${BORDER}` }}>
                        <span style={{ ...lbl, color: KRAFT, display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ fontSize: '9px' }}>{finExpand[key] ? '▼' : '▶'}</span>{label}</span>
                        {cells(a, b, kind, true)}
                      </div>
                    )
                    const unionKeys = (ma, mb) => {
                      const s = new Set([...Object.keys(ma || {}), ...Object.keys(mb || {})])
                      return [...s].sort((x, y) => Math.abs(ma[y] || 0) - Math.abs(ma[x] || 0))
                    }
                    const chanLines = [
                      ['invoiced', 'Invoiced wholesale', ['Sales']],
                      ['private', 'Private / Zelle', ['Private Sales', 'Delivery Fee']],
                      ['shopify', 'Shopify (online)', ['Shopify Sales', 'Shopify Shipping Income', 'Shopify Discount']],
                      ['consignment', 'Consignment stores', consignAccts],
                      ['deposits', 'Store deposits', ['Sales of Product Income']],
                    ]
                    const cogsKeys = unionKeys(stmtA.cogs.map, B && B.cogs.map)
                    const expKeys = unionKeys(stmtA.expenses.map, B && B.expenses.map)
                    return (
                      <>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '10px' }}>
                          <span style={{ fontSize: '13px', color: MUTED }}>P&amp;L for</span>
                          <select value={aFrom} onChange={e => setFinFrom(+e.target.value)} style={{ ...inp }}>{finM.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
                          <span style={{ color: MUTED, fontSize: '13px' }}>to</span>
                          <select value={aTo} onChange={e => setFinTo(+e.target.value)} style={{ ...inp }}>{finM.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '14px' }}>
                          <label style={{ fontSize: '13px', color: MUTED, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                            <input type="checkbox" checked={finCmpOn} onChange={e => setFinCmpOn(e.target.checked)} /> compare to
                          </label>
                          {cmpOn && <>
                            <select value={bFrom} onChange={e => setFinCmpFrom(+e.target.value)} style={{ ...inp }}>{finM.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
                            <span style={{ color: MUTED, fontSize: '13px' }}>to</span>
                            <select value={bTo} onChange={e => setFinCmpTo(+e.target.value)} style={{ ...inp }}>{finM.map((m, i) => <option key={i} value={i}>{m.label}</option>)}</select>
                          </>}
                        </div>

                        <div style={{ ...card }}>
                          {cmp && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '14px', fontSize: '12px', color: MUTED, paddingBottom: '2px' }}>
                              <span style={{ width: '104px', textAlign: 'right' }}>{finRangeLabel(aFrom, aTo)}</span>
                              <span style={{ width: '104px', textAlign: 'right' }}>{finRangeLabel(bFrom, bTo)}</span>
                              <span style={{ width: '92px', textAlign: 'right' }}>change</span>
                            </div>
                          )}

                          {catHeader('income', 'Income', stmtA.income.total, B && B.income.total, 'income')}
                          {finExpand.income && chanLines.map(([k, label, accts]) => line(label, stmtA.income.channels[k], B && B.income.channels[k], { indent: true, kind: 'income', accounts: accts }))}

                          {catHeader('cogs', 'Cost of goods sold', stmtA.cogs.total, B && B.cogs.total, 'cost')}
                          {finExpand.cogs && cogsKeys.map(a => line(a, stmtA.cogs.map[a] || 0, B && (B.cogs.map[a] || 0), { indent: true, kind: 'cost', accounts: [a] }))}
                          {line('Gross profit', stmtA.gross, B && B.gross, { bold: true, top: true, kind: 'result' })}

                          {catHeader('expense', 'Operating expenses', stmtA.expenses.total, B && B.expenses.total, 'cost')}
                          {finExpand.expense && expKeys.map(a => line(a, stmtA.expenses.map[a] || 0, B && (B.expenses.map[a] || 0), { indent: true, kind: 'cost', accounts: [a] }))}

                          <div style={{ marginTop: '12px', borderTop: `2px solid ${BORDER}`, paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ ...big, fontSize: '15px', color: INK }}>Net income</span>
                            {cmp
                              ? cells(stmtA.net, B.net, 'result', true)
                              : <span style={{ ...big, fontSize: '17px', fontFamily: MONO, fontVariantNumeric: 'tabular-nums', color: stmtA.net >= 0 ? GREEN : RED }}>{stmtA.net < 0 ? `(${m0(Math.abs(stmtA.net))})` : m0(stmtA.net)}</span>}
                          </div>
                          <div style={{ marginTop: '10px', fontSize: '11.5px', color: MUTED }}>Amounts in <span style={{ color: RED }}>(red parentheses)</span> reduce profit; income and gross/net profit are shown in the white/green.</div>
                        </div>
                      </>
                    )
                  })()}

                  {/* ---- Balance Sheet ---- */}
                  {finView === 'bs' && glBS && (
                    <div style={{ ...card }}>
                      {!glBS.balanced && <div style={{ marginBottom: '10px', padding: '8px 10px', background: 'rgba(240,160,140,.08)', border: '1px solid rgba(240,160,140,.35)', borderRadius: '4px', fontSize: '12px', color: INK, lineHeight: 1.5 }}>This Balance Sheet is out of balance by <b style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{m0(glBS.check)}</b> — the nightly QuickBooks sync will re-pull; if it persists, the ledger needs a look.</div>}
                      {qbBS && (
                        <div style={{ marginBottom: '16px', paddingBottom: '14px', borderBottom: `1px solid ${BORDER}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                            <div style={{ ...lbl, color: KRAFT }}>QuickBooks balance sheet — as of {monthLabel(qbBS.month)}</div>
                            <div style={{ fontSize: '12px', color: MUTED }}>straight from QuickBooks</div>
                          </div>
                          {qbBS.sections.map(sec => (
                            <div key={sec.group} style={{ marginBottom: '10px' }}>
                              <div style={{ ...lbl, color: MUTED, margin: '8px 0 2px' }}>{sec.group}</div>
                              {sec.subgroups.map(sg => (
                                <Fragment key={sg.subgroup || 'x'}>
                                  {sg.subgroup && <div style={{ fontSize: '11.5px', color: MUTED, marginTop: '6px' }}>{sg.subgroup}</div>}
                                  {sg.accounts.map(a => <Row key={a.account} l={a.account} v={m0(a.amount)} />)}
                                </Fragment>
                              ))}
                              <Row l={`Total ${sec.group.toLowerCase()}`} v={m0(sec.total)} bold top />
                            </div>
                          ))}
                          <div style={{ marginTop: '8px', fontSize: '12px', color: qbBS.balanced ? GREEN : RED }}>
                            {qbBS.balanced ? '✓ Balanced' : 'Out of balance in QuickBooks'}
                          </div>
                          <div style={{ marginTop: '10px', padding: '8px 10px', background: Math.abs(glBS.totalAssets - qbBS.totalAssets) < 1 ? 'rgba(95,211,154,.08)' : 'rgba(240,160,140,.08)', border: `1px solid ${Math.abs(glBS.totalAssets - qbBS.totalAssets) < 1 ? 'rgba(95,211,154,.3)' : 'rgba(240,160,140,.35)'}`, borderRadius: '4px', fontSize: '12px', color: INK, lineHeight: 1.5 }}>
                            {Math.abs(glBS.totalAssets - qbBS.totalAssets) < 1
                              ? <>✓ This portal&rsquo;s ledger reconciles to QuickBooks exactly — total assets {m0(qbBS.totalAssets)} on both.</>
                              : <>Portal ledger shows {m0(glBS.totalAssets)} in assets vs {m0(qbBS.totalAssets)} in QuickBooks — a difference of <b style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{m0(glBS.totalAssets - qbBS.totalAssets)}</b>. The nightly sync will re-pull; if it persists, the ledger needs a look.</>}
                          </div>
                        </div>
                      )}

                      <div style={{ ...lbl, color: KRAFT, marginBottom: '4px' }}>Assets{qbBS ? ' — built from the ledger' : ''}</div>
                      {glBS.assets.map(a => <Row key={a.account} l={a.account} v={m0(a.amount)} />)}
                      <Row l="Total assets" v={m0(glBS.totalAssets)} bold top />

                      <div style={{ ...lbl, color: KRAFT, margin: '16px 0 4px' }}>Liabilities</div>
                      {glBS.liabilities.length ? glBS.liabilities.map(a => <Row key={a.account} l={a.account} v={m0(a.amount)} />) : <div style={{ fontSize: '12.5px', color: MUTED }}>None</div>}
                      <Row l="Total liabilities" v={m0(glBS.totalLiab)} bold top />

                      <div style={{ ...lbl, color: KRAFT, margin: '16px 0 4px' }}>Equity</div>
                      {glBS.equity.map(a => <Row key={a.account} l={a.account} v={m0(a.amount)} />)}
                      <Row l="Net income (current period)" v={m0(glBS.netIncome)} />
                      <Row l="Total equity" v={m0(glBS.totalEquity)} bold top />

                      <div style={{ marginTop: '14px', borderTop: `2px solid ${BORDER}`, paddingTop: '10px' }}>
                        <Row l="Total liabilities + equity" v={m0(glBS.totalLiabEquity)} bold />
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontSize: '12px', color: glBS.balanced ? GREEN : RED }}>
                          <span>{glBS.balanced ? '✓ Balanced (assets = liabilities + equity)' : 'Out of balance — check the ledger'}</span>
                          {!glBS.balanced && <span style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{m0(glBS.check)}</span>}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ---- Cash Flow ---- */}
                  {finView === 'cf' && glCF && (
                    <div style={{ ...card }}>
                      {glBS && !glBS.balanced && <div style={{ marginBottom: '10px', padding: '8px 10px', background: 'rgba(240,160,140,.08)', border: '1px solid rgba(240,160,140,.35)', borderRadius: '4px', fontSize: '12px', color: INK, lineHeight: 1.5 }}>The ledger is out of balance, so cash flow may be off — the nightly QuickBooks sync will re-pull.</div>}
                      <div style={{ ...lbl, color: KRAFT, marginBottom: '4px' }}>Cash flow{glAsOf ? ` — through ${glAsOf}` : ''}</div>
                      <Row l="Beginning cash" v={m0(glCF.beginningCash)} />
                      <Row l="Operating (sales, collections, expenses)" v={m0(glCF.operating)} />
                      {glCF.investing !== 0 && <Row l="Investing (equipment, assets)" v={m0(glCF.investing)} />}
                      <Row l="Financing (owner funds, card payments)" v={m0(glCF.financing)} />
                      {glCF.transfer !== 0 && <Row l="Transfers" v={m0(glCF.transfer)} />}
                      <Row l="Net change in cash" v={m0(glCF.netChange)} bold top />
                      <Row l="Ending cash" v={m0(glCF.endingCash)} bold top />
                      <div style={{ marginTop: '10px', fontSize: '11.5px', color: MUTED, lineHeight: 1.5 }}>Cash basis, from the bank account. Ending cash matches your bank balance in the books.</div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

        </main>
      </div>

      {drill && (
        <div onClick={() => setDrill(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(2,8,18,.7)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '40px 16px', zIndex: 60, overflowY: 'auto' }}>
          <div onClick={e => e.stopPropagation()} style={{ background: CARDBG, borderRadius: '4px', maxWidth: '640px', width: '100%', padding: '20px', boxShadow: '0 12px 44px rgba(0,0,0,.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' }}>
              <div style={{ ...big, fontSize: '17px', color: INK }}>{drill.title}</div>
              <button onClick={() => setDrill(null)} style={{ background: 'none', border: 'none', fontSize: '22px', color: MUTED, cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ fontSize: '12px', color: MUTED, margin: '2px 0 10px' }}>{drill.rows.length} transaction{drill.rows.length === 1 ? '' : 's'} · {drill.period || finRangeLabel(aFrom, aTo)} · total <b style={{ color: INK, fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}>{m0(drill.total)}</b></div>
            {drill.rows.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px', maxWidth: '100%' }}>
                {[
                  { key: 'date', label: drillSort.key === 'date' ? (drillSort.dir === 'desc' ? 'Date: newest' : 'Date: oldest') : 'Date' },
                  { key: 'amount', label: drillSort.key === 'amount' ? (drillSort.dir === 'desc' ? 'Amount: largest' : 'Amount: smallest') : 'Amount' },
                ].map(({ key, label }) => {
                  const active = drillSort.key === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDrillSort(s => (s.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }))}
                      style={{ background: active ? BTN : CARDBG, color: active ? BTNT : INK, border: `1px solid ${active ? BTN : BORDER}`, borderRadius: '4px', padding: '5px 10px', fontFamily: "'Inter', sans-serif", fontWeight: 590, fontSize: '12px', letterSpacing: '0.05px', cursor: 'pointer', flexShrink: 1, minWidth: 0 }}
                    >{label}</button>
                  )
                })}
              </div>
            )}
            <div style={{ maxHeight: '62vh', overflowY: 'auto' }}>
              {drill.rows.length === 0 && <div style={{ fontSize: '13px', color: MUTED }}>No transactions in this period.</div>}
              {drillRowsSorted.map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderTop: i ? `1px solid ${BORDER}` : 'none' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13px', color: INK }}>{r.name || r.txn_type || '—'}</div>
                    <div style={{ fontSize: '12px', color: MUTED, marginTop: '1px' }}>{r.txn_date}{r.description ? ' · ' + r.description : ''}</div>
                  </div>
                  <div style={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums', fontSize: '13px', whiteSpace: 'nowrap', color: INK }}>{m0(r.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div role="dialog" aria-modal="true" aria-labelledby="jm-delete-title" data-testid="consign-delete-confirm" style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(2,8,18,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ ...card, width: '100%', maxWidth: '400px', boxShadow: '0 12px 40px rgba(0,0,0,.4)' }}>
            <div id="jm-delete-title" style={{ ...big, fontSize: '18px', color: INK, marginBottom: '10px' }}>Delete this activity?</div>
            <p style={{ fontSize: '13.5px', color: MUTED, lineHeight: 1.5, marginBottom: '6px' }}>
              {deleteConfirm.dateIso ? fmtD(deleteConfirm.dateIso) + ' · ' : ''}<b style={{ color: INK }}>{deleteConfirm.label}</b>
            </p>
            <p style={{ fontSize: '12.5px', color: MUTED, lineHeight: 1.45, marginBottom: '18px' }}>This removes the log entry and rolls back its effect on sent, paid, pickup, or shelf-count totals. You can&apos;t undo this.</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" disabled={!!updBusy[deleteConfirm.partnerId]} onClick={() => setDeleteConfirm(null)} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
              <button type="button" disabled={!!updBusy[deleteConfirm.partnerId]} onClick={() => deleteLogEntry(deleteConfirm.partnerId, deleteConfirm.logId)} style={{ flex: 1, background: RED, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px', ...btn, opacity: updBusy[deleteConfirm.partnerId] ? 0.45 : 1 }}>{updBusy[deleteConfirm.partnerId] ? 'Deleting…' : 'Delete'}</button>
            </div>
          </div>
        </div>
      )}

      {renameStore && (
        <div role="dialog" aria-modal="true" aria-labelledby="jm-rename-title" data-testid="consign-rename-dialog" style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(2,8,18,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ ...card, width: '100%', maxWidth: '400px', boxShadow: '0 12px 40px rgba(0,0,0,.4)' }}>
            <div id="jm-rename-title" style={{ ...big, fontSize: '18px', color: INK, marginBottom: '12px' }}>Rename store</div>
            <p style={{ fontSize: '12.5px', color: MUTED, lineHeight: 1.45, marginBottom: '12px' }}>Updates this store&apos;s name in Jerky Munch only — QuickBooks is not changed.</p>
            <ConsignLabeledInput label="Store name" value={renameStore.name} onChange={e => { setRenameStore(v => ({ ...v, name: e.target.value })); setRenameErr('') }} type="text" autoComplete="off" />
            {renameErr && <div style={{ color: RED, fontSize: '13px', marginTop: '8px' }}>{renameErr}</div>}
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button type="button" disabled={!!updBusy[renameStore.partnerId]} onClick={() => { setRenameStore(null); setRenameErr('') }} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
              <button type="button" disabled={!!updBusy[renameStore.partnerId]} onClick={saveStoreRename} style={{ flex: 1, background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px', ...btn, opacity: updBusy[renameStore.partnerId] ? 0.45 : 1 }}>{updBusy[renameStore.partnerId] ? 'Saving…' : 'Save name'}</button>
            </div>
          </div>
        </div>
      )}

      {editLog && (
        <div role="dialog" aria-modal="true" aria-labelledby="jm-edit-title" data-testid="consign-edit-dialog" style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(2,8,18,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ ...card, width: '100%', maxWidth: '400px', boxShadow: '0 12px 40px rgba(0,0,0,.4)' }}>
            <div id="jm-edit-title" style={{ ...big, fontSize: '18px', color: INK, marginBottom: '12px' }}>Edit activity</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
              <ConsignLabeledInput label="Date" value={editLog.dateIso} onChange={e => setEditLog(v => ({ ...v, dateIso: e.target.value }))} type="date" />
              <ConsignLabeledInput
                label={editLog.type === 'pay' ? 'Check amount $' : 'Pieces'}
                value={editLog.value}
                onChange={e => setEditLog(v => ({ ...v, value: e.target.value }))}
                type="text"
                inputMode={editLog.type === 'pay' ? 'decimal' : 'numeric'}
              />
              {editLog.type === 'pay' && (
                <>
                  <label style={{ display: 'block', fontSize: '12px', color: MUTED, fontWeight: 590, margin: '10px 0' }}>
                    Payment is for
                    <select
                      data-testid="consign-edit-pay-month"
                      value={editLog.forMonth || 'none'}
                      onChange={e => setEditLog(v => ({ ...v, forMonth: e.target.value }))}
                      style={{ display: 'block', width: '100%', marginTop: '4px', padding: '10px', fontSize: '15px', border: `1px solid ${BORDER}`, borderRadius: '4px', background: CREAM, color: INK }}
                    >
                      {payMonthOptions(editLog.dateIso).map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
                    </select>
                  </label>
                  <p style={{ fontSize: '12px', color: MUTED, lineHeight: 1.45 }}>Pieces paid for recalculate from the store&apos;s price per bag when you save.</p>
                </>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" disabled={!!updBusy[editLog.partnerId]} onClick={() => setEditLog(null)} style={{ flex: 1, background: 'none', border: `1px solid ${BORDER}`, borderRadius: '4px', padding: '11px', ...btn, color: MUTED }}>Cancel</button>
              <button type="button" disabled={!!updBusy[editLog.partnerId]} onClick={saveEditLog} style={{ flex: 1, background: BTN, color: BTNT, border: 'none', borderRadius: '4px', padding: '11px', ...btn, opacity: updBusy[editLog.partnerId] ? 0.45 : 1 }}>{updBusy[editLog.partnerId] ? 'Saving…' : 'Save edit'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
