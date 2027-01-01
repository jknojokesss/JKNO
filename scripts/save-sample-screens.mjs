// Saves the words on every tab of the samples that have their own page, into
// data/sample-screens.json. pages/_document.js puts them in the page as sent.
//
// These pages arrive with only their first tab drawn; the rest appear when a
// visitor clicks. An AI assistant asked about the tire sample could not see
// Orders at all and marked it as missing. (The samples in public/try.html had
// the same problem and are handled by lib/sampleText.js.)
//
// Run it after changing any of these samples, with the site running locally:
//   npx next dev -p 3111
//   node scripts/save-sample-screens.mjs            save
//   node scripts/save-sample-screens.mjs --check    only say which samples changed
// Nearly all samples are pinned to a fixed date, so the result does not depend on today.
// /tarrow and the samples in lib/workbench/ follow the visitor's date, so they are saved as they look on FIRST in pages/tarrow.js.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:3111'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'data/sample-screens.json')
const RAIL = '.jk-rail nav button'

// page -> the buttons that switch its tabs
const SAMPLES = {
  '/hall-on-fulton': RAIL,
  '/pruitt-staffing': RAIL,
  '/quimby-property-management': RAIL,
  '/stroud-roofing': '.jk-rail button',
  '/colfax-auto-leasing': RAIL,
  '/hobart-tire': RAIL,
  '/demo': RAIL,
  '/odell-imports': RAIL,
  '/gowns-on-third': RAIL,
  '/appliance-repair': RAIL,
  '/wickham': RAIL,
  '/tarrow': RAIL,
  '/kittredge-fence': '.kf-nav button',
  '/brannock-builders': '.kf-nav button',
  '/sba-lending': RAIL,
  '/ar-desk': null,
  '/operations-portal': null,
  ...Object.fromEntries(readdirSync(path.join(ROOT, 'lib/workbench')).map((f) => [`/${f.replace(/\.js$/, '')}`, RAIL])),
}

// Runs in the page: what is on screen now, as headings, paragraphs and tables.
function readScreen() {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const tidy = (s) => s.replace(/\s+/g, ' ').trim()
  const SKIP = '#before,svg,style,script,input,textarea,select,.m-sample-lobby,.jk-rail,.kf-side,.kf-top,.qbnav,.bl-mtabs'
  const shown = (e) => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && !e.matches(SKIP) }
  const inline = (e) => getComputedStyle(e).display === 'inline' && ![...e.children].some((c) => shown(c) && !inline(c))
  const line = (e) => {
    let out = ''
    for (const n of e.childNodes) {
      if (n.nodeType === 3) out += n.textContent
      else if (n.nodeType === 1 && shown(n)) out += inline(n) ? line(n) : ` ${line(n)} `
    }
    return out
  }
  const html = (e) => {
    if (!shown(e)) return ''
    if (e.tagName === 'TABLE') {
      return `<table>${[...e.rows].filter(shown).map((r) => `<tr>${[...r.cells].filter(shown).map((c) => `<${c.tagName.toLowerCase()}>${esc(tidy(line(c)))}</${c.tagName.toLowerCase()}>`).join('')}</tr>`).join('')}</table>\n`
    }
    if (/^H[1-6]$/.test(e.tagName)) { const t = tidy(line(e)); return t ? `<h4>${esc(t)}</h4>\n` : '' }
    // A flex row of short pieces (label, amount, status) reads as one line.
    const flat = e.tagName === 'BUTTON' || ![...e.children].some((c) => shown(c) && [...c.children].some((g) => shown(g) && !inline(g)))
    const row = flat && (e.tagName === 'BUTTON' || /flex|grid/.test(getComputedStyle(e).display)) && !e.querySelector('h1,h2,h3,h4,table,p')
    let out = ''
    let run = ''
    const flush = () => { const t = tidy(run); if (t) out += `<p>${esc(t)}</p>\n`; run = '' }
    for (const n of e.childNodes) {
      if (n.nodeType === 3) run += n.textContent
      else if (n.nodeType !== 1 || !shown(n)) continue
      else if (inline(n)) run += line(n)
      else if (row) run += ` ${line(n)} `
      else { flush(); out += html(n) }
    }
    flush()
    return out
  }
  return html(document.getElementById('__next'))
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/New_York' })
await context.route((url) => url.origin !== new URL(BASE).origin, (route) => route.abort())

// The popup switches the sample to its own tab as it starts, so it has to be finished before the tabs are read.
async function closePopup(page) {
  if (!(await page.locator('#before').count())) return
  await page.waitForFunction(() => [...document.getElementById('before').parentElement.children].some((e) => e.inert))
  await page.keyboard.press('Escape')
  await page.locator('#before').waitFor({ state: 'detached' })
}

async function readSample(address, tabs) {
  const page = await context.newPage()
  if (address === '/tarrow' || existsSync(path.join(ROOT, 'lib/workbench', `${address}.js`))) await page.clock.setFixedTime(new Date('2026-12-30T12:00:00'))
  const open = async (url) => { await page.goto(BASE + url, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(500); await closePopup(page) }
  await open(address)
  const screens = []
  if (!tabs) screens.push({ title: address === '/operations-portal' ? 'All businesses' : 'Statements', body: await page.evaluate(readScreen) })
  else {
    const names = await page.locator(tabs).evaluateAll((all) => all.map((b) => b.textContent.replace(/\s+/g, ' ').replace(/\s*\d+$/, '').trim()))
    if (!names.length) throw new Error(`${address}: found no tabs`)
    for (let i = 0; i < names.length; i++) {
      await page.locator(tabs).nth(i).evaluate((b) => b.click())
      await page.waitForTimeout(150)
      screens.push({ title: names[i], body: await page.evaluate(readScreen) })
    }
    // The fence sample has more tabs inside QuickBooks, and a second login for the crew.
    if (address === '/kittredge-fence') {
      const inside = page.locator('.qbnav button')
      for (let i = 1; i < await inside.count(); i++) {
        await inside.nth(i).evaluate((b) => b.click())
        await page.waitForTimeout(150)
        screens.push({ title: `QuickBooks, ${await inside.nth(i).textContent()}`, body: await page.evaluate(readScreen) })
      }
      await page.locator('.kf-role button').nth(1).evaluate((b) => b.click())
      await page.waitForTimeout(150)
      screens.push({ title: 'Crew login', body: await page.evaluate(readScreen) })
    }
    // The contractor sample: the other lists inside QuickBooks, then the super's and the customer's logins.
    if (address === '/brannock-builders') {
      const inside = page.locator('.gc-tabs button')
      for (let i = 1; i < await inside.count(); i++) {
        const name = await inside.nth(i).textContent()
        if (name === 'Expenses') continue // empty until a bill is paid
        await inside.nth(i).evaluate((b) => b.click())
        await page.waitForTimeout(150)
        screens.push({ title: `QuickBooks, ${name}`, body: await page.evaluate(readScreen) })
      }
      for (const [i, title] of [[1, 'Super login'], [2, 'Customer login']]) {
        await page.locator('.kf-role button').nth(i).evaluate((b) => b.click())
        await page.waitForTimeout(150)
        screens.push({ title, body: await page.evaluate(readScreen) })
      }
    }
  }
  if (address === '/operations-portal') {
    await open('/operations-portal?desk=operations')
    screens.push({ title: 'Operations Center', body: await page.evaluate(readScreen) })
  }
  await page.close()
  for (const s of screens) if (s.body.length < 200) throw new Error(`${address}, ${s.title}: almost nothing on the screen`)
  const bodies = new Set(screens.map((s) => s.body))
  if (bodies.size !== screens.length) throw new Error(`${address}: two tabs read the same, so a click did not switch`)
  // The first tab is drawn when the page arrives, so it is already in the page as sent.
  return screens.map((s, i) => (i === 0 ? { title: s.title, onArrival: true } : s))
}

const result = {}
try {
  for (const [address, tabs] of Object.entries(SAMPLES)) result[address] = await readSample(address, tabs)
} finally {
  await browser.close()
}

if (process.argv.includes('--check')) {
  const saved = JSON.parse(readFileSync(OUT, 'utf8'))
  const changed = Object.keys(result).filter((k) => JSON.stringify(saved[k]) !== JSON.stringify(result[k]))
  console.log(changed.length ? `Changed since last saved: ${changed.join(', ')}` : 'All saved screens match the samples.')
  process.exitCode = changed.length ? 1 : 0
} else {
  writeFileSync(OUT, JSON.stringify(result, null, 1) + '\n')
  for (const [k, v] of Object.entries(result)) console.log(k, v.filter((s) => s.body).map((s) => `${s.title} (${s.body.replace(/<[^>]+>/g, ' ').split(/\s+/).length})`).join(', '))
}
