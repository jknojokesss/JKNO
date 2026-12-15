/**
 * Roll the Riverside Tires sample forward so it reads as current.
 *
 * Why this exists: the sample sat on "October in progress" into mid-December and looked
 * abandoned. The earlier one-off that added September (add-riverside-september.mjs) scaled
 * August by a ratio and left loose ends: September's drill dates were still August dates,
 * its balance sheet was 44.70 out of balance, cash started from the wrong month, and the
 * year-to-date accounts and all-time cash flow stopped at August.
 *
 * This script rebuilds September and adds October and November from August (the last
 * hand-built, whole-dollar month), then moves the open month to December. Everything a
 * screen ties out is derived here from one spec per month so the ties cannot drift:
 *   - profit and loss lines and their weekly drill rows sum to the month card
 *   - sales mix = item categories = month revenue; top six tie to the tire totals
 *   - balance sheet balances; checking = cash flow ending cash; inventory = stock value
 *   - year-to-date accounts, all-time cash flow and period stats are sums of the months
 *
 * Safe to re-run: it always rebuilds from August.
 *   node scripts/riverside-roll-forward.mjs && node scripts/check-riverside-tires-feature.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const file = path.join(root, 'data/riverside-tires.json')
const data = JSON.parse(fs.readFileSync(file, 'utf8'))

const BASE = '2026-08'
const clone = (o) => JSON.parse(JSON.stringify(o))
const sum = (rows, key = 'amount') => rows.reduce((s, r) => s + r[key], 0)

/** Open month: last six trading days, Monday to Saturday. */
const OPEN = { asOf: '2026-12-12', weekStart: '2026-12-06', header: 'Sample — fictitious numbers · as of Dec 2026' }
const OPEN_SHIFT_DAYS = 56 // Oct 12-17 -> Dec 7-12, weekdays preserved

const SPECS = [
  {
    month: '2026-09', label: 'SEP', tag: 'sep', bsLabel: 'Sep 30, 2026',
    revenue: 37500, cogs: 14550, opex: 9200, profit: 13750,
    newTireUnits: 187, usedTireUnits: 79, ticketCount: 107,
    topUnits: [45, 29, 24, 21, 19, 19], otherNewUnits: [8, 8, 8, 6],
    stock: { '235/65/17': 2 },
    cashChange: 350, arChange: 60, apChange: 140, equipment: -500,
  },
  {
    month: '2026-10', label: 'OCT', tag: 'oct', bsLabel: 'Oct 31, 2026',
    revenue: 38200, cogs: 14820, opex: 9380, profit: 14000,
    newTireUnits: 190, usedTireUnits: 80, ticketCount: 109,
    topUnits: [43, 31, 25, 20, 20, 20], otherNewUnits: [8, 9, 8, 6],
    stock: { '225/60/17': -3, '205/55/16': 2 },
    cashChange: 300, arChange: -90, apChange: -210, equipment: -400,
  },
  {
    month: '2026-11', label: 'NOV', tag: 'nov', bsLabel: 'Nov 30, 2026',
    revenue: 39400, cogs: 15250, opex: 9550, profit: 14600,
    newTireUnits: 198, usedTireUnits: 82, ticketCount: 113,
    topUnits: [47, 32, 26, 22, 19, 21], otherNewUnits: [9, 8, 8, 6],
    stock: { '235/65/17': 3, '205/55/16': 1 },
    cashChange: 400, arChange: 130, apChange: 320, equipment: -600,
  },
]

/** Scale whole-dollar parts to an exact whole-dollar target; the remainder lands on the last part. */
function scaleTo(values, target) {
  const cur = values.reduce((s, v) => s + v, 0)
  const out = values.map((v) => Math.round((v * target) / cur))
  out[out.length - 1] += target - out.reduce((s, v) => s + v, 0)
  return out
}

const monthDays = (key) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}
const inMonth = (iso, key) => `${key}-${String(Math.min(Number(iso.slice(8, 10)), monthDays(key))).padStart(2, '0')}`
const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// ---- start from a clean slate: drop anything a previous run (or the September one-off) added
const baseIdx = data.monthly.findIndex((m) => m.month === BASE)
data.monthly = data.monthly.slice(0, baseIdx + 1)
for (const key of ['pl_by_month', 'balance_sheet', 'cash_flow', 'stock_by_month', 'sales_items_by_month', 'period_stats']) {
  for (const k of Object.keys(data[key])) if (/^\d{4}-\d{2}$/.test(k) && k > BASE) delete data[key][k]
}
for (const s of SPECS) {
  delete data[`sales_mix_${s.tag}`]
  delete data[`top_tire_sizes_${s.tag}`]
  delete data[`${s.tag}_tire_sales`]
  delete data[`equity_summary_${s.tag}`]
}

const aug = {
  monthly: data.monthly[baseIdx],
  pl: data.pl_by_month[BASE],
  mix: data.sales_mix_aug,
  items: data.sales_items_by_month[BASE],
  top: data.top_tire_sizes_aug,
  stats: data.period_stats[BASE],
}

let prevKey = BASE
for (const s of SPECS) {
  if (s.revenue - s.cogs - s.opex !== s.profit) throw new Error(`${s.month}: revenue - costs != profit`)
  const prev = { bs: data.balance_sheet[prevKey], cf: data.cash_flow[prevKey], stock: data.stock_by_month[prevKey] }

  data.monthly.push({
    month: s.month, label: s.label, revenue: s.revenue, cogs: s.cogs, opex: s.opex, profit: s.profit,
    tiresSold: s.newTireUnits + s.usedTireUnits, newTireUnits: s.newTireUnits, usedTireUnits: s.usedTireUnits,
    ticketCount: s.ticketCount,
  })

  // profit and loss: each section scaled to the month card, each line's weekly rows scaled to the line
  const pl = clone(aug.pl)
  for (const [sec, target] of [['income', s.revenue], ['cogs', s.cogs], ['expense', s.opex]]) {
    const amounts = scaleTo(pl[sec].map((l) => l.amount), target)
    pl[sec].forEach((l, i) => {
      l.amount = amounts[i]
      if (l.drill?.length) {
        const parts = scaleTo(l.drill.map((d) => d.amount), l.amount)
        l.drill = l.drill.map((d, j) => ({ ...d, date: inMonth(d.date, s.month), amount: parts[j] }))
      }
    })
  }
  pl.gross = s.revenue - s.cogs
  pl.net = s.profit
  data.pl_by_month[s.month] = pl

  // sales mix (whole dollars, remainder on New Tires)
  const mixRev = scaleTo(aug.mix.map((m) => m.revenue).reverse(), s.revenue).reverse()
  const mix = aug.mix.map((m, i) => ({ ...m, revenue: mixRev[i], pct: Math.round((mixRev[i] / s.revenue) * 1000) / 10 }))
  data[`sales_mix_${s.tag}`] = mix
  const mixOf = (name) => mix.find((m) => m.name === name).revenue

  // items: units from the spec, new-tire dollars scaled to the mix, everything else straight from the mix
  const newTireItems = aug.items.filter((i) => i.category === 'New tire')
  const units = [...s.topUnits, ...s.otherNewUnits]
  if (units.length !== newTireItems.length) throw new Error('new tire item count changed')
  if (units.reduce((a, b) => a + b, 0) !== s.newTireUnits) throw new Error(`${s.month}: new tire units do not add up`)
  const rawRev = newTireItems.map((it, i) => Math.round(units[i] * it.unitPrice))
  // remainder on the first (largest) size, so reverse in and out
  const newRev = scaleTo([...rawRev].reverse(), mixOf('New Tires')).reverse()
  const f = s.revenue / aug.monthly.revenue
  const items = aug.items.map((it) => {
    const idx = newTireItems.indexOf(it)
    let u = it.units
    let rev = it.revenue
    if (idx >= 0) { u = units[idx]; rev = newRev[idx] }
    else if (it.category === 'Used tire') { u = s.usedTireUnits; rev = mixOf('Used Tires') }
    else if (it.category === 'Service') { u = Math.round(it.units * f); rev = mixOf('Service & Repair') }
    else { u = Math.round(it.units * f); rev = mixOf('Other') }
    return { ...it, units: u, revenue: rev, unitPrice: Math.round((rev / u) * 100) / 100 }
  })
  if (sum(items, 'revenue') !== s.revenue) throw new Error(`${s.month}: items do not sum to revenue`)
  data.sales_items_by_month[s.month] = items

  const top = aug.top.map((t, i) => {
    const it = items.find((x) => x.item === t.size)
    return { rank: i + 1, size: t.size, units: it.units, revenue: it.revenue }
  })
  data[`top_tire_sizes_${s.tag}`] = top
  data[`${s.tag}_tire_sales`] = {
    new_tire_revenue: mixOf('New Tires'),
    used_tire_revenue: mixOf('Used Tires'),
    new_tire_units: s.newTireUnits,
    used_tire_units: s.usedTireUnits,
    tire_revenue_total: mixOf('New Tires') + mixOf('Used Tires'),
    tires_sold_units: s.newTireUnits + s.usedTireUnits,
    top_six_revenue: sum(top, 'revenue'),
    top_six_units: sum(top, 'units'),
  }

  data.period_stats[s.month] = {
    revenue: s.revenue, unitsSold: sum(items, 'units'), uniqueItems: items.length, ticketCount: s.ticketCount,
  }

  // stock snapshot: last month's shelf plus this month's net change
  const stock = clone(prev.stock)
  stock.label = s.bsLabel
  let stockChange = 0
  for (const [size, delta] of Object.entries(s.stock)) {
    const row = stock.rows.find((r) => r.size === size)
    if (!row) throw new Error(`${s.month}: no stock row ${size}`)
    row.onHand += delta
    row.value = row.onHand * row.unitCost
    stockChange += delta * row.unitCost
  }
  data.stock_by_month[s.month] = stock

  // cash flow, then a balance sheet that follows from it
  const draw = s.cashChange + stockChange + s.arChange - (s.apChange + s.equipment) - s.profit
  const cf = {
    operating: [
      { label: 'Net income', amount: s.profit },
      { label: 'Accounts receivable change', amount: -s.arChange },
      { label: 'Inventory change', amount: -stockChange },
      { label: 'Accounts payable change', amount: s.apChange },
    ],
    investing: [{ label: 'Shop equipment', amount: s.equipment }],
    financing: [{ label: 'Owner draw', amount: draw }],
    cashStart: prev.cf.cashEnd,
    cashEnd: prev.cf.cashEnd + s.cashChange,
    netChange: s.cashChange,
  }
  if (sum(cf.operating) + sum(cf.investing) + sum(cf.financing) !== s.cashChange) throw new Error(`${s.month}: cash flow does not foot`)
  data.cash_flow[s.month] = cf

  const bs = clone(prev.bs)
  bs.label = s.bsLabel
  const line = (rows, label) => rows.find((r) => r.label.startsWith(label))
  line(bs.assets, 'Business checking').amount = cf.cashEnd
  line(bs.assets, 'Inventory').amount = sum(stock.rows, 'value')
  line(bs.assets, 'Accounts receivable').amount += s.arChange
  line(bs.liabilities, 'Accounts payable').amount += s.apChange
  const tax = line(bs.liabilities, 'Sales tax payable')
  const newTax = Math.round((data.balance_sheet[BASE].liabilities.find((r) => r.label.startsWith('Sales tax')).amount * s.revenue) / aug.monthly.revenue)
  const taxChange = newTax - tax.amount
  tax.amount = newTax
  line(bs.liabilities, 'Credit cards').amount += s.equipment - taxChange
  line(bs.equity, 'Net income').amount += s.profit
  line(bs.equity, 'Owner draws').amount += draw
  const off = sum(bs.assets) - sum(bs.liabilities) - sum(bs.equity)
  if (off !== 0) throw new Error(`${s.month}: balance sheet off by ${off}`)
  data.balance_sheet[s.month] = bs

  data[`equity_summary_${s.tag}`] = {
    opening: line(bs.equity, 'Opening equity').amount,
    net_income_ytd: line(bs.equity, 'Net income').amount,
    owner_draws_ytd: -line(bs.equity, 'Owner draws').amount,
    total: sum(bs.equity),
  }
  prevKey = s.month
}

// ---- totals that are sums of the closed months
const months = data.monthly.map((m) => m.month)
data.ytd_revenue = sum(data.monthly, 'revenue')

const rollUp = (sec) => {
  const out = []
  for (const k of months) {
    for (const l of data.pl_by_month[k][sec]) {
      let hit = out.find((x) => x.label === l.label)
      if (!hit) { hit = { label: l.label, amount: 0, drill: [] }; out.push(hit) }
      hit.amount += l.amount
      hit.drill.push(...(l.drill || []))
    }
  }
  return out
}
data.accounts_ytd = { income: rollUp('income'), expense: rollUp('expense') }

const cfAll = { operating: [], investing: [], financing: [] }
for (const k of months) {
  for (const sec of Object.keys(cfAll)) {
    for (const l of data.cash_flow[k][sec]) {
      const hit = cfAll[sec].find((x) => x.label === l.label)
      if (hit) hit.amount += l.amount
      else cfAll[sec].push({ ...l })
    }
  }
}
cfAll.cashStart = data.cash_flow[months[0]].cashStart
cfAll.cashEnd = data.cash_flow[months[months.length - 1]].cashEnd
cfAll.netChange = cfAll.cashEnd - cfAll.cashStart
data.cash_flow.all = cfAll

const allItems = []
for (const k of months) {
  for (const it of data.sales_items_by_month[k] || []) {
    const hit = allItems.find((x) => x.item === it.item)
    if (hit) { hit.units += it.units; hit.revenue += it.revenue }
    else allItems.push({ ...it })
  }
}
allItems.forEach((it) => { it.unitPrice = Math.round((it.revenue / it.units) * 100) / 100 })
data.sales_items_by_month.all = allItems
data.period_stats.all = {
  revenue: data.ytd_revenue,
  unitsSold: months.reduce((s, k) => s + data.period_stats[k].unitsSold, 0),
  uniqueItems: 13,
  ticketCount: sum(data.monthly, 'ticketCount'),
}

// ---- open month: same six trading days, moved to December
if (data.meta.as_of !== OPEN.asOf) {
  data.orders.forEach((o) => { o.date = addDays(o.date, OPEN_SHIFT_DAYS) })
  data.daily_close.adjustments = Object.fromEntries(
    Object.entries(data.daily_close.adjustments).map(([k, v]) => [addDays(k, OPEN_SHIFT_DAYS), v]),
  )
  data.meta.as_of = OPEN.asOf
  data.meta.week_start = OPEN.weekStart
  data.meta.sample_header = OPEN.header
}

fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
console.log('Riverside rolled forward', {
  closed: `${months[0]} to ${months[months.length - 1]}`,
  ytdRevenue: data.ytd_revenue,
  ytdProfit: sum(data.monthly, 'profit'),
  cashEnd: cfAll.cashEnd,
  open: data.meta.as_of,
})
