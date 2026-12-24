import React, { useState, useEffect } from 'react'
import Head from 'next/head'
import ROWS from '../data/statements-sample.json'
import { sampleRows } from '../lib/sampleRows'
import SampleHead from '../components/SampleHead'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI, DEMO_HEAD } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'

// ─────────────────────────────────────────────────────────────────────────
// Garber Paper & Supply — statements, the simple way.
// One screen: every open balance, checked and ready. Hit send and every
// statement goes out from your own email. Click a customer to see their
// invoices and send one of those instead. Reads QuickBooks; nothing posts back.
// Synthetic data (arp_* tables, QuickBooks-shaped) written in
// supabase-ardesk.sql and shipped with the page as data/statements-sample.json,
// so there is nothing to load. Edit the SQL, then run
// scripts/snapshot-sample-data.mjs.
// ─────────────────────────────────────────────────────────────────────────

const BIZ = 'Garber Paper & Supply'
const SENDER = 'Dana Whitfield'
const SENDER_EMAIL = 'dana@garberpaper.example'

const BTN = '#F3F6FB'
const SLATE = '#B7C4D8'
const INK = '#F3F6FB'
const PAPER = '#081627'
const PANEL = '#0E2138'
const RULE = '#1D3350'
const MUTED = '#A6B5CA'
const RED = '#F2B7A6'

const serif = DEMO_HEAD
const sans = DEMO_UI

const DAY = 86400000
const dt = (s) => new Date(s + 'T00:00:00Z')
const daysBetween = (a, b) => Math.round((b - a) / DAY)

const money0 = (n) => '$' + Math.abs(Math.round(n)).toLocaleString('en-US')
const money2 = (n) => '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtD = (s) => s ? dt(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '—'
const fmtLong = (s) => dt(s).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

// The sample rows are dated around Aug 21, 2026 (see supabase-ardesk.sql).
// A sample stuck in August looks abandoned, so every date is shown 16 weeks later and
// "today" moves with it. Whole weeks keep weekdays and every days-past-due exactly as
// seeded. Nothing is written back; to roll again, change these two lines together.
const SAMPLE_SHIFT_DAYS = 112
const AS_OF = new Date('2026-12-11T12:00:00Z')
const shiftIso = (v) => {
  const d = new Date(`${v.slice(0, 10)}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + SAMPLE_SHIFT_DAYS)
  return `${d.toISOString().slice(0, 10)}${v.slice(10)}`
}
const shiftRows = (rows) => (rows || []).map((row) => {
  const out = {}
  for (const [k, v] of Object.entries(row)) out[k] = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? shiftIso(v) : v
  return out
})
const AS_OF_LABEL = AS_OF.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const BOUNCE_SINCE = shiftIso('2026-03-01')

export default function ArDesk() {
  const [expanded, setExpanded] = useState(null)
  const [selected, setSelected] = useState(() => new Set(MODEL.rows.map((c) => c.id))) // customer ids
  const [invoiceModal, setInvoiceModal] = useState(null)
  const [stmtModal, setStmtModal] = useState(null)
  const [run, setRun] = useState(null) // null | 'confirm' | progress number | 'done'
  const [sentInvoices, setSentInvoices] = useState({})
  const [ranOnce, setRanOnce] = useState(false)

  const M = MODEL

  const toggle = (id) => {
    const next = new Set(selected)
    next.has(id) ? next.delete(id) : next.add(id)
    setSelected(next)
  }
  const allChecked = selected.size === M.rows.length
  const sendList = M.rows.filter((c) => selected.has(c.id))

  return (
    <Frame>
      <h1>Statements</h1>
      <p className="lead">
        {M.rows.length} open balances, {money0(M.arTotal)} together. All of them are checked to go out. Uncheck anyone you want
        to skip. Statements send from {SENDER_EMAIL}, so replies come back to you.
      </p>

      {ranOnce && (
        <div style={{ background: PANEL, border: `1px solid ${RULE}`, borderRadius: '6px', padding: '14px 16px', marginBottom: '16px', fontSize: '15px', color: INK }}>
          <b>Statements sent.</b> {sendList.filter((c) => !c.bouncing).length} went out. This is a sample, so nothing was emailed.
          {sendList.some((c) => c.bouncing) && <> {sendList.filter((c) => c.bouncing).length} held back until the email address is fixed.</>}
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: 0, gap: '10px', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', color: SLATE, cursor: 'pointer' }}>
            <input type="checkbox" checked={allChecked} onChange={() => setSelected(allChecked ? new Set() : new Set(M.rows.map((c) => c.id)))} style={{ width: '15px', height: '15px', accentColor: BTN }} />
            {selected.size} of {M.rows.length} selected
          </label>
          <button className="primary" disabled={selected.size === 0} onClick={() => setRun('confirm')}>
            Send {selected.size} statement{selected.size === 1 ? '' : 's'}
          </button>
        </div>
        <table className="list">
          <thead><tr>
            <th className="th" style={{ width: '34px' }}></th>
            <th className="th">Customer</th>
            <th className="th r">Open balance</th>
            <th className="th r">Oldest invoice</th>
            <th className="th">Last statement</th>
            <th className="th" style={{ width: '210px' }}></th>
          </tr></thead>
          <tbody>
            {M.rows.map((c) => (
              <React.Fragment key={c.id}>
                <tr className="rowbtn" onClick={() => setExpanded(expanded === c.id ? null : c.id)}>
                  <td className="td" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} style={{ width: '15px', height: '15px', accentColor: BTN, cursor: 'pointer' }} />
                  </td>
                  <td className="td ink" style={{ fontWeight: 600, whiteSpace: 'normal' }}>
                    <span style={{ display: 'inline-block', width: '16px', color: MUTED, fontSize: '14px' }}>{expanded === c.id ? '▾' : '▸'}</span>{c.name}
                    {c.bouncing && <div style={{ fontSize: '14px', color: RED, fontWeight: 600, paddingLeft: '16px' }}>email bounced, fix the address</div>}
                  </td>
                  <td className="td r ink" style={{ fontWeight: 700 }}>{money0(c.balance)}</td>
                  <td className="td r" style={{ color: SLATE }}>
                    {c.oldest <= 0 ? 'not due yet' : `${c.oldest} days past due`}
                  </td>
                  <td className="td" style={{ color: c.stmtAge == null || c.stmtAge > 60 ? INK : SLATE }}>
                    {c.lastStmt ? `${fmtD(c.lastStmt)}, ${c.stmtAge} days ago` : 'never'}
                  </td>
                  <td className="td r" style={{ whiteSpace: 'nowrap' }}>
                    <button className="ghost" style={{ marginRight: '6px' }} onClick={(e) => { e.stopPropagation(); setExpanded(expanded === c.id ? null : c.id) }}>
                      {c.invs.length} invoice{c.invs.length === 1 ? '' : 's'}
                    </button>
                    <button className="ghost" onClick={(e) => { e.stopPropagation(); setStmtModal(c.id) }}>Statement</button>
                  </td>
                </tr>
                {expanded === c.id && (
                  <tr><td colSpan={6} style={{ padding: 0, borderBottom: 0 }}>
                    <div style={{ background: '#0B1B2F', padding: '10px 16px 14px' }}>
                      <div style={{ fontSize: '14px', color: MUTED, fontWeight: 700, margin: '4px 0 8px' }}>Open invoices. Tap one to view or send it.</div>
                      {c.invs.map((i) => (
                        <div key={i.id} className="invrow" onClick={() => setInvoiceModal(i)}>
                          <span style={{ fontWeight: 600, color: INK }}>#{i.doc_num}</span>
                          <span style={{ color: MUTED }}>{fmtD(i.txn_date)}</span>
                          <span style={{ color: i.dpd > 0 ? RED : MUTED }}>{i.dpd > 0 ? `${i.dpd} days past due` : 'not due yet'}</span>
                          <span style={{ flex: 1 }}>
                            {sentInvoices[i.id] ? <span className="tag">sent</span>
                              : i.email_status === 'never_sent' ? <span className="tag warn">never emailed</span>
                              : i.email_status === 'bounced' ? <span className="tag warn">bounced</span> : null}
                          </span>
                          <span style={{ fontWeight: 700, color: INK, fontVariantNumeric: 'tabular-nums' }}>{money2(Number(i.balance))}</span>
                        </div>
                      ))}
                    </div>
                  </td></tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {M.neverSentCount > 0 && (
        <p className="after">
          {M.neverSentCount} invoices, {money0(M.neverSentTotal)}, were made in QuickBooks but never emailed. They are marked
          inside each customer, and the statement covers them too.
        </p>
      )}
      <p className="after">It reads QuickBooks and never posts back. The invoice you see is the PDF QuickBooks makes.</p>

      {invoiceModal && <InvoiceModal M={M} inv={invoiceModal} onClose={() => setInvoiceModal(null)} sentInvoices={sentInvoices} setSentInvoices={setSentInvoices} />}
      {stmtModal != null && <StatementModal M={M} custId={stmtModal} onClose={() => setStmtModal(null)} />}
      {run != null && <RunModal list={sendList} onClose={(finished) => { setRun(null); if (finished) setRanOnce(true) }} run={run} setRun={setRun} />}
    </Frame>
  )
}

function Frame({ children }) {
  return (
    <>
      <SampleHead
        title="Garber Paper & Supply | Statements sample"
        description="Sample screen for sending every customer statement from QuickBooks in one go. Made-up business."
        path="/ar-desk"
      />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: `
        *{box-sizing:border-box;margin:0;padding:0}
        html,body{background:${PAPER}}
        ${DEMO_RENDER_HINTS}
        body{color:${SLATE};font-size:15px;line-height:1.5}
        table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
        h1,h2,h3{font-family:${serif};color:${INK};font-weight:590}
        h1{font-size:32px;line-height:1.15;letter-spacing:-.025em;margin-bottom:10px}
        .biz{font-size:17px;font-weight:590;color:${INK};margin-bottom:26px}
        .biz span{display:block;font-size:14px;font-weight:400;color:${MUTED};margin-top:2px}
        .lead{font-size:16px;max-width:640px;margin-bottom:24px}
        .after{font-size:15px;max-width:640px;margin-top:18px}
        button{font-family:${sans}}
        .card{background:${PANEL};border:1px solid ${RULE};border-radius:6px;overflow-x:auto}
        .th{padding:10px 12px;font-size:14px;color:${MUTED};font-weight:400;text-align:left;white-space:nowrap}
        .th.r{text-align:right}
        .td{padding:12px;color:${SLATE};font-size:15px;white-space:nowrap;vertical-align:top}
        .td.r{text-align:right}
        .td.ink{color:${INK}}
        .rowbtn{cursor:pointer}
        .rowbtn:hover td{background:#13294A}
        .ghost{border:1px solid #2B4567;background:none;color:${INK};font-size:14px;font-weight:500;padding:6px 12px;border-radius:5px;cursor:pointer}
        .ghost:hover{border-color:#A6B5CA}
        .primary{border:0;background:${BTN};color:#07142A;font-size:15px;font-weight:590;padding:10px 18px;border-radius:5px;cursor:pointer}
        .primary:disabled{opacity:.55;cursor:default}
        .pd:before{content:', '}
        .tag{font-size:14px;color:${MUTED};white-space:nowrap}
        .tag.warn{color:#EBC98A}
        .invrow{display:flex;gap:4px 14px;flex-wrap:wrap;align-items:baseline;padding:9px 8px;cursor:pointer;font-size:15px}
        .invrow:hover{background:#13294A}
        @media(max-width:760px){
          h1{font-size:28px}
          .list thead{display:none}
          .list tbody{display:block}
          .list tr.rowbtn{display:grid;grid-template-columns:30px 1fr auto;gap:2px 8px;padding:14px 14px}
          .list tr.rowbtn td{display:block;padding:0;text-align:left;white-space:normal}
          .list tr.rowbtn td:nth-child(1){grid-row:1/4}
          .list tr.rowbtn td:nth-child(4),.list tr.rowbtn td:nth-child(5){grid-column:2/-1}
          .list tr.rowbtn td:nth-child(5):before{content:'Last statement '}
          .list tr.rowbtn td:nth-child(6){grid-column:2/-1;margin-top:8px}
          .list tr:not(.rowbtn),.list tr:not(.rowbtn)>td{display:block}
          .ghost{min-height:40px}
          .print-doc{padding:18px 16px!important}
          .print-doc .td,.print-doc .th{padding:8px 5px;white-space:normal}
          .print-doc .pd:before{content:none}
          .print-doc .td,.print-doc .th{font-size:14px}
          .print-doc .pd{display:block;white-space:nowrap}
          .stmt td:first-child,.stmt th:first-child{display:none}
          .doc-r{text-align:left!important}
          .invrow{display:grid;grid-template-columns:auto 1fr auto}
          .invrow>:nth-child(3){grid-column:1/3;grid-row:2}
          .invrow>:nth-child(4){grid-column:3;grid-row:2}
          .invrow>:last-child{grid-column:3;grid-row:1;text-align:right}
          .list tr.rowbtn:hover{background:#13294A}
          .list tr.rowbtn td,.list tr.rowbtn:hover td{background:none!important}
        }
        @media print{
          body *{visibility:hidden}
          .print-doc,.print-doc *{visibility:visible;color:#000!important}
          .print-doc{position:absolute;left:0;top:0;width:100%;background:#fff!important;border:0!important}
          html,body{background:#fff}
        }
      ` }} />
      <DemoLobby />
      <div className={DEMO_PORTAL_ROOT_CLASS} style={{ maxWidth: '980px', margin: '0 auto', padding: '26px 18px 48px' }}>
        <div className="biz">{BIZ}<span>Sample. Every name and number is made up. As of {AS_OF_LABEL}</span></div>
        {children}
      </div>
    </>
  )
}

// ── model ────────────────────────────────────────────────────────────────

function buildModel(raw) {
  const custById = Object.fromEntries(raw.customers.map((c) => [c.id, c]))
  const linesByInv = {}
  for (const l of raw.lines) { (linesByInv[l.invoice_id] = linesByInv[l.invoice_id] || []).push(l) }
  const paysByCust = {}
  for (const p of raw.payments) { (paysByCust[p.customer_id] = paysByCust[p.customer_id] || []).push(p) }

  const open = raw.invoices.filter((i) => i.status === 'open').map((i) => ({
    ...i, cust: custById[i.customer_id],
    dpd: daysBetween(dt(i.due_date), AS_OF),
    lines: linesByInv[i.id] || [],
  }))

  const lastStmt = {}
  const bouncing = {}
  for (const s of raw.sendLog) {
    if (s.kind === 'statement' && (!lastStmt[s.customer_id] || s.sent_at > lastStmt[s.customer_id])) lastStmt[s.customer_id] = s.sent_at
    if (s.status === 'bounced' && s.sent_at >= BOUNCE_SINCE) bouncing[s.customer_id] = true
  }

  const rows = raw.customers.map((c) => {
    const invs = open.filter((i) => i.customer_id === c.id).sort((a, b) => b.dpd - a.dpd)
    const balance = invs.reduce((s, i) => s + Number(i.balance), 0)
    return {
      ...c, invs, balance,
      oldest: invs.length ? Math.max(...invs.map((i) => i.dpd)) : null,
      lastStmt: lastStmt[c.id] || null,
      stmtAge: lastStmt[c.id] ? daysBetween(dt(lastStmt[c.id]), AS_OF) : null,
      bouncing: !!bouncing[c.id],
    }
  }).filter((c) => c.balance >= 100).sort((a, b) => b.balance - a.balance)

  const arTotal = rows.reduce((s, c) => s + c.balance, 0)
  const neverSent = open.filter((i) => i.email_status === 'never_sent')

  return {
    rows, arTotal, custById, paysByCust,
    neverSentCount: neverSent.length,
    neverSentTotal: neverSent.reduce((s, i) => s + Number(i.balance), 0),
  }
}

// ── modals ───────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(5,15,28,.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', overflowY: 'auto' }}>
      <div onClick={(e) => e.stopPropagation()} className="card" style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(5,15,28,.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '14px 20px', borderBottom: 0, position: 'sticky', top: 0, background: PANEL, zIndex: 2 }}>
          <h2 style={{ fontSize: '17px' }}>{title}</h2>
          <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '15px', cursor: 'pointer', color: MUTED }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// The batch send — confirm, quick progress, done.
function RunModal({ list, onClose, run, setRun }) {
  const done = typeof run === 'number' && run >= list.length
  useEffect(() => {
    if (typeof run !== 'number' || done) return
    const t = setTimeout(() => setRun(run + 1), 80)
    return () => clearTimeout(t)
  }, [run, done, setRun])
  return (
    <Modal title={done ? 'Sent' : 'Send statements'} onClose={() => onClose(done)}>
      <div style={{ padding: '18px 20px' }}>
        {run === 'confirm' && (
          <>
            <p style={{ fontSize: '15px', color: SLATE, lineHeight: 1.65, marginBottom: '16px' }}>
              Send <b style={{ color: INK }}>{list.length} statements</b> from <b style={{ color: INK }}>{SENDER_EMAIL}</b>?
              {list.some((c) => c.bouncing) && <> ({list.filter((c) => c.bouncing).length} will be held, their email bounced.)</>}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button className="ghost" onClick={() => onClose(false)}>Cancel</button>
              <button className="primary" onClick={() => setRun(0)}>Send</button>
            </div>
          </>
        )}
        {typeof run === 'number' && (
          <>
            <div style={{ maxHeight: '280px', overflowY: 'auto', border: `1px solid ${RULE}`, borderRadius: '3px', marginBottom: '14px' }}>
              {list.map((c, k) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: 0, fontSize: '14px' }}>
                  <span style={{ fontWeight: 600, color: k < run ? INK : '#7F90AA' }}>{c.name}</span>
                  <span style={{ color: k < run ? (c.bouncing ? RED : SLATE) : '#7F90AA' }}>
                    {k < run ? (c.bouncing ? 'held, bad email' : 'sent') : k === run ? 'sending…' : ''}
                  </span>
                </div>
              ))}
            </div>
            {done && (
              <p style={{ fontSize: '15px', color: SLATE, lineHeight: 1.6, marginBottom: '14px' }}>
                <b style={{ color: INK }}>{list.filter((c) => !c.bouncing).length} statements sent</b> (sample, nothing was emailed).
                Replies come back to {SENDER_EMAIL}.
              </p>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className={done ? 'primary' : 'ghost'} onClick={() => onClose(done)}>{done ? 'Done' : 'Close'}</button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

// Invoice preview, styled after QBO's template. In production this is the
// literal PDF Intuit generates for the invoice.
function InvoiceModal({ M, inv, onClose, sentInvoices, setSentInvoices }) {
  const c = inv.cust || M.custById[inv.customer_id]
  const sent = !!sentInvoices[inv.id]
  const lines = inv.lines.length ? inv.lines : [{ id: 0, item: 'Supplies & freight', qty: 1, rate: inv.amount, amount: inv.amount }]
  return (
    <Modal title={`Invoice #${inv.doc_num}`} onClose={onClose}>
      <div style={{ padding: '20px' }}>
        <div className="card print-doc" style={{ padding: '24px 26px', marginBottom: '14px', overflowX: 'visible' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', gap: '10px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: serif, fontSize: '18px', fontWeight: 700, color: INK }}>{BIZ}</div>
              <div style={{ fontSize: '14px', color: MUTED, lineHeight: 1.6, marginTop: '4px' }}>214 Mill Street, Rochester, NY 14614<br />(585) 555-0114<br />{SENDER_EMAIL}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '18px', color: SLATE, fontWeight: 590 }}>Invoice</div>
              <div style={{ fontSize: '14px', color: SLATE, marginTop: '4px' }}># {inv.doc_num}</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', gap: '14px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '14px', color: MUTED, fontWeight: 700, marginBottom: '4px' }}>Bill to</div>
              <div style={{ fontSize: '15px', color: INK, fontWeight: 600 }}>{c.name}</div>
              <div style={{ fontSize: '14px', color: SLATE }}>{c.contact}<br />{c.email}</div>
            </div>
            <table style={{ width: 'auto', fontSize: '14px' }}>
              <tbody>
                <tr><td style={{ padding: '2px 14px 2px 0', color: MUTED }}>Invoice date</td><td style={{ color: INK, textAlign: 'right' }}>{fmtD(inv.txn_date)}</td></tr>
                <tr><td style={{ padding: '2px 14px 2px 0', color: MUTED }}>Terms</td><td style={{ color: INK, textAlign: 'right' }}>Net {c.terms_days}</td></tr>
                <tr><td style={{ padding: '2px 14px 2px 0', color: MUTED }}>Due date</td><td style={{ color: INK, textAlign: 'right', fontWeight: 700 }}>{fmtD(inv.due_date)}</td></tr>
              </tbody>
            </table>
          </div>
          <table>
            <thead><tr><th className="th">Activity</th><th className="th r">Qty</th><th className="th r">Rate</th><th className="th r">Amount</th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td className="td" style={{ whiteSpace: 'normal' }}>{l.item}</td>
                  <td className="td r">{Number(l.qty)}</td>
                  <td className="td r">{money2(Number(l.rate))}</td>
                  <td className="td r ink">{money2(Number(l.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '14px', color: MUTED, fontWeight: 700 }}>Balance due</div>
              <div style={{ fontFamily: serif, fontSize: '25px', fontWeight: 700, color: INK }}>{money2(Number(inv.balance))}</div>
              {Number(inv.balance) < Number(inv.amount) && <div style={{ fontSize: '14px', color: MUTED }}>of {money2(Number(inv.amount))} , partly paid</div>}
            </div>
          </div>
        </div>
        <div style={{ fontSize: '14px', color: MUTED, lineHeight: 1.6, marginBottom: '14px' }}>
          Sample preview. In your portal this is the PDF QuickBooks makes.
        </div>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button className="ghost" onClick={onClose}>Close</button>
          <button className="primary" disabled={sent} onClick={() => setSentInvoices((s) => ({ ...s, [inv.id]: true }))}>
            {sent ? 'Sent' : 'Send it'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// The statement — the document QuickBooks has no button for.
function StatementModal({ M, custId, onClose }) {
  const c = M.rows.find((x) => x.id === custId)
  if (!c) return null
  const pays = (M.paysByCust[c.id] || []).filter((p) => daysBetween(dt(p.date), AS_OF) <= 60).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Modal title={`Statement, ${c.name}`} onClose={onClose}>
      <div style={{ padding: '20px' }}>
        <div className="card print-doc" style={{ padding: '24px 26px', marginBottom: '14px', overflowX: 'visible' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', gap: '10px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: serif, fontSize: '18px', fontWeight: 700, color: INK }}>{BIZ}</div>
              <div style={{ fontSize: '14px', color: MUTED, lineHeight: 1.6, marginTop: '4px' }}>214 Mill Street, Rochester, NY 14614<br />(585) 555-0114<br />{SENDER_EMAIL}</div>
            </div>
            <div className="doc-r" style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '16px', color: SLATE, fontWeight: 590 }}>Statement</div>
              <div style={{ fontSize: '14px', color: SLATE, marginTop: '4px' }}>as of {fmtLong(AS_OF.toISOString().slice(0, 10))}</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '16px', gap: '14px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '14px', color: MUTED, fontWeight: 700, marginBottom: '4px' }}>For</div>
              <div style={{ fontSize: '15px', color: INK, fontWeight: 600 }}>{c.name}</div>
              <div style={{ fontSize: '14px', color: SLATE }}>{c.contact}<br />{c.email}</div>
            </div>
            <div className="doc-r" style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '14px', color: MUTED, fontWeight: 700 }}>Amount due</div>
              <div style={{ fontFamily: serif, fontSize: '25px', fontWeight: 700, color: INK }}>{money2(c.balance)}</div>
            </div>
          </div>
          <table className="stmt">
            <thead><tr><th className="th">Date</th><th className="th">Invoice</th><th className="th">Due</th><th className="th r">Open balance</th></tr></thead>
            <tbody>
              {[...c.invs].sort((a, b) => a.txn_date.localeCompare(b.txn_date)).map((i) => (
                <tr key={i.id}>
                  <td className="td">{fmtD(i.txn_date)}</td>
                  <td className="td ink" style={{ fontWeight: 600 }}>#{i.doc_num}</td>
                  <td className="td" style={{ color: SLATE }}>{fmtD(i.due_date)}{i.dpd > 0 && <span className="pd">{i.dpd} days past due</span>}</td>
                  <td className="td r ink" style={{ fontWeight: 600 }}>{money2(Number(i.balance))}</td>
                </tr>
              ))}
              <tr style={{ background: '#0B1B2F' }}>
                <td className="td" />
                <td className="td ink" colSpan={2} style={{ fontWeight: 700 }}>Total due</td>
                <td className="td r ink" style={{ fontWeight: 700, fontFamily: serif, fontSize: '15px' }}>{money2(c.balance)}</td>
              </tr>
            </tbody>
          </table>
          {pays.length > 0 && (
            <>
              <div style={{ fontSize: '14px', color: MUTED, fontWeight: 700, margin: '14px 0 4px' }}>Payments received in the last 60 days. Thank you.</div>
              <table>
                <tbody>
                  {pays.map((p) => (
                    <tr key={p.id}>
                      <td className="td">{fmtD(p.date)}</td>
                      <td className="td">{p.method}{p.ref ? ` #${p.ref}` : ''}</td>
                      <td className="td r">{money2(Number(p.amount))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <div style={{ fontSize: '14px', color: MUTED, marginTop: '14px', lineHeight: 1.6 }}>
            Questions about this statement? Reply to this email and it goes to {SENDER}.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button className="ghost" onClick={() => window.print()}>Print or PDF</button>
          <button className="ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </Modal>
  )
}

const rows = (t) => shiftRows(sampleRows(ROWS, t))
const MODEL = buildModel({
  customers: rows('arp_customers'),
  invoices: rows('arp_invoices'),
  lines: rows('arp_invoice_lines'),
  payments: rows('arp_payments'),
  sendLog: rows('arp_send_log'),
})
