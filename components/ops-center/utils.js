import { OPS_SAMPLE } from '../../data/ops-center-sample.js'

const sum = (rows, key) => rows.reduce((s, r) => s + (Number(r[key]) || 0), 0)

export const total = sum

/** Whole dollars: nobody plans cash in cents. */
export function money(n) {
  const v = Math.round(Number(n) || 0)
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US')
}

/** "2026-12-17" to "Dec 17". Built from the text, so the server and the browser always agree. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const day = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`
export const monthYear = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`

export const BILL_MONTHS = [
  { key: '2026-12', label: 'December' },
  { key: '2027-01', label: 'January' },
  { key: '2027-02', label: 'February' },
]

/** Bills added up by the week they are due, Sunday to Saturday. */
export function billsByWeek(payables = OPS_SAMPLE.payables) {
  const weeks = new Map()
  const first = Date.UTC(2026, 11, 13)
  const last = Math.max(...payables.map((p) => Date.parse(p.due)))
  for (let t = first; t <= last; t += 7 * 86400000) {
    weeks.set(new Date(t).toISOString().slice(0, 10), { amount: 0, count: 0 })
  }
  for (const p of payables) {
    const w = weeks.get(weekOf(p.due))
    w.amount += p.amount
    w.count += 1
  }
  return [...weeks].map(([start, w]) => ({ start, ...w }))
}

export function weekOf(iso) {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getUTCDay() * 86400000).toISOString().slice(0, 10)
}

/**
 * One cash picture through February: cash + money coming in - what is going
 * out. Shared by the desk and the hub. Loan and mortgage balances are debt, not
 * cash leaving this quarter, so only the January and February payments count;
 * the buildings' rent is in because their mortgages are.
 */
export function runwaySummary() {
  const cash = sum(OPS_SAMPLE.banks, 'balance')
  const incoming = [
    ...OPS_SAMPLE.incoming,
    { item: "The owner's buildings: rent, Jan and Feb", amount: sum(OPS_SAMPLE.buildings, 'rent') * 2 },
  ]
  const outgoing = [
    ...BILL_MONTHS.map((m) => ({
      item: `Bills due in ${m.label}`,
      amount: sum(OPS_SAMPLE.payables.filter((p) => p.due.startsWith(m.key)), 'amount'),
    })),
    { item: 'Loan payments, Jan and Feb', amount: sum(OPS_SAMPLE.shortTermLoans, 'monthly') * 2 },
    { item: 'Mortgage payments, Jan and Feb', amount: sum(OPS_SAMPLE.obligations, 'payment') * 2 },
    ...OPS_SAMPLE.purchaseOrders,
  ]
  const totalIn = sum(incoming, 'amount')
  const totalOut = sum(outgoing, 'amount')
  return { cash, incoming, outgoing, totalIn, totalOut, left: cash + totalIn - totalOut }
}
