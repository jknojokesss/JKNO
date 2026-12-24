// Turns the made-up rows in the sample seed files into JSON the pages import.
//
// The roofing and statements samples used to fetch their rows from Supabase
// after the page opened, so a first-time visitor saw "Loading job data…" and a
// slow connection saw nothing else. The rows never change, so they now ship
// with the page. After editing either .sql file, run:
//   node scripts/snapshot-sample-data.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FILES = [
  ['supabase-roofing.sql', 'data/roofing-sample.json'],
  ['supabase-ardesk.sql', 'data/statements-sample.json'],
]

// Reads the value lists of one insert statement: quoted text ('' is a quote), numbers, null, true, false.
function readRows(sql, start) {
  const rows = []
  let i = start
  let row = null
  while (i < sql.length) {
    const ch = sql[i]
    if (ch === ';' && !row) return rows
    if (ch === '(' && !row) { row = []; i++; continue }
    if (ch === ')' && row) { rows.push(row); row = null; i++; continue }
    if (!row || ch === ',' || /\s/.test(ch)) { i++; continue }
    if (ch === "'") {
      let text = ''
      i++
      while (sql[i] !== "'" || sql[i + 1] === "'") {
        if (sql[i] === "'") i++
        text += sql[i++]
      }
      i++
      row.push(text)
      continue
    }
    const word = /^[^,)\s]+/.exec(sql.slice(i, i + 60))[0]
    i += word.length
    if (word === 'null') row.push(null)
    else if (word === 'true' || word === 'false') row.push(word === 'true')
    else if (Number.isFinite(Number(word))) row.push(Number(word))
    else throw new Error(`Unexpected value ${word}`)
  }
  throw new Error('Insert statement never ends')
}

for (const [from, to] of FILES) {
  const sql = readFileSync(path.join(root, from), 'utf8')
  const out = {}
  for (const m of sql.matchAll(/insert into (\w+) \(([^)]+)\) values/g)) {
    const cols = m[2].split(',').map((c) => c.trim())
    const rows = readRows(sql, m.index + m[0].length)
    if (rows.some((r) => r.length !== cols.length)) throw new Error(`${from} ${m[1]}: a row has the wrong number of values`)
    out[m[1]] = out[m[1]] || { cols, rows: [] }
    out[m[1]].rows.push(...rows)
  }
  writeFileSync(path.join(root, to), JSON.stringify(out) + '\n')
  console.log(to, Object.entries(out).map(([t, v]) => `${t} ${v.rows.length}`).join(', '))
}
