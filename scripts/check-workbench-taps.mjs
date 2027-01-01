// The third part of check-workbench-samples.mjs (run that one, with --screens). Taps every button on every tab of each
// sample, goes through whatever opens, and fails on a crash, a dead end, a blank in the words or a bank line that stops adding up.
// The other two parts only press the buttons they know about: opening a plain row once took nine samples down and both still passed.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:3111'

// Runs inside the page, so a few hundred taps take seconds.
const tapAll = async ({ floor }) => {
  const settle = () => new Promise((r) => setTimeout(r, 12)); const out = []; let taps = 0
  const shut = () => [...document.querySelectorAll('.tr-sheet button')].find((b) => /^(Cancel|Close)$/.test(b.textContent))
  const type = (e, v) => { const P = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })) }
  const dollars = (s) => Number(s.replace(/[$,]/g, '')); const tabs = () => [...document.querySelectorAll('.mobilenav button')]
  const swap = (b) => floor.includes(b.textContent.trim())
  const count = tabs().length
  for (let t = 0; t < count; t++) for (let i = 0; i < 90; i++) {
    tabs()[t].click(); await settle()
    const list = [...document.querySelectorAll('.tr-main button')].filter((b) => !/Download/.test(b.textContent) && !b.disabled && !swap(b))
    if (i >= list.length) break
    const name = `tab ${t + 1}, "${list[i].textContent.slice(0, 40)}"`; list[i].click(); taps++; await settle()
    for (let k = 0; k < 3; k++) {
      const sheet = document.querySelector('.tr-sheet'); if (!sheet) break
      for (const e of sheet.querySelectorAll('input,textarea')) if (!e.value) { type(e, e.type === 'number' ? '5' : 'Test'); await settle() }
      const go = sheet.querySelector('button[type=submit]') || [...sheet.querySelectorAll('button')].filter((b) => b !== shut())[i % 3] || shut()
      if (go.disabled) { out.push(`${name}: stuck in the form it opens`); break }
      go.click(); taps++; await settle()
    }
    const all = document.querySelector('.tr'); if (!all) return { taps, out: [...out, `${name}: the page crashed`] }
    const close = shut(); if (close) { close.click(); await settle() }
    if (/undefined|NaN|\[object/.test(all.innerText)) out.push(`${name}: a blank in the words`)
    const cash = [...document.querySelectorAll('[data-cash] b')].map((b) => dollars(b.textContent))
    if (cash.length && Math.abs(cash[0] + cash[1] - cash[2] - cash[3]) > 0.005) out.push(`${name}: the bank lines don't add up, ${cash.join(' ')}`)
  }
  return { taps, out: [...new Set(out)] }
}

export default async function taps(slugs, bad) {
  const exe = process.env.CHROMIUM_PATH || ['/opt/pw-browsers/chromium'].find((p) => existsSync(p))
  const browser = await chromium.launch(exe ? { executablePath: exe } : {}); const work = [...slugs]; let total = 0
  const one = async (slug) => {
    const { default: biz } = await import(`../lib/workbench/${slug}.js`); const floor = biz.floor || []
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => bad(slug, 'today', `tapping, ${e.message}`))
    await page.route((u) => u.origin !== new URL(BASE).origin, (r) => r.abort())
    try {
      for (const side of floor.length ? ['office', 'floor'] : ['office']) {
        await page.goto(`${BASE}/${slug}`); await page.waitForSelector('[data-ready]'); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.locator('#before').waitFor({ state: 'detached' })
        if (side === 'floor') { await page.locator('.mobilenav button').nth(1).click(); await page.getByRole('button', { name: floor[0] }).first().click() }
        const r = await page.evaluate(tapAll, { floor }); total += r.taps
        if (!r.taps) bad(slug, 'today', `tapping, nothing to tap (${side})`)
        r.out.forEach((m) => bad(slug, 'today', `tapping, ${m}`))
        if (side === 'floor' && (await page.locator('.tr-main').innerText()).includes('$')) bad(slug, 'today', `tapping, a dollar amount in "${floor[0]}"`)
        if (process.env.VERBOSE) console.log(slug, side, r.taps)
      }
    } catch (e) { bad(slug, 'today', `tapping, ${e.message.split('\n')[0]}`) }
    await page.close()
  }
  await Promise.all(Array.from({ length: 5 }, async () => { while (work.length) await one(work.shift()) }))
  await browser.close(); console.log(`${total} taps, ${slugs.length} samples.`)
}
