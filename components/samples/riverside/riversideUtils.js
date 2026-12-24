export const THEME = { side: '#050F1C', border: '#1D3350', accent: '#1D3350', content: '#081627' }
export const C = {
  paper: '#081627',
  card: '#0E2138',
  ink: '#F3F6FB',
  sub: '#A6B5CA',
  muted: '#94A2B8',
  hair: '#1D3350',
  line: 'rgba(170,200,255,.10)',
  red: '#F0A08C',
  green: '#5FD39A',
  neg: '#F0A08C',
}

export const ui = "'Inter', system-ui, sans-serif"
/** Headings use the same face as body (no condensed / display fonts). */
export const head = ui
export const mono = ui

export const fmtC = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
export const fmt0 = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const intFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export const fmtInt = (n) => intFormatter.format(Math.round(n))
export const pct = (n) => `${Number(n).toFixed(1)}%`

/** Revenue / profit up = green; expense up = red. */
export function deltaColor(delta, { cost = false } = {}) {
  if (delta == null || Math.abs(delta) < 0.005) return C.muted
  if (cost) return delta > 0 ? C.neg : C.green
  return delta > 0 ? C.green : C.neg
}

export const fmtDate = (iso) => {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' }).format(
    new Date(`${iso}T12:00:00.000Z`),
  )
}

export const paren = (n) => (n < 0 ? `-${fmt0(-n)}` : fmt0(n))
export const parenC = (n) => (n < 0 ? `-${fmtC(-n)}` : fmtC(n))

export function TieMark() {
  return null
}

export const hcell = (align = 'left') => ({
  padding: '7px 12px',
  fontSize: 'var(--fs-s,12px)',
  color: C.muted,
  background: '#0B1B2F',
  fontWeight: 400,
  letterSpacing: '0',
  textTransform: 'none',
  borderBottom: `1px solid ${C.hair}`,
  fontFamily: ui,
  textAlign: align,
})

export const cell = (align = 'left', extra = {}) => ({
  padding: '9px 12px',
  borderBottom: `1px solid ${C.line}`,
  color: C.ink,
  fontSize: 'var(--fs-s,12px)',
  fontFamily: ui,
  textAlign: align,
  ...extra,
})

export const panel = { background: C.card, border: `1px solid ${C.hair}`, padding: '18px 20px', marginBottom: 20, borderRadius: 0 }

export const NAV = [
  { id: 'dashboard', label: 'Overview', title: 'Overview' },
  { id: 'financials', label: 'Financials', title: 'Financials' },
  { id: 'inventory', label: 'Sales & Items', title: 'Sales & Items' },
  { id: 'orders', label: 'Orders', title: 'Orders' },
  { id: 'stock', label: 'Stock', title: 'Stock on Hand' },
]
