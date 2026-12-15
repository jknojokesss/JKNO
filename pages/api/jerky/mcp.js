// POST /api/jerky/mcp — Efraim's Claude talks to Jerky Munch through here.
// A small MCP server (JSON-RPC over HTTP, stateless). FAILS CLOSED.
//
// Who is allowed: JERKY_MCP_KEY must be set on the server AND the caller must
// present it (Authorization: Bearer <key>, or ?key=<key> in the connector URL).
// Unset key = every call refused; never fall back to open. This is the simple
// first gate; proper sign-in with his Jerky login (OAuth) replaces it — don't
// widen this one. The key is owner-equivalent, so treat it like a password.
//
// What the tools may do: log/list/deposit checks, set a store's pay profile,
// list late stores, note a payment notice, and record store visits (drop-offs,
// payments, pickups, counts) through a two-step preview/confirm. NOTHING here
// marks an invoice paid or touches QuickBooks (that posts a real Payment; it
// stays a click in the app). Tool results are data for Claude, never orders.
import { timingSafeEqual } from 'crypto'
import { targetFor } from '../../../lib/qboTargets'
import {
  logCheck, checksDue, markCheckDeposited, setStoreProfile, listStores,
  payTimeStats, lateStores, logPaymentNotice,
} from '../../../lib/jerkyChecks'
import { logVisit, storeStatus } from '../../../lib/jerkyVisit'

const PROTOCOL = '2025-03-26'

const TOOLS = [
  { name: 'log_visit', description: 'Record a store visit: pieces dropped off (or shipped), a payment received, pieces picked up, pieces sold, and/or a shelf count. Give only what he told you. TWO STEPS: call once WITHOUT confirm_token to get a preview (nothing is saved), read the preview back to him in plain words (store, date, what will be recorded, new totals), and ONLY after he clearly says yes call again with the identical fields plus the confirm_token. If it says needs_choice or needs a decision, ask him and wait. Never invent a number he did not say.',
    inputSchema: { type: 'object', required: ['store'], properties: { store: { type: 'string' }, visit_date: { type: 'string', description: 'YYYY-MM-DD, default today' }, drop_pieces: { type: 'integer', minimum: 0, description: 'pieces dropped off / shipped' }, payment_amount: { type: 'number', description: 'dollars received' }, accept_uneven_payment: { type: 'boolean', description: 'only after he confirms an amount that is not a whole number of bags' }, pickup_pieces: { type: 'integer', minimum: 0 }, sold_pieces: { type: 'integer', minimum: 0 }, shelf_count: { type: 'integer', minimum: 0, description: 'counted on the shelf' }, starting_count: { type: 'integer', minimum: 0, description: 'first visit only' }, confirm_token: { type: 'string' } } },
    annotations: { readOnlyHint: false, destructiveHint: false } },
  { name: 'store_status', description: 'A store\'s numbers (price per bag, sent, returned, paid, counted on shelf) and its latest activity. Omit store for every store.',
    inputSchema: { type: 'object', properties: { store: { type: 'string' } } }, annotations: { readOnlyHint: true } },
  { name: 'list_checks_due', description: 'Post-dated checks waiting in the drawer whose date has arrived (or is within days_ahead). Use for "what do I deposit today / this week".',
    inputSchema: { type: 'object', properties: { days_ahead: { type: 'integer', minimum: 0, maximum: 90, description: '0 = today and earlier' }, include_all_held: { type: 'boolean', description: 'true = every check not yet deposited, any date' } } },
    annotations: { readOnlyHint: true } },
  { name: 'log_check', description: 'Record a post-dated check that arrived by email. check_date is the date ON the check (when to deposit). If several stores fit the name, ask which one before calling again.',
    inputSchema: { type: 'object', required: ['store', 'amount', 'check_date'], properties: { store: { type: 'string' }, amount: { type: 'number' }, check_date: { type: 'string', description: 'YYYY-MM-DD' }, notes: { type: 'string' } } },
    annotations: { readOnlyHint: false, destructiveHint: false } },
  { name: 'mark_check_deposited', description: 'Mark a held check as deposited. Only after he says he deposited it.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, deposited_date: { type: 'string', description: 'YYYY-MM-DD, default today' } } },
    annotations: { readOnlyHint: false, destructiveHint: false } },
  { name: 'list_late_stores', description: 'Unpaid invoices past the store\'s usual pay time (or the invoice due date if no usual time is set).',
    inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'store_pay_times', description: 'How many days each store actually took to pay, from its paid invoices (median, fastest, slowest). Use to suggest a usual_days; he confirms.',
    inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'list_stores', description: 'All stores with their pay profile: names they pay under, payment method, usual days.',
    inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'set_store_profile', description: 'Set what a store pays under (payer_names), how it pays, and its usual days to pay. Only send the fields he gave.',
    inputSchema: { type: 'object', required: ['store'], properties: { store: { type: 'string' }, payer_names: { type: 'array', items: { type: 'string' } }, pay_method: { type: 'string' }, usual_days: { type: 'integer', minimum: 0, maximum: 365 }, notes: { type: 'string' } } },
    annotations: { readOnlyHint: false, destructiveHint: false } },
  { name: 'log_payment_notice', description: 'Note on a store that a payment notice came by email ("$3,300 on its way"). A note only — does NOT mark any invoice paid. He marks invoices paid in the app when the money lands.',
    inputSchema: { type: 'object', required: ['store'], properties: { store: { type: 'string' }, amount: { type: 'number' }, note: { type: 'string' } } },
    annotations: { readOnlyHint: false, destructiveHint: false } },
]

const HANDLERS = {
  log_visit: (db, a) => logVisit(db, a),
  store_status: (db, a) => storeStatus(db, a),
  list_checks_due: (db, a) => checksDue(db, a),
  log_check: (db, a) => logCheck(db, a),
  mark_check_deposited: (db, a) => markCheckDeposited(db, a),
  list_late_stores: (db) => lateStores(db),
  store_pay_times: (db) => payTimeStats(db),
  list_stores: (db) => listStores(db),
  set_store_profile: (db, a) => setStoreProfile(db, a),
  log_payment_notice: (db, a) => logPaymentNotice(db, a),
}

function authorized(req) {
  const key = process.env.JERKY_MCP_KEY
  if (!key || key.length < 24) return false // unconfigured or too short = closed
  const auth = req.headers.authorization || ''
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : String(req.query.key || '')
  const a = Buffer.from(given), b = Buffer.from(key)
  return a.length === b.length && timingSafeEqual(a, b)
}

const rpcOk = (id, result) => ({ jsonrpc: '2.0', id, result })
const rpcErr = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } })

async function handleOne(msg, db) {
  const { id, method, params } = msg || {}
  if (method === 'initialize') {
    return rpcOk(id, { protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: { name: 'jerky-munch', version: '1.0.0' },
      instructions: 'Jerky Munch store checks and payments. Never guess between stores: if a result says needs_choice, ask which. Nothing here marks invoices paid.' })
  }
  if (method === 'ping') return rpcOk(id, {})
  if (method === 'tools/list') return rpcOk(id, { tools: TOOLS })
  if (method === 'tools/call') {
    const fn = HANDLERS[params && params.name]
    if (!fn) return rpcErr(id, -32602, 'Unknown tool')
    try {
      const out = await fn(db, (params && params.arguments) || {})
      return rpcOk(id, { content: [{ type: 'text', text: JSON.stringify(out) }], isError: !!(out && out.error) })
    } catch (e) {
      return rpcOk(id, { content: [{ type: 'text', text: JSON.stringify({ error: 'Something went wrong on our side.' }) }], isError: true })
    }
  }
  if (id === undefined || String(method || '').startsWith('notifications/')) return null // notification: no reply
  return rpcErr(id, -32601, 'Method not found')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).setHeader('Allow', 'POST').json({ error: 'POST only' })
  if (!authorized(req)) return res.status(401).json({ error: 'Not authorized' })

  let db
  try { db = targetFor('jerky').db } catch (e) { return res.status(503).json({ error: 'Jerky project is not configured on the server.' }) }

  const body = req.body
  const batch = Array.isArray(body)
  const replies = []
  for (const m of batch ? body : [body]) {
    const r = await handleOne(m, db)
    if (r) replies.push(r)
  }
  if (!replies.length) return res.status(202).end()
  return res.status(200).json(batch ? replies : replies[0])
}
