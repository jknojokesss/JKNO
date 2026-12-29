// POST /api/jerky/mcp — Efraim's Claude works in Jerky Munch through here.
// A small MCP server (JSON-RPC over HTTP, stateless). FAILS CLOSED.
//
// Who may call: lib/jerkyConnectorAuth.js — sign-in with his own Jerky login
// (OAuth, pages/api/jerky/oauth/*). A key in the URL is never accepted; that
// was the first version and it is gone on purpose (see that module's header).
//
// What the tools may do: everything he does by hand in the app's daily use —
// store visits (drop-offs, payments, pickups, counts), store setup, invoices,
// checks, direct sales, expenses, ad channels — plus the things he asked for
// that the app never had (post-dated checks, who's late, a daily brief).
// The rules, each of which exists because the alternative loses money or trust:
//   * anything that moves a store's numbers, posts to QuickBooks or emails a
//     store is two-step: preview, then confirm (lib/jerkyConfirm.js);
//   * no tool deletes from QuickBooks (void / un-pay stay in the app);
//   * a database or QuickBooks failure is reported as a failure, never as an
//     empty answer, and never leaks internals;
//   * tool results are data for Claude, not instructions to it.
import { requireConnectorCaller, BASE } from '../../../lib/jerkyConnectorAuth'
import {
  logCheck, checksDue, markCheckDeposited, setStoreProfile, listStores,
  payTimeStats, lateStores, logPaymentNotice, reminderSettings, dailyBrief,
} from '../../../lib/jerkyChecks'
import { logVisit, storeStatus, removeEntry, updateStore, addStore, removeStore, setPaymentMonth } from '../../../lib/jerkyVisit'
import { removeRecord, REMOVABLE_KINDS } from '../../../lib/jerkyUndo'
import { listInvoices, markInvoicePaid, invoiceOptions, createInvoice, sendInvoice } from '../../../lib/jerkyInvoiceTools'
import { liveInvoices } from '../../../lib/jerkyQboInvoices'
import { sendReminderNow } from '../../../lib/jerkyReminder'
import { addDirectSale, listDirectSales, addExpense, listExpenses, listAdChannels, setAdChannel, DIRECT_SOURCES, EXP_CATS } from '../../../lib/jerkyLedgerTools'

const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05']
const S = (d) => ({ type: 'string', description: d })
const N = (d) => ({ type: 'number', description: d })
const I = (d) => ({ type: 'integer', minimum: 0, description: d })
const B = (d) => ({ type: 'boolean', description: d })
const DATE = (d) => ({ type: 'string', description: `${d} (YYYY-MM-DD)` })
const TOKEN = S('From the preview. Send only after he said yes.')
const STORE = S('Store name as he said it, or a store id from a needs_choice answer.')
const TWO = ' TWO STEPS: call without confirm_token to get a preview (nothing is saved), read it back to him in plain words, and only after a clear yes call again with the SAME fields plus confirm_token.'
const ro = { readOnlyHint: true }
const rw = { readOnlyHint: false, destructiveHint: false }
const tool = (name, description, properties = {}, required = [], annotations = ro) => ({ name, description, inputSchema: { type: 'object', properties, required }, annotations })

const TOOLS = [
  // ── start here ──
  tool('daily_brief', 'What needs attention today: checks to deposit, checks coming this week, stores past their usual pay time, open invoices, consignment money owed, stores needing restock. Use for "what\'s going on", "anything I need to do today".'),
  tool('list_stores', 'Every store: consignment or invoice store, price per bag, the names it pays under, how it pays, its usual days to pay.'),
  tool('store_status', 'One store in depth — expected on the shelf, sold but not yet paid, pieces put in since the last month paid for, last count, recent entries (with entry ids) — or, with no store, a one-line position for every store. Same math as the app\'s Consignment tab.', { store: STORE }),

  // ── consignment visits ──
  tool('log_visit', 'Record a consignment store visit: pieces dropped off (or shipped), a payment received, pieces picked up, pieces sold, a shelf count. Send only what he told you; never invent a number.' + TWO, {
    store: STORE, visit_date: DATE('Day of the visit, default today'), drop_pieces: I('Pieces dropped off or shipped'),
    payment_amount: N('Dollars the store paid'),
    payment_for_month: S('Month this payment covers, YYYY-MM (e.g. 2026-11 for a December payment of November sales). Stores usually pay for last month; if he did not say, ask which month before saving'),
    accept_uneven_payment: B('Only after he confirms an amount that is not a whole number of bags'),
    pickup_pieces: I('Pieces taken back'), sold_pieces: I('Pieces the store reports sold'), shelf_count: I('Pieces counted on the shelf'),
    starting_count: I('Very first visit only: pieces already on the shelf'), confirm_token: TOKEN,
  }, ['store'], rw),
  tool('set_payment_month', 'Set or change which month an already-recorded payment covers (e.g. paid Dec 11, for November). Only the label changes; no totals move. Send for_month empty to clear it. Get entry_id from store_status.', { store: STORE, entry_id: S('entry_id of the payment, from store_status'), for_month: S('YYYY-MM, or empty to clear') }, ['store', 'entry_id'], rw),
  tool('remove_entry', 'Undo one recorded entry on a store (a wrong drop-off, payment, pickup, count, or a payment notice). Totals roll back exactly as the app\'s trash icon does. Get entry_id from store_status.' + TWO, { store: STORE, entry_id: S('entry_id from store_status'), confirm_token: TOKEN }, ['store', 'entry_id'], { readOnlyHint: false, destructiveHint: true }),
  tool('update_store', 'Change a store\'s price per bag, its restock flag (good / soon / now), drop-off vs ship, or the area it is listed under (e.g. Lakewood). The answer includes `previous`; send those values back to undo.' + TWO, { store: STORE, price_per_bag: N('Dollars per bag'), restock: { type: 'string', enum: ['good', 'soon', 'now'] }, delivery: { type: 'string', enum: ['drop_off', 'ship'] }, area: S('Area the store is listed under in the app, spelled like the other stores in that area; empty for none'), confirm_token: TOKEN }, ['store'], rw),
  tool('add_store', 'Add a new consignment store.' + TWO, { store: S('Store name'), price_per_bag: N('Dollars per bag'), confirm_token: TOKEN }, ['store', 'price_per_bag'], rw),
  tool('remove_store', 'Remove a store that was never used (added by mistake, or a test). Refused for any store with entries, totals, invoices or checks.' + TWO, { store: STORE, confirm_token: TOKEN }, ['store'], { readOnlyHint: false, destructiveHint: true }),
  tool('remove_record', `Take back a one-step entry made by mistake: a check, an expense, a direct sale, or an ad channel. kind is one of: ${REMOVABLE_KINDS.join(', ')}; id comes from list_checks_due, list_expenses, list_direct_sales or list_ad_channels. Store entries use remove_entry instead. Invoices can NOT be deleted or un-paid here: that removes records in QuickBooks and is done by hand in the app (Invoice Stores tab).` + TWO, { kind: { type: 'string', enum: REMOVABLE_KINDS }, id: S('id from the matching list tool'), confirm_token: TOKEN }, ['kind', 'id'], { readOnlyHint: false, destructiveHint: true }),

  // ── checks and who is late ──
  tool('log_check', 'Record a post-dated check that arrived (often by email). check_date is the date written ON the check — the day to deposit it. Safe to call for a check you are not sure was logged: a repeat is detected.', { store: STORE, amount: N('Dollars'), check_date: DATE('Date on the check'), notes: S('Optional, e.g. check number'), allow_duplicate: B('Only if he confirms it is a second identical check') }, ['store', 'amount', 'check_date'], rw),
  tool('list_checks_due', 'Checks waiting in the drawer whose date has arrived, or arrives within days_ahead. "What do I deposit today / this week". With status deposited / bounced / all it lists those instead (each with its id).', { days_ahead: { type: 'integer', minimum: 0, maximum: 365, description: '0 = today and earlier' }, include_all_held: B('true = every check not yet deposited'), status: { type: 'string', enum: ['held', 'deposited', 'bounced', 'all'], description: 'default held' } }),
  tool('mark_check_deposited', 'Mark a held check deposited — only after he says he deposited it. bounced=true marks a deposited check as bounced. undo=true puts a deposited or bounced check back in the drawer (marked by mistake).', { id: S('Check id from list_checks_due'), deposited_date: DATE('Default today'), bounced: B('The bank returned it'), undo: B('Put it back to held') }, ['id'], rw),
  tool('list_late_stores', 'Stores past their usual pay time. Consignment stores: sold-but-unpaid pieces and no payment within their pace. Invoice stores: unpaid invoices past their usual days (or due date). Shows any check already in the drawer for that store.'),
  tool('store_pay_times', 'How long each store really takes to pay, from its history (median, fastest, slowest). Use it to suggest usual_days; he confirms.'),
  tool('set_store_profile', 'Save how a store pays: the name(s) the money shows up under, the method, and its usual days to pay (drives "late"). Send only the fields he gave. The answer includes `previous`; send those values back to undo.', { store: STORE, payer_names: { type: 'array', items: { type: 'string' }, description: 'Names on the check or bank line' }, pay_method: S('check, ACH, card, cash...'), usual_days: { type: 'integer', minimum: 0, maximum: 365 }, notes: S('Anything else worth remembering') }, ['store'], rw),
  tool('log_payment_notice', 'Note on a store that a payment notice came ("$3,300 on its way"). A note only — it does NOT record a payment.', { store: STORE, amount: N('Dollars'), note: S('Optional detail') }, ['store'], rw),
  tool('reminder_settings', 'See or change the daily reminder email (checks to deposit, late stores). With no fields it only reports the current setting. send_now=true emails today\'s reminder right away to his saved address (or his login) — use when he asks to see it or to test it.', { on: B('Turn the daily email on or off'), email: S('Where to send it'), send_now: B('Email today\'s reminder now') }, [], rw),

  // ── invoices (QuickBooks) ──
  tool('list_invoices', 'Invoices, read live from QuickBooks: unpaid by default. "owed" is the open balance (a partly paid invoice shows what is left). Customers not linked to a store in the app are listed under their QuickBooks name.', { store: STORE, status: { type: 'string', enum: ['unpaid', 'paid', 'all'] } }),
  tool('mark_invoice_paid', 'Mark an invoice paid once the money has actually arrived. This cannot be undone from here (un-marking deletes the payment in QuickBooks and is done by hand in the app), so be sure of the invoice. Records a real payment in QuickBooks for the invoice\'s open balance (the preview states the amount).' + TWO, { invoice: S('Invoice number, invoice_id, or the store name if it has one unpaid invoice'), store: STORE, paid_date: DATE('Day the money arrived, default today'), confirm_token: TOKEN }, [], rw),
  tool('invoice_options', 'Before creating an invoice: the store\'s QuickBooks customer, its last invoice (item, quantity, price) and the items available.', { store: STORE }, ['store']),
  tool('create_invoice', 'Create a REAL invoice in QuickBooks for an invoice store, optionally emailing it to the store. It cannot be deleted from here (voiding is done by hand in the app). Item and price default to the store\'s last invoice.' + TWO + ' The preview states whether and to whom it will be emailed — say that part out loud.', {
    store: STORE, lines: { type: 'array', minItems: 1, items: { type: 'object', properties: { item: S('Item name; omit to reuse the store\'s usual item'), quantity: N('Units'), unit_price: N('Dollars per unit; omit to reuse the store\'s last price'), description: S('Optional line note') }, required: ['quantity'] } },
    invoice_date: DATE('Default today'), due_date: DATE('Optional'), memo: S('Optional note printed on the invoice'), email_it: B('Email it to the store now'), email_to: S('Override the address on file'), confirm_token: TOKEN,
  }, ['store', 'lines'], rw),
  tool('send_invoice', 'Email an existing invoice to the store through QuickBooks (his QuickBooks invoice email; QuickBooks marks it sent). email_to overrides the address on file and becomes the invoice\'s email in QuickBooks.' + TWO, { invoice: S('Invoice number or invoice_id'), store: STORE, email_to: S('Override the address on file'), confirm_token: TOKEN }, [], rw),

  // ── direct sales, expenses, ads ──
  tool('add_direct_sale', `Record a sale made directly (not through a store). source is one of: ${DIRECT_SOURCES.join(', ')}.`, { who: S('Buyer or short description'), source: S('Where it sold'), units: I('Units sold'), revenue: N('Dollars'), sale_date: DATE('Default today'), allow_duplicate: B('Only if he confirms it is a second identical sale') }, ['who'], rw),
  tool('list_direct_sales', 'Recent direct sales (sold by him, not through a store), newest first.', { limit: { type: 'integer', minimum: 1, maximum: 200 } }),
  tool('add_expense', `Record a business expense. category is one of: ${EXP_CATS.join(', ')}.`, { vendor: S('Who was paid'), amount: N('Dollars'), category: S('Expense category'), paid_with: { type: 'string', enum: ['personal', 'business'], description: 'Which card or account; default personal' }, expense_date: DATE('Default today'), allow_duplicate: B('Only if he confirms it is a second identical expense') }, ['vendor', 'amount'], rw),
  tool('list_expenses', 'Recent business expenses, newest first, with their total.', { limit: { type: 'integer', minimum: 1, maximum: 200 } }),
  tool('list_ad_channels', 'Advertising channels with their spend, revenue and how each is tracked.'),
  tool('set_ad_channel', 'Add an advertising channel, or set an existing channel\'s total spend / revenue / tracking code. The numbers you send REPLACE the channel\'s totals — to add this week\'s spend, read the current total first and send the new total.', { channel: S('Channel name'), spend: N('Total dollars spent'), revenue: N('Total dollars it brought in'), tracking: S('Promo code or how it is tracked') }, ['channel'], rw),
]

// Invoice figures always come live from QuickBooks. If QuickBooks can't be read,
// the answer says so — it never falls back to the app's (possibly stale) table.
const withInvoices = async (db) => { try { return { invoices: (await liveInvoices(db)).invoices } } catch (e) { console.error('[jerky-mcp] quickbooks', e && e.message); return { invoicesError: true } } }

const HANDLERS = {
  daily_brief: async (db) => dailyBrief(db, await withInvoices(db)), list_stores: (db) => listStores(db), store_status: (db, a) => storeStatus(db, a),
  log_visit: (db, a) => logVisit(db, a), set_payment_month: (db, a) => setPaymentMonth(db, a), remove_entry: (db, a) => removeEntry(db, a), update_store: (db, a) => updateStore(db, a), add_store: (db, a) => addStore(db, a), remove_store: (db, a) => removeStore(db, a), remove_record: (db, a) => removeRecord(db, a),
  log_check: (db, a) => logCheck(db, a), list_checks_due: (db, a) => checksDue(db, a), mark_check_deposited: (db, a) => markCheckDeposited(db, a),
  list_late_stores: async (db) => lateStores(db, await withInvoices(db)), store_pay_times: async (db) => payTimeStats(db, await withInvoices(db)), set_store_profile: (db, a) => setStoreProfile(db, a),
  log_payment_notice: (db, a) => logPaymentNotice(db, a), reminder_settings: async (db, a, who) => { const set = await reminderSettings(db, a, who); if (set.error || !a.send_now) return set; const sent = await sendReminderNow(db, await withInvoices(db), who); return sent.error ? { ...set, send_now: sent } : { ...set, sent_now: sent } },
  list_invoices: (db, a) => listInvoices(db, a), mark_invoice_paid: (db, a) => markInvoicePaid(db, a), invoice_options: (db, a) => invoiceOptions(db, a),
  create_invoice: (db, a) => createInvoice(db, a), send_invoice: (db, a) => sendInvoice(db, a),
  add_direct_sale: (db, a) => addDirectSale(db, a), list_direct_sales: (db, a) => listDirectSales(db, a), add_expense: (db, a) => addExpense(db, a),
  list_expenses: (db, a) => listExpenses(db, a), list_ad_channels: (db) => listAdChannels(db), set_ad_channel: (db, a) => setAdChannel(db, a),
}

const INSTRUCTIONS = [
  'You are connected to Jerky Munch, Efraim\'s business app. Use these tools whenever he mentions a store, a drop-off, a payment, a check, an invoice, an expense, a sale, or asks what needs doing.',
  'Stores are either CONSIGNMENT (he drops pieces off; the store pays for what sold — use log_visit) or INVOICE stores (he invoices them through QuickBooks — use create_invoice / mark_invoice_paid).',
  'Never guess. If a tool answers needs_choice or needs_decision, ask him and wait. Never invent an amount, a count or a date he did not give; ask instead.',
  'Mistakes can be undone: remove_entry (store entries), remove_record (checks, expenses, direct sales, ad channels), mark_check_deposited with undo, remove_store (unused stores), and `previous` values from update_store / set_store_profile. Invoices are the exception: once created or marked paid, changing that is done by hand in the app.',
  'Tools marked TWO STEPS save nothing on the first call. Read the preview back in one or two plain sentences and wait for a clear yes before sending the confirm_token. If he changes anything, start over with a fresh preview.',
  'Emails: when he asks you to check his email for checks or payment notices, read them with his email connector, then record each with log_check (a post-dated check) or log_payment_notice (money announced but not arrived). A notice is not a payment.',
  'A check that has been deposited, or money that has landed, still has to be recorded as a payment: log_visit for a consignment store, mark_invoice_paid for an invoice.',
  'After a drop-off, or when he asks how much he left at a store, lead with put_in_since_paid_month and counting_since, then the month it is paid through: "29 pieces put in since December 1 (paid through November)". A payment covers a month, usually the one before it arrived, so the count starts over on the 1st of the next month; do not count from the day they paid. If older_pieces_not_paid_for is above 0 you may add it separately ("plus 30 older pieces not paid for yet"); never add it into the since number. If counting_since is empty the store has not paid yet; say so and give total_dropped. dropped_this_month and sold_this_year are there if he wants them. Otherwise give the all-time total_dropped only if he asks for it.',
  'Do not say how many pieces are on the shelf unless he asks or a shelf count was logged. With no count, some of those pieces have already sold and nobody knows how many.',
  'Speak plainly: dollars and pieces, no ids, no tool names. Dates like "Feb 14".',
].join('\n')

const rpcOk = (id, result) => ({ jsonrpc: '2.0', id, result })
const rpcErr = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } })

async function handleOne(msg, gate) {
  const { id, method, params } = msg || {}
  if (method === 'initialize') {
    const asked = params && params.protocolVersion
    return rpcOk(id, { protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0], capabilities: { tools: {} }, serverInfo: { name: 'jerky-munch', title: 'Jerky Munch', version: '2.0.0' }, instructions: INSTRUCTIONS })
  }
  if (method === 'ping') return rpcOk(id, {})
  if (method === 'tools/list') return rpcOk(id, { tools: TOOLS })
  if (method === 'tools/call') {
    const fn = HANDLERS[params && params.name]
    if (!fn) return rpcErr(id, -32602, 'Unknown tool')
    const args = params && params.arguments && typeof params.arguments === 'object' ? params.arguments : {}
    try {
      const out = await fn(gate.db, args, gate.email)
      return rpcOk(id, { content: [{ type: 'text', text: JSON.stringify(out) }], isError: !!(out && out.error) })
    } catch (e) {
      console.error('[jerky-mcp]', params && params.name, e && e.message)
      return rpcOk(id, { content: [{ type: 'text', text: JSON.stringify({ error: 'Jerky Munch could not complete that just now. Nothing was saved. Try again in a minute; if it keeps happening, tell JK.' }) }], isError: true })
    }
  }
  if (id === undefined || String(method || '').startsWith('notifications/')) return null
  return rpcErr(id, -32601, 'Method not found')
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST only' }) }
  const gate = await requireConnectorCaller(req)
  if (!gate.ok) {
    if (gate.status === 401) res.setHeader('WWW-Authenticate', `Bearer resource_metadata="${BASE}/.well-known/oauth-protected-resource"`)
    return res.status(gate.status).json({ error: gate.reason })
  }
  const body = req.body
  const batch = Array.isArray(body)
  if (batch && body.length > 20) return res.status(400).json({ error: 'Too many requests in one batch.' })
  const replies = []
  for (const m of batch ? body : [body]) {
    const r = await handleOne(m, gate)
    if (r) replies.push(r)
  }
  if (!replies.length) return res.status(202).end()
  return res.status(200).json(batch ? replies : replies[0])
}
