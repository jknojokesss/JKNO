import { useState, useEffect, useMemo, useRef } from 'react'
import Head from 'next/head'
import SampleHead from '../components/SampleHead'
import { useRouter } from 'next/router'
import { isDemoEmbedQuery } from '../lib/demoEmbed'
import DemoFontLinks from '../components/DemoFontLinks'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI, DEMO_HEAD } from '../lib/demoFonts'
import DemoLobby from '../components/DemoLobby'

/* ─── Kittredge Fence Co. job entry portal — demo scaffold ────────────────────
   Business name is invented; this is a sales demo, not a named prospect.
   UI only. The QuickBooks tab is a simulation of what the push would produce.

   The owner and the crew can run the whole day in it: a request comes in, gets
   measured, quoted, booked and put on the schedule; the crew logs hours and
   material from their own login; the office bills it and records the payment.
   Everything reads one list of jobs, one list of visits and one list of bills,
   so the cash on Today and Money always agrees with the jobs.

   Rules:
   1. A cost is always logged on a job. Material for the yard is the exception,
      and it sits in stock until a job takes it.
   2. No accounting words outside the QuickBooks tab. "Estimate" is "quote",
      "invoice" is "bill", "variance" is "$366 over".
   3. The crew login never shows a dollar amount. Extra work from the crew goes
      to the office for a price.
   4. Pinned to Wednesday, December 30, 2026, like the other samples.
   ────────────────────────────────────────────────────────────────────── */

const BIZ = 'Kittredge Fence Co.'

// neutral shell — brand colors drop in here once their site is sampled
const INK = '#F3F6FB', BG = '#081627', CARD = '#0E2138', BORDER = '#1D3350'
const MUTED = '#A6B5CA', FAINT = '#94A2B8', SOFT = '#0B1B2F'
// the one accent family: money flags only
const GREEN = '#5FD39A', AMBER = '#E5B96A', RED = '#F0A08C'
// the other system — Intuit green, and QuickBooks' own charcoal nav
const QB = '#5FD39A', QBDARK = '#5FD39A', QBINK = '#F3F6FB', QBLINE = '#0B1B2F'

const head = DEMO_HEAD
const ui = DEMO_UI

const LABOR_RATE = 42 // burdened crew hour

const fmt = (n) => '$' + Math.round(n).toLocaleString()
const fmt2 = (n) => '$' + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dshort = (iso) => {
  if (!iso) return ''
  const [, m, d] = iso.split('-')
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1] + ' ' + +d
}

/* ─── Assemblies: data, not code. Roofing is a new row. ───────────────── */

const ASSEMBLIES = [
  {
    id: 'cedar6', name: "6' cedar privacy fence", unit: 'LF', price: 48,
    lines: [
      { item: '4x4x8 cedar post', type: 'material', per: 0.125 },
      { item: "6'x8' cedar privacy panel", type: 'material', per: 0.125 },
      { item: 'Concrete mix, 60 lb bag', type: 'material', per: 0.25 },
      { item: 'Cedar post cap', type: 'material', per: 0.125 },
      { item: 'Fence screws, 5 lb box', type: 'material', per: 0.02 },
      { item: 'Install labor', type: 'labor', per: 0.20 },
    ],
  },
  {
    id: 'vinyl6', name: "6' vinyl privacy fence, white", unit: 'LF', price: 62,
    lines: [
      { item: 'Vinyl line post, 5x5', type: 'material', per: 0.125 },
      { item: "6'x8' vinyl panel kit", type: 'material', per: 0.125 },
      { item: 'Vinyl post cap', type: 'material', per: 0.125 },
      { item: 'Concrete mix, 60 lb bag', type: 'material', per: 0.25 },
      { item: 'Install labor', type: 'labor', per: 0.18 },
    ],
  },
  {
    id: 'chain4', name: "4' chain link, galvanized", unit: 'LF', price: 28,
    lines: [
      { item: '1-3/8" line post', type: 'material', per: 0.10 },
      { item: "Top rail, 10' stick", type: 'material', per: 0.10 },
      { item: "4' galvanized mesh", type: 'material', per: 1 },
      { item: 'Tension & brace kit', type: 'material', per: 0.02 },
      { item: 'Concrete mix, 60 lb bag', type: 'material', per: 0.20 },
      { item: 'Install labor', type: 'labor', per: 0.12 },
    ],
  },
  {
    id: 'alum4', name: "4' aluminum ornamental, black", unit: 'LF', price: 68,
    lines: [
      { item: 'Aluminum line post', type: 'material', per: 0.125 },
      { item: "4'x6' aluminum panel", type: 'material', per: 0.167 },
      { item: 'Bracket kit', type: 'material', per: 0.167 },
      { item: 'Concrete mix, 60 lb bag', type: 'material', per: 0.25 },
      { item: 'Install labor', type: 'labor', per: 0.16 },
    ],
  },
  {
    id: 'gate1', name: "Walk gate, 4' cedar", unit: 'EA', price: 625,
    lines: [
      { item: 'Gate frame kit', type: 'material', per: 1 },
      { item: 'Cedar pickets, gate', type: 'material', per: 1 },
      { item: 'Hinges & latch set', type: 'material', per: 1 },
      { item: '4x4 gate post', type: 'material', per: 2 },
      { item: 'Install labor', type: 'labor', per: 2.5 },
    ],
  },
  {
    id: 'gate2', name: "Drive gate, 10' double cedar", unit: 'EA', price: 1650,
    lines: [
      { item: 'Heavy gate frame kit', type: 'material', per: 1 },
      { item: 'Cedar pickets, drive gate', type: 'material', per: 1 },
      { item: 'Drop rod & cane bolt', type: 'material', per: 1 },
      { item: 'Heavy hinges & latch', type: 'material', per: 1 },
      { item: '6x6 gate post', type: 'material', per: 2 },
      { item: 'Install labor', type: 'labor', per: 6 },
    ],
  },
  {
    id: 'tearout', name: 'Tear out & haul away the old fence', unit: 'LF', price: 9,
    lines: [
      { item: 'Dump fees', type: 'fee', per: 1, cost: 1.20 },
      { item: 'Demo labor', type: 'labor', per: 0.08 },
    ],
  },
]

/* ─── What's in the yard. Assembly line items resolve against this. ───── */

// `sell` + `price` = also sold over the counter to other contractors.
const STOCK_SEED = [
  { name: '4x4x8 cedar post', unit: 'ea', onHand: 64, cost: 26, whole: true, sell: true, price: 36 },
  { name: "6'x8' cedar privacy panel", unit: 'ea', onHand: 12, cost: 92, whole: true, sell: true, price: 128 },
  { name: 'Cedar post cap', unit: 'ea', onHand: 96, cost: 5, whole: true, sell: true, price: 8 },
  { name: 'Fence screws, 5 lb box', unit: 'box', onHand: 14, cost: 47.50, whole: true, sell: true, price: 66 },
  { name: 'Concrete mix, 60 lb bag', unit: 'bag', onHand: 180, cost: 7, whole: true },
  { name: 'Vinyl line post, 5x5', unit: 'ea', onHand: 22, cost: 42, whole: true, sell: true, price: 58 },
  { name: "6'x8' vinyl panel kit", unit: 'ea', onHand: 9, cost: 155, whole: true, sell: true, price: 215 },
  { name: 'Vinyl post cap', unit: 'ea', onHand: 30, cost: 9, whole: true, sell: true, price: 14 },
  { name: '1-3/8" line post', unit: 'ea', onHand: 78, cost: 18, whole: true, sell: true, price: 26 },
  { name: "Top rail, 10' stick", unit: 'ea', onHand: 44, cost: 21, whole: true, sell: true, price: 30 },
  { name: "4' galvanized mesh", unit: 'LF', onHand: 320, cost: 4.60, sell: true, price: 6.40 },
  { name: 'Tension & brace kit', unit: 'kit', onHand: 6, cost: 42.50, whole: true, sell: true, price: 59 },
  { name: 'Aluminum line post', unit: 'ea', onHand: 18, cost: 62, whole: true, sell: true, price: 86 },
  { name: "4'x6' aluminum panel", unit: 'ea', onHand: 11, cost: 148, whole: true, sell: true, price: 205 },
  { name: 'Bracket kit', unit: 'kit', onHand: 24, cost: 12, whole: true, sell: true, price: 18 },
  { name: 'Gate frame kit', unit: 'ea', onHand: 4, cost: 95, whole: true, sell: true, price: 132 },
  { name: 'Cedar pickets, gate', unit: 'set', onHand: 6, cost: 70, whole: true, sell: true, price: 98 },
  { name: 'Hinges & latch set', unit: 'set', onHand: 7, cost: 58, whole: true, sell: true, price: 80 },
  { name: '4x4 gate post', unit: 'ea', onHand: 26, cost: 26, whole: true, sell: true, price: 36 },
  { name: 'Heavy gate frame kit', unit: 'ea', onHand: 3, cost: 260, whole: true, sell: true, price: 360 },
  { name: 'Cedar pickets, drive gate', unit: 'set', onHand: 4, cost: 165, whole: true, sell: true, price: 229 },
  { name: 'Drop rod & cane bolt', unit: 'set', onHand: 5, cost: 85, whole: true, sell: true, price: 118 },
  { name: 'Heavy hinges & latch', unit: 'set', onHand: 4, cost: 140, whole: true, sell: true, price: 194 },
  { name: '6x6 gate post', unit: 'ea', onHand: 8, cost: 68, whole: true, sell: true, price: 94 },
]

const stockOf = (list, name) => list.find((s) => s.name === name)

const CREW = ['Miguel R.', 'Danny T.', 'Junior P.', 'Wes K.', 'Tomás A.']
const VENDORS = ['Hadley Fence Supply', 'Cedar Supply Co.', 'Ready-Mix Supply', 'Colby Fasteners', 'Ridley Hardware', 'County Transfer Station']
const CUSTOMERS = ['Ana Delgado', 'Northview Townhomes HOA', 'Robert Callahan', 'Peter Marchetti', 'Grace Oyelaran', 'Sunrise Property Mgmt.', 'Judith Abrams']

/* ─── Seed jobs. Smith residence is created live in the demo. ─────────── */

const SEED_JOBS = [
  {
    id: 'j1', name: 'Delgado backyard', customer: 'Ana Delgado',
    address: '412 Ridgeway Ave', status: 'Working on it',
    assemblies: [
      { assemblyId: 'vinyl6', qty: 96, price: 62 },
      { assemblyId: 'gate2', qty: 1, price: 1650 },
    ],
    labor: [
      { id: 'l1', date: '2026-12-28', crew: ['Miguel R.', 'Danny T.'], hours: 8 },
      { id: 'l2', date: '2026-12-29', crew: ['Miguel R.', 'Danny T.'], hours: 7 },
    ],
    pulls: [
      {
        id: 'p1', date: '2026-12-22', lines: [
          { name: 'Vinyl line post, 5x5', qty: 12, cost: 42 },
          { name: "6'x8' vinyl panel kit", qty: 12, cost: 155 },
          { name: 'Vinyl post cap', qty: 12, cost: 9 },
          { name: 'Concrete mix, 60 lb bag', qty: 24, cost: 7 },
        ],
      },
    ],
    deliveries: [
      { id: 'd1', date: '2026-12-29', vendor: 'Cedar Supply Co.', desc: 'Drive gate frame, hardware and 6x6 posts', amount: 870, photo: null,
        covers: ['Heavy gate frame kit', 'Cedar pickets, drive gate', 'Drop rod & cane bolt', 'Heavy hinges & latch', '6x6 gate post'] },
    ],
    changes: [],
    invoices: [{ id: 'i1', date: '2026-12-22', amount: 3000, memo: 'Deposit' }],
    payments: [{ id: 'y1', date: '2026-12-23', amount: 3000, method: 'Check 2214' }],
  },
  {
    id: 'j2', name: 'Northview, phase 1', customer: 'Northview Townhomes HOA',
    address: '1900 Northview Dr', status: 'Working on it',
    assemblies: [
      { assemblyId: 'chain4', qty: 420, price: 28 },
      { assemblyId: 'tearout', qty: 420, price: 9 },
    ],
    labor: [
      { id: 'l3', date: '2026-12-14', crew: ['Miguel R.', 'Danny T.', 'Wes K.'], hours: 9 },
      { id: 'l4', date: '2026-12-15', crew: ['Danny T.', 'Wes K.'], hours: 8 },
      { id: 'l5', date: '2026-12-17', crew: ['Miguel R.', 'Junior P.', 'Wes K.'], hours: 8 },
      { id: 'l6', date: '2026-12-29', crew: ['Tomás A.', 'Junior P.'], hours: 6 },
    ],
    pulls: [
      {
        id: 'p2', date: '2026-12-14', lines: [
          { name: '1-3/8" line post', qty: 42, cost: 18 },
          { name: "Top rail, 10' stick", qty: 42, cost: 21 },
          { name: "4' galvanized mesh", qty: 420, cost: 4.60 },
          { name: 'Tension & brace kit', qty: 9, cost: 42.50 },
          { name: 'Concrete mix, 60 lb bag', qty: 84, cost: 7 },
        ],
      },
    ],
    deliveries: [
      { id: 'd2', date: '2026-12-17', vendor: 'Hadley Fence Supply', desc: 'Extra mesh and posts for the east line', amount: 1120, photo: null },
      { id: 'd3', date: '2026-12-29', vendor: 'County Transfer Station', desc: 'Dump fees, old fence haul away', amount: 582, photo: null },
    ],
    changes: [
      { id: 'c1', desc: 'Add 60 more feet along the east property line', amount: 2240, approved: true, billed: false },
    ],
    invoices: [{ id: 'i2', date: '2026-12-18', amount: 8000, memo: 'Progress billing' }],
    payments: [{ id: 'y2', date: '2026-12-28', amount: 5000, method: 'ACH' }],
  },
  {
    id: 'j3', name: 'Callahan property', customer: 'Robert Callahan',
    address: '77 Old Mill Rd', status: 'Done',
    assemblies: [
      { assemblyId: 'cedar6', qty: 210, price: 48 },
      { assemblyId: 'gate1', qty: 1, price: 625 },
    ],
    labor: [
      { id: 'l7', date: '2026-12-03', crew: ['Miguel R.', 'Danny T.', 'Junior P.'], hours: 8 },
      { id: 'l8', date: '2026-12-04', crew: ['Miguel R.', 'Danny T.'], hours: 9 },
    ],
    pulls: [
      {
        id: 'p3', date: '2026-12-03', lines: [
          { name: '4x4x8 cedar post', qty: 27, cost: 26 },
          { name: "6'x8' cedar privacy panel", qty: 27, cost: 92 },
          { name: 'Cedar post cap', qty: 27, cost: 5 },
          { name: 'Concrete mix, 60 lb bag', qty: 53, cost: 7 },
          { name: 'Fence screws, 5 lb box', qty: 5, cost: 47.50 },
        ],
      },
      {
        id: 'p4', date: '2026-12-04', lines: [
          { name: 'Gate frame kit', qty: 1, cost: 95 },
          { name: 'Cedar pickets, gate', qty: 1, cost: 70 },
          { name: 'Hinges & latch set', qty: 1, cost: 58 },
          { name: '4x4 gate post', qty: 2, cost: 26 },
        ],
      },
    ],
    deliveries: [],
    changes: [
      { id: 'c2', desc: 'Move the gate to the south side after the walkthrough', amount: 340, approved: true, billed: true },
    ],
    invoices: [
      { id: 'i3', date: '2026-12-01', amount: 4000, memo: 'Deposit' },
      { id: 'i4', date: '2026-12-08', amount: 7045, memo: 'Final bill' },
    ],
    payments: [
      { id: 'y3', date: '2026-12-02', amount: 4000, method: 'Check 1180' },
      { id: 'y4', date: '2026-12-21', amount: 4045, method: 'Check 1206' },
    ],
  },
  {
    id: 'j4', kind: 'wholesale', name: 'Marchetti Fencing, counter sale', customer: 'Peter Marchetti',
    address: 'Picked up at the yard', status: 'Picked up',
    assemblies: [],
    saleLines: [
      { name: "6'x8' cedar privacy panel", qty: 6, cost: 92, price: 128 },
      { name: '4x4x8 cedar post', qty: 12, cost: 26, price: 36 },
      { name: 'Hinges & latch set', qty: 2, cost: 58, price: 80 },
    ],
    labor: [],
    pulls: [{
      id: 'p5', date: '2026-12-24', lines: [
        { name: "6'x8' cedar privacy panel", qty: 6, cost: 92 },
        { name: '4x4x8 cedar post', qty: 12, cost: 26 },
        { name: 'Hinges & latch set', qty: 2, cost: 58 },
      ],
    }],
    deliveries: [],
    changes: [],
    invoices: [{ id: 'i5', date: '2026-12-24', amount: 1360, memo: 'Counter sale' }],
    payments: [],
  },
  {
    id: 'j5', name: 'Oyelaran side yard', customer: 'Grace Oyelaran',
    address: '58 Juniper Ct', status: 'Booked', quoted: '2026-12-11',
    assemblies: [
      { assemblyId: 'cedar6', qty: 140, price: 48 },
      { assemblyId: 'gate1', qty: 1, price: 625 },
    ],
    labor: [], pulls: [], deliveries: [], changes: [],
    invoices: [{ id: 'i6', date: '2026-12-16', amount: 2500, memo: 'Deposit' }],
    payments: [{ id: 'y5', date: '2026-12-18', amount: 2500, method: 'Check 3307' }],
  },
  {
    id: 'j6', name: 'Sunrise, building C', customer: 'Sunrise Property Mgmt.',
    address: '240 Commerce Way', status: 'Booked', quoted: '2026-12-09',
    assemblies: [{ assemblyId: 'alum4', qty: 180, price: 68 }],
    labor: [], pulls: [], deliveries: [], changes: [],
    invoices: [{ id: 'i7', date: '2026-12-15', amount: 4000, memo: 'Deposit' }],
    payments: [{ id: 'y6', date: '2026-12-22', amount: 4000, method: 'ACH' }],
  },
  {
    id: 'j8', name: 'Northview, phase 2', customer: 'Northview Townhomes HOA',
    address: '1900 Northview Dr', status: 'Booked', quoted: '2026-12-17',
    assemblies: [{ assemblyId: 'chain4', qty: 300, price: 28 }],
    labor: [], pulls: [], deliveries: [], changes: [], invoices: [], payments: [],
  },
  {
    id: 'j7', name: 'Abrams pool fence', customer: 'Judith Abrams',
    address: '9 Larch Rd', status: 'Quote sent', quoted: '2026-12-22',
    assemblies: [{ assemblyId: 'alum4', qty: 90, price: 68 }],
    labor: [], pulls: [], deliveries: [], changes: [], invoices: [], payments: [],
  },
]

/* Stock bought for the yard. Not a job cost — it sits in inventory until
   a job pulls it or somebody buys it over the counter. */
const SEED_RECEIPTS = [
  {
    id: 'r1', due: '2026-12-31', date: '2026-12-01', vendor: 'Hadley Fence Supply', ref: 'PO-1841',
    lines: [
      { name: '1-3/8" line post', qty: 60, cost: 18 },
      { name: "4' galvanized mesh", qty: 500, cost: 4.60 },
      { name: "Top rail, 10' stick", qty: 60, cost: 21 },
    ],
  },
  {
    id: 'r2', due: '2027-01-13', date: '2026-12-14', vendor: 'Cedar Supply Co.', ref: 'PO-1858',
    lines: [
      { name: "6'x8' cedar privacy panel", qty: 40, cost: 92 },
      { name: '4x4x8 cedar post', qty: 80, cost: 26 },
      { name: 'Cedar post cap', qty: 120, cost: 5 },
    ],
  },
]

/* Somebody asked for a fence and has no price yet. */
const SEED_LEADS = [
  { id: 'n1', customer: 'Paul Whitcomb', address: '26 Alder Ln', phone: '(732) 555-0144', want: '150 feet of white vinyl along the back', when: 'Called at 8:05 this morning' },
  { id: 'n2', customer: 'Renee Costa', address: '311 Third St', phone: '(732) 555-0190', want: 'New 4 foot chain link, the old one has to go', when: 'Website, last night' },
]

/* Who is where. A visit is one job on one day with the people going. */
const SEED_VISITS = [
  { id: 'v1', jobId: 'j1', date: '2026-12-28', crew: ['Miguel R.', 'Danny T.'] },
  { id: 'v2', jobId: 'j1', date: '2026-12-29', crew: ['Miguel R.', 'Danny T.'] },
  { id: 'v3', jobId: 'j2', date: '2026-12-29', crew: ['Tomás A.', 'Junior P.'] },
  { id: 'v4', jobId: 'j1', date: '2026-12-30', crew: ['Miguel R.', 'Danny T.'] },
  { id: 'v5', jobId: 'j2', date: '2026-12-30', crew: ['Wes K.', 'Junior P.', 'Tomás A.'] },
  { id: 'v6', jobId: 'j2', date: '2026-12-31', crew: ['Wes K.', 'Junior P.', 'Tomás A.'] },
  { id: 'v7', jobId: 'j5', date: '2027-01-04', crew: ['Miguel R.', 'Danny T.'] },
  { id: 'v8', jobId: 'j5', date: '2027-01-05', crew: ['Miguel R.', 'Danny T.'] },
  { id: 'v9', jobId: 'j6', date: '2027-01-05', crew: ['Wes K.', 'Junior P.', 'Tomás A.'] },
  { id: 'v10', jobId: 'j6', date: '2027-01-06', crew: ['Wes K.', 'Junior P.', 'Tomás A.'] },
  { id: 'v11', jobId: 'j6', date: '2027-01-07', crew: ['Wes K.', 'Junior P.', 'Tomás A.'] },
]

/* Bills that are not from the yard's suppliers. Suppliers' bills come from
   SEED_RECEIPTS and the card bill adds up what was delivered to jobs, so a
   new delivery or order moves the cash by itself. */
const BANK = 38240
const FIXED_BILLS = [
  { id: 'b1', who: 'Payroll', due: '2026-12-31', amount: 6480 },
  { id: 'b2', who: 'Shop and yard rent', due: '2027-01-04', amount: 3850 },
  { id: 'b3', who: 'Truck payments', due: '2027-01-06', amount: 1740 },
  { id: 'b4', who: 'Payroll', due: '2027-01-08', amount: 6480 },
  { id: 'b5', who: 'Payroll', due: '2027-01-15', amount: 6480 },
  { id: 'b6', who: 'Liability insurance', due: '2027-01-15', amount: 1290 },
  { id: 'b7', who: 'Sales tax', due: '2027-01-20', amount: 410 },
  { id: 'b8', who: 'Payroll', due: '2027-01-22', amount: 6480 },
]
const CARD_DUE = '2027-01-18'
const TODAY = '2026-12-30'
const HORIZON = '2027-01-26' // four weeks out
const CLOSED = { '2027-01-01': "New Year's Day" }
const at = (iso) => new Date(iso + 'T12:00:00Z')
const iso = (d) => d.toISOString().slice(0, 10)
const plus = (d, n) => { const x = at(d); x.setUTCDate(x.getUTCDate() + n); return iso(x) }
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const weekday = (d) => WD[at(d).getUTCDay()]
const dayName = (d) => (d === TODAY ? 'Today' : d === plus(TODAY, 1) ? 'Tomorrow' : `${weekday(d)}, ${dshort(d)}`)
const WEEKS = ['2026-12-28', '2027-01-04', '2027-01-11'].map((m) => [0, 1, 2, 3, 4].map((n) => plus(m, n)))
const OPEN_DAYS = WEEKS.flat().filter((d) => d >= TODAY && !CLOSED[d])
const built = (job) => job.assemblies.map((a) => `${a.qty === 1 && asmById(a.assemblyId).unit === 'EA' ? '' : asmById(a.assemblyId).unit === 'LF' ? a.qty + ' feet of ' : a.qty + ' '}${asmById(a.assemblyId).name}`)

const receiptTotal = (r) => r.lines.reduce((s, l) => s + l.qty * l.cost, 0)

/* ─── Costing ─────────────────────────────────────────────────────────── */

const asmById = (id) => ASSEMBLIES.find((a) => a.id === id)

// What a quantity of an assembly needs, resolved against the stock list.
function explode(assemblyId, qty, stock) {
  const a = asmById(assemblyId)
  if (!a) return { materials: [], laborHours: 0, fees: 0 }
  const materials = []
  let laborHours = 0, fees = 0
  a.lines.forEach((l) => {
    const units = l.per * qty
    if (l.type === 'labor') { laborHours += units; return }
    if (l.type === 'fee') { fees += units * l.cost; return }
    const s = stockOf(stock, l.item)
    if (!s) return
    materials.push({ name: l.item, qty: units, unit: s.unit, cost: units * s.cost, whole: s.whole })
  })
  return { materials, laborHours, fees }
}

function jobBudget(job, stock) {
  // A counter sale has no crew and no assemblies — cost is what left the shelf.
  if (job.kind === 'wholesale') {
    const mat = job.saleLines.reduce((s, l) => s + l.qty * l.cost, 0)
    const contract = job.saleLines.reduce((s, l) => s + l.qty * l.price, 0)
    return { materials: mat, laborHours: 0, labor: 0, total: mat, contract, baseContract: contract, need: [] }
  }
  let mat = 0, laborHours = 0, contract = 0
  const need = []
  job.assemblies.forEach((ja) => {
    const e = explode(ja.assemblyId, ja.qty, stock)
    e.materials.forEach((m) => {
      mat += m.cost
      const f = need.find((x) => x.name === m.name)
      if (f) { f.qty += m.qty; f.cost += m.cost } else need.push({ ...m })
    })
    mat += e.fees
    laborHours += e.laborHours
    contract += ja.price * ja.qty
  })
  const changeContract = job.changes.filter((c) => c.approved).reduce((s, c) => s + c.amount, 0)
  return {
    materials: mat, laborHours, labor: laborHours * LABOR_RATE,
    total: mat + laborHours * LABOR_RATE,
    contract: contract + changeContract, baseContract: contract, need,
  }
}

const pullTotal = (p) => p.lines.reduce((s, l) => s + l.qty * l.cost, 0)

function jobActual(job) {
  const fromStock = job.pulls.reduce((s, p) => s + pullTotal(p), 0)
  const delivered = job.deliveries.reduce((s, d) => s + d.amount, 0)
  const laborHours = job.labor.reduce((s, l) => s + l.crew.length * l.hours, 0)
  return {
    fromStock, delivered, materials: fromStock + delivered,
    laborHours, labor: laborHours * LABOR_RATE,
    total: fromStock + delivered + laborHours * LABOR_RATE,
  }
}

function jobMoney(job, stock) {
  const b = jobBudget(job, stock)
  const billed = job.invoices.reduce((s, i) => s + i.amount, 0)
  const paid = job.payments.reduce((s, p) => s + p.amount, 0)
  return { contract: b.contract, billed, paid, owed: billed - paid, toBill: b.contract - billed }
}

function jobFlag(job, stock) {
  const b = jobBudget(job, stock), a = jobActual(job)
  if (job.changes.some((c) => c.approved && !c.billed)) return 'red'
  const over = b.total > 0 ? (a.total - b.total) / b.total : 0
  if (over > 0.10) return 'red'
  if (over > 0.02) return 'amber'
  return 'green'
}
const FLAG_COLOR = { green: '#4F6C93', amber: '#4F6C93', red: RED }

// Everything the open jobs need that the yard cannot cover. Drives the
// "stock came in" prefill, so buying closes the loop the crew opened.
function yardShortfall(jobs, stock) {
  const acc = {}
  jobs.filter((j) => j.kind !== 'wholesale' && !['Done', 'Quote sent'].includes(j.status)).forEach((j) => {
    stillNeeded(j, stock).forEach((n) => {
      if (n.short > 0) acc[n.name] = +((acc[n.name] || 0) + n.short).toFixed(1)
    })
  })
  return acc
}

// How much of each item this job still needs, for the stock-pull prefill.
function stillNeeded(job, stock) {
  const b = jobBudget(job, stock)
  const already = {}
  job.pulls.forEach((p) => p.lines.forEach((l) => { already[l.name] = (already[l.name] || 0) + l.qty }))
  job.deliveries.forEach((d) => (d.covers || []).forEach((n) => { already[n] = Infinity }))
  return b.need.map((n) => {
    const want = n.whole ? Math.ceil(n.qty) : Math.round(n.qty * 10) / 10
    const left = Math.max(0, +(want - (already[n.name] || 0)).toFixed(1) || 0)
    const s = stockOf(stock, n.name)
    const onHand = s ? s.onHand : 0
    return {
      name: n.name, unit: n.unit, cost: s ? s.cost : 0, onHand, whole: n.whole,
      wanted: left,                          // what the job still calls for
      suggest: Math.min(left, onHand),       // never suggest more than is on the shelf
      short: Math.max(0, +(left - onHand).toFixed(1)),
    }
  }).sort((x, y) => y.wanted - x.wanted)
}

// What is still open on one bill. Payments go to the oldest bill first.
function openOn(job, ivId) {
  let left = job.payments.reduce((t, p) => t + p.amount, 0)
  for (const iv of job.invoices) {
    const o = Math.max(0, iv.amount - left)
    left = Math.max(0, left - iv.amount)
    if (iv.id === ivId) return o
  }
  return 0
}

/* ─── QuickBooks mock ─────────────────────────────────────────────────── */

let QID = 100
const nextQid = () => String(++QID)

function seedQbo(jobs, stock) {
  // Start the ids over each time, or the server's count drifts from the browser's.
  QID = 100
  const out = []
  const parents = {}
  const invIds = {}
  const vendorIds = {}
  VENDORS.forEach((v) => {
    const id = nextQid()
    vendorIds[v] = id
    out.push({
      key: 'vend-' + id, type: 'Vendor', qid: id, status: 'synced', date: '2026-10-30',
      title: v, sub: 'Supplier', amount: null,
      payload: { Vendor: { Id: id, DisplayName: v, Active: true, SyncToken: '0' } },
    })
  })
  SEED_RECEIPTS.forEach((r) => out.push({ ...billEntity(nextQid(), r), status: 'synced' }))
  CUSTOMERS.forEach((c) => {
    const id = nextQid()
    parents[c] = id
    out.push({
      key: 'cust-' + id, type: 'Customer', qid: id, status: 'synced', date: '2026-10-30',
      title: c, sub: 'Top-level customer', amount: null,
      payload: { Customer: { Id: id, DisplayName: c, Job: false, SyncToken: '0' } },
    })
  })
  jobs.forEach((job) => {
    const b = jobBudget(job, stock)
    const jid = nextQid()
    parents[job.name] = jid
    out.push({
      key: 'job-' + jid, type: 'Customer', qid: jid, status: 'synced', date: '2026-11-01', isJob: true,
      title: job.name, sub: 'Sub-customer of ' + job.customer, amount: null,
      payload: {
        Customer: {
          Id: jid, DisplayName: job.name, Job: true,
          ParentRef: { value: parents[job.customer], name: job.customer },
          BillAddr: { Line1: job.address }, SyncToken: '0',
        },
      },
    })
    if (job.kind === 'wholesale') {
      // Invoice with inventory items — no estimate, no journal entry.
      job.invoices.forEach((iv) => out.push({ ...wholesaleInvoiceEntity(nextQid(), iv, job, jid), status: 'synced' }))
      return
    }
    const eid = nextQid()
    out.push({
      key: 'est-' + eid, type: 'Estimate', qid: eid, status: 'synced', date: job.quoted || '2026-11-24', pending: job.status === 'Quote sent',
      title: job.name, amount: b.baseContract,
      sub: job.assemblies.map((ja) => `${ja.qty} ${asmById(ja.assemblyId).unit} ${asmById(ja.assemblyId).name}`).join(' · '),
      payload: {
        Estimate: {
          Id: eid, SyncToken: '0', CustomerRef: { value: jid, name: job.name }, TotalAmt: b.baseContract,
          Line: job.assemblies.map((ja) => ({
            DetailType: 'SalesItemLineDetail', Amount: ja.qty * ja.price,
            SalesItemLineDetail: { ItemRef: { name: asmById(ja.assemblyId).name }, Qty: ja.qty, UnitPrice: ja.price },
          })),
        },
      },
    })
    job.changes.filter((c) => c.approved).forEach((c) => {
      const cid = nextQid()
      out.push({
        key: 'est-' + cid, type: 'Estimate', qid: cid, status: 'synced', date: '2026-12-16',
        title: job.name + ', extra work', sub: c.desc, amount: c.amount,
        payload: {
          Estimate: {
            Id: cid, SyncToken: '0', CustomerRef: { value: jid, name: job.name }, TotalAmt: c.amount,
            Line: [{ DetailType: 'SalesItemLineDetail', Amount: c.amount, Description: c.desc,
              SalesItemLineDetail: { ItemRef: { name: 'Change order' }, Qty: 1, UnitPrice: c.amount } }],
          },
        },
      })
    })
    job.labor.forEach((l) => l.crew.forEach((person) => {
      const tid = nextQid()
      out.push({
        key: 'time-' + tid, type: 'TimeActivity', qid: tid, status: 'synced', date: l.date,
        title: person, sub: job.name, hours: l.hours, amount: null,
        payload: {
          TimeActivity: {
            Id: tid, SyncToken: '0', NameOf: 'Employee', TxnDate: l.date,
            EmployeeRef: { name: person }, CustomerRef: { value: jid, name: job.name },
            ItemRef: { name: 'Fence install labor' }, BillableStatus: 'Billable',
            Hours: Math.floor(l.hours), Minutes: Math.round((l.hours % 1) * 60),
          },
        },
      })
    }))
    job.pulls.forEach((p) => {
      const gid = nextQid()
      out.push({ ...jeEntity(gid, p, job.name, jid), status: 'synced' })
    })
    job.deliveries.forEach((d) => {
      const pid = nextQid()
      out.push({ ...purchaseEntity(pid, d, job.name, jid), status: 'synced' })
    })
    job.invoices.forEach((iv) => {
      const iid = nextQid()
      invIds[iv.id] = iid
      out.push({ ...invoiceEntity(iid, iv, job, jid), status: 'synced' })
    })
    job.payments.forEach((py) => {
      const yid = nextQid()
      out.push({ ...paymentEntity(yid, py, job.name, jid, invIds[job.invoices[0] && job.invoices[0].id]), status: 'synced' })
    })
  })
  return { entities: out, parents, vendorIds }
}

/* Buying stock for the yard uses ITEM based lines, not account based.
   Item lines put the material into Inventory Asset. Account lines would
   expense it on the spot and the yard would never exist in the books.
   No CustomerRef either — nobody owns this cost yet. */
function billEntity(bid, r) {
  const total = receiptTotal(r)
  return {
    key: 'bill-' + bid, rid: r.id, type: 'Bill', qid: bid, date: r.date,
    title: r.vendor, sub: `${r.ref} · ${r.lines.length} items into the yard`, amount: total,
    payload: {
      Bill: {
        Id: bid, SyncToken: '0', TxnDate: r.date, DocNumber: r.ref,
        VendorRef: { name: r.vendor }, TotalAmt: total,
        PrivateNote: 'Stock received into inventory, not assigned to a job',
        Line: r.lines.map((l) => ({
          DetailType: 'ItemBasedExpenseLineDetail', Amount: l.qty * l.cost, Description: l.name,
          ItemBasedExpenseLineDetail: {
            ItemRef: { name: l.name, type: 'Inventory' },
            Qty: l.qty, UnitPrice: l.cost, BillableStatus: 'NotBillable',
          },
        })),
      },
    },
  }
}

/* Stock going out to a job is not a purchase — it is inventory relieved to
   job cost. A journal entry, with the job on the debit line. */
function jeEntity(gid, pull, jobName, jid) {
  const total = pullTotal(pull)
  return {
    key: 'je-' + gid, type: 'JournalEntry', qid: gid, date: pull.date,
    title: jobName, sub: pull.lines.map((l) => `${l.qty} ${l.name}`).join(' · '), amount: total,
    payload: {
      JournalEntry: {
        Id: gid, SyncToken: '0', TxnDate: pull.date, TotalAmt: total,
        PrivateNote: 'Materials pulled from stock to job',
        Line: [
          {
            DetailType: 'JournalEntryLineDetail', Amount: total, Description: 'Materials used on ' + jobName,
            JournalEntryLineDetail: {
              PostingType: 'Debit', AccountRef: { name: 'Job Materials (cost)' },
              Entity: { Type: 'Customer', EntityRef: { value: jid, name: jobName } },
            },
          },
          {
            DetailType: 'JournalEntryLineDetail', Amount: total, Description: 'Relieve inventory',
            JournalEntryLineDetail: { PostingType: 'Credit', AccountRef: { name: 'Inventory Asset' } },
          },
        ],
      },
    },
  }
}

function purchaseEntity(pid, d, jobName, jid) {
  return {
    key: 'pur-' + pid, type: 'Purchase', qid: pid, date: d.date,
    title: d.vendor, sub: d.desc + ', ' + jobName, amount: d.amount,
    payload: {
      Purchase: {
        Id: pid, SyncToken: '0', PaymentType: 'CreditCard', TxnDate: d.date,
        EntityRef: { name: d.vendor, type: 'Vendor' }, TotalAmt: d.amount,
        Line: [{
          DetailType: 'AccountBasedExpenseLineDetail', Amount: d.amount, Description: d.desc,
          AccountBasedExpenseLineDetail: {
            AccountRef: { name: 'Job Materials' },
            CustomerRef: { value: jid, name: jobName }, BillableStatus: 'Billable',
          },
        }],
        ...(d.photo ? { AttachableRef: [{ FileName: d.photo }] } : {}),
      },
    },
  }
}

function invoiceEntity(iid, iv, job, jid) {
  const paid = job.payments.reduce((s, p) => s + p.amount, 0)
  const bal = Math.max(0, iv.amount - Math.max(0, paid - (job.invoices
    .slice(0, job.invoices.findIndex((x) => x.id === iv.id))
    .reduce((s, x) => s + x.amount, 0))))
  return {
    key: 'inv-' + iid, type: 'Invoice', qid: iid, date: iv.date,
    title: job.name, ivId: iv.id, memo: iv.memo, sub: iv.memo + (bal > 0 ? ` · ${fmt(bal)} open` : ' · paid in full'), amount: iv.amount,
    payload: {
      Invoice: {
        Id: iid, SyncToken: '0', TxnDate: iv.date, CustomerRef: { value: jid, name: job.name },
        TotalAmt: iv.amount, Balance: bal,
        Line: [{
          DetailType: 'SalesItemLineDetail', Amount: iv.amount, Description: iv.memo,
          SalesItemLineDetail: { ItemRef: { name: 'Fence installation' }, Qty: 1, UnitPrice: iv.amount },
        }],
      },
    },
  }
}

/* A counter sale needs no journal entry — the invoice carries inventory
   items, so QuickBooks relieves stock and posts COGS on its own. */
function wholesaleInvoiceEntity(iid, iv, sale, sid) {
  return {
    key: 'inv-' + iid, type: 'Invoice', qid: iid, date: iv.date,
    title: sale.name, ivId: iv.id, memo: `Counter sale · ${sale.saleLines.length} items`, sub: `Counter sale · ${sale.saleLines.length} items · ${fmt(iv.amount)} open`, amount: iv.amount,
    payload: {
      Invoice: {
        Id: iid, SyncToken: '0', TxnDate: iv.date,
        CustomerRef: { value: sid, name: sale.name },
        TotalAmt: iv.amount, Balance: iv.amount,
        PrivateNote: 'Material sold over the counter: stock and cost update on their own',
        Line: sale.saleLines.map((l) => ({
          DetailType: 'SalesItemLineDetail', Amount: l.qty * l.price, Description: l.name,
          SalesItemLineDetail: {
            ItemRef: { name: l.name, type: 'Inventory' }, Qty: l.qty, UnitPrice: l.price,
          },
        })),
      },
    },
  }
}

function paymentEntity(yid, py, jobName, jid, linkedInvoiceId) {
  return {
    key: 'pay-' + yid, type: 'Payment', qid: yid, date: py.date,
    title: jobName, sub: 'Payment received · ' + py.method, amount: py.amount, isPayment: true,
    payload: {
      Payment: {
        Id: yid, SyncToken: '0', TxnDate: py.date, CustomerRef: { value: jid, name: jobName },
        TotalAmt: py.amount,
        Line: [{ Amount: py.amount, LinkedTxn: [{ TxnId: linkedInvoiceId || '—', TxnType: 'Invoice' }] }],
      },
    },
  }
}

/* QuickBooks Online chrome. Nav groups and page titles use Intuit's own
   wording so the split screen reads as one familiar product, not a mock. */
const QB_NAV = [
  { group: 'Sales', items: [
    { id: 'Customer', label: 'Customers', title: 'Customers', sub: 'Sub-customers are jobs' },
    { id: 'Estimate', label: 'Estimates', title: 'Estimates' },
    { id: 'money', label: 'Invoices', title: 'Invoices & payments' },
    { id: 'inventory', label: 'Products & services', title: 'Products and services', sub: 'Inventory quantity on hand' },
  ] },
  { group: 'Expenses', items: [
    { id: 'Vendor', label: 'Vendors', title: 'Vendors' },
    { id: 'Bill', label: 'Bills', title: 'Bills', sub: 'Stock bought into the yard' },
    { id: 'Purchase', label: 'Expenses', title: 'Expense transactions' },
  ] },
  { group: 'Payroll', items: [
    { id: 'TimeActivity', label: 'Time', title: 'Time activities' },
  ] },
  { group: 'Accounting', items: [
    { id: 'JournalEntry', label: 'Book entries', title: 'Book entries' },
  ] },
  { group: 'Reports', items: [
    { id: 'report', label: 'Reports', title: 'Job profitability by customer' },
  ] },
]
const QB_ITEMS = QB_NAV.flatMap((g) => g.items)
const qbItem = (id) => QB_ITEMS.find((i) => i.id === id) || QB_ITEMS[0]

// QBO shows a status, not a sync state. These are the real ones.
function qbStatus(r) {
  if (r.type === 'Invoice') return r.sub && r.sub.includes('paid in full') ? { t: 'Paid', c: QB } : { t: 'Open', c: '#A6B5CA' }
  if (r.type === 'Payment') return { t: 'Deposited', c: QB }
  if (r.type === 'Estimate') return r.pending ? { t: 'Pending', c: '#A6B5CA' } : { t: 'Accepted', c: QB }
  if (r.type === 'Purchase') return { t: 'Paid', c: QB }
  if (r.type === 'Bill') return r.paid ? { t: 'Paid', c: QB } : { t: 'Open', c: '#A6B5CA' }
  if (r.type === 'TimeActivity') return { t: 'Billable', c: '#8DB8FF' }
  if (r.type === 'JournalEntry') return { t: 'Posted', c: QB }
  return { t: 'Active', c: QB }
}

/* ─── UI atoms ────────────────────────────────────────────────────────── */

const Btn = ({ children, onClick, kind = 'primary', full, disabled, small }) => {
  const kinds = {
    primary: { background: INK, color: '#07142A' },
    ghost: { background: '#0E2138', color: INK, border: `1px solid ${BORDER}` },
    quiet: { background: 'transparent', color: MUTED, padding: small ? '6px 8px' : '10px 12px' },
  }
  return (
    <button
      onClick={disabled ? undefined : onClick} disabled={disabled}
      style={{
        fontFamily: ui, fontWeight: 600, fontSize: small ? 13 : 16, cursor: disabled ? 'not-allowed' : 'pointer',
        borderRadius: 4, padding: small ? '8px 14px' : '17px 20px', width: full ? '100%' : 'auto',
        border: '1px solid transparent', opacity: disabled ? 0.35 : 1, ...kinds[kind],
      }}
    >{children}</button>
  )
}

const inputStyle = {
  width: '100%', fontFamily: ui, fontSize: 17, padding: '15px 14px', borderRadius: 4,
  border: `1px solid ${BORDER}`, background: '#0E2138', color: INK, outline: 'none',
}

const Ask = ({ children }) => (
  <div style={{ fontFamily: head, fontSize: 19, fontWeight: 600, marginBottom: 10, letterSpacing: '-.01em' }}>{children}</div>
)

const Chip = ({ on, children, onClick }) => (
  <button onClick={onClick} style={{
    fontFamily: ui, fontSize: 16, fontWeight: on ? 600 : 500, padding: '15px 16px', borderRadius: 4, cursor: 'pointer',
    border: `1.5px solid ${on ? INK : BORDER}`, background: on ? INK : '#0E2138', color: on ? '#07142A' : INK, width: '100%',
  }}>{children}</button>
)

const Card = ({ children, style }) => (
  <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: 16, ...style }}>{children}</div>
)

const Line = ({ label, value, color, bold, sub }) => (
  <div style={{ padding: '7px 0' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
      <span style={{ fontSize: 14.5, color: bold ? INK : MUTED, fontWeight: bold ? 600 : 400 }}>{label}</span>
      <span className="num" style={{ fontSize: bold ? 17 : 15, fontWeight: bold ? 700 : 600, color: color || INK }}>{value}</span>
    </div>
    {sub && <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: FAINT, marginTop: 2 }}>{sub}</div>}
  </div>
)

/* ─── Page ────────────────────────────────────────────────────────────── */

export default function KittredgeFence() {
  const router = useRouter()
  const embedded = isDemoEmbedQuery(router.query)
  const [stock, setStock] = useState(STOCK_SEED)
  const [customers, setCustomers] = useState(CUSTOMERS)
  const [vendors, setVendors] = useState(VENDORS)
  const seed = useMemo(() => seedQbo(SEED_JOBS, STOCK_SEED), [])
  const [jobs, setJobs] = useState(SEED_JOBS)
  const [qbo, setQbo] = useState(seed.entities)
  const parents = useRef(seed.parents)
  const vendorIds = useRef(seed.vendorIds)
  const counter = useRef(0)
  const uid = (p) => `${p}${++counter.current}`

  // A name typed for the first time becomes a real record, not a string.
  const ensureVendor = (name) => {
    if (!name || vendorIds.current[name]) return []
    const id = nextQid()
    vendorIds.current[name] = id
    setVendors((prev) => (prev.includes(name) ? prev : [...prev, name]))
    return [{
      key: 'vend-' + id, type: 'Vendor', qid: id, date: today,
      title: name, sub: 'Supplier', amount: null,
      payload: { Vendor: { Id: id, DisplayName: name, Active: true, SyncToken: '0' } },
    }]
  }
  const rememberCustomer = (name) =>
    setCustomers((prev) => (prev.includes(name) ? prev : [...prev, name]))

  const [tab, setTab] = useState('today')
  const [jobId, setJobId] = useState(null)
  const [form, setForm] = useState(null) // the panel on the side: { k, jobId, ... }
  const [role, setRole] = useState('owner')
  const [menu, setMenu] = useState(false)
  const [leads, setLeads] = useState(SEED_LEADS)
  const [visits, setVisits] = useState(SEED_VISITS)
  const [receipts, setReceipts] = useState(SEED_RECEIPTS)
  const [orders, setOrders] = useState([])
  const [bank, setBank] = useState(BANK)
  const [toDeposit, setToDeposit] = useState(0)
  const [cardPaid, setCardPaid] = useState(0)
  const [paid, setPaid] = useState([])
  const [qtab, setQtab] = useState('Customer')
  const [openPayload, setOpenPayload] = useState(null)
  const [toast, setToast] = useState(null)
  const [touched, setTouched] = useState([]) // stock rows that just moved, for the flash
  const today = TODAY

  const markTouched = (names) => {
    setTouched(names)
    setTimeout(() => setTouched([]), 6000)
  }

  useEffect(() => {
    if (!embedded) return
    document.documentElement.classList.add('demo-embed')
    return () => document.documentElement.classList.remove('demo-embed')
  }, [embedded])

  // The phone's back gesture and the Escape key both expect the panel to close.
  useEffect(() => {
    if (!form) return
    const esc = (e) => { if (e.key === 'Escape') setForm(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [form])

  const job = jobs.find((j) => j.id === (form && form.jobId))
  const page = jobs.find((j) => j.id === jobId)
  const crew = role === 'crew'
  const toastTimer = useRef(null)
  const flash = (msg) => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 2800) }
  const close = () => setForm(null)
  const goTab = (t) => { setTab(t); setJobId(null); setMenu(false); setForm(null); window.scrollTo(0, 0) }
  const openJob = (id) => { setTab('jobs'); setJobId(id); window.scrollTo(0, 0) }
  const ask = (k, more) => setForm({ k, ...more })

  /* ── the cash: one list of bills, whichever screen shows it ── */
  const card = jobs.reduce((t, j) => t + j.deliveries.reduce((x, d) => x + d.amount, 0), 0) - cardPaid
  const bills = [
    ...FIXED_BILLS,
    ...receipts.map((x) => ({ id: x.id, who: x.vendor, due: x.due, amount: receiptTotal(x) })),
    ...orders.map((x) => ({ id: x.id, who: x.vendor, note: 'on the way', due: x.due, amount: receiptTotal(x) })),
    ...(card > 0 ? [{ id: 'card', who: 'Credit card', due: CARD_DUE, amount: card }] : []),
  ].filter((b) => !paid.includes(b.id) && b.due <= HORIZON).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
  const onDay = (id) => visits.some((v) => v.jobId === id && v.date >= TODAY)
  const running = jobs.filter((j) => ['Working on it', 'Done'].includes(j.status) || (j.status === 'Booked' && onDay(j.id)))
  const cash = {
    bank, toDeposit, bills,
    coming: jobs.reduce((t, j) => t + jobMoney(j, stock).owed, 0),
    toBill: running.reduce((t, j) => t + jobMoney(j, stock).toBill, 0),
    out: bills.reduce((t, b) => t + b.amount, 0),
  }
  const short = yardShortfall(jobs, stock)
  orders.forEach((o) => o.lines.forEach((l) => { if (short[l.name]) { short[l.name] = +(short[l.name] - l.qty).toFixed(1); if (short[l.name] <= 0) delete short[l.name] } }))

  const deposit = () => { setBank((b) => b + toDeposit); setToDeposit(0); flash(`${fmt(toDeposit)} is in the bank.`) }
  const payBill = (b) => {
    setBank((x) => x - b.amount)
    if (b.id === 'card') setCardPaid((x) => x + b.amount)
    else setPaid((x) => [...x, b.id])
    setQbo((prev) => prev.map((e) => (e.rid === b.id ? { ...e, paid: true } : e)))
    flash(`${b.who}, ${fmt(b.amount)}, is paid.`)
  }
  const sayYes = (j) => {
    updateJob(j.id, (x) => ({ ...x, status: 'Booked' }))
    setQbo((prev) => prev.map((e) => (e.type === 'Estimate' && e.title === j.name ? { ...e, pending: false } : e)))
    ask('visit', { jobId: j.id })
    flash(`${j.name} is booked.`)
  }
  const finish = (j) => {
    updateJob(j.id, (x) => ({ ...x, status: 'Done' }))
    setVisits((v) => v.filter((x) => !(x.jobId === j.id && x.date > TODAY)))
    flash(`${j.name} is finished.`)
  }
  const saveVisits = ({ days, crew: who, time, editing, id, leadId }) => {
    setVisits((prev) => [
      ...prev.filter((v) => !(editing && v.id === editing) && !(leadId && v.leadId === leadId)),
      ...days.map((date) => ({ id: uid('v'), jobId: id, leadId, date, crew: who, time })),
    ])
    close()
    flash(leadId ? `Measuring ${dayName(days[0]).replace(/^To/, 'to')}, ${time}.` : `On the schedule for ${days.map((d) => weekday(d)).join(' and ')}.`)
  }
  const dropVisit = (id) => { setVisits((prev) => prev.filter((v) => v.id !== id)); close(); flash('Taken off the schedule.') }
  const placeOrder = ({ vendor, lines }) => {
    const more = ensureVendor(vendor)
    if (more.length) push(more)
    setOrders((prev) => [...prev, { id: uid('o'), vendor, date: today, due: plus(today, 15), lines }])
    close()
    flash(`${fmt(lines.reduce((t, l) => t + l.qty * l.cost, 0))} is on order.`)
  }

  // Save locally first, then queue the push. Never block on Intuit.
  const push = (entities, landOn) => {
    const staged = entities.map((e) => ({ ...e, status: 'queued', fresh: true }))
    setQbo((prev) => [...staged, ...prev])
    if (landOn) setQtab(landOn)
    setTimeout(() => setQbo((prev) => prev.map((e) => (staged.find((s) => s.key === e.key) ? { ...e, status: 'synced' } : e))), 850)
    setTimeout(() => setQbo((prev) => prev.map((e) => (staged.find((s) => s.key === e.key) ? { ...e, fresh: false } : e))), 6000)
  }

  const updateJob = (id, fn) => setJobs((prev) => prev.map((j) => (j.id === id ? fn(j) : j)))

  /* ── actions ── */

  const createJob = ({ customer, name, address, picked }) => {
    const id = uid('job')
    rememberCustomer(customer)
    setJobs((prev) => [{
      id, name, customer, address, status: 'Quote sent', quoted: today, assemblies: picked,
      labor: [], pulls: [], deliveries: [], changes: [], invoices: [], payments: [],
    }, ...prev])

    let parentId = parents.current[customer]
    const out = []
    if (!parentId) {
      parentId = nextQid()
      parents.current[customer] = parentId
      out.push({
        key: 'cust-' + parentId, type: 'Customer', qid: parentId, date: today,
        title: customer, sub: 'Top-level customer', amount: null,
        payload: { Customer: { Id: parentId, DisplayName: customer, Job: false, SyncToken: '0' } },
      })
    }
    const jid = nextQid()
    parents.current[name] = jid
    out.push({
      key: 'job-' + jid, type: 'Customer', qid: jid, date: today, isJob: true,
      title: name, sub: 'Sub-customer of ' + customer, amount: null,
      payload: {
        Customer: {
          Id: jid, DisplayName: name, Job: true,
          ParentRef: { value: parentId, name: customer }, BillAddr: { Line1: address }, SyncToken: '0',
        },
      },
    })
    const contract = picked.reduce((s, p) => s + p.qty * p.price, 0)
    const eid = nextQid()
    out.push({
      key: 'est-' + eid, type: 'Estimate', qid: eid, date: today, title: name, amount: contract, pending: true,
      sub: picked.map((p) => `${p.qty} ${asmById(p.assemblyId).unit} ${asmById(p.assemblyId).name}`).join(' · '),
      payload: {
        Estimate: {
          Id: eid, SyncToken: '0', CustomerRef: { value: jid, name }, TotalAmt: contract,
          Line: picked.map((p) => ({
            DetailType: 'SalesItemLineDetail', Amount: p.qty * p.price,
            SalesItemLineDetail: { ItemRef: { name: asmById(p.assemblyId).name }, Qty: p.qty, UnitPrice: p.price },
          })),
        },
      },
    })
    push(out, 'Customer')
    if (form.lead) { setLeads((l) => l.filter((x) => x.id !== form.lead.id)); setVisits((v) => v.filter((x) => x.leadId !== form.lead.id)) }
    close()
    openJob(id)
    flash(`The quote for ${fmt(contract)} is saved.`)
  }

  const receiveStock = ({ vendor, ref, date, lines }) => {
    setStock((prev) => prev.map((s) => {
      const l = lines.find((x) => x.name === s.name)
      return l ? { ...s, onHand: +(s.onHand + l.qty).toFixed(1) } : s
    }))
    markTouched(lines.map((l) => l.name))
    const got = { id: uid('r'), date, vendor, ref, lines, due: form.order ? form.order.due : plus(today, 15) }
    setReceipts((prev) => [...prev, got])
    if (form.order) setOrders((prev) => prev.filter((o) => o.id !== form.order.id))
    push([...ensureVendor(vendor), billEntity(nextQid(), got)], 'Bill')
    close()
    flash(`${fmt(lines.reduce((s, l) => s + l.qty * l.cost, 0))} is on the shelf.`)
  }

  const sellFromYard = ({ customer, lines }) => {
    const id = uid('job')
    rememberCustomer(customer)
    const label = `${customer.split(' ')[0]}, counter sale`
    const revenue = lines.reduce((s, l) => s + l.qty * l.price, 0)
    const sale = {
      id, kind: 'wholesale', name: label, customer, address: 'Picked up at the yard',
      status: 'Picked up', assemblies: [], saleLines: lines, labor: [],
      pulls: [{ id: uid('p'), date: today, lines: lines.map(({ name, qty, cost }) => ({ name, qty, cost })) }],
      deliveries: [], changes: [],
      invoices: [{ id: uid('i'), date: today, amount: revenue, memo: 'Counter sale' }], payments: [],
    }
    setJobs((prev) => [sale, ...prev])
    setStock((prev) => prev.map((s) => {
      const l = lines.find((x) => x.name === s.name)
      return l ? { ...s, onHand: +(s.onHand - l.qty).toFixed(1) } : s
    }))

    let parentId = parents.current[customer]
    const out = []
    if (!parentId) {
      parentId = nextQid()
      parents.current[customer] = parentId
      out.push({
        key: 'cust-' + parentId, type: 'Customer', qid: parentId, date: today,
        title: customer, sub: 'Top-level customer', amount: null,
        payload: { Customer: { Id: parentId, DisplayName: customer, Job: false, SyncToken: '0' } },
      })
    }
    const sid = nextQid()
    parents.current[label] = sid
    out.push({
      key: 'job-' + sid, type: 'Customer', qid: sid, date: today, isJob: true,
      title: label, sub: 'Sub-customer of ' + customer, amount: null,
      payload: {
        Customer: {
          Id: sid, DisplayName: label, Job: true,
          ParentRef: { value: parentId, name: customer }, SyncToken: '0',
        },
      },
    })
    out.push(wholesaleInvoiceEntity(nextQid(), sale.invoices[0], sale, sid))
    markTouched(lines.map((l) => l.name))
    push(out, 'money')
    close()
    openJob(id)
    flash(`${fmt(revenue)} sale saved.`)
  }

  const saveLabor = (entry) => {
    updateJob(job.id, (j) => ({ ...j, status: j.status === 'Booked' ? 'Working on it' : j.status, labor: [...j.labor, { ...entry, id: uid('l') }] }))
    const jid = parents.current[job.name]
    push(entry.crew.map((person) => {
      const tid = nextQid()
      return {
        key: 'time-' + tid, type: 'TimeActivity', qid: tid, date: entry.date,
        title: person, sub: job.name, hours: entry.hours, amount: null,
        payload: {
          TimeActivity: {
            Id: tid, SyncToken: '0', NameOf: 'Employee', TxnDate: entry.date,
            EmployeeRef: { name: person }, CustomerRef: { value: jid, name: job.name },
            ItemRef: { name: 'Fence install labor' }, BillableStatus: 'Billable',
            Hours: Math.floor(entry.hours), Minutes: Math.round((entry.hours % 1) * 60),
          },
        },
      }
    }), 'TimeActivity')
    flash(`${entry.crew.length * entry.hours} hours saved on ${job.name}.`)
    close()
  }

  const savePull = (lines) => {
    const pull = { id: uid('p'), date: today, lines }
    updateJob(job.id, (j) => ({ ...j, pulls: [...j.pulls, pull] }))
    setStock((prev) => prev.map((s) => {
      const l = lines.find((x) => x.name === s.name)
      return l ? { ...s, onHand: +(s.onHand - l.qty).toFixed(1) } : s
    }))
    markTouched(lines.map((l) => l.name))
    push([jeEntity(nextQid(), pull, job.name, parents.current[job.name])], 'JournalEntry')
    flash(crew ? 'Taken off the shelf for this job.' : `${fmt(pullTotal(pull))} of material is on this job.`)
    close()
  }

  const saveDelivery = (entry) => {
    const d = { ...entry, id: uid('d') }
    updateJob(job.id, (j) => ({ ...j, deliveries: [...j.deliveries, d] }))
    push([...ensureVendor(entry.vendor), purchaseEntity(nextQid(), d, job.name, parents.current[job.name])], 'Purchase')
    flash(`${fmt(d.amount)} is on this job.`)
    close()
  }

  const saveChange = (entry) => {
    const c = { ...entry, id: entry.id || uid('c'), billed: false }
    updateJob(job.id, (j) => ({ ...j, changes: [...j.changes.filter((x) => x.id !== c.id), c] }))
    if (entry.approved) {
      const eid = nextQid()
      push([{
        key: 'est-' + eid, type: 'Estimate', qid: eid, date: today,
        title: job.name + ', extra work', sub: entry.desc, amount: entry.amount,
        payload: {
          Estimate: {
            Id: eid, SyncToken: '0', CustomerRef: { value: parents.current[job.name], name: job.name }, TotalAmt: entry.amount,
            Line: [{ DetailType: 'SalesItemLineDetail', Amount: entry.amount, Description: entry.desc,
              SalesItemLineDetail: { ItemRef: { name: 'Change order' }, Qty: 1, UnitPrice: entry.amount } }],
          },
        },
      }], 'Estimate')
    }
    flash(entry.needsPrice ? 'The office has it.' : 'Extra work is saved.')
    close()
  }

  const saveInvoice = (amount, memo) => {
    const iv = { id: uid('i'), date: today, amount, memo }
    updateJob(job.id, (j) => ({
      ...j, invoices: [...j.invoices, iv],
      changes: j.changes.map((c) => (c.approved && !c.billed && (memo === 'Extra work' || amount >= jobMoney(j, stock).toBill) ? { ...c, billed: true } : c)),
    }))
    push([invoiceEntity(nextQid(), iv, job, parents.current[job.name])], 'money')
    flash(`The bill for ${fmt(amount)} is out.`)
    close()
  }

  const savePayment = (amount, method) => {
    const py = { id: uid('y'), date: today, amount, method }
    updateJob(job.id, (j) => ({ ...j, payments: [...j.payments, py] }))
    push([paymentEntity(nextQid(), py, job.name, parents.current[job.name], null)], 'money')
    if (['Check', 'Cash'].includes(method)) setToDeposit((x) => x + amount)
    else setBank((x) => x + amount)
    flash(`${fmt(amount)} from ${job.customer} is saved.`)
    close()
  }

  const moneyRows = qbo.filter((e) => e.type === 'Invoice' || e.type === 'Payment').map((e) => {
    const j = e.ivId && jobs.find((x) => x.name === e.title)
    if (!j) return e
    const o = openOn(j, e.ivId)
    return { ...e, sub: e.memo + (o > 0 ? ` · ${fmt(o)} open` : ' · paid in full') }
  })

  return (
    <>
      <SampleHead
        title="Kittredge Fence Co. | Fencing and trade crews sample"
        description="Sample for a fence company: log the job once and it lands in QuickBooks. Made-up business."
        path="/kittredge-fence"
      />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <DemoLobby />

      <div className={`kf ${DEMO_PORTAL_ROOT_CLASS}${menu ? ' mo' : ''}`}>
        <header className="kf-top">
          <b>{BIZ}{crew && <small>Crew</small>}</b>
          <button className="kf-b" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        </header>
        <aside className="kf-side">
          <b className="kf-biz">{BIZ}</b>
          <nav className="kf-nav">
            {(crew ? CREW_TABS : TABS).map(([k, t]) => (
              <button key={k} className={(crew ? tab === 'crewyard' ? 'crewyard' : 'crew' : tab) === k ? 'on' : ''} onClick={() => goTab(k)}>{t}</button>
            ))}
          </nav>
          <div className="kf-role">
            <span>Signed in as</span>
            <button aria-pressed={!crew} onClick={() => { setRole('owner'); goTab('today') }}>Owner</button>
            <button aria-pressed={crew} onClick={() => { setRole('crew'); goTab('crew') }}>Crew</button>
          </div>
        </aside>

        <main className="kf-main">
          {crew && tab !== 'crewyard' && <CrewDay {...{ jobs, stock, visits, ask, finish }} />}
          {crew && tab === 'crewyard' && <Yard {...{ jobs, stock, short, orders: [], touched, noMoney: true, ask }} />}
          {!crew && tab === 'today' && <Today {...{ jobs, stock, visits, leads, short, cash, orders, ask, openJob, sayYes, deposit }} />}
          {!crew && tab === 'schedule' && <Schedule {...{ jobs, leads, visits, ask }} />}
          {!crew && tab === 'jobs' && !page && <Jobs {...{ jobs, stock, visits, openJob, ask }} />}
          {!crew && tab === 'jobs' && page && <JobPage {...{ job: page, stock, visits, ask, sayYes, finish, back: () => { setJobId(null); window.scrollTo(0, 0) } }} />}
          {!crew && tab === 'yard' && <Yard {...{ jobs, stock, short, orders, touched, ask }} />}
          {!crew && tab === 'money' && <Money {...{ jobs, running, stock, cash, ask, openJob, deposit, payBill }} />}
          {!crew && tab === 'qb' && (
            <div className="kf-qb">
          <div className="qbbody" style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            {/* QBO left nav */}
            <nav className="qbnav" style={{ width: 176, flexShrink: 0, background: '#050F1C', borderRight: '1px solid #1D3350', padding: '14px 0 30px', overflowY: 'auto' }}>
              {QB_NAV.map((g) => (
                <div key={g.group} style={{ marginBottom: 2 }}>
                  <div className="qbhead" style={{ color: 'rgba(255,255,255,.55)', fontSize: 'var(--fs-s2,12.5px)', padding: '9px 16px 5px', fontWeight: 500 }}>{g.group}</div>
                  {g.items.map((it) => {
                    const on = qtab === it.id
                    return (
                      <button key={it.id} onClick={() => setQtab(it.id)} style={{
                        display: 'block', width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer',
                        padding: '8px 16px 8px 26px', fontSize: 'var(--fs-m2,13.5px)', fontWeight: on ? 700 : 400,
                        color: on ? '#fff' : 'rgba(255,255,255,.82)',
                        background: on ? 'rgba(255,255,255,.13)' : 'transparent',
                        
                      }}>{it.label}</button>
                    )
                  })}
                </div>
              ))}
            </nav>

            {/* QBO content */}
            <div style={{ flex: 1, minWidth: 0, background: '#0B1B2F', overflowY: 'auto' }}>
              <div className="qbpad" style={{ padding: '20px 24px 40px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                  <div>
                    <h1 style={{ fontSize: 25, fontWeight: 400, color: QBINK, letterSpacing: '-.01em' }}>{qbItem(qtab).title}</h1>
                    {qbItem(qtab).sub && <div style={{ fontSize: 'var(--fs-m,13px)', color: '#A6B5CA', marginTop: 2 }}>{qbItem(qtab).sub}</div>}
                  </div>
                </div>

                {qtab === 'report' ? <Profitability jobs={jobs} stock={stock} />
                  : qtab === 'inventory' ? <QboInventory stock={stock} touched={touched} />
                  : <QboList rows={qtab === 'money' ? moneyRows : qbo.filter((e) => e.type === qtab)} type={qtab} open={openPayload} setOpen={setOpenPayload} />}
              </div>
            </div>
          </div>
            </div>
          )}
        </main>
      </div>

      {form && (
        <div className="kf-veil" onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <section className="kf-panel" role="dialog" aria-modal="true" aria-label={FORM_TITLE[form.k]}>
            <header><h2>{FORM_TITLE[form.k]}</h2><button onClick={close}>Close</button></header>
            {job && <p className="kf-for">{job.name}</p>}
            {form.k === 'quote' && <NewJob stock={stock} customers={customers} lead={form.lead} onSave={createJob} />}
            {form.k === 'sale' && <CounterSale stock={stock} customers={customers} onSave={sellFromYard} />}
            {form.k === 'receive' && <ReceiveStock stock={stock} vendors={vendors} shortfall={short} order={form.order} today={today} onSave={receiveStock} />}
            {form.k === 'order' && <ReceiveStock stock={stock} vendors={vendors} shortfall={short} ordering today={today} onSave={placeOrder} />}
            {form.k === 'labor' && <LaborScreen job={job} today={today} crewIs={form.crew} noMoney={crew} onSave={saveLabor} />}
            {form.k === 'materials' && <MaterialsScreen job={job} stock={stock} vendors={vendors} today={today} noMoney={crew} onPull={savePull} onDelivery={saveDelivery} />}
            {form.k === 'extra' && <ExtraWork job={job} change={form.change} noMoney={crew} onSave={saveChange} />}
            {(form.k === 'bill' || form.k === 'pay') && <Billing job={job} stock={stock} start={form.extra ? 'extra' : form.k} onInvoice={saveInvoice} onPayment={savePayment} />}
            {form.k === 'payer' && <Payer jobs={jobs} stock={stock} onPick={(id) => ask('pay', { jobId: id })} />}
            {form.k === 'visit' && <Visit key={(form.visit || {}).id || form.jobId || form.lead.id} job={job} lead={form.lead} visit={form.visit} visits={visits} jobs={jobs} onSave={saveVisits} onDrop={dropVisit} />}
          </section>
        </div>
      )}

      {toast && <div className="kf-toast" role="status">{toast}</div>}
    </>
  )
}

const TABS = [['today', 'Today'], ['schedule', 'Schedule'], ['jobs', 'Jobs'], ['yard', 'Yard'], ['money', 'Money'], ['qb', 'QuickBooks']]
const CREW_TABS = [['crew', 'My day'], ['crewyard', 'Yard']]
const FORM_TITLE = {
  quote: 'New quote', sale: 'Sell from the yard', receive: 'Material came in', order: 'Order material', labor: 'Log hours', materials: 'Materials',
  extra: 'Extra work', bill: 'Send a bill', pay: 'Record a payment', payer: 'Record a payment', visit: 'Schedule',
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
${DEMO_RENDER_HINTS}
html body{background:${BG};color:${INK}}
input,select,textarea,button{font-family:${ui}}
input:focus,select:focus,textarea:focus{border-color:${INK}!important}
.num{font-variant-numeric:tabular-nums}
.fresh{animation:pop 1.6s ease}
@keyframes pop{0%,70%{background:rgba(95,211,154,.10)}100%{background:transparent}}
.qbrow:hover{background:#0B1B2F}
.kf{display:flex;min-height:calc(100vh - 44px);font:400 16px/1.45 ${ui};color:${INK};background:${BG}}
.kf button,.kf-panel>header button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left}
.kf button:focus-visible,.kf-panel button:focus-visible{outline:2px solid #8DB8FF;outline-offset:2px}
.kf-top{display:none}
.kf-side{width:212px;flex:none;background:#050F1C;border-right:1px solid ${BORDER};padding:24px 12px 20px;display:flex;flex-direction:column;position:sticky;top:44px;height:calc(100vh - 44px)}
.kf-biz{font-size:20px;font-weight:600;letter-spacing:-.02em;padding:0 10px 18px}
.kf-nav{display:grid;gap:2px}
.kf-nav button{padding:11px 10px;border-radius:5px;color:#C6D1E2}
.kf-nav button:hover{color:${INK}}
.kf-nav button.on{background:rgba(190,215,255,.11);color:${INK};font-weight:600}
.kf-role{margin-top:auto;padding:14px 10px 0;border-top:1px solid ${BORDER};color:${MUTED};font-size:15px}
.kf-role span{display:block;margin-bottom:2px}
.kf-role button{min-height:40px;margin-right:16px;color:${MUTED};border-bottom:2px solid transparent}
.kf-role button[aria-pressed=true]{color:${INK};border-color:#8DB8FF}
.kf-main{flex:1;min-width:0;padding:34px clamp(22px,3.4vw,52px) 60px}
.kf h1{font-size:30px;font-weight:600;letter-spacing:-.025em;line-height:1.15}
.kf h2{font-size:18px;font-weight:600;letter-spacing:-.01em;margin:34px 0 10px}
.kf-h{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:24px}
.kf-h div{display:flex;gap:8px;flex-wrap:wrap}
.kf-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,350px);gap:clamp(34px,4.6vw,76px);align-items:start}
.kf-two>*>h2:first-child{margin-top:0}
.kf .kf-b,.kf-panel .kf-b{min-height:42px;padding:9px 15px;border:1px solid #34537C;border-radius:5px;font-weight:600;font-size:15px;line-height:1.3;text-align:center;white-space:nowrap}
.kf .kf-b:hover{border-color:#8DB8FF}
.kf .kf-b.w{background:${INK};border-color:${INK};color:#07142A}
.kf-new{border:1px solid #34537C;border-radius:6px;background:${CARD};padding:16px 18px;margin-bottom:10px}
.kf-new b,.kf-r b{font-weight:600}
.kf-new p{margin:3px 0}
.kf-new small,.kf-r small{display:block;font-size:15px;color:${MUTED}}
.kf-new div{display:flex;gap:8px;margin-top:13px;flex-wrap:wrap}
.kf-r{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 18px;align-items:center;padding:13px 0;border-bottom:1px solid ${BORDER};width:100%}
.kf-r>span:first-child{min-width:0}
.kf-r.act{grid-template-columns:minmax(0,1fr) auto}
.kf-r em{font-style:normal;font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
.kf-r em small{font-weight:400}
.kf button.kf-r{border-bottom:1px solid ${BORDER}}
.kf button.kf-r:hover b{text-decoration:underline;text-underline-offset:4px;text-decoration-color:#34537C}
.kf .kf-l{display:inline;font-weight:600}
.kf .kf-l:hover{text-decoration:underline;text-underline-offset:4px}
.kf-none{color:${MUTED};padding:6px 0 10px}
.kf-big{font-size:42px;font-weight:600;letter-spacing:-.035em;line-height:1.1;font-variant-numeric:tabular-nums}
.kf-kv{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:6px 0;font-variant-numeric:tabular-nums}
.kf-kv span{color:#C6D1E2}
.kf-kv b{font-weight:600;white-space:nowrap}
.kf-kv.sum{border-top:1px solid ${BORDER};margin-top:7px;padding-top:12px}
.kf-kv .kf-b{min-height:34px;padding:5px 11px;font-size:14px;margin-left:8px}
.kf-due{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:0 10px;align-items:center;padding:6px 0;font-variant-numeric:tabular-nums}
.kf-due.p{grid-template-columns:62px minmax(0,1fr) auto auto}
.kf-due time{color:${MUTED};white-space:nowrap}
.kf-due small{color:${MUTED};font-size:15px}
.kf-due b{font-weight:600}
.kf-fold{display:none}
.kf-week{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0 14px;margin-bottom:30px}
.kf-day{border-top:1px solid #34537C;padding:10px 0 0;min-height:120px;min-width:0}
.kf-day.past{border-color:${BORDER}}.kf-day.past *{color:${FAINT}!important}
.kf-day h3{font-size:15px;font-weight:400;color:${MUTED};margin-bottom:8px}
.kf-day.now{border-color:${INK}}.kf-day.now h3{color:${INK};font-weight:600}
.kf-day>button{display:block;width:100%;background:${CARD};border-radius:5px;padding:9px 11px;margin-bottom:7px;font-size:15px;line-height:1.35}
.kf-day>button:hover{background:#14304F}
.kf-day>button b{display:block;font-weight:600}
.kf-day>button,.kf-day p{color:#C6D1E2}.kf-day>button b{color:${INK}}
.kf-day p{font-size:14.5px;color:${MUTED}}
.kf-acts{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 32px}
.kf-back{color:#8DB8FF!important;padding:0 0 12px!important}
.kf-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(30px,5vw,80px);max-width:900px}
.kf-cols h2{margin-top:0}
.kf-stock{columns:2;column-gap:56px}
.kf-stock .kf-r{break-inside:avoid;grid-template-columns:minmax(0,1fr) auto}
.kf-veil{position:fixed;inset:0;z-index:40;background:rgba(3,9,18,.62);display:flex;justify-content:flex-end}
.kf-panel{width:min(460px,100%);height:100%;overflow-y:auto;background:#0A1A30;border-left:1px solid #34537C;padding:0 24px 34px;font:400 16px/1.45 ${ui};color:${INK};overscroll-behavior:contain}
.kf-panel>header{position:sticky;top:0;z-index:2;background:#0A1A30;display:flex;justify-content:space-between;align-items:center;padding:20px 0 12px}
.kf-panel>header h2{font-size:22px;font-weight:600;letter-spacing:-.02em}
.kf-panel>header button{min-height:44px;color:#8DB8FF}
.kf-for{color:${MUTED};margin:0 0 18px}
.kf-pick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:6px}
.kf-pick button{min-height:54px;border:1px solid ${BORDER};border-radius:5px;background:${CARD};color:${INK};font-size:15px;line-height:1.25;cursor:pointer}
.kf-pick button.on,.kf-who button.on{background:${INK};color:#07142A;border-color:${INK}}
.kf-pick button:disabled{opacity:.35;cursor:default}
.kf-who{display:grid;gap:7px;margin-bottom:22px}
.kf-who button{display:flex;justify-content:space-between;gap:10px;min-height:50px;padding:12px 14px;border:1px solid ${BORDER};border-radius:5px;background:${CARD};color:${INK};font-size:16px;cursor:pointer;text-align:left}
.kf-who button small{font-size:15px;color:${MUTED}}
.kf-who button:disabled{cursor:default;color:${MUTED}}
.kf-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:60;background:${INK};color:#07142A;padding:13px 20px;border-radius:5px;font:500 16px/1.35 ${ui};width:max-content;max-width:calc(100vw - 32px);text-align:center}
.kf-crew{max-width:640px}
.kf-crew .kf-new{padding:20px;margin-bottom:16px}
.kf-crew .kf-new>b{display:block;font-size:21px;letter-spacing:-.015em}
.kf-crew ul{list-style:none;margin:12px 0 0}
.kf-crew li{padding:3px 0}
.kf-qb{margin:-34px calc(-1*clamp(22px,3.4vw,52px)) -60px}
.qbbody{min-height:calc(100vh - 44px)!important}
@media(max-width:1100px){.kf-stock{columns:1}.kf-two{grid-template-columns:minmax(0,1fr) 290px;gap:32px}}
@media(max-width:860px){
 .kf{display:block;font-size:17px}
 .kf-top{display:flex;justify-content:space-between;align-items:center;padding:9px 16px;border-bottom:1px solid ${BORDER};background:#050F1C;position:relative;z-index:31}
 .kf-top b{font-size:20px;font-weight:600;letter-spacing:-.02em}
 .kf-top b small{display:block;font-size:15px;font-weight:400;color:${MUTED};letter-spacing:0}
 .kf-side{display:none}
 .kf.mo .kf-side{display:flex;position:static;width:auto;height:auto;min-height:calc(100vh - 118px);border:0;padding:14px 8px 24px}
 .kf.mo .kf-main,.kf-biz{display:none}
 .kf-nav button{font-size:19px;padding:13px 10px}
 .kf-role{margin-top:26px;font-size:16px}
 .kf-main{padding:22px 16px 44px}
 .kf h1{font-size:27px}
 .kf-two,.kf-cols{display:flex;flex-direction:column;gap:30px;align-items:stretch}
 .kf-two>.kf-cash{order:-1}
 .kf-two>*>h2:first-child{margin-top:0}
 .kf-fold{display:flex!important;justify-content:space-between;width:100%;padding:13px 0!important;border-top:1px solid ${BORDER}!important;border-bottom:1px solid ${BORDER}!important;margin-top:16px;min-height:50px}
 .kf-fold span{color:${MUTED}}
 .kf-bills.shut,.kf-bills>h2{display:none}
 .kf-r{gap:4px 12px}
 .kf-new div .kf-b{flex:1;min-height:48px}
 .kf .kf-b{min-height:44px}
 .kf-week{display:block;margin:0}
 .kf-day{min-height:0;padding:10px 0 12px}
 .kf-day.past{display:none}
 .kf-day h3{font-size:16px}
 .kf-day>button{font-size:16px;padding:12px 14px}
 .kf-day p{font-size:16px}
 .kf-acts .kf-b{flex:1 1 40%}
 .kf-panel{border:0;padding:0 16px 34px}
 .kf-qb{margin:-22px -16px -44px}
}
@media (max-width:760px){
 .qbbody{flex-direction:column}
 .qbbody .qbnav{display:flex;width:100%!important;border-right:0!important;border-bottom:1px solid #1D3350;padding:8px 12px!important;overflow-x:auto;overflow-y:hidden!important;scrollbar-width:none}
 .qbnav>div{display:flex;flex:none;margin:0!important}
 .qbnav .qbhead,.qbhide{display:none!important}
 .qbnav button{width:auto!important;white-space:nowrap;padding:9px 11px!important;font-size:15px!important;border-radius:5px}
 .qbpad{padding:20px 16px 40px!important}
 .qbgrid{grid-template-columns:minmax(0,1fr) auto auto!important;gap:12px!important}
 .qbgrid>:nth-child(1),.qbgrid>:nth-child(2){display:none}
}`

const KV = ({ k, v, sum, children }) => <div className={`kf-kv${sum ? ' sum' : ''}`}><span>{k}{children}</span><b>{v}</b></div>
const names = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1])


/* ─── The cash, the same five lines on Today and Money ────────────────── */

function Cash({ cash, ask, deposit }) {
  return (
    <>
      <div className="kf-big">{fmt(cash.bank)}</div>
      <p style={{ color: MUTED, marginBottom: 12 }}>in the bank</p>
      {cash.toDeposit > 0 && <KV k="To deposit" v={fmt(cash.toDeposit)}> <button className="kf-b" onClick={deposit}>Mark deposited</button></KV>}
      <KV k="Open bills, coming in" v={fmt(cash.coming)} />
      <KV k="Left to bill, scheduled jobs" v={fmt(cash.toBill)} />
      <KV k={`Bills to pay by ${dshort(HORIZON)}`} v={fmt(cash.out)} />
      <KV k="Leaves you" v={fmt(cash.bank + cash.toDeposit + cash.coming + cash.toBill - cash.out)} sum />
      {cash.coming > 0 && <button className="kf-b" style={{ marginTop: 12 }} onClick={() => ask('payer')}>Record a payment</button>}
    </>
  )
}

const Due = ({ b, onPay }) => (
  <div className={onPay ? 'kf-due p' : 'kf-due'}>
    <time>{dshort(b.due)}</time><span>{b.who}{b.note && <small>, {b.note}</small>}</span><b>{fmt(b.amount)}</b>
    {onPay && (b.note ? <span /> : <button className="kf-b" onClick={() => onPay(b)}>Paid</button>)}
  </div>
)

/* ─── Today: who is out, what needs a yes, and the cash ───────────────── */

function Today({ jobs, stock, visits, leads, short, cash, ask, openJob, sayYes, deposit }) {
  const [shut, setShut] = useState(true)
  const by = (id) => jobs.find((j) => j.id === id)
  const out = visits.filter((v) => v.jobId && v.date === TODAY && by(v.jobId))
  const measure = visits.filter((v) => v.leadId && v.date === TODAY)
  const shorts = Object.entries(short)
  const week = cash.bills.filter((b) => b.due <= '2027-01-03').reduce((t, b) => t + b.amount, 0)
  const needs = []
  jobs.forEach((j) => {
    j.changes.filter((c) => c.needsPrice).forEach((c) => needs.push({ k: c.id, t: c.desc, s: `Extra work on ${j.name}, from the crew`, b: 'Price it', go: () => ask('extra', { jobId: j.id, change: c }) }))
    const extra = j.changes.filter((c) => c.approved && !c.billed)
    if (extra.length) needs.push({ k: 'x' + j.id, t: extra.map((c) => c.desc).join(', '), s: `Extra work on ${j.name}, not billed`, v: extra.reduce((t, c) => t + c.amount, 0), b: 'Bill it', go: () => ask('bill', { jobId: j.id, extra: true }) })
    if (j.status === 'Done' && jobMoney(j, stock).toBill > 0 && !extra.length) needs.push({ k: 'f' + j.id, t: j.name, s: 'Finished, last bill not sent', v: jobMoney(j, stock).toBill, b: 'Send the bill', go: () => ask('bill', { jobId: j.id }) })
  })
  if (shorts.length) needs.push({ k: 'short', t: `The yard is short for the next jobs`, s: shorts.map(([n, q]) => `${n} (${q})`).join(', '), b: 'Order it', go: () => ask('order') })
  jobs.filter((j) => j.status === 'Booked' && !visits.some((v) => v.jobId === j.id)).forEach((j) => needs.push({ k: 's' + j.id, t: j.name, s: 'Booked, no day picked', b: 'Pick a day', go: () => ask('visit', { jobId: j.id }) }))
  jobs.filter((j) => j.status === 'Quote sent').forEach((j) => needs.push({ k: 'q' + j.id, id: j.id, t: j.name, s: `Quote sent ${dshort(j.quoted)}`, v: jobMoney(j, stock).contract, b: 'They said yes', go: () => sayYes(j) }))

  return (
    <>
      <div className="kf-h"><h1>{weekday(TODAY)}, December 30</h1></div>
      <div className="kf-two">
        <div>
          <h2>Out today</h2>
          {!out.length && <p className="kf-none">No crews out today.</p>}
          {out.map((v) => {
            const j = by(v.jobId), done = j.labor.filter((l) => l.date === TODAY).reduce((t, l) => t + l.crew.length * l.hours, 0)
            return (
              <div className="kf-r act" key={v.id}>
                <span><button className="kf-l" onClick={() => openJob(j.id)}>{j.name}</button><small>{names(v.crew)}</small><small>{done ? `${done} hours logged` : j.address}</small></span>
                {done ? <span /> : <button className="kf-b" onClick={() => ask('labor', { jobId: j.id, crew: v.crew })}>Log hours</button>}
              </div>
            )
          })}
          {measure.map((v) => { const l = leads.find((x) => x.id === v.leadId); return l && <div className="kf-r act" key={v.id}><span><b>Measure for {l.customer}</b><small>{v.time}, {l.address}</small></span></div> })}

          <h2>New requests</h2>
          {!leads.length && <p className="kf-none">Nobody is waiting on a price.</p>}
          {leads.map((l) => {
            const v = visits.find((x) => x.leadId === l.id)
            return (
              <article className="kf-new" key={l.id}>
                <b>{l.customer}</b><p>{l.want}</p>
                <small>{v ? `Measuring ${dayName(v.date).replace(/^To/, 'to')}, ${v.time}` : l.when}</small>
                <div><button className="kf-b w" onClick={() => ask('quote', { lead: l })}>Write the quote</button><button className="kf-b" onClick={() => ask('visit', { lead: l, visit: v })}>{v ? 'Change the day' : 'Go measure'}</button></div>
              </article>
            )
          })}

          {needs.length > 0 && <h2>Waiting on you</h2>}
          {needs.map((n) => (
            <div className="kf-r act" key={n.k}>
              <span><b>{n.t}</b><small>{n.s}{n.v ? `, ${fmt(n.v)}` : ''}</small></span>
              <button className="kf-b" onClick={n.go}>{n.b}</button>
            </div>
          ))}
        </div>
        <div className="kf-cash">
          <Cash cash={cash} ask={ask} deposit={deposit} />
          <button className="kf-fold" aria-expanded={!shut} onClick={() => setShut(!shut)}>Bills to pay<span>{fmt(week)} this week {shut ? '⌄' : '⌃'}</span></button>
          <div className={`kf-bills${shut ? ' shut' : ''}`}>
            <h2>Bills to pay</h2>
            {cash.bills.map((b) => <Due key={b.id} b={b} />)}
          </div>
        </div>
      </div>
    </>
  )
}

/* ─── Schedule ────────────────────────────────────────────────────────── */

function Schedule({ jobs, leads, visits, ask }) {
  const by = (id) => jobs.find((j) => j.id === id)
  const loose = jobs.filter((j) => j.status === 'Booked' && !visits.some((v) => v.jobId === j.id))
  return (
    <>
      <div className="kf-h"><h1>Schedule</h1></div>
      {loose.map((j) => (
        <div className="kf-r act" key={j.id} style={{ maxWidth: 620, marginBottom: 26, borderTop: `1px solid ${BORDER}` }}>
          <span><b>{j.name}</b><small>Booked, no day picked</small></span>
          <button className="kf-b w" onClick={() => ask('visit', { jobId: j.id })}>Pick a day</button>
        </div>
      ))}
      {WEEKS.map((w) => (
        <div className="kf-week" key={w[0]}>
          {w.map((d) => {
            const on = visits.filter((v) => v.date === d && (v.leadId ? leads.some((l) => l.id === v.leadId) : by(v.jobId)))
            const free = CREW.filter((c) => !on.some((v) => (v.crew || []).includes(c)))
            const past = d < TODAY
            return (
              <div key={d} className={`kf-day${past ? ' past' : ''}${d === TODAY ? ' now' : ''}`}>
                <h3>{d === TODAY ? 'Today' : `${weekday(d).slice(0, 3)} ${dshort(d)}`}</h3>
                {CLOSED[d] && <p>{CLOSED[d]}</p>}
                {on.map((v) => (v.leadId
                  ? <button key={v.id} onClick={() => ask('visit', { lead: leads.find((l) => l.id === v.leadId), visit: v })}><b>Measure, {leads.find((l) => l.id === v.leadId).customer}</b>{v.time}</button>
                  : <button key={v.id} disabled={past} onClick={() => ask('visit', { jobId: v.jobId, visit: v })}><b>{by(v.jobId).name}</b>{v.crew.map((c) => c.split(' ')[0]).join(', ')}</button>))}
                {!past && !CLOSED[d] && free.length > 0 && <p>{free.length === CREW.length ? 'Everybody is free' : `Free: ${free.map((c) => c.split(' ')[0]).join(', ')}`}</p>}
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}

function Visit({ job, lead, visit, visits, jobs, onSave, onDrop }) {
  const [days, setDays] = useState(visit ? [visit.date] : [])
  const [who, setWho] = useState(visit && visit.crew ? visit.crew : [])
  const [time, setTime] = useState((visit && visit.time) || '10:00 AM')
  // Nobody can be on two jobs the same day.
  const busy = (c) => { const v = visits.find((x) => x.jobId && days.includes(x.date) && x.crew.includes(c) && !(visit && x.id === visit.id)); return v && (jobs.find((j) => j.id === v.jobId) || {}).name }
  const going = who.filter((c) => !busy(c))
  const tap = (d) => setDays((x) => (visit || lead ? [d] : x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()))
  const ready = days.length && (lead || going.length)
  return (
    <div>
      {lead && <p className="kf-for">Measure for {lead.customer}, {lead.address}, {lead.phone}</p>}
      <Ask>{visit || lead ? 'Which day?' : 'Which days?'}</Ask>
      {WEEKS.map((w) => (
        <div className="kf-pick" key={w[0]}>
          {w.map((d) => <button key={d} disabled={!OPEN_DAYS.includes(d)} className={days.includes(d) ? 'on' : ''} aria-pressed={days.includes(d)} onClick={() => tap(d)}>{weekday(d).slice(0, 3)}<br />{dshort(d)}</button>)}
        </div>
      ))}
      <div style={{ height: 18 }} />
      {lead ? (
        <>
          <Ask>What time?</Ask>
          <select style={{ ...inputStyle, marginBottom: 22 }} value={time} onChange={(e) => setTime(e.target.value)}>
            {['8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </>
      ) : (
        <>
          <Ask>Who's going?</Ask>
          <div className="kf-who">
            {CREW.map((c) => {
              const b = busy(c)
              return <button key={c} disabled={!!b} aria-pressed={going.includes(c)} className={going.includes(c) ? 'on' : ''} onClick={() => setWho((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}>{c}{b && <small>{b}</small>}</button>
            })}
          </div>
        </>
      )}
      <Btn full disabled={!ready} onClick={() => onSave({ days, crew: going, time, editing: visit && visit.id, id: job && job.id, leadId: lead && lead.id })}>Save</Btn>
      {visit && <div style={{ marginTop: 10 }}><Btn full kind="ghost" onClick={() => onDrop(visit.id)}>Take it off the schedule</Btn></div>}
    </div>
  )
}

/* ─── Jobs ────────────────────────────────────────────────────────────── */

function Jobs({ jobs, stock, visits, openJob, ask }) {
  const groups = [['Working on it', 'Working on it'], ['Booked', 'Booked'], ['Quote sent', 'Quotes out'], ['Done', 'Finished'], ['Picked up', 'Sold from the yard']]
  return (
    <>
      <div className="kf-h"><h1>Jobs</h1><div><button className="kf-b" onClick={() => ask('sale')}>Sell from the yard</button><button className="kf-b w" onClick={() => ask('quote')}>New quote</button></div></div>
      <div style={{ maxWidth: 900 }}>
        {groups.map(([st, t]) => {
          const list = jobs.filter((j) => j.status === st)
          return list.length > 0 && (
            <section key={st} style={{ marginBottom: 30 }}>
              <h2 style={{ marginTop: 0 }}>{t}</h2>
              {list.map((j) => {
                const b = jobBudget(j, stock), a = jobActual(j), m = jobMoney(j, stock), next = visits.filter((v) => v.jobId === j.id && v.date >= TODAY).map((v) => v.date).sort()[0]
                return (
                  <button key={j.id} className="kf-r" onClick={() => openJob(j.id)} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                    <span>
                      <b>{j.name}</b>
                      <small>{j.kind === 'wholesale' ? j.customer : a.total > 0 ? `${fmt(a.total)} spent, ${a.total > b.total ? fmt(a.total - b.total) + ' over' : fmt(b.total - a.total) + ' under'}` : st === 'Quote sent' ? `Sent ${dshort(j.quoted)}` : next ? `Starts ${dayName(next)}` : 'No day picked'}</small>
                    </span>
                    <em>{fmt(m.contract)}<small>{st === 'Done' ? `you keep ${fmt(m.contract - a.total)}` : m.owed > 0 ? `${fmt(m.owed)} open` : m.billed > 0 ? `${fmt(m.toBill)} left to bill` : ''}</small></em>
                  </button>
                )
              })}
            </section>
          )
        })}
      </div>
    </>
  )
}

function JobPage({ job, stock, visits, ask, sayYes, finish, back }) {
  const b = jobBudget(job, stock), a = jobActual(job), m = jobMoney(job, stock)
  const sale = job.kind === 'wholesale', id = { jobId: job.id }, over = Math.round(a.total - b.total)
  const live = ['Working on it', 'Booked'].includes(job.status)
  const next = visits.filter((v) => v.jobId === job.id && v.date >= TODAY).sort((x, y) => (x.date < y.date ? -1 : 1))
  const log = [
    ...job.labor.map((l) => ({ d: l.date, t: `${names(l.crew)}, ${l.hours} hours each`, v: fmt(l.crew.length * l.hours * LABOR_RATE) })),
    ...(sale ? [] : job.pulls).map((p) => ({ d: p.date, t: `From the yard: ${p.lines.map((l) => `${l.name} (${l.qty})`).join(', ')}`, v: fmt(pullTotal(p)) })),
    ...job.deliveries.map((d) => ({ d: d.date, t: `${d.vendor}: ${d.desc}`, v: fmt(d.amount) })),
    ...job.changes.map((c) => ({ d: '', t: `Extra work: ${c.desc}${c.needsPrice ? ', needs a price' : c.billed ? ', billed' : c.approved ? ', not billed' : ', waiting on them'}`, v: c.needsPrice ? '' : fmt(c.amount), c })),
    ...job.invoices.map((i) => ({ d: i.date, t: `Bill sent, ${i.memo.toLowerCase()}`, v: fmt(i.amount) })),
    ...job.payments.map((p) => ({ d: p.date, t: `Paid, ${p.method.toLowerCase().replace('ach', 'bank transfer')}`, v: fmt(p.amount) })),
  ].sort((x, y) => (x.d === y.d ? 0 : !x.d ? -1 : !y.d ? 1 : x.d < y.d ? 1 : -1))
  return (
    <>
      <button className="kf-back" onClick={back}>← All jobs</button>
      <h1>{job.name}</h1>
      <p style={{ color: MUTED, marginTop: 5 }}>{sale ? 'Picked up at the yard' : `${job.customer}, ${job.address}`}</p>
      {!sale && <p style={{ marginTop: 5 }}>{built(job).map((t) => <span key={t} style={{ display: 'block' }}>{t}</span>)}</p>}
      <div className="kf-acts">
        {job.status === 'Quote sent' && <button className="kf-b w" onClick={() => sayYes(job)}>They said yes</button>}
        {live && <>
          <button className="kf-b" onClick={() => ask('labor', id)}>Log hours</button>
          <button className="kf-b" onClick={() => ask('materials', id)}>Add material</button>
          <button className="kf-b" onClick={() => ask('extra', id)}>Extra work</button>
        </>}
        {job.status !== 'Quote sent' && m.toBill > 0 && <button className="kf-b" onClick={() => ask('bill', id)}>Send a bill</button>}
        {m.owed > 0 && <button className="kf-b" onClick={() => ask('pay', id)}>Record a payment</button>}
        {live && <button className="kf-b" onClick={() => ask('visit', id)}>Add a day</button>}
        {job.status === 'Working on it' && <button className="kf-b" onClick={() => finish(job)}>Job is finished</button>}
      </div>
      <div className="kf-cols">
        <div>
          <h2>The price</h2>
          <KV k="Job price" v={fmt(m.contract)} />
          <KV k="Billed" v={fmt(m.billed)} />
          <KV k="Paid" v={fmt(m.paid)} />
          <KV k="Open" v={fmt(m.owed)} />
          <KV k="Left to bill" v={fmt(m.toBill)} sum />
        </div>
        <div>
          <h2>The cost</h2>
          <KV k="From the yard" v={fmt(a.fromStock)} />
          {!sale && <><KV k="Delivered to the job" v={fmt(a.delivered)} /><KV k={`Crew time, ${a.laborHours} hours`} v={fmt(a.labor)} /><KV k="Spent so far" v={fmt(a.total)} sum />
            <KV k={`Should cost ${fmt(b.total)}`} v={over > 0 ? `${fmt(over)} over` : a.total ? `${fmt(-over)} left` : ''} /></>}
          <KV k={job.status === 'Done' || sale ? 'You keep' : 'You keep, if it lands on cost'} v={fmt(m.contract - (job.status === 'Done' || sale ? a.total : Math.max(a.total, b.total)))} sum />
        </div>
      </div>
      <div style={{ maxWidth: 900 }}>
        {next.length > 0 && <><h2>On the schedule</h2>{next.map((v) => <button className="kf-r" key={v.id} onClick={() => ask('visit', { ...id, visit: v })}><span><b>{dayName(v.date)}</b><small>{names(v.crew)}</small></span></button>)}</>}
        {sale && <><h2>What they took</h2>{job.saleLines.map((l) => <KV key={l.name} k={`${l.qty} ${l.name}`} v={fmt(l.qty * l.price)} />)}</>}
        {log.length > 0 && <><h2>Everything on this job</h2>{log.map((l, i) => (
          <div className={l.c ? 'kf-due p' : 'kf-due'} key={i}><time>{dshort(l.d)}</time><span>{l.t}</span><b>{l.v}</b>{l.c && (l.c.needsPrice || (!l.c.approved && !l.c.billed)) ? <button className="kf-b" onClick={() => ask('extra', { ...id, change: l.c })}>{l.c.needsPrice ? 'Price it' : 'They said yes'}</button> : null}</div>
        ))}</>}
      </div>
    </>
  )
}

/* ─── Yard ────────────────────────────────────────────────────────────── */

function Yard({ jobs, stock, short, orders, touched, noMoney, ask }) {
  const n = Object.keys(short).length, want = {}
  jobs.filter((j) => ['Booked', 'Working on it'].includes(j.status)).forEach((j) => stillNeeded(j, stock).forEach((x) => { if (x.wanted > 0) want[x.name] = (want[x.name] || 0) + x.wanted }))
  const rank = (s) => (short[s.name] ? 2 : want[s.name] ? 1 : 0)
  const rows = [...stock].sort((a, b) => rank(b) - rank(a))
  return (
    <>
      <div className="kf-h"><h1>Yard</h1>{!noMoney && <div><button className="kf-b" onClick={() => ask('sale')}>Sell from the yard</button><button className="kf-b" onClick={() => ask('receive')}>Material came in</button><button className={`kf-b${n ? ' w' : ''}`} onClick={() => ask('order')}>Order material</button></div>}</div>
      {orders.length > 0 && <section style={{ maxWidth: 760, marginBottom: 30 }}><h2 style={{ marginTop: 0 }}>On the way</h2>{orders.map((o) => (
        <div className="kf-r act" key={o.id}><span><b>{o.vendor}</b><small>{o.lines.map((l) => `${l.name} (${l.qty})`).join(', ')}</small></span><button className="kf-b w" onClick={() => ask('receive', { order: o })}>It came in</button></div>
      ))}</section>}
      <div className="kf-stock">
        {rows.map((s) => (
          <div key={s.name} className={`kf-r${touched.includes(s.name) ? ' fresh' : ''}`}>
            <span>{s.name}{want[s.name] ? <small style={short[s.name] ? { color: AMBER } : undefined}>{want[s.name]} needed for booked jobs{short[s.name] ? `, ${short[s.name]} short` : ''}</small> : null}</span>
            <em>{s.onHand}</em>
          </div>
        ))}
      </div>
    </>
  )
}

/* ─── Money ───────────────────────────────────────────────────────────── */

function Money({ jobs, running, stock, cash, ask, openJob, deposit, payBill }) {
  const open = jobs.filter((j) => jobMoney(j, stock).owed > 0)
  const bill = running.filter((j) => jobMoney(j, stock).toBill > 0)
  const row = (j, v, b, k) => <div className="kf-r" key={j.id}><span><button className="kf-l" onClick={() => openJob(j.id)}>{j.name}</button><small>{j.customer}</small></span><em>{fmt(v)}</em><button className="kf-b" onClick={() => ask(k, { jobId: j.id })}>{b}</button></div>
  return (
    <>
      <div className="kf-h"><h1>Money</h1></div>
      <div className="kf-two">
        <div>
          <h2>Coming in</h2>
          {!open.length && <p className="kf-none">Every bill is paid.</p>}
          {open.map((j) => row(j, jobMoney(j, stock).owed, 'They paid', 'pay'))}
          <h2>Left to bill</h2>
          {bill.map((j) => row(j, jobMoney(j, stock).toBill, 'Send a bill', 'bill'))}
          <h2>Going out</h2>
          {cash.bills.map((b) => <Due key={b.id} b={b} onPay={payBill} />)}
        </div>
        <div className="kf-cash"><Cash cash={cash} ask={ask} deposit={deposit} /></div>
      </div>
    </>
  )
}

function Payer({ jobs, stock, onPick }) {
  return (
    <div>
      <Ask>Who paid?</Ask>
      <div className="kf-who">
        {jobs.filter((j) => jobMoney(j, stock).owed > 0).map((j) => <button key={j.id} onClick={() => onPick(j.id)}>{j.name}<small>{fmt(jobMoney(j, stock).owed)} open</small></button>)}
      </div>
    </div>
  )
}

/* ─── The crew's own login: today's jobs, no dollar amounts anywhere ──── */

function CrewDay({ jobs, stock, visits, ask, finish }) {
  const me = CREW[0], by = (id) => jobs.find((j) => j.id === id)
  const mine = visits.filter((v) => v.jobId && v.crew.includes(me) && v.date >= TODAY && by(v.jobId)).sort((a, b) => (a.date < b.date ? -1 : 1))
  const now = mine.filter((v) => v.date === TODAY), next = mine.filter((v) => v.date > TODAY)
  return (
    <div className="kf-crew">
      <h1>{weekday(TODAY)}, December 30</h1>
      <p style={{ color: MUTED, margin: '4px 0 22px' }}>{me}</p>
      {!now.length && <p className="kf-none">Nothing on your schedule today.</p>}
      {now.map((v) => {
        const j = by(v.jobId), load = stillNeeded(j, stock).filter((n) => n.wanted > 0), hours = j.labor.filter((l) => l.date === TODAY).reduce((t, l) => t + l.crew.length * l.hours, 0), rest = v.crew.filter((c) => c !== me), done = j.status === 'Done'
        return (
          <article className="kf-new" key={v.id}>
            <b>{j.name}</b><p>{j.address}</p>
            {rest.length > 0 && <small>With {names(rest)}</small>}
            <ul>{built(j).map((t) => <li key={t}>{t}</li>)}{j.changes.filter((c) => c.approved).map((c) => <li key={c.id}>Extra: {c.desc}</li>)}</ul>
            {load.length > 0 && <><h2 style={{ margin: '16px 0 4px' }}>Load up</h2><ul style={{ margin: 0 }}>{load.map((n) => <li key={n.name}>{n.name} <b>({n.wanted})</b></li>)}</ul></>}
            {done ? <small style={{ marginTop: 12 }}>Finished</small> : <>
              {hours > 0 && <small style={{ marginTop: 12 }}>{hours} hours logged today</small>}
              <div>
                {!hours && <button className="kf-b w" onClick={() => ask('labor', { jobId: j.id, crew: v.crew })}>Log hours</button>}
                {load.length > 0 && <button className="kf-b" onClick={() => ask('materials', { jobId: j.id })}>Take material</button>}
                <button className="kf-b" onClick={() => ask('extra', { jobId: j.id })}>They asked for more</button>
                <button className={`kf-b${hours ? ' w' : ''}`} onClick={() => finish(j)}>Job is finished</button>
              </div>
            </>}
          </article>
        )
      })}
      {next.length > 0 && <><h2>Next</h2>{next.map((v) => <div className="kf-r" key={v.id}><span><b>{by(v.jobId).name}</b><small>{dayName(v.date)}, {by(v.jobId).address}</small></span></div>)}</>}
    </div>
  )
}

/* ─── New job ─────────────────────────────────────────────────────────── */

function NewJob({ stock, customers, lead, onSave }) {
  const [step, setStep] = useState(1)
  const [customer, setCustomer] = useState(lead ? '__new' : '')
  const [newCustomer, setNewCustomer] = useState(lead ? lead.customer : '')
  const [name, setName] = useState(lead ? `${lead.customer.split(' ').pop()} fence` : '')
  const [address, setAddress] = useState(lead ? lead.address : '')
  const [asmId, setAsmId] = useState(null)
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState('')
  const [picked, setPicked] = useState([])
  const [showLines, setShowLines] = useState(false)

  const cust = customer === '__new' ? newCustomer.trim() : customer
  const asm = asmId ? asmById(asmId) : null
  const preview = useMemo(
    () => jobBudget({ assemblies: picked, labor: [], pulls: [], deliveries: [], changes: [], invoices: [], payments: [] }, stock),
    [picked, stock]
  )

  const pickAsm = (id) => { setAsmId(id); setPrice(String(asmById(id).price)); setQty('') }
  const add = () => {
    const q = parseFloat(qty), p = parseFloat(price)
    if (!q || q <= 0 || !p) return
    setPicked((prev) => [...prev, { assemblyId: asmId, qty: q, price: p }])
    setAsmId(null); setQty(''); setPrice('')
  }

  return (
    <div>
      {step > 1 && <Btn kind="quiet" small onClick={() => setStep(step - 1)}>← Back</Btn>}
      {lead && <p style={{ color: MUTED, fontSize: 16, marginBottom: 14 }}>They want: {lead.want}</p>}

      {step === 1 && (
        <div>
          <h1 style={{ fontFamily: head, fontSize: 25, fontWeight: 700, letterSpacing: '-.015em', marginBottom: 18 }}>Who is it for, and where?</h1>

          <Ask>Who is the customer?</Ask>
          <select style={{ ...inputStyle, marginBottom: 9 }} value={customer} onChange={(e) => setCustomer(e.target.value)}>
            <option value="">Tap to choose…</option>
            {customers.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value="__new">Somebody new</option>
          </select>
          {customer === '__new' && <input style={{ ...inputStyle, marginBottom: 9 }} placeholder="Their name" value={newCustomer} onChange={(e) => setNewCustomer(e.target.value)} />}

          <div style={{ height: 12 }} />
          <Ask>What do you call this job?</Ask>
          <input style={{ ...inputStyle, marginBottom: 16 }} placeholder="Smith residence" value={name} onChange={(e) => setName(e.target.value)} />

          <Ask>Where is it?</Ask>
          <input style={{ ...inputStyle, marginBottom: 20 }} placeholder="Street address" value={address} onChange={(e) => setAddress(e.target.value)} />

          <Btn full disabled={!cust || !name.trim()} onClick={() => setStep(2)}>Next</Btn>
        </div>
      )}

      {step === 2 && (
        <div>
          <h1 style={{ fontFamily: head, fontSize: 25, fontWeight: 700, letterSpacing: '-.015em', marginBottom: 4 }}>What are you building?</h1>
          <div style={{ height: 12 }} />

          {!asm && (
            <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
              {ASSEMBLIES.map((a) => (
                <button key={a.id} onClick={() => pickAsm(a.id)} style={{ textAlign: 'left', background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '15px 16px', cursor: 'pointer', width: '100%' }}>
                  <div style={{ fontSize: 15.5, fontWeight: 600 }}>{a.name}</div>
                  <div className="num" style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>{fmt(a.price)} {a.unit === 'LF' ? 'a foot' : 'each'}</div>
                </button>
              ))}
            </div>
          )}

          {asm && (
            <Card style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 12 }}>{asm.name}</div>
              <Ask>{asm.unit === 'LF' ? 'How many feet?' : 'How many?'}</Ask>
              <input className="num" style={{ ...inputStyle, fontSize: 24, fontWeight: 700, marginBottom: 14 }} inputMode="decimal" placeholder="0" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
              <Ask>Price {asm.unit === 'LF' ? 'per foot' : 'each'}</Ask>
              <input className="num" style={{ ...inputStyle, marginBottom: 8 }} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
              <p style={{ fontSize: 'var(--fs-s2,12.5px)', color: FAINT, marginBottom: 14 }}>Already filled in. Change it only if you quoted something else.</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}><Btn kind="ghost" full onClick={() => setAsmId(null)}>Cancel</Btn></div>
                <div style={{ flex: 2 }}><Btn full disabled={!parseFloat(qty)} onClick={add}>Add it</Btn></div>
              </div>
            </Card>
          )}

          {picked.length > 0 && (
            <Card style={{ marginBottom: 16 }}>
              {picked.map((p, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', fontSize: 14.5, borderBottom: i < picked.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                  <div style={{ flex: 1 }}>
                    <span className="num" style={{ fontWeight: 600 }}>{p.qty}{asmById(p.assemblyId).unit === 'LF' ? ' ft' : ''}</span> {asmById(p.assemblyId).name}
                  </div>
                  <span className="num" style={{ fontWeight: 600 }}>{fmt(p.qty * p.price)}</span>
                  <button onClick={() => setPicked((prev) => prev.filter((_, x) => x !== i))} style={{ border: 'none', background: 'none', color: FAINT, cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
                </div>
              ))}
              {!asm && <div style={{ marginTop: 10 }}><Btn kind="ghost" full small onClick={() => setAsmId(ASSEMBLIES[0].id)}>Add something else</Btn></div>}
            </Card>
          )}

          {picked.length > 0 && (
            <Card style={{ marginBottom: 18 }}>
              <Line label="You're charging" value={fmt(preview.contract)} bold />
              <Line label="Materials it takes" value={fmt(preview.materials)} />
              <Line label="Crew time it takes" value={`${preview.laborHours.toFixed(0)} hours`} sub={fmt(preview.labor)} />
              <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 6, paddingTop: 6 }}>
                <Line label="What you keep if it goes to plan" value={fmt(preview.contract - preview.total)} bold color={INK} />
              </div>
              <button onClick={() => setShowLines(!showLines)} style={{ marginTop: 10, border: 'none', background: 'none', padding: 0, color: MUTED, fontSize: 'var(--fs-m2,13.5px)', fontWeight: 600, cursor: 'pointer' }}>
                {showLines ? '▾' : '▸'} Everything this needs
              </button>
              {showLines && (
                <div style={{ marginTop: 9, borderTop: `1px solid ${BORDER}`, paddingTop: 9 }}>
                  {preview.need.map((l, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-m2,13.5px)', color: MUTED, padding: '3px 0' }}>
                      <span><span className="num">{l.whole ? Math.ceil(l.qty) : l.qty.toFixed(1)} {l.unit}</span> · {l.name}</span>
                      <span className="num">{fmt(l.cost)}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-m2,13.5px)', color: MUTED, padding: '3px 0' }}>
                    <span><span className="num">{preview.laborHours.toFixed(0)} hr</span> · Crew time</span>
                    <span className="num">{fmt(preview.labor)}</span>
                  </div>
                </div>
              )}
            </Card>
          )}

          <Btn full disabled={!picked.length} onClick={() => onSave({ customer: cust, name: name.trim(), address: address.trim(), picked })}>
            Save the quote
          </Btn>
        </div>
      )}
    </div>
  )
}

/* ─── Stock coming in from the supplier ───────────────────────────────── */

function ReceiveStock({ stock, vendors, shortfall, order, ordering, today, onSave }) {
  const [vendor, setVendor] = useState(order ? order.vendor : '')
  const [newVendor, setNewVendor] = useState('')
  const [ref, setRef] = useState('')
  const vend = vendor === '__new' ? newVendor.trim() : vendor
  const [qtys, setQtys] = useState(() => (order ? Object.fromEntries(order.lines.map((l) => [l.name, l.qty])) : { ...shortfall }))
  const [costs, setCosts] = useState(() => Object.fromEntries(stock.map((s) => [s.name, String(s.cost)])))
  const [search, setSearch] = useState('')
  const [showAll, setShowAll] = useState(false)

  const bump = (s, d) => setQtys((q) => {
    const step = s.whole ? 1 : 10
    return { ...q, [s.name]: +Math.max(0, (q[s.name] || 0) + d * step).toFixed(1) }
  })

  const matches = (s) => !search.trim() || s.name.toLowerCase().includes(search.trim().toLowerCase())
  const visible = stock.filter((s) => matches(s) && (showAll || search.trim() || shortfall[s.name] > 0 || (qtys[s.name] || 0) > 0))

  const lines = stock.filter((s) => (qtys[s.name] || 0) > 0)
    .map((s) => ({ name: s.name, qty: qtys[s.name], cost: parseFloat(costs[s.name]) || s.cost }))
  const total = lines.reduce((s, l) => s + l.qty * l.cost, 0)
  const shortCount = Object.keys(shortfall).length

  return (
    <div>
      <Ask>{ordering ? 'Who are you ordering from?' : 'Who did you buy it from?'}</Ask>
      <select style={{ ...inputStyle, marginBottom: vendor === '__new' ? 9 : 16 }} value={vendor} onChange={(e) => setVendor(e.target.value)}>
        <option value="">Tap to choose…</option>
        {vendors.map((v) => <option key={v} value={v}>{v}</option>)}
        <option value="__new">A new supplier</option>
      </select>
      {vendor === '__new' && (
        <input style={{ ...inputStyle, marginBottom: 16 }} placeholder="Supplier name" value={newVendor}
          onChange={(e) => setNewVendor(e.target.value)} />
      )}

      {!ordering && <><Ask>Order or invoice number</Ask>
      <input style={{ ...inputStyle, marginBottom: 18 }} placeholder="PO-1862 (optional)" value={ref} onChange={(e) => setRef(e.target.value)} /></>}

      <Ask>{ordering ? 'What do you need?' : 'What came in?'}</Ask>
      <input style={{ ...inputStyle, marginBottom: 10 }} placeholder="Search the yard…" value={search} onChange={(e) => setSearch(e.target.value)} />

      <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
        {visible.map((s) => {
          const q = qtys[s.name] || 0
          const wanted = shortfall[s.name] || 0
          return (
            <Card key={s.name} style={{ padding: '12px 14px', borderColor: q > 0 ? INK : BORDER }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{s.name}</div>
                  <div className="num" style={{ fontSize: 'var(--fs-s2,12.5px)', color: wanted > 0 ? RED : FAINT, fontWeight: wanted > 0 ? 600 : 400 }}>
                    {wanted > 0 ? `${s.onHand} on the shelf, jobs need ${wanted} more` : `${s.onHand} on the shelf`}
                  </div>
                </div>
                <button onClick={() => bump(s, -1)} style={miniBtn}>−</button>
                <span className="num" style={{ minWidth: 46, textAlign: 'center', fontSize: 19, fontWeight: 700 }}>{q}</span>
                <button onClick={() => bump(s, 1)} style={miniBtn}>+</button>
              </div>
              {q > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${BORDER}` }}>
                  <span style={{ fontSize: 'var(--fs-m,13px)', color: MUTED, flex: 1 }}>{ordering ? 'Cost each' : 'What you paid each'}</span>
                  <input className="num" inputMode="decimal" value={costs[s.name]} onChange={(e) => setCosts((c) => ({ ...c, [s.name]: e.target.value }))}
                    style={{ ...inputStyle, width: 110, fontSize: 15, padding: '9px 10px', textAlign: 'right' }} />
                </div>
              )}
            </Card>
          )
        })}
        {visible.length === 0 && (
          <div style={{ fontSize: 14, color: FAINT, padding: 20, textAlign: 'center' }}>
            {search.trim() ? 'Nothing matches that.' : 'Nothing is short right now.'}
          </div>
        )}
      </div>

      <button onClick={() => setShowAll(!showAll)} style={{ border: 'none', background: 'none', padding: 0, color: MUTED, fontSize: 'var(--fs-m2,13.5px)', fontWeight: 600, cursor: 'pointer', marginBottom: 16 }}>
        {showAll ? '▾ Just what jobs are waiting on' : '▸ Show everything in the yard'}
      </button>

      {lines.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          {lines.map((l) => (
            <div key={l.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '3px 0' }}>
              <span><span className="num" style={{ fontWeight: 600 }}>{l.qty}</span> · {l.name}</span>
              <span className="num" style={{ fontWeight: 600 }}>{fmt(l.qty * l.cost)}</span>
            </div>
          ))}
          <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 8, paddingTop: 4 }}>
            <Line label="The bill" value={fmt(total)} bold />
          </div>
        </Card>
      )}

      <Btn full disabled={!vend || !lines.length} onClick={() => onSave({ vendor: vend, ref: ref.trim() || 'No ref', date: today, lines })}>
        {!lines.length ? (ordering ? 'Pick what you need' : 'Pick what came in') : ordering ? `Save the order, ${fmt(total)}` : `Put it on the shelf, ${fmt(total)}`}
      </Btn>
    </div>
  )
}

/* ─── Counter sale: sell off the shelf, only what's on the shelf ──────── */

function CounterSale({ stock, customers, onSave }) {
  const [customer, setCustomer] = useState('')
  const [newCustomer, setNewCustomer] = useState('')
  const [qtys, setQtys] = useState({})
  const [search, setSearch] = useState('')

  const cust = customer === '__new' ? newCustomer.trim() : customer
  // Only things that are actually sellable AND actually on the shelf.
  const sellable = stock.filter((s) => s.sell && s.onHand > 0)
  const shown = search.trim()
    ? sellable.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
    : sellable

  const bump = (s, d) => setQtys((q) => {
    const step = s.whole ? 1 : 5
    return { ...q, [s.name]: +Math.min(s.onHand, Math.max(0, (q[s.name] || 0) + d * step)).toFixed(1) }
  })

  const lines = sellable.filter((s) => (qtys[s.name] || 0) > 0)
    .map((s) => ({ name: s.name, qty: qtys[s.name], cost: s.cost, price: s.price }))
  const revenue = lines.reduce((s, l) => s + l.qty * l.price, 0)
  const cost = lines.reduce((s, l) => s + l.qty * l.cost, 0)

  return (
    <div>
      <Ask>Who's buying?</Ask>
      <select style={{ ...inputStyle, marginBottom: 9 }} value={customer} onChange={(e) => setCustomer(e.target.value)}>
        <option value="">Tap to choose…</option>
        {customers.map((c) => <option key={c} value={c}>{c}</option>)}
        <option value="__new">Somebody new</option>
      </select>
      {customer === '__new' && <input style={{ ...inputStyle, marginBottom: 9 }} placeholder="Their name" value={newCustomer} onChange={(e) => setNewCustomer(e.target.value)} />}

      <div style={{ height: 14 }} />
      <Ask>What are they taking?</Ask>
      <input style={{ ...inputStyle, marginBottom: 10 }} placeholder="Search the yard…" value={search} onChange={(e) => setSearch(e.target.value)} />

      <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
        {shown.map((s) => {
          const q = qtys[s.name] || 0
          const maxed = q >= s.onHand
          return (
            <Card key={s.name} style={{ padding: '12px 14px', borderColor: q > 0 ? INK : BORDER }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{s.name}</div>
                  <div className="num" style={{ fontSize: 'var(--fs-s2,12.5px)', color: FAINT }}>
                    {fmt2(s.price)} each · {s.onHand} on the shelf
                  </div>
                </div>
                <button onClick={() => bump(s, -1)} style={miniBtn}>−</button>
                <span className="num" style={{ minWidth: 42, textAlign: 'center', fontSize: 19, fontWeight: 700 }}>{q}</span>
                <button onClick={() => bump(s, 1)} disabled={maxed}
                  style={{ ...miniBtn, opacity: maxed ? 0.3 : 1, cursor: maxed ? 'not-allowed' : 'pointer' }}>+</button>
              </div>
              {maxed && <div style={{ fontSize: 'var(--fs-s,12px)', color: AMBER, fontWeight: 600, marginTop: 6 }}>That's all of them</div>}
            </Card>
          )
        })}
        {shown.length === 0 && <div style={{ fontSize: 14, color: FAINT, padding: 20, textAlign: 'center' }}>Nothing on the shelf matches that.</div>}
      </div>

      {lines.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          {lines.map((l) => (
            <div key={l.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '3px 0' }}>
              <span><span className="num" style={{ fontWeight: 600 }}>{l.qty}</span> · {l.name}</span>
              <span className="num" style={{ fontWeight: 600 }}>{fmt(l.qty * l.price)}</span>
            </div>
          ))}
          <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 8, paddingTop: 4 }}>
            <Line label="They pay" value={fmt(revenue)} bold />
            <Line label="What you keep" value={fmt(revenue - cost)} color={INK} bold />
          </div>
        </Card>
      )}

      <Btn full disabled={!cust || !lines.length} onClick={() => onSave({ customer: cust, lines })}>
        {lines.length ? `Ring it up, ${fmt(revenue)}` : 'Pick what they’re taking'}
      </Btn>
    </div>
  )
}

/* ─── Labor ───────────────────────────────────────────────────────────── */

function LaborScreen({ job, today, crewIs, noMoney, onSave }) {
  const last = job.labor[job.labor.length - 1]
  const [date, setDate] = useState(today)
  const [crew, setCrew] = useState(crewIs || (last ? last.crew : []))
  const [hours, setHours] = useState(8)

  useEffect(() => { setDate(today) }, [today])
  const toggle = (p) => setCrew((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))

  return (
    <div>
      <Ask>Who worked?</Ask>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
        {CREW.map((p) => <Chip key={p} on={crew.includes(p)} onClick={() => toggle(p)}>{p}</Chip>)}
      </div>

      <Ask>How long were they out there?</Ask>
      <div style={{ display: 'flex', gap: 8, marginBottom: 9 }}>
        <button onClick={() => setHours((h) => Math.max(0.5, +(h - 0.5).toFixed(1)))} style={stepBtn}>−</button>
        <div className="num" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: `1px solid ${BORDER}`, borderRadius: 4, background: '#0E2138', padding: '10px 0' }}>
          <span style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{hours}</span>
          <span style={{ fontSize: 'var(--fs-s,12px)', color: FAINT }}>hours each</span>
        </div>
        <button onClick={() => setHours((h) => +(h + 0.5).toFixed(1))} style={stepBtn}>+</button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[4, 6, 8, 10].map((h) => (
          <button key={h} onClick={() => setHours(h)} style={{
            flex: 1, padding: '11px 0', borderRadius: 4, cursor: 'pointer', fontSize: 15, fontWeight: 600,
            border: `1px solid ${hours === h ? INK : BORDER}`, background: hours === h ? '#0B1B2F' : '#0E2138', color: INK,
          }}>{h}</button>
        ))}
      </div>

      <details style={{ marginBottom: 20 }}>
        <summary style={{ fontSize: 'var(--fs-m2,13.5px)', color: MUTED, cursor: 'pointer' }}>Not today? Pick the day</summary>
        <input type="date" style={{ ...inputStyle, marginTop: 9 }} value={date} onChange={(e) => setDate(e.target.value)} />
      </details>

      <Btn full disabled={!crew.length} onClick={() => onSave({ date, crew, hours })}>
        {crew.length ? `Save ${crew.length * hours} hours` : 'Pick who worked'}
      </Btn>

      {job.labor.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 600, letterSpacing: '0', textTransform: 'none', color: MUTED, marginBottom: 9 }}>Already logged</div>
          {[...job.labor].reverse().map((l) => (
            <div key={l.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '11px 14px', marginBottom: 7, display: 'flex', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 600 }}>{dshort(l.date)}</div>
                <div style={{ fontSize: 'var(--fs-m,13px)', color: MUTED }}>{l.crew.join(', ')}</div>
              </div>
              <div className="num" style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 14.5, fontWeight: 600 }}>{l.crew.length * l.hours} hr</div>
                {!noMoney && <div style={{ fontSize: 'var(--fs-s,12px)', color: FAINT }}>{fmt(l.crew.length * l.hours * LABOR_RATE)}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const stepBtn = { width: 66, border: `1px solid ${BORDER}`, background: '#0E2138', borderRadius: 4, fontSize: 28, color: INK, cursor: 'pointer', lineHeight: 1 }

/* ─── Materials: off the shelf, or delivered ──────────────────────────── */

function MaterialsScreen({ job, stock, vendors, today, noMoney, onPull, onDelivery }) {
  const [mode, setMode] = useState(noMoney ? 'stock' : null)
  const [came, setCame] = useState([])
  const needed = useMemo(() => stillNeeded(job, stock), [job, stock])
  const [qtys, setQtys] = useState(() => Object.fromEntries(needed.map((n) => [n.name, n.suggest])))
  const [showAll, setShowAll] = useState(false)

  const [vendor, setVendor] = useState('')
  const [newVendor, setNewVendor] = useState('')
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [photo, setPhoto] = useState(null)
  const [photoUrl, setPhotoUrl] = useState(null)
  const vend = vendor === '__new' ? newVendor.trim() : vendor

  // You cannot take what isn't there. Every stepper stops at on-hand.
  const bump = (name, d, whole, onHand) => setQtys((q) => {
    const step = whole ? 1 : 5
    const next = (q[name] || 0) + d * step
    return { ...q, [name]: +Math.min(onHand, Math.max(0, next)).toFixed(1) }
  })

  const lines = needed.filter((n) => (qtys[n.name] || 0) > 0).map((n) => ({ name: n.name, qty: qtys[n.name], cost: n.cost }))
  const total = lines.reduce((s, l) => s + l.qty * l.cost, 0)
  const short = needed.filter((n) => n.short > 0)
  const visible = showAll ? needed : needed.filter((n) => n.wanted > 0 || (qtys[n.name] || 0) > 0)

  if (mode === null) {
    return (
      <div>
        <div style={{ display: 'grid', gap: 10 }}>
          <button onClick={() => setMode('stock')} style={bigChoice}>
            <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 3 }}>We took it from the yard</div>
            <div style={{ fontSize: 'var(--fs-m2,13.5px)', color: MUTED }}>Off our own shelf. We already know what this job needs.</div>
          </button>
          <button onClick={() => setMode('delivery')} style={bigChoice}>
            <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 3 }}>A truck dropped it off</div>
            <div style={{ fontSize: 'var(--fs-m2,13.5px)', color: MUTED }}>Ordered straight to the job. Snap the ticket.</div>
          </button>
        </div>

        {(job.pulls.length > 0 || job.deliveries.length > 0) && (
          <div style={{ marginTop: 24 }}>
            <div style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 600, letterSpacing: '0', textTransform: 'none', color: MUTED, marginBottom: 9 }}>Already on this job</div>
            {job.pulls.map((p) => (
              <div key={p.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '11px 14px', marginBottom: 7 }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 600 }}>Taken from the yard</div>
                    <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: MUTED }}>{p.lines.map((l) => `${l.qty} ${l.name}`).join(' · ')}</div>
                  </div>
                  <div className="num" style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 14.5, fontWeight: 600 }}>{fmt(pullTotal(p))}</div>
                    <div style={{ fontSize: 'var(--fs-s,12px)', color: FAINT }}>{dshort(p.date)}</div>
                  </div>
                </div>
              </div>
            ))}
            {job.deliveries.map((d) => (
              <div key={d.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '11px 14px', marginBottom: 7, display: 'flex', gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600 }}>{d.vendor}</div>
                  <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: MUTED }}>{d.desc}</div>
                </div>
                <div className="num" style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 14.5, fontWeight: 600 }}>{fmt2(d.amount)}</div>
                  <div style={{ fontSize: 'var(--fs-s,12px)', color: FAINT }}>{dshort(d.date)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (mode === 'stock') {
    return (
      <div>
        {!noMoney && <Btn kind="quiet" small onClick={() => setMode(null)}>← Back</Btn>}
        <div style={{ height: 10 }} />
        {visible.length === 0 && <p style={{ fontSize: 16, color: MUTED, marginBottom: 16 }}>This job already has everything on its list.</p>}

        <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
          {visible.map((n) => {
            const q = qtys[n.name] || 0
            const maxed = q >= n.onHand
            return (
              <Card key={n.name} style={{ padding: '12px 14px', borderColor: n.short > 0 ? '#1D3350' : BORDER }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>{n.name}</div>
                    <div className="num" style={{ fontSize: 'var(--fs-s2,12.5px)', color: n.short > 0 ? RED : FAINT, fontWeight: n.short > 0 ? 600 : 400 }}>
                      {n.short > 0
                        ? `job needs ${n.wanted}, only ${n.onHand} on the shelf`
                        : `${n.onHand} on the shelf`}
                    </div>
                  </div>
                  <button onClick={() => bump(n.name, -1, n.whole, n.onHand)} style={miniBtn}>−</button>
                  <span className="num" style={{ minWidth: 42, textAlign: 'center', fontSize: 19, fontWeight: 700 }}>{q}</span>
                  <button onClick={() => bump(n.name, 1, n.whole, n.onHand)} disabled={maxed}
                    style={{ ...miniBtn, opacity: maxed ? 0.3 : 1, cursor: maxed ? 'not-allowed' : 'pointer' }}>+</button>
                </div>
              </Card>
            )
          })}
        </div>

        <button onClick={() => setShowAll(!showAll)} style={{ border: 'none', background: 'none', padding: 0, color: MUTED, fontSize: 'var(--fs-m2,13.5px)', fontWeight: 600, cursor: 'pointer', marginBottom: 16 }}>
          {showAll ? '▾ Just what this job needs' : '▸ Show everything on the shelf for this job'}
        </button>

        {short.length > 0 && (
          <div style={{ background: '#0B1B2F', border: '1px solid #1D3350', borderRadius: 4, padding: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: RED, marginBottom: 4 }}>
              The yard is short on {short.length === 1 ? 'one thing' : `${short.length} things`}
            </div>
            {short.map((n) => (
              <div key={n.name} className="num" style={{ fontSize: 'var(--fs-m2,13.5px)', color: '#F0A08C' }}>
                {n.name}: {n.short} more {n.unit} needed
              </div>
            ))}
          </div>
        )}

        {!noMoney && <Card style={{ marginBottom: 16 }}>
          <Line label="Charged to this job" value={fmt(total)} bold />
        </Card>}

        <Btn full disabled={!lines.length} onClick={() => onPull(lines)}>Take it out of stock</Btn>
      </div>
    )
  }

  const what = desc.trim() || came.join(', ')
  const ready = vend && what && parseFloat(amount) > 0
  return (
    <div>
      <Btn kind="quiet" small onClick={() => setMode(null)}>← Back</Btn>
      <div style={{ height: 14 }} />

      <Ask>Who delivered it?</Ask>
      <select style={{ ...inputStyle, marginBottom: vendor === '__new' ? 9 : 18 }} value={vendor} onChange={(e) => setVendor(e.target.value)}>
        <option value="">Tap to choose…</option>
        {vendors.map((v) => <option key={v} value={v}>{v}</option>)}
        <option value="__new">A new supplier</option>
      </select>
      {vendor === '__new' && (
        <input style={{ ...inputStyle, marginBottom: 18 }} placeholder="Supplier name" value={newVendor}
          onChange={(e) => setNewVendor(e.target.value)} />
      )}

      <Ask>What came in?</Ask>
      <input style={{ ...inputStyle, marginBottom: 18 }} placeholder="Cedar panels and posts" value={desc} onChange={(e) => setDesc(e.target.value)} />
      {needed.some((n) => n.wanted > 0) && (
        <>
          <Ask>Was any of this on it?</Ask>
          <div style={{ display: 'grid', gap: 8, marginBottom: 18 }}>
            {needed.filter((n) => n.wanted > 0).map((n) => (
              <Chip key={n.name} on={came.includes(n.name)} onClick={() => setCame((c) => (c.includes(n.name) ? c.filter((x) => x !== n.name) : [...c, n.name]))}>{n.wanted} {n.name}</Chip>
            ))}
          </div>
        </>
      )}

      <Ask>What's on the ticket?</Ask>
      <input className="num" style={{ ...inputStyle, fontSize: 26, fontWeight: 700, marginBottom: 18 }} inputMode="decimal" placeholder="$0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />

      <Ask>Snap the ticket</Ask>
      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer', border: `1.5px dashed ${BORDER}`, borderRadius: 4, padding: photoUrl ? 10 : '24px 14px', background: '#0E2138', marginBottom: 20 }}>
        <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => {
          const f = e.target.files && e.target.files[0]
          if (!f) return
          setPhoto(f.name); setPhotoUrl(URL.createObjectURL(f))
        }} />
        {photoUrl
          ? <><img src={photoUrl} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }} /><span style={{ fontSize: 14, color: MUTED, flex: 1 }}>{photo}</span></>
          : <span style={{ fontSize: 15, color: MUTED, fontWeight: 500 }}>Take a picture</span>}
      </label>

      <Btn full disabled={!ready} onClick={() => onDelivery({ vendor: vend, date: today, desc: what, covers: came, amount: parseFloat(amount), photo })}>Save it</Btn>
    </div>
  )
}

const bigChoice = { textAlign: 'left', width: '100%', background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '20px 18px', cursor: 'pointer' }
const miniBtn = { width: 44, height: 44, flexShrink: 0, border: `1px solid ${BORDER}`, background: '#0E2138', borderRadius: 4, fontSize: 22, color: INK, cursor: 'pointer', lineHeight: 1 }

/* ─── Extra work ──────────────────────────────────────────────────────── */

function ExtraWork({ job, change, noMoney, onSave }) {
  const [desc, setDesc] = useState(change ? change.desc : '')
  const [amount, setAmount] = useState(change && change.amount ? String(change.amount) : '')
  const [approved, setApproved] = useState(true)
  const ready = desc.trim() && (noMoney || parseFloat(amount) > 0)

  return (
    <div>
      <Ask>What did they ask for?</Ask>
      <input style={{ ...inputStyle, marginBottom: 18 }} placeholder="Add 40 more feet along the driveway" value={desc} onChange={(e) => setDesc(e.target.value)} />

      {!noMoney && <><Ask>What are you charging for it?</Ask>
      <input className="num" style={{ ...inputStyle, fontSize: 26, fontWeight: 700, marginBottom: 18 }} inputMode="decimal" placeholder="$0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />

      <Ask>Did they say yes?</Ask>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <Chip on={approved} onClick={() => setApproved(true)}>Yes, they agreed</Chip>
        <Chip on={!approved} onClick={() => setApproved(false)}>Not yet</Chip>
      </div></>}

      <Btn full disabled={!ready} onClick={() => onSave({ ...(change ? { id: change.id } : {}), desc: desc.trim(), amount: noMoney ? 0 : parseFloat(amount), approved: !noMoney && approved, needsPrice: !!noMoney })}>{noMoney ? 'Send it to the office' : 'Save it'}</Btn>

      {job.changes.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 600, letterSpacing: '0', textTransform: 'none', color: MUTED, marginBottom: 9 }}>On this job already</div>
          {[...job.changes].reverse().map((c) => (
            <div key={c.id} style={{ background: CARD, borderRadius: 4, padding: '12px 14px', marginBottom: 7, display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${c.approved && !c.billed ? '#1D3350' : BORDER}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5 }}>{c.desc}</div>
                <div style={{ fontSize: 'var(--fs-s2,12.5px)', fontWeight: 600, color: c.billed ? GREEN : c.approved ? RED : FAINT }}>
                  {c.needsPrice ? 'Needs a price' : !c.approved ? 'Waiting on them' : c.billed ? 'Billed' : 'They said yes, ready to bill'}
                </div>
              </div>
              {!noMoney && !c.needsPrice && <span className="num" style={{ fontWeight: 600, fontSize: 14.5 }}>{fmt(c.amount)}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Billing: what we charged, what came back ────────────────────────── */

function Billing({ job, stock, start, onInvoice, onPayment }) {
  const m = jobMoney(job, stock)
  const unbilled = job.changes.filter((c) => c.approved && !c.billed)
  const extra = start === 'extra' ? unbilled.reduce((t, c) => t + c.amount, 0) : 0
  const [mode, setMode] = useState(start === 'extra' ? 'bill' : start || null)
  const [amount, setAmount] = useState(start ? String(Math.round(start === 'pay' ? m.owed : extra || m.toBill)) : '')
  const [memo, setMemo] = useState(extra ? 'Extra work' : job.status === 'Done' ? 'Final bill' : m.billed ? 'Progress billing' : 'Deposit')
  const [method, setMethod] = useState('Check')

  const startBill = () => { setAmount(String(Math.round(m.toBill))); setMode('bill') }
  const startPay = () => { setAmount(String(Math.round(m.owed))); setMode('pay') }

  if (mode === null) {
    return (
      <div>
        <Card style={{ marginBottom: 14 }}>
          <Line label="Job price" value={fmt(m.contract)} bold />
          <Line label="Billed so far" value={fmt(m.billed)} />
          <Line label="They've paid" value={fmt(m.paid)} color={INK} />
          <div style={{ borderTop: `1px solid ${BORDER}`, marginTop: 6, paddingTop: 6 }}>
            <Line label="Still to collect" value={fmt(m.owed)} bold color={INK} />
            <Line label="Not billed yet" value={fmt(m.toBill)} />
          </div>
        </Card>

        {unbilled.length > 0 && (
          <div style={{ background: '#0B1B2F', border: '1px solid #1D3350', borderRadius: 4, padding: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: RED, marginBottom: 4 }}>Extra work in that number</div>
            {unbilled.map((c) => (
              <div key={c.id} className="num" style={{ fontSize: 'var(--fs-m2,13.5px)', color: '#F0A08C', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span>{c.desc}</span><span>{fmt(c.amount)}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'grid', gap: 10 }}>
          <button onClick={startBill} disabled={m.toBill <= 0} style={{ ...bigChoice, opacity: m.toBill <= 0 ? 0.4 : 1, cursor: m.toBill <= 0 ? 'not-allowed' : 'pointer' }}>
            <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 3 }}>Send them a bill</div>
            <div className="num" style={{ fontSize: 'var(--fs-m2,13.5px)', color: MUTED }}>{m.toBill > 0 ? `Up to ${fmt(m.toBill)} is billable right now` : 'Everything sold is already billed'}</div>
          </button>
          <button onClick={startPay} disabled={m.owed <= 0} style={{ ...bigChoice, opacity: m.owed <= 0 ? 0.4 : 1, cursor: m.owed <= 0 ? 'not-allowed' : 'pointer' }}>
            <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 3 }}>They paid me</div>
            <div className="num" style={{ fontSize: 'var(--fs-m2,13.5px)', color: MUTED }}>{m.owed > 0 ? `${fmt(m.owed)} is still open` : 'Nothing is open'}</div>
          </button>
        </div>

        {(job.invoices.length > 0 || job.payments.length > 0) && (
          <div style={{ marginTop: 24 }}>
            <div style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 600, letterSpacing: '0', textTransform: 'none', color: MUTED, marginBottom: 9 }}>History</div>
            {[...job.invoices.map((i) => ({ ...i, kind: 'bill' })), ...job.payments.map((p) => ({ ...p, kind: 'paid' }))]
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .map((r) => (
                <div key={r.kind + r.id} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '11px 14px', marginBottom: 7, display: 'flex', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 600 }}>{r.kind === 'bill' ? 'You billed them' : 'They paid'}</div>
                    <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: MUTED }}>{r.memo || r.method} · {dshort(r.date)}</div>
                  </div>
                  <span className="num" style={{ fontSize: 15, fontWeight: 600, color: INK }}>
                    {r.kind === 'paid' ? '+' : ''}{fmt(r.amount)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    )
  }

  const val = +(parseFloat(amount) || 0).toFixed(2), most = mode === 'bill' ? m.toBill : m.owed
  const ready = val > 0 && val <= most
  return (
    <div>
      {!start && <><Btn kind="quiet" small onClick={() => setMode(null)}>← Back</Btn><div style={{ height: 14 }} /></>}
      <Ask>{mode === 'bill' ? 'How much are you billing them?' : 'How much did they pay?'}</Ask>
      <input className="num" style={{ ...inputStyle, fontSize: 30, fontWeight: 700, marginBottom: 8 }} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
      <p style={{ fontSize: 'var(--fs-m,13px)', color: FAINT, marginBottom: 18 }}>
        {mode === 'bill' ? `${fmt(most)} of this job is not billed yet` : `${fmt(most)} is open`}{val > most ? ', so this is too much' : ''}
      </p>

      {mode === 'bill' ? (
        <>
          <Ask>What's it for?</Ask>
          <select style={{ ...inputStyle, marginBottom: 20 }} value={memo} onChange={(e) => setMemo(e.target.value)}>
            <option>Deposit</option><option>Progress billing</option><option>Final bill</option><option>Extra work</option>
          </select>
          <Btn full disabled={!ready} onClick={() => onInvoice(val, memo)}>Send the bill for {fmt(val || 0)}</Btn>
        </>
      ) : (
        <>
          <Ask>How did it come in?</Ask>
          <select style={{ ...inputStyle, marginBottom: 20 }} value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>Check</option><option>ACH</option><option>Credit card</option><option>Cash</option>
          </select>
          <Btn full disabled={!ready} onClick={() => onPayment(val, method)}>Save the payment</Btn>
        </>
      )}
    </div>
  )
}

/* ─── QuickBooks pane ─────────────────────────────────────────────────── */

const COLS = '78px 96px 1fr 106px 96px'
const TYPE_LABEL = {
  Customer: 'Customer', Estimate: 'Estimate', Invoice: 'Invoice', Payment: 'Payment',
  Purchase: 'Expense', TimeActivity: 'Time', JournalEntry: 'Journal', Bill: 'Bill', Vendor: 'Vendor',
}

function QboList({ rows, type, open, setOpen }) {
  if (rows.length === 0) {
    return (
      <div style={{ background: '#0E2138', border: `1px solid ${QBLINE}`, borderRadius: 3, padding: 40, textAlign: 'center', color: '#A6B5CA', fontSize: 14 }}>
        No transactions yet.
      </div>
    )
  }
  const nameCol = type === 'Vendor' ? 'Vendor' : type === 'Purchase' || type === 'Bill' ? 'Payee'
    : type === 'TimeActivity' ? 'Employee' : 'Customer'
  const idCol = type === 'Customer' || type === 'Vendor'
  const th = { fontSize: 'var(--fs-s,12px)', fontWeight: 700, letterSpacing: '0', textTransform: 'none', color: '#A6B5CA' }

  return (
    <div style={{ background: '#0E2138', border: `1px solid ${QBLINE}`, borderRadius: 3 }}>
      <div className="qbgrid" style={{ display: 'grid', gridTemplateColumns: COLS, gap: 10, padding: '9px 16px', borderBottom: `1px solid ${QBLINE}`, background: '#0E2138' }}>
        <span style={th}>{idCol ? 'Id' : 'Date'}</span>
        <span style={th}>Type</span>
        <span style={th}>{nameCol}</span>
        <span style={{ ...th, textAlign: 'right' }}>{type === 'TimeActivity' ? 'Hours' : 'Amount'}</span>
        <span style={{ ...th, textAlign: 'right' }}>Status</span>
      </div>

      {rows.map((r) => {
        const st = qbStatus(r)
        return (
          <div key={r.key} className={r.fresh ? 'fresh qbrow' : 'qbrow'} style={{ borderBottom: `1px solid #1D3350` }}>
            <div className="qbgrid" style={{ display: 'grid', gridTemplateColumns: COLS, gap: 10, padding: '12px 16px', alignItems: 'center' }}>
              <span className="num" style={{ fontSize: 'var(--fs-m,13px)', color: '#F3F6FB' }}>
                {idCol ? r.qid : dshort(r.date)}
              </span>
              <span style={{ fontSize: 'var(--fs-m,13px)', color: '#A6B5CA' }}>{TYPE_LABEL[r.type]}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 'var(--fs-m2,13.5px)', color: '#8DB8FF', fontWeight: r.isJob ? 600 : 400, paddingLeft: r.isJob ? 16 : 0 }}>
                  {r.isJob && <span style={{ color: '#94A2B8', marginLeft: -16, marginRight: 5 }}>└</span>}{r.title}
                </div>
                {r.sub && <div style={{ fontSize: 'var(--fs-s,12px)', color: '#A6B5CA', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingLeft: r.isJob ? 16 : 0 }}>{r.sub}</div>}
              </div>
              <span className="num" style={{ fontSize: 'var(--fs-m2,13.5px)', textAlign: 'right', color: '#F3F6FB' }}>
                {r.type === 'TimeActivity' ? r.hours + ':00' : r.amount != null ? fmt2(r.amount) : ''}
              </span>
              <span style={{ textAlign: 'right' }}>
                {r.status === 'queued'
                  ? <span style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 600, color: '#E5B96A' }}>Saving…</span>
                  : <span style={{ fontSize: 'var(--fs-s,12px)', fontWeight: 700, color: st.c }}>{st.t}</span>}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* The other half of the stock story: QuickBooks' own Products and services
   list. Pull stock onto a job or ring up a counter sale and these counts
   come down here too — that is what the journal entry and the inventory
   invoice are actually doing. */
function QboInventory({ stock, touched }) {
  const th = { fontSize: 'var(--fs-s,12px)', fontWeight: 700, letterSpacing: '0', textTransform: 'none', color: '#A6B5CA', padding: '9px 12px' }
  const td = { fontSize: 'var(--fs-m,13px)', color: QBINK, padding: '11px 12px' }
  const value = stock.reduce((s, i) => s + i.onHand * i.cost, 0)

  return (
    <div>
      <div style={{ background: '#0E2138', border: `1px solid ${QBLINE}`, borderRadius: 3, marginBottom: 14, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
          <thead>
            <tr style={{ background: '#0E2138', borderBottom: `1px solid ${QBLINE}` }}>
              <th style={{ ...th, textAlign: 'left' }}>Name</th>
              <th style={{ ...th, textAlign: 'left' }}>Type</th>
              <th style={{ ...th, textAlign: 'right' }}>Qty on hand</th>
              <th style={{ ...th, textAlign: 'right' }}>Cost</th>
              <th style={{ ...th, textAlign: 'right' }}>Price</th>
              <th style={{ ...th, textAlign: 'right' }}>Value</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((i) => (
              <tr key={i.name} className={touched.includes(i.name) ? 'fresh qbrow' : 'qbrow'} style={{ borderBottom: '1px solid #1D3350' }}>
                <td style={{ ...td, color: '#8DB8FF' }}>{i.name}</td>
                <td style={{ ...td, color: '#A6B5CA' }}>Inventory</td>
                <td className="num" style={{ ...td, textAlign: 'right', fontWeight: touched.includes(i.name) ? 700 : 400 }}>
                  {i.onHand} <span style={{ color: '#94A2B8', fontSize: 'var(--fs-s,12px)' }}>{i.unit}</span>
                </td>
                <td className="num" style={{ ...td, textAlign: 'right' }}>{fmt2(i.cost)}</td>
                <td className="num" style={{ ...td, textAlign: 'right', color: i.sell ? QBINK : '#94A2B8' }}>{i.sell ? fmt2(i.price) : '—'}</td>
                <td className="num" style={{ ...td, textAlign: 'right' }}>{fmt2(i.onHand * i.cost)}</td>
              </tr>
            ))}
            <tr style={{ borderTop: `2px solid ${QBINK}` }}>
              <td style={{ ...td, fontWeight: 700 }} colSpan={5}>Inventory Asset</td>
              <td className="num" style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{fmt2(value)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 'var(--fs-s,12px)', color: '#A6B5CA' }}>
        Quantities come down here when the crew pulls stock onto a job (the journal entry credits this
        account) or when material is sold over the counter (the invoice carries these items, so
        QuickBooks relieves them itself). Inventory tracking requires QuickBooks Online Plus or Advanced.
      </p>
    </div>
  )
}

function Profitability({ jobs, stock }) {
  const cell = { padding: '10px 12px', fontSize: 'var(--fs-m,13px)', textAlign: 'right', color: QBINK }
  const th = { ...cell, fontSize: 'var(--fs-s,12px)', fontWeight: 700, letterSpacing: '0', textTransform: 'none', color: '#A6B5CA' }
  const ran = jobs.filter((j) => jobActual(j).total > 0)
  const t = ran.reduce((s, j) => {
    const a = jobActual(j), m = jobMoney(j, stock)
    s.contract += m.contract; s.billed += m.billed; s.paid += m.paid
    s.mat += a.materials; s.lab += a.labor
    return s
  }, { contract: 0, billed: 0, paid: 0, mat: 0, lab: 0 })

  return (
    <div style={{ background: '#0E2138', border: `1px solid ${QBLINE}`, borderRadius: 3, padding: '22px 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div style={{ fontSize: 17, fontWeight: 700, color: QBINK }}>Kittredge Fence Co.</div>
        <div style={{ fontSize: 15, color: QBINK }}>Job Profitability Summary</div>
        <div style={{ fontSize: 'var(--fs-s2,12.5px)', color: '#A6B5CA' }}>All Dates</div>
      </div>
      <div style={{ overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
          <thead>
            <tr style={{ borderBottom: `2px solid ${QBINK}` }}>
              <th style={{ ...th, textAlign: 'left' }}>Customer : Job</th>
              <th style={th}>Contract</th><th style={th}>Invoiced</th><th style={th}>Received</th>
              <th style={th}>Materials</th><th style={th}>Labor</th><th style={th}>Gross profit</th><th style={th}>Margin</th>
            </tr>
          </thead>
          <tbody>
            {ran.map((j) => {
              const a = jobActual(j), m = jobMoney(j, stock)
              const gp = m.contract - a.total
              const mg = m.contract ? (gp / m.contract) * 100 : 0
              return (
                <tr key={j.id} style={{ borderBottom: `1px solid #1D3350` }}>
                  <td style={{ ...cell, textAlign: 'left' }}>
                    <div style={{ color: '#A6B5CA', fontSize: 'var(--fs-s,12px)' }}>{j.customer}</div>
                    <div style={{ fontWeight: 600 }}>{j.name}</div>
                  </td>
                  <td className="num" style={cell}>{fmt2(m.contract)}</td>
                  <td className="num" style={cell}>{fmt2(m.billed)}</td>
                  <td className="num" style={{ ...cell, color: m.owed > 0 ? RED : INK }}>{fmt2(m.paid)}</td>
                  <td className="num" style={cell}>{fmt2(a.materials)}</td>
                  <td className="num" style={cell}>{fmt2(a.labor)}</td>
                  <td className="num" style={{ ...cell, fontWeight: 600 }}>{fmt2(gp)}</td>
                  <td className="num" style={{ ...cell, fontWeight: 600, color: mg < 25 ? RED : INK }}>{mg.toFixed(0)}%</td>
                </tr>
              )
            })}
            <tr style={{ borderTop: `2px solid ${QBINK}` }}>
              <td style={{ ...cell, textAlign: 'left', fontWeight: 700 }}>Total</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>{fmt2(t.contract)}</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>{fmt2(t.billed)}</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>{fmt2(t.paid)}</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>{fmt2(t.mat)}</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>{fmt2(t.lab)}</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>{fmt2(t.contract - t.mat - t.lab)}</td>
              <td className="num" style={{ ...cell, fontWeight: 700 }}>
                {t.contract ? (((t.contract - t.mat - t.lab) / t.contract) * 100).toFixed(0) : 0}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 'var(--fs-s,12px)', color: '#A6B5CA', marginTop: 14, textAlign: 'center' }}>
        Materials are inventory relieved to the job plus what was delivered to it.
        Nobody in the office decided which job a cost belonged to.
      </p>
    </div>
  )
}
