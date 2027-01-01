// Checks the arithmetic and the dates on the sixteen samples in lib/workbench/, to the penny.
//
//   node scripts/check-workbench-samples.mjs            the lists behind the screens, on 79 different opening days, every button
//   node scripts/check-workbench-samples.mjs --screens  the same totals read off the real page (site running on BASE_URL)
//                                                       then every button on every tab tapped (check-workbench-taps.mjs)
//   add a name to do one sample: node scripts/check-workbench-samples.mjs --screens salon-214
//
// The samples open on the visitor's own date, so a total that is right today can be wrong on a Sunday or on the 1st.
// That is why the first part walks through 79 days and not one. The second part adds up what a visitor can read and
// compares it with the totals printed next to it; it does not trust lib/workbench.js.
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2); const only = args.filter((a) => !a.startsWith('--'))
const SLUGS = readdirSync(path.join(ROOT, 'lib/workbench')).map((f) => f.replace(/\.js$/, '')).filter((s) => !only.length || only.includes(s))
const dir = mkdtempSync(path.join(tmpdir(), 'wb-'))
await build({ stdin: { contents: `export * as M from './lib/workbench.js'\n${SLUGS.map((s, i) => `import c${i} from './lib/workbench/${s}.js'`).join('\n')}\nexport const configs = { ${SLUGS.map((s, i) => `'${s}': c${i}`).join(', ')} }`, resolveDir: ROOT }, bundle: true, format: 'esm', outfile: path.join(dir, 'm.mjs') })
const { M, configs } = await import(pathToFileURL(path.join(dir, 'm.mjs')))
const { cents, add, owes, rowAmt, rowStage, toCome, toPay, profit, makeOps, plus, free } = M

const wrong = new Map()
const bad = (slug, day, msg) => { const k = `${slug}: ${msg}`; if (!wrong.has(k)) wrong.set(k, day) }
const same = (a, b) => Math.abs(a - b) < 0.005

function checkLists(slug, day, { biz, cal }, start, db, label) {
  const no = (ok, msg) => { if (!ok) bad(slug, day, `${label}: ${msg}`) }
  const people = new Set(db.people.map((p) => p.id))
  const text = JSON.stringify({ ...db, biz })
  no(!/undefined|NaN|\{[dDwmago]+\d+\}/.test(text), 'a blank or an unfilled date in the words')
  for (const k of ['jobs', 'rows', 'bills', 'pays', 'costs', 'dues', 'stock', 'people']) no(new Set(db[k].map((x) => x.id)).size === db[k].length, `two ${k} with one id`)
  for (const k of ['jobs', 'rows', 'bills', 'pays']) db[k].forEach((x) => no(!x.c || people.has(x.c), `${k} ${x.id} is for nobody (${x.c})`))
  db.pays.forEach((p) => { no(biz.srcs.includes(p.src), `payment kind ${p.src}`); no(p.amt > 0 && p.day <= cal.today, `payment ${p.id} ${p.amt} ${p.day}`) })
  db.costs.forEach((e) => { no(e.cat === null || biz.cats.includes(e.cat), `cost kind ${e.cat}`); no(e.amt > 0 && e.day <= cal.today, `cost ${e.what}`) })
  db.dues.forEach((e) => { no(biz.cats.includes(e.cat), `due kind ${e.cat}`); no(e.amt > 0 && e.day >= cal.today, `due ${e.what} ${e.day}`) })
  // a bill is what was paid on it plus what is left
  db.bills.forEach((b) => { const got = cents(db.pays.reduce((n, p) => n + (p.al || []).filter((a) => a[0] === b.id).reduce((m, a) => m + a[1], 0), 0)); no(b.left >= 0 && same(b.left + got, b.amt), `bill ${b.what}: ${b.amt} is not ${got} paid and ${b.left} left`) })
  no(same(toCome(db), db.people.reduce((n, p) => n + owes(db, p.id), 0)), 'still to come in is not the sum of the people')
  // the bank moves only by what came in and went out today
  const was = (list) => new Set(list.map((x) => x.id)); const p0 = was(start.pays); const c0 = was(start.costs)
  const moved = add(db.pays.filter((p) => !p0.has(p.id))) - add(db.costs.filter((e) => !c0.has(e.id) && e.by !== 'payout')) - (add(db.sent) - add(start.sent))
  no(same(db.bank, start.bank + moved), `bank ${db.bank}, expected ${start.bank + moved}`)
  // months add up to the year
  const year = profit(db, biz, 'year'); const months = cal.months.map((m) => profit(db, biz, m))
  for (const k of ['came', 'spent', 'left']) no(same(year[k], months.reduce((n, x) => n + x[k], 0)), `12 months of ${k}`)
  no(same(year.came, add(db.pays) - add(db.pays, 'own')), 'money in'); no(same(year.spent, add(db.costs.filter((e) => e.cat && e.cat !== 'Personal'))), 'expenses')
  db.rows.forEach((r) => {
    const st = biz.boards[r.b].stages.find((s) => s.k === rowStage(db, r)); no(st, `row ${r.id} has no stage ${rowStage(db, r)}`)
    if (r.items) r.items.forEach(([id, n]) => no(db.stock.some((s) => s.id === id) && n > 0, `row ${r.id} item ${id}`))
    if (r.lines && r.sum && rowStage(db, r) === r.st) no(same(r.lines.reduce((n, x) => n + x[1], 0), rowAmt(db, r)), `row ${r.name || r.c}: lines do not come to ${rowAmt(db, r)}`)
  })
  db.jobs.forEach((j) => { no(cal.isOpen(j.day), `${j.what} on a closed day`); if (j.lines) no(same(j.lines.reduce((n, x) => n + x[1], 0), j.price), `job ${j.what}: lines do not come to ${j.price}`) })
  db.stock.forEach((s) => no(s.n >= 0 && Number.isFinite(free(db, s)), `stock ${s.name} ${s.n}`))
  db.seats.forEach((k) => no(k.kids <= k.seats, `${k.name} over full`))
  db.people.forEach((c) => c.meter && no(c.meter.used <= c.meter.size, `${c.name}: used ${c.meter.used} of ${c.meter.size}`))
}

const view = ({ biz, cal }, db) => M.look(biz, cal, db)
const words = (x, q) => M.tell(x, q) || ''

function everyButton(biz, cal, db, o) {
  const out = []
  const acts = (list, from, after) => (list || []).forEach((a) => out.push([`${from}, "${a.l}"`, () => { const d = a.fx ? a.fx(o, db) : db; return after ? after(d) : d }, a]))
  db.alerts.forEach((a) => acts(a.acts, `Today: ${a.id}`, (d) => o.alertDone(d, a.id)))
  if (db.match) acts(db.match.acts, 'Match', (d) => o.matchDone(d))
  db.rows.forEach((r) => {
    const st = biz.boards[r.b].stages.find((s) => s.k === rowStage(db, r)); const who = r.name || r.c
    if (r.acts && r.st === st.k) acts(r.acts, who)
    else if (st.ship) out.push([`${who}: ${st.act}`, () => o.ship(db, r.id, st.to, st.bill), st])
    else if (st.act && !st.pay && !st.payBill) out.push([`${who}: ${st.act}`, () => { let d = o.row(db, r.id, { st: st.to }); if (st.payDue) d = o.payDue(d, r.due); return st.fx ? st.fx(o, d, r) : d }, st])
  })
  db.stock.forEach((s) => { acts(s.acts, s.name); if (s.in) { out.push([`count ${s.name}`, () => o.countIn(db, s.id, s.in.n)]); out.push([`count ${s.name} short`, () => o.countIn(db, s.id, s.in.n - 1)]) } else if (s.need) out.push([`order ${s.name}`, () => o.reorder(db, s.id, s.need)]) })
  db.seats.forEach((k) => { if (k.seats > k.kids && k.wait.length) out.push([`seat in ${k.name}`, () => o.seat(db, k.id)]) })
  db.dues.forEach((x) => out.push([`pay ${x.what}`, () => o.payDue(db, x.id)]))
  db.people.forEach((p) => { const n = owes(db, p.id); if (n) { out.push([`${p.name} pays`, () => o.pay(db, { c: p.id, amt: n, how: 'Check' })]); out.push([`${p.name} pays part, taken back`, () => { const d = o.pay(db, { c: p.id, amt: cents(n / 3), how: 'Check' }); return o.unpay(d, d.pays[d.pays.length - 1].id) }]) } })
  db.costs.filter((e) => !e.cat).forEach((e) => out.push([`sort ${e.what}`, () => o.sort(db, e.id, biz.cats[0])]))
  return out
}

let runs = 0
if (!args.includes('--screens')) {
  const days = Array.from({ length: 62 }, (_, i) => plus('2026-12-28', i)).concat(['2027-02-28', '2027-03-01', '2027-03-31', '2027-04-30', '2027-05-31', '2027-06-30', '2027-07-04', '2027-08-31', '2027-09-30', '2027-10-31', '2027-11-25', '2027-12-25', '2027-12-31', '2028-01-01', '2028-02-28', '2028-02-29', '2028-03-01'])
  for (const slug of SLUGS) {
    const config = configs[slug]; const books = []
    for (const day of days) {
      const s = M.open(config, day); const { biz, cal, db } = s; const o = makeOps(biz, cal)
      const no = (ok, msg) => { if (!ok) bad(slug, day, msg) }
      checkLists(slug, day, s, db, db, 'on opening'); runs++
      no(biz.tabs.length === 5, 'not five tabs')
      const first = biz.nextFrom ? db.rows.filter((r) => r.b === biz.nextFrom[0] && r.day === day && r.t != null && r.st === biz.nextFrom[1]) : db.jobs.filter((j) => j.day === day)
      no(first.length > 0 && first.every((j) => j.t > M.NOW), 'the next thing today is already past, or there is none')
      no(db.alerts.length > 0 && db.match, 'no alert or no match')
      for (const c of [...db.alerts, db.match]) if (c.lines && c.sum && typeof c.lines[0][1] === 'number') no(same(c.lines.reduce((n, x) => n + x[1], 0), c.sum[1]), `${words(c.t, view(s, db))}: the lines do not come to ${c.sum[1]}`)
      const q = view(s, db); const chat = biz.chat(q).map((b) => [b[0], cal.fill(b[1]), b[2]])
      no(chat.length >= 3 && chat.length <= 4, `${chat.length} messages in the WhatsApp piece`)
      const said = JSON.stringify([chat, ...db.alerts.map((a) => [words(a.t, q), words(a.s, q)]), words(db.match.t, q), words(db.match.s, q), biz])
      no(!/undefined|NaN|\{[dDwmago]+\d+\}/.test(said), 'a blank in the words on Today')
      no(!/\bAI\b|whole operation|accounts receivable|accounts payable|reconcil|accrual|ledger|\bP&L\b|\bKPI/i.test(said), `a word we don't use: ${(said.match(/.{20}(\bAI\b|whole operation|accounts receivable|accounts payable|reconcil|accrual|ledger|\bP&L\b|\bKPI).{10}/i) || [''])[0]}`)
      const wait = db.pays.filter((p) => p.wait); no(wait.length === 1, `${wait.length} payments waiting for a match`)
      for (const [name, run, a] of everyButton(biz, cal, db, o)) {
        let next; try { next = run() } catch (e) { bad(slug, day, `${name}: ${e.message}`); continue }
        checkLists(slug, day, s, db, next, name); runs++
        if (a && a.t) no(!/undefined|NaN/.test(`${words(a.t, view(s, db))}${words(a.s, view(s, db))}`), `${name}: blank in its notice`)
      }
      // all of Today one after the other, each way round
      for (const flip of [false, true]) {
        let d = db; const list = [...db.alerts.map((a) => (x) => (x.alerts.some((y) => y.id === a.id) ? o.alertDone(a.acts[0].fx ? a.acts[0].fx(o, x) : x, a.id) : x)), (x) => o.matchDone(db.match.acts[0].fx ? db.match.acts[0].fx(o, x) : x)]
        for (const f of flip ? list.reverse() : list) { try { d = f(d) } catch (e) { bad(slug, day, `all of Today: ${e.message}`) } }
        checkLists(slug, day, s, db, d, 'all of Today done'); runs++
        no(!d.pays.some((p) => p.wait), 'the match did not settle the payment')
      }
      if (day === '2027-01-01') books.push(s)
    }
    const { biz, cal, db } = books[0]; const y = profit(db, biz, 'year'); const m = cal.months.slice(1, 6).map((k) => profit(db, biz, k).left)
    console.log(slug.padEnd(28), 'year in', String(Math.round(y.came)).padStart(8), 'kept', `${Math.round((y.left / y.came) * 100)}%`.padStart(4), ' last 5 months', m.map(Math.round).join(' '), ' to come', toCome(db), ' to pay', toPay(db, plus(cal.today, 14)), ' bank', db.bank)
  }
  console.log(`${runs} checks of the lists, ${SLUGS.length} samples, ${days.length} opening days.`)
}

if (args.includes('--screens')) { await (await import('./check-workbench-screens.mjs')).default(SLUGS, bad); await (await import('./check-workbench-taps.mjs')).default(SLUGS, bad) }
for (const [k, day] of wrong) console.log(`WRONG  ${k}  (first on ${day})`)
console.log(wrong.size ? `${wrong.size} things are wrong.` : 'Everything adds up.')
process.exitCode = wrong.size ? 1 : 0
