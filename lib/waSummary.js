// ── the automatic daily summary ──────────────────────────────────────────
// SERVER-SIDE ONLY. Builds one client's summary, in code, from the system that
// client actually runs on. No model writes any of it, so no made-up numbers.
//
//   QuickBooks clients (JK, MNE, Jerky)  lib/botBooks.js#brief
//   Reydel                               the register, through its bot door
//   LEW gowns                            the shop app, through its bot door
//   Adar                                 the ConnectBooks daily table
//
// Returns { label, text, line, sms } or { skip: 'why' }:
//   label the day it is for
//   text  the WhatsApp message
//   line  one line for the WhatsApp template (Meta allows no line breaks there)
//   sms   a shorter plain text; every 153 characters is billed as another text
import { supabaseAdmin } from './supabaseAdmin'
import { connect, brief, allowedClients } from './botBooks'

export const addDays = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(Number(n) || 0)).toLocaleString('en-US')
export const dayName = (ymd) => new Date(ymd + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' })
const n = (x, one, many = one + 's') => `${x} ${x === 1 ? one : many}`

// Nothing is sent on Shabbos or Yom Tov (outside Israel). Month names are what
// Intl gives for the Hebrew calendar.
const YOM_TOV = { Tishri: [1, 2, 10, 15, 16, 22, 23], Nisan: [15, 16, 21, 22], Sivan: [6, 7] }
export function isRestDay(ymd) {
  const d = new Date(ymd + 'T12:00:00Z')
  if (d.getUTCDay() === 6) return true
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', timeZone: 'UTC' }).formatToParts(d).map((x) => [x.type, x.value]))
  return (YOM_TOV[p.month] || []).includes(Number(p.day))
}
// The day a summary reports on: yesterday, or the last day before a rest day, so
// Friday isn't lost when Sunday's text goes out.
export function reportDay(today) {
  let d = addDays(today, -1)
  while (isRestDay(d)) d = addDays(d, -1)
  return d
}

async function door(url, name, args = {}) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    signal: AbortSignal.timeout(45000),
  })
  const j = await r.json().catch(() => null)
  const text = j?.result?.content?.[0]?.text
  if (!r.ok || !text || j.result.isError) throw new Error(`${name}: ${text || j?.error?.message || r.status}`)
  return JSON.parse(text)
}
const REYDEL = 'https://reydel.jknojokes.com/api/bot/mcp'
const GOWNS = 'https://gowns-nine.vercel.app/api/bot/mcp'

const finish = (label, head, lines) => {
  const plain = lines.map((l) => l.replace(/\*/g, ''))
  return {
    label,
    text: [head, '', ...lines].join('\n'),
    line: plain.join('. ').replace(/\s+/g, ' ').slice(0, 800),
    sms: `${label}\n${fit(plain)}`,
  }
}
// Whole lines only, up to about three billed texts with the header and footer.
export function fit(lines, max = 330) {
  const out = []
  let used = 0
  for (const l of lines) { if (out.length && used + l.length + 1 > max) break; out.push(l.slice(0, max)); used += l.length + 1 }
  return out.join('\n')
}

export function reydelLines(sales, profit, day) {
  if (!sales.tickets) return { skip: `no register sales for ${day} (register loaded through ${sales.register_loaded_through || 'unknown'})` }
  const t = profit.new_tires || {}
  const lines = [`*Register:* ${money(sales.sales)} on ${n(sales.tickets, 'ticket')}`]
  if (sales.new_tires?.sold) lines.push(`*New tires sold:* ${sales.new_tires.sold} for ${money(sales.new_tires.sales)}`)
  if (t.tires) {
    const notes = []
    if (profit.estimated_tires) notes.push(`${profit.estimated_tires} at the last price paid`)
    if (profit.no_cost?.tires) notes.push(`${n(profit.no_cost.tires, 'tire')} left out, no Weldon price yet`)
    lines.push(`*Tire profit before labor and rent:* ${money(t.profit)}${notes.length ? ` (${notes.join('; ')})` : ''}`)
  }
  // The register lists sizes by dollars, so count tires here; a tie has no best seller.
  const [best, next] = [...(sales.top_tire_sizes || [])].sort((x, y) => y.sold - x.sold)
  if (best && best.sold > 1 && best.sold !== next?.sold) lines.push(`*Best seller:* ${best.name}, ${best.sold} sold`)
  return finish(dayName(day), `Good morning! Here's ${dayName(day)} at the shop.`, lines)
}

export function gownsLines(sales, brief, day, today) {
  const lines = [`*Money in ${dayName(day)}:* ${money(sales.money_in)}${sales.new_orders ? `, ${n(sales.new_orders, 'new order')} for ${money(sales.new_orders_total)}` : ''}`]
  const appts = brief.appointments || []
  lines.push(appts.length
    ? `*Appointments today:* ${appts.length} (${appts.slice(0, 4).map((a) => [a.customer, a.time].filter(Boolean).join(' ')).join(', ')}${appts.length > 4 ? ` +${appts.length - 4} more` : ''})`
    : '*Appointments today:* none')
  const alts = brief.alterations || []
  if (alts.length) { const late = alts.filter((a) => a.overdue).length; lines.push(`*Alterations due in 2 days:* ${alts.length}${late ? `, ${late} late` : ''}`) }
  if (brief.tasks_due?.length) lines.push(`*Tasks due:* ${brief.tasks_due.length}`)
  if (brief.vendor_orders_late?.length) lines.push(`*Late from vendors:* ${n(brief.vendor_orders_late.length, 'order')}`)
  if (brief.still_owed?.orders) lines.push(`*Still owed to you:* ${money(brief.still_owed.total)} on ${n(brief.still_owed.orders, 'order')}`)
  return finish(dayName(today), `Good morning! Here's the shop for ${dayName(today)}.`, lines)
}

export function adarLines(rows, day) {
  if (!rows.length) return { skip: `ConnectBooks numbers for ${day} aren't loaded` }
  const sum = (f) => rows.reduce((a, r) => a + (Number(r[f]) || 0), 0)
  const by = [...rows].sort((a, b) => Number(b.sales) - Number(a.sales))
  return finish(dayName(day), `Good morning! Here's ${dayName(day)}.`, [
    `*All stores:* ${money(sum('sales'))} sales, ${money(sum('profit'))} profit, ${n(Math.round(sum('orders')), 'order')}`,
    ...by.filter((r) => Number(r.sales) || Number(r.profit)).map((r) => `${r.store_name}: ${money(r.sales)} sales, ${money(r.profit)} profit`),
  ])
}

export async function buildSummary(number, today) {
  const day = reportDay(today)
  if (number.handler === 'adar') {
    const { data, error } = await supabaseAdmin.from('adar_cb_daily').select('store_name,sales,profit,orders').eq('day', day)
    if (error) throw new Error(error.message)
    return adarLines(data || [], day)
  }
  if (number.handler !== 'books') return { skip: 'no summary for this kind of number' }
  const client = number.books_client
  if (client === 'reydel') {
    const args = { start: day, end: day }
    const [sales, profit] = await Promise.all([door(REYDEL, 'register_sales', args), door(REYDEL, 'tire_profit', args)])
    return reydelLines(sales, profit, day)
  }
  if (client === 'lew') {
    const [sales, b] = await Promise.all([door(GOWNS, 'sales', { start: day, end: day }), door(GOWNS, 'daily_brief', { date: today })])
    return gownsLines(sales, b, day, today)
  }
  if (!allowedClients().includes(client)) return { skip: `books are not turned on for ${client}` }
  const weekly = new Date(today + 'T12:00:00Z').getUTCDay() === 1
  const b = await brief(await connect(client), { today, day, weekly })
  if (!b.lines.length) return { skip: 'QuickBooks gave no numbers' }
  const plain = [...b.lines, ...b.flags].map((l) => l.replace(/\*/g, '').trim())
  return { label: dayName(today), text: b.text, line: b.summaryLine.replace(/\s+/g, ' '), sms: `${dayName(today)}\n${fit(plain)}` }
}
