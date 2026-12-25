// Read-only consignment store statement + WhatsApp summary (no Supabase / no mutations).
import { storeDisplayName } from './jerkyStoreName.js'
import {
  buildConsignMetrics,
  buildDropReport,
  formatCalendarDate,
  partnerDeliveryMode,
  consignVerbs,
  paidPieces,
  parseLogEvent,
  logCreatedAtMs,
  isoDateOnly,
  payMonthLabel,
} from './consignmentRecon.js'
import { formatJerkyMoney } from './jerkyMoney.js'

function safeOnShelf(n) {
  const v = Number(n)
  if (!Number.isFinite(v)) return 0
  return Math.max(v, 0)
}

function totalDroppedPieces(c, m) {
  const fromMetrics = (m.openingShelf || 0) + (m.totalDropped || 0)
  if (fromMetrics > 0) return fromMetrics
  const sent = Number(c.sent) || 0
  return sent > 0 ? sent : 0
}

function collectStatementEvents(c) {
  /** @type {{ type: string, dateIso: string, pieces: number, dollars?: number, sortKey: string, seq: number, createdAtMs: number }[]} */
  const raw = []
  ;(c.log || []).forEach((e, seq) => {
    const ev = parseLogEvent(e.t)
    if (!ev) return
    const dateIso = isoDateOnly(e.atIso || ev.dateIso)
    raw.push({
      type: ev.type,
      dateIso,
      sortKey: dateIso || `9999-12-31-${String(seq).padStart(5, '0')}`,
      seq,
      createdAtMs: logCreatedAtMs(e),
      pieces: ev.pieces || 0,
      dollars: ev.dollars,
      forMonth: ev.forMonth || null,
    })
  })
  raw.sort(
    (a, b) =>
      a.sortKey.localeCompare(b.sortKey) ||
      a.createdAtMs - b.createdAtMs ||
      a.seq - b.seq,
  )
  return raw
}

/** One-line recap for WhatsApp. */
export function buildConsignWhatsAppSummary(c) {
  const m = buildConsignMetrics(c)
  const price = Number(c.price) || 0
  const dropped = totalDroppedPieces(c, m)
  const onShelf = safeOnShelf(m.onShelf)
  const soldUnpaid = m.soldUnpaid
  if (soldUnpaid > 0 && price > 0) {
    const priceTxt = formatJerkyMoney(price)
    const dueTxt = formatJerkyMoney(soldUnpaid * price)
    return `${storeDisplayName(c.store)}: ${dropped} dropped, ${onShelf} on shelf, ${soldUnpaid} sold × ${priceTxt} = ${dueTxt} due`
  }
  return `${storeDisplayName(c.store)}: ${dropped} dropped, ${onShelf} on shelf${soldUnpaid > 0 ? `, ${soldUnpaid} sold` : ''}`
}

/** Structured model for statement render (pure read). */
export function buildConsignStoreStatementModel(c, statementDateIso) {
  const m = buildConsignMetrics(c)
  const price = Number(c.price) || 0
  const verbs = consignVerbs(partnerDeliveryMode(c))
  const drops = buildDropReport(c)
  const events = collectStatementEvents(c)
  const pickups = events
    .filter((ev) => ev.type === 'pickup')
    .map((ev) => ({ dateIso: ev.dateIso, pieces: ev.pieces }))
  const payments = events
    .filter((ev) => ev.type === 'pay')
    .map((ev) => {
      const pcs = ev.pieces > 0 ? ev.pieces : (ev.dollars > 0 && price > 0 ? Math.round(ev.dollars / price) : 0)
      return {
        dateIso: ev.dateIso,
        pieces: pcs,
        amount: ev.dollars > 0 ? ev.dollars : pcs * price,
        forMonth: ev.forMonth || null,
      }
    })
  const stmtDate = statementDateIso || new Date().toISOString().slice(0, 10)
  const droppedTotal = totalDroppedPieces(c, m)
  return {
    business: 'Jerky Munch',
    store: storeDisplayName(c.store) || 'Store',
    region: c.region || '',
    statementDate: stmtDate,
    statementDateLabel: formatCalendarDate(stmtDate),
    pricePerBag: price,
    pricePerBagLabel: price > 0 ? formatJerkyMoney(price) : '—',
    drops,
    dropVerb: verbs.sentLabel,
    pickups,
    bagsSold: m.sold,
    bagsSoldUnpaid: m.soldUnpaid,
    onShelf: safeOnShelf(m.onShelf),
    totalDropped: m.totalDropped,
    openingShelf: m.openingShelf,
    droppedTotal,
    paidPieces: m.paidPieces || paidPieces(c),
    payments,
    balanceDue: m.soldUnpaid * price,
    balanceDueLabel: formatJerkyMoney(m.soldUnpaid * price),
  }
}

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/** Printable single-page HTML (opens in new window; @media print). */
export function buildConsignStoreStatementPrintHtml(c, statementDateIso) {
  const model = buildConsignStoreStatementModel(c, statementDateIso)
  const dropRows = model.drops.length
    ? model.drops
        .map(
          (d) =>
            `<tr><td>${esc(d.dateIso ? formatCalendarDate(d.dateIso) : '—')}</td><td class="num">${d.pieces}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="2" class="muted">None logged</td></tr>`

  const pickupRows = model.pickups.length
    ? model.pickups
        .map(
          (p) =>
            `<tr><td>${esc(p.dateIso ? formatCalendarDate(p.dateIso) : '—')}</td><td class="num">${p.pieces}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="2" class="muted">None</td></tr>`

  const payRows = model.payments.length
    ? model.payments
        .map(
          (p) =>
            `<tr><td>${esc(p.dateIso ? formatCalendarDate(p.dateIso) : '—')}${p.forMonth ? `<div class="muted">for ${esc(payMonthLabel(p.forMonth))}</div>` : ''}</td><td class="num">${p.pieces}</td><td class="num">${esc(formatJerkyMoney(p.amount))}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="3" class="muted">None logged</td></tr>`

  const droppedSummary =
    model.openingShelf > 0
      ? `${model.droppedTotal} total (${model.openingShelf} starting + ${model.totalDropped} ${model.dropVerb})`
      : `${model.droppedTotal} ${model.dropVerb}`

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(model.store)} — Consignment Statement</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,system-ui,-apple-system,sans-serif;color:#1B1815;background:#fff;padding:28px 32px 32px;font-size:13px;line-height:1.45;-webkit-font-smoothing:antialiased}
  .brand{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8A7A66;margin-bottom:6px}
  h1{font-size:22px;font-weight:800;letter-spacing:-.02em;margin-bottom:4px}
  .meta{font-size:12px;color:#6B5E4E;margin-bottom:22px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:18px 24px;margin-bottom:20px}
  @media(max-width:520px){.grid{grid-template-columns:1fr}}
  .box{border:1px solid #E6DBC8;border-radius:3px;padding:12px 14px;background:#FFFDF9}
  .box h2{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#8A7A66;margin-bottom:10px}
  table{width:100%;border-collapse:collapse}
  th,td{padding:6px 0;border-bottom:1px solid #F0E8DA;font-size:12px;text-align:left;vertical-align:top}
  th{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8A7A66;border-bottom-color:#E6DBC8}
  tr:last-child td{border-bottom:none}
  .num{text-align:right;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
  .muted{color:#8A7A66;font-size:12px}
  .totals{margin-top:18px;border:2px solid #2B2018;border-radius:3px;padding:16px 18px;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:12px}
  .totals .lbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#6B5E4E}
  .totals .amt{font-size:26px;font-weight:800;font-variant-numeric:tabular-nums;color:#2B2018}
  .totals .sub{font-size:12px;color:#6B5E4E;width:100%}
  .summary-row{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:12.5px}
  .summary-row strong{font-variant-numeric:tabular-nums}
  .foot{margin-top:20px;font-size:10.5px;color:#9A8B78;line-height:1.5}
  @media print{
    body{padding:12mm 14mm}
    @page{margin:10mm;size:letter portrait}
    .no-print{display:none!important}
  }
</style>
</head><body>
  <div class="brand">${esc(model.business)} · Consignment</div>
  <h1>${esc(model.store)}</h1>
  <div class="meta">Statement date <strong>${esc(model.statementDateLabel)}</strong>${model.region ? ` · ${esc(model.region)}` : ''}</div>

  <div class="box" style="margin-bottom:16px">
    <div class="summary-row"><span>Inventory out (${model.dropVerb})</span><strong>${esc(droppedSummary)}</strong></div>
    <div class="summary-row"><span>On shelf (as of statement)</span><strong>${model.onShelf} bags</strong></div>
    <div class="summary-row"><span>Bags sold (cumulative)</span><strong>${model.bagsSold}</strong></div>
    <div class="summary-row"><span>Paid (pieces)</span><strong>${model.paidPieces}</strong></div>
    <div class="summary-row"><span>Price per bag</span><strong>${esc(model.pricePerBagLabel)}</strong></div>
  </div>

  <div class="grid">
    <div class="box">
      <h2>${model.dropVerb === 'shipped' ? 'Shipments' : 'Drop-offs'}</h2>
      <table><thead><tr><th>Date</th><th class="num">Bags</th></tr></thead><tbody>${dropRows}</tbody></table>
    </div>
    <div class="box">
      <h2>Pickups / returns</h2>
      <table><thead><tr><th>Date</th><th class="num">Bags</th></tr></thead><tbody>${pickupRows}</tbody></table>
    </div>
  </div>

  <div class="box" style="margin-bottom:4px">
    <h2>Prior payments</h2>
    <table><thead><tr><th>Date</th><th class="num">Pieces</th><th class="num">Amount</th></tr></thead><tbody>${payRows}</tbody></table>
  </div>

  <div class="totals">
    <div>
      <div class="lbl">Balance due</div>
      <div class="sub">Sold, not paid × price/bag · <strong>${model.bagsSoldUnpaid}</strong> × ${esc(model.pricePerBagLabel)}</div>
    </div>
    <div class="amt">${esc(model.balanceDueLabel)}</div>
  </div>

  <p class="foot">Generated from your consignment activity log for the store manager or bookkeeper. Recording payment in the portal is separate from this statement.</p>
  <button type="button" class="no-print" onclick="window.print()" style="margin-top:16px;padding:10px 18px;font-size:14px;font-weight:600;border:1px solid #2B2018;background:#2B2018;color:#F6F0E6;border-radius:3px;cursor:pointer">Print / Save as PDF</button>
</body></html>`
}