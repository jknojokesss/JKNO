#!/usr/bin/env node
/**
 * Riverside /riverside-tires — daily close + open-period ties.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  buildDailyCloseModel,
  buildDailyCloseJournal,
  assertDailyCloseTies,
} from '../components/samples/riverside/riversideDailyClose.js'
import { buildPeriodStats, salesItemsForPeriod, octoberOrdersSlice } from '../components/samples/riverside/riversideSalesItems.js'

const root = path.dirname(fileURLToPath(import.meta.url))
const dataPath = path.join(root, '../data/riverside-tires.json')
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'))

const round2 = (n) => Math.round(n * 100) / 100

const failures = []
const ok = (label, cond) => {
  if (!cond) failures.push(label)
  else console.log('ok', label)
}

const AS_OF = data.meta.as_of
const WEEK_START = data.meta.week_start
const orders = data.orders.map((o) => ({ ...o, profit: o.sale - o.cost }))

const inPeriod = (o, period) => {
  if (period === '7d') return o.date >= WEEK_START && o.date <= AS_OF
  if (period === 'month') return o.date.slice(0, 7) === AS_OF.slice(0, 7) && o.date <= AS_OF
  return true
}

const totalsOf = (rows) => ({
  sale: rows.reduce((s, o) => s + o.sale, 0),
  tickets: rows.length,
})

const monthTotals = totalsOf(orders.filter((o) => inPeriod(o, 'month')))
const weekTotals = totalsOf(orders.filter((o) => inPeriod(o, '7d')))

ok('header Dec 2026', data.meta.sample_header === 'Sample — fictitious numbers · as of Dec 2026')
ok('as of Dec 12', AS_OF === '2026-12-12')
ok('no order after as_of', orders.every((o) => o.date <= AS_OF))
ok('open month sales 7037', Math.abs(monthTotals.sale - 7037) < 0.01)
ok('open month tickets 22', monthTotals.tickets === 22)
ok('last 7d matches month sales', Math.abs(weekTotals.sale - monthTotals.sale) < 0.01)
ok('last 7d matches month tickets', weekTotals.tickets === monthTotals.tickets)

const { model, errors } = assertDailyCloseTies(data, orders, monthTotals)
ok('daily close Dec 7-12', model.days.length === 6 && model.days[0].date === '2026-12-07' && model.days[5].date === '2026-12-12')
ok('daily close assert bundle', errors.length === 0)
if (errors.length) console.error(errors)

ok('daily register sum', Math.abs(model.totalRegister - monthTotals.sale) < 0.02)
ok('daily ticket sum', model.totalTickets === monthTotals.tickets)

const shorts = model.days.filter((d) => d.status === 'Short')
const overs = model.days.filter((d) => d.status === 'Over')
ok('has short day', shorts.length >= 1)
ok('has over day', overs.length >= 1)
ok('mostly balanced', model.days.filter((d) => d.status === 'Balanced').length >= model.days.length - 2)

model.days.forEach((day) => {
  const je = buildDailyCloseJournal(day)
  ok(`JE balanced ${day.date}`, Math.abs(je.debitTotal - je.creditTotal) < 0.02)
  ok(`JE sales ${day.date}`, Math.abs(je.salesCredits - je.registerSales) < 0.05)
  const visibleOs = Math.round((day.cashDrawer.cashToDeposit + day.cardBatch.batchTotal - day.registerSales) * 100) / 100
  ok(`visible over/short ${day.date}`, Math.abs(visibleOs - day.overShort) < 0.02)
  ok(`list cash is deposit ${day.date}`, Math.abs(day.cashDrawer.cashToDeposit - (day.cashDrawer.cashCounted - day.cashDrawer.startingCash)) < 0.02)
  const { tires, service, other, tax } = day.salesSplit
  const taxable = round2(tires + service + other)
  ok(`split sums ${day.date}`, Math.abs(taxable + tax - day.registerSales) < 0.02)
  ok(`tax is 7% ${day.date}`, tax === round2(taxable * 0.07))
  const osLine = je.lines.find((l) => l.account === 'Cash over / short')
  if (day.status === 'Short') ok(`JE short line ${day.date}`, osLine && osLine.debit > 0)
  if (day.status === 'Over') ok(`JE over line ${day.date}`, osLine && osLine.credit > 0)
  if (day.status === 'Balanced') ok(`JE no os line ${day.date}`, !osLine)
})

const buildPlNet = (keys) => {
  const sections = { income: [], cogs: [], expense: [] }
  keys.forEach((k) => {
    ;['income', 'cogs', 'expense'].forEach((sec) => {
      ;(data.pl_by_month[k]?.[sec] || []).forEach((l) => {
        const hit = sections[sec].find((x) => x.label === l.label)
        if (hit) hit.amount += l.amount
        else sections[sec].push({ label: l.label, amount: l.amount })
      })
    })
  })
  const inc = round2(sections.income.reduce((s, l) => s + l.amount, 0))
  const cogs = round2(sections.cogs.reduce((s, l) => s + l.amount, 0))
  const exp = round2(sections.expense.reduce((s, l) => s + l.amount, 0))
  return round2(inc - cogs - exp)
}

const closedKeys = data.monthly.map((m) => m.month)
const profitByMonthTotal = round2(data.monthly.reduce((s, m) => s + m.profit, 0))
const plJanSepNet = buildPlNet(closedKeys)
ok('P&L net Jan-Sep = profit-by-month total', plJanSepNet === profitByMonthTotal)

const portalSrc = fs.readFileSync(path.join(root, '../components/samples/riverside/RiversideTiresPortal.js'), 'utf8')
const utilsSrc = fs.readFileSync(path.join(root, '../components/samples/riverside/riversideUtils.js'), 'utf8')
const portalNoTemplates = portalSrc.replace(/\$\{[^}]+\}/g, '')
ok('Riverside no accounting paren ($', !/\(\$/.test(portalNoTemplates))
ok('Riverside paren helper uses minus', /-\$\{fmt0\(-n\)\}/.test(utilsSrc))
ok('Riverside fmtInt exported', /export const fmtInt/.test(utilsSrc))
ok('Riverside portal imports fmtInt', /fmtInt/.test(portalSrc) && /riversideUtils/.test(portalSrc))
const fmtInt = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(n))
ok('Riverside fmtInt thousands', fmtInt(4765) === '4,765' && fmtInt(1616) === '1,616')
const riversideBareCountPatterns = [
  [/\{t\.units\}/, 't.units in JSX'],
  [/\{s\.onHand\}/, 's.onHand in JSX'],
  [/\{topSixUnits\}/, 'topSixUnits in JSX'],
  [/\{x\.tiresSold\}/, 'tiresSold in JSX'],
  [/\{r\.qty\}/, 'order qty in JSX'],
  [/value=\{String\(stats/, 'String(stats…) KPI'],
  [/value=\{String\(units\)/, 'String(units) KPI'],
  [/value=\{String\(t\.tickets\)/, 'String(t.tickets) KPI'],
  [/value=\{String\(reg\.tickets\)/, 'String(reg.tickets) detail'],
  [/value=\{String\(m\.tiresSold\)/, 'String(m.tiresSold) strip'],
  [/value=\{String\(allStockRows/, 'String(allStockRows…) detail'],
  [/title: String\(stats\?\.unitsSold/, 'unitsSold detail title'],
  [/\$\{t\.units\} units/, 'template t.units units'],
  [/\$\{hit\.units\} units/, 'template hit.units units'],
  [/\$\{topSixUnits\} units/, 'template topSixUnits units'],
  [/\$\{s\.onHand\} /, 'template s.onHand'],
  [/\{t\.tickets\} tickets/, 't.tickets tickets line'],
]
for (const [re, label] of riversideBareCountPatterns) {
  ok(`Riverside UI no bare count (${label})`, !re.test(portalSrc))
}

const augTop = data.top_tire_sizes_aug.map((t) => t.units).join(',')
const sepTop = data.top_tire_sizes_sep.map((t) => t.units).join(',')
ok('Sep top sizes differ from Aug', augTop !== sepTop)
ok('Sep sales items month present', Array.isArray(data.sales_items_by_month?.['2026-09']))
const sepItemsRev = round2(data.sales_items_by_month['2026-09'].reduce((s, i) => s + i.revenue, 0))
ok('Sep items revenue = Sep month', sepItemsRev === data.monthly.find((m) => m.month === '2026-09').revenue)

const closedMonths = data.monthly
const closedRev = round2(closedMonths.reduce((s, m) => s + m.revenue, 0))
const octOrders = octoberOrdersSlice(data.orders, AS_OF)
const octRev = round2(octOrders.reduce((s, o) => s + o.sale, 0))
const allStats = buildPeriodStats({
  periodStats: data.period_stats,
  salesItemsByMonth: data.sales_items_by_month,
  monthly: closedMonths,
  orders: data.orders,
  asOf: AS_OF,
  periodKey: 'all',
  lastClosedMonth: closedMonths[closedMonths.length - 1].month,
  fallbackAug: data.sales_items_aug,
})
const allItems = salesItemsForPeriod({
  salesItemsByMonth: data.sales_items_by_month,
  orders: data.orders,
  asOf: AS_OF,
  periodKey: 'all',
  fallbackAug: data.sales_items_aug,
})
const allUnits = allItems.reduce((s, i) => s + i.units, 0)
const allItemRev = round2(allItems.reduce((s, i) => s + i.revenue, 0))
ok('All time revenue = closed months + October', allStats.revenue === round2(closedRev + octRev))
ok('All time units = item rollup', allStats.unitsSold === allUnits)
ok('All time units need thousands sep', allStats.unitsSold >= 1000 && fmtInt(allStats.unitsSold).includes(','))
ok('All time item revenue ties stats revenue', Math.abs(allItemRev - allStats.revenue) < 0.02)
ok('portal label Overview not Dashboard', !/label:\s*'Dashboard'/.test(portalSrc))
ok('no Ask tab in NAV', !/label:\s*'Ask'/.test(utilsSrc))
ok('no Ask tab UI', !/AskTab|tab === 'ai'|buildAskAnswers/.test(portalSrc))
ok('no ask data key', !data.ask)

const samplePaths = [
  path.join(root, '../data/riverside-tires.json'),
  path.join(root, '../components/samples/riverside'),
  path.join(root, '../components/samples/mrDipz'),
  path.join(root, '../components/samples/popinsanity'),
  path.join(root, '../components/samples/closeoutExplosion'),
  path.join(root, '../components/samples/aufschnitt'),
  path.join(root, '../data/primal-krisp.json'),
  path.join(root, '../components/samples/PrimalKrispPortal.js'),
]
const collect = (p) => {
  if (!fs.existsSync(p)) return []
  const st = fs.statSync(p)
  if (st.isFile()) return [p]
  const out = []
  for (const ent of fs.readdirSync(p, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue
    const child = path.join(p, ent.name)
    if (ent.isDirectory()) out.push(...collect(child))
    else if (/\.(js|json)$/.test(ent.name)) out.push(child)
  }
  return out
}
let mulFound = false
for (const fp of samplePaths.flatMap(collect)) {
  if (fs.readFileSync(fp, 'utf8').includes('×')) mulFound = true
}
ok('sample pages no multiplication sign', !mulFound)

const periodKeys = ['all', ...closedMonths.map((m) => m.month)]
for (const pk of periodKeys) {
  const stats = buildPeriodStats({
    periodStats: data.period_stats,
    salesItemsByMonth: data.sales_items_by_month,
    monthly: closedMonths,
    orders: data.orders,
    asOf: AS_OF,
    periodKey: pk,
    lastClosedMonth: closedMonths[closedMonths.length - 1].month,
    fallbackAug: data.sales_items_aug,
  })
  const items = salesItemsForPeriod({
    salesItemsByMonth: data.sales_items_by_month,
    orders: data.orders,
    asOf: AS_OF,
    periodKey: pk,
    fallbackAug: data.sales_items_aug,
  })
  const sumUnits = items.reduce((s, i) => s + i.units, 0)
  ok(`sales items units card ${pk}`, stats.unitsSold === sumUnits, `${stats.unitsSold} vs ${sumUnits}`)
}

// every closed month ties on every screen that shows a check mark
for (const m of closedMonths) {
  const pl = data.pl_by_month[m.month]
  const sec = (k) => round2(pl[k].reduce((s, l) => s + l.amount, 0))
  ok(`P&L sections = month card ${m.month}`, sec('income') === m.revenue && sec('cogs') === m.cogs && sec('expense') === m.opex)
  for (const k of ['income', 'cogs', 'expense']) {
    for (const l of pl[k]) {
      if (!l.drill?.length) continue
      ok(`drill sums to line ${m.month} ${l.label}`, Math.abs(l.drill.reduce((s, d) => s + d.amount, 0) - l.amount) < 1)
      ok(`drill dated in month ${m.month} ${l.label}`, l.drill.every((d) => d.date.startsWith(m.month)))
    }
  }
  const bs = data.balance_sheet[m.month]
  const tot = (rows) => round2(rows.reduce((s, r) => s + r.amount, 0))
  ok(`balance sheet balances ${m.month}`, Math.abs(tot(bs.assets) - tot(bs.liabilities) - tot(bs.equity)) < 0.01)
  const cf = data.cash_flow[m.month]
  const cfSum = round2([...cf.operating, ...cf.investing, ...cf.financing].reduce((s, l) => s + l.amount, 0))
  ok(`cash flow foots ${m.month}`, cfSum === cf.netChange && round2(cf.cashStart + cf.netChange) === cf.cashEnd)
  ok(`checking = ending cash ${m.month}`, bs.assets.find((a) => a.label === 'Business checking').amount === cf.cashEnd)
  ok(`inventory = stock value ${m.month}`, bs.assets.find((a) => a.label === 'Inventory').amount === round2(data.stock_by_month[m.month].rows.reduce((s, r) => s + r.value, 0)))
}
for (let i = 1; i < closedMonths.length; i++) {
  ok(`cash carries ${closedMonths[i].month}`, data.cash_flow[closedMonths[i].month].cashStart === data.cash_flow[closedMonths[i - 1].month].cashEnd)
}
const lastTag = closedMonths[closedMonths.length - 1].label.toLowerCase()
const lastM = closedMonths[closedMonths.length - 1]
ok('last closed month has its mix, sizes and tire totals', !!data[`sales_mix_${lastTag}`] && !!data[`top_tire_sizes_${lastTag}`] && !!data[`${lastTag}_tire_sales`])
ok('mix = month revenue', round2(data[`sales_mix_${lastTag}`].reduce((s, x) => s + x.revenue, 0)) === lastM.revenue)
ok('tires sold = tire totals', data[`${lastTag}_tire_sales`].tires_sold_units === lastM.tiresSold)
ok('top six tie', round2(data[`top_tire_sizes_${lastTag}`].reduce((s, t) => s + t.revenue, 0)) === data[`${lastTag}_tire_sales`].top_six_revenue)
ok('YTD revenue = months', data.ytd_revenue === closedRev)
ok('YTD accounts income = YTD revenue', round2(data.accounts_ytd.income.reduce((s, l) => s + l.amount, 0)) === closedRev)
ok('all-time cash flow net income = profit by month', data.cash_flow.all.operating.find((l) => l.label === 'Net income').amount === profitByMonthTotal)
ok('all-time cash ends where the last month ends', data.cash_flow.all.cashEnd === data.cash_flow[lastM.month].cashEnd)
ok('open month follows the last closed month', AS_OF.slice(0, 7) > lastM.month && Number(AS_OF.slice(5, 7)) === Number(lastM.month.slice(5, 7)) + 1)

if (failures.length) {
  console.error('FAILED:', failures)
  process.exit(1)
}
console.log('riverside-tires feature checks passed.', {
  days: model.days.length,
  register: model.totalRegister,
  tickets: model.totalTickets,
  plJanSepNet,
  profitByMonthTotal,
  allTimeRevenue: allStats.revenue,
  allTimeUnits: allStats.unitsSold,
  closedRev,
  octRev,
})
