// The second half of check-workbench-samples.mjs (run that one, with --screens). Opens each sample in a browser on a phone,
// reads the amounts a visitor can read and adds them up again, before and after doing everything Today asks for.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:3111'
const DAYS = ['2027-01-01', '2027-02-17', '2027-01-31'] // a 1st, a plain Wednesday, and a Sunday that ends a month
const n = (s) => { const m = /(-?)\$([\d,]+(?:\.\d+)?)/.exec(s || ''); return m ? Number(m[2].replace(/,/g, '')) * (m[1] ? -1 : 1) : NaN }
const sum = (list) => Math.round(list.reduce((a, b) => a + b, 0) * 100) / 100

export default async function screens(slugs, bad) {
  const exe = process.env.CHROMIUM_PATH || ['/opt/pw-browsers/chromium'].find((p) => existsSync(p))
  const browser = await chromium.launch(exe ? { executablePath: exe } : {})
  const work = slugs.flatMap((s) => DAYS.map((d) => [s, d])); let read = 0
  const one = async ([slug, day]) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York' }); const page = await ctx.newPage(); page.setDefaultTimeout(8000)
    const no = (ok, msg) => { read++; if (!ok) bad(slug, day, `on screen, ${msg}`) }
    const same = (a, b, msg) => no(Math.abs(a - b) < 0.005, `${msg}: ${a} and ${b}`)
    page.on('pageerror', (e) => no(false, e.message))
    await page.route((u) => u.origin !== new URL(BASE).origin, (r) => r.abort())
    await page.clock.setFixedTime(new Date(`${day}T10:00:00-05:00`))
    try {
      await page.goto(`${BASE}/${slug}`, { waitUntil: 'load' }); await page.waitForSelector('[data-ready]')
      await page.waitForFunction(() => { const b = document.getElementById('before'); return !b || [...b.parentElement.children].some((e) => e.inert) })
      no(await page.waitForSelector('[data-lead]', { timeout: 2000 }).then(() => true, () => false), 'the popup has no card to lead to')
      await page.keyboard.press('Escape'); await page.locator('#before').waitFor({ state: 'detached' })
      const nav = page.locator('.mobilenav button'); no(await nav.count() === 5, 'not five tabs')
      const names = await nav.allTextContents(); const money = (await page.evaluate(() => [...document.querySelectorAll('.mobilenav button')].findIndex((b) => b.innerHTML.includes('M3 6h18v12H3z'))))
      const amounts = (sel, part = 'em') => page.locator(`${sel} ${part}`).allTextContents()
      const more = async () => { while (await page.locator('.tr-main .link').count()) await page.locator('.tr-main .link').first().click() }
      const words = async (where) => {
        const text = await page.locator('.tr-main').innerText()
        no(!/undefined|NaN|\[object|\{\w+\d\}/.test(text), `${where}: a blank in the words`); no(!/\bAI\b|whole operation/i.test(text), `${where}: a word we don't use`)
        const next = new Date(new Date(`${day}T12:00:00Z`).getTime() + 864e5)
        for (const [, wd, mon, d] of text.matchAll(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d+)/g)) {
          const at = new Date(`${mon} ${d}, ${day.slice(0, 4)} 12:00 UTC`)
          no(at.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) === wd, `${where}: ${wd}, ${mon} ${d} is not a ${wd}`); no(at.getTime() !== next.getTime(), `${where}: ${wd}, ${mon} ${d} should say Tomorrow`)
        }
        no(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.tr-main').scrollWidth <= document.querySelector('.tr-main').clientWidth), `${where}: wider than the phone`)
      }
      const books = async (when) => {
        await nav.nth(0).click(); const line = await page.locator('.tr-main .tr-row', { hasText: 'In the bank' }).innerText(); await words(`${when}, Today`)
        for (const i of [1, 2]) { await nav.nth(i).click(); await words(`${when}, ${names[i]}`) }
        await nav.nth(money).click(); await more(); await words(`${when}, ${names[money]}`)
        const [bank, come, pay, after] = (await amounts('[data-cash]', 'b')).map(n); const heads = await page.locator('.tr-main h2').allInnerTexts(); const head = (t) => n(heads.find((h) => h.startsWith(t)))
        same(bank + come - pay, after, `${when}: bank, plus to come, less to pay`); const said = [...line.matchAll(/\$[\d,.]*\d/g)].map((m) => n(m[0]))
        same(said[0], bank, `${when}: bank on Today`); same(said[1], come, `${when}: to come on Today`); same(said[2], pay, `${when}: to pay on Today`)
        same(sum((await amounts('[data-owed]')).map(n)), come, `${when}: the people who owe`); same(head('Still to come in'), come, `${when}: heading`)
        same(sum((await amounts('[data-dues]')).map(n)), pay, `${when}: the bills to pay`); same(sum((await amounts('[data-in]')).map(n)), head('Came in'), `${when}: came in`)
        await nav.nth(4).click(); await more(); await words(`${when}, Financials`)
        const readMonths = () => page.evaluate(() => [...document.querySelectorAll('[data-month]')].map((r) => [r.querySelector('small').textContent.split(', out ')[0], r.querySelector('small').textContent.split(', out ')[1], r.querySelector('em').textContent]).concat([...document.querySelectorAll('.tr-tab :is(tbody,tfoot) tr')].map((r) => [...r.querySelectorAll('td')].map((c) => c.textContent))))
        const rows = (await readMonths()).map((r) => r.map(n)); no(rows.length === 13, `${when}: ${rows.length} month rows`)
        rows.forEach((r, i) => same(r[0] - r[1], r[2], `${when}: month row ${i + 1}`)); for (const k of [0, 1, 2]) same(sum(rows.slice(0, 12).map((r) => r[k])), rows[12][k], `${when}: 12 months, column ${k + 1}`)
        const loose = page.locator('[data-unsorted]'); if (await loose.count()) same(sum((await amounts('[data-unsorted]')).map(n)), n((await page.locator('.tr-main h2').allInnerTexts()).find((h) => h.startsWith('What were these'))), `${when}: not sorted yet`)
        const opts = await page.locator('.tr-when option').evaluateAll((l) => l.map((o) => o.value))
        for (const i of [0, 1, 12]) {
          await page.locator('.tr-when').selectOption(opts[i]); await more()
          const pl = await page.locator('[data-pl] > *').evaluateAll((l) => l.map((e) => [e.tagName, e.className, e.textContent, (e.querySelector('b') || e).textContent, (e.querySelector('span') || e).textContent]))
          const cut = pl.findIndex((x) => x[2] === 'Expenses'); const kv = (l) => l.filter((x) => /tr-kv\s*$/.test(x[1])).map((x) => n(x[3])); const tot = pl.filter((x) => /tot/.test(x[1])).map((x) => n(x[3])); const net = pl.find((x) => /net/.test(x[1])); const left = n(net[3]) * (/Loss|Short/.test(net[4]) ? -1 : 1)
          same(sum(kv(pl.slice(0, cut))), tot[0], `${when}, ${opts[i]}: money in`); same(sum(kv(pl.slice(cut))), tot[1], `${when}, ${opts[i]}: expenses`); same(tot[0] - tot[1], left, `${when}, ${opts[i]}: profit`)
          tot.concat(left).forEach((x, k) => same(x, rows[i][k], `${when}, ${opts[i]}: the statement and the month row`))
          const list = await page.evaluate(() => { const h = [...document.querySelectorAll('.tr-main h2')].find((x) => / expenses$|^Every expense$/.test(x.textContent)); const l = h.nextElementSibling; return [...l.querySelectorAll('.tr-row')].map((r) => [r.querySelector('small').textContent, r.querySelector('em').textContent]) })
          same(sum(list.filter((x) => !/^(Personal|Not ours),/.test(x[0]) || /Not ours/.test(x[0])).map((x) => n(x[1]))), tot[1], `${when}, ${opts[i]}: every expense on the list`)
        }
      }
      await books('on opening')
      await nav.nth(0).click()
      while (await page.locator('[data-alert]').count()) { const was = await page.locator('[data-alert]').count(); await page.locator('[data-alert] .tr-btns button').first().click(); await page.waitForFunction((k) => document.querySelectorAll('[data-alert]').length < k, was) }
      const big = page.locator('[data-next] .tr-btns button').first(); const label = await page.locator('[data-next]').innerText(); await big.click(); if (await page.locator('.tr-sheet button[type=submit]').count()) await page.locator('.tr-sheet button[type=submit]').click()
      await page.waitForFunction((t) => { const e = document.querySelector('[data-next]'); return !e || e.innerText !== t }, label)
      await page.locator('[data-match] .tr-btns button').first().click(); await page.locator('[data-match]').waitFor({ state: 'detached' })
      await books('after doing Today')
    } catch (e) { no(false, e.message.split('\n')[0]) }
    await ctx.close()
  }
  await Promise.all(Array.from({ length: 6 }, async () => { while (work.length) await one(work.shift()) }))
  await browser.close()
  console.log(`${read} checks of what is on the screen, ${slugs.length} samples, ${DAYS.length} opening days.`)
}
