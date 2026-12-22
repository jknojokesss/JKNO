/*
 * Full Jerky Munch owner dashboard — every tab at desktop + mobile (E2E mock data).
 */
const { chromium } = require('playwright')

const BASE = process.env.E2E_BASE || 'http://localhost:3111'
const CHROME = process.env.E2E_CHROME || undefined

const OWNER_TABS = [
  'Overview',
  'Consignment',
  'Invoice Stores',
  'Advertising',
  'Financials',
  'Import expenses',
  'QuickBooks sync',
]

let passed = 0
const failed = []
const check = (msg, ok) => {
  if (ok) { passed++; console.log('  \x1b[32m✓\x1b[0m ' + msg) }
  else { failed.push(msg); console.log('  \x1b[31m✗ ' + msg + '\x1b[0m') }
}

async function dropOverlay(page) {
  await page.evaluate(() => document.querySelectorAll('nextjs-portal').forEach(e => e.remove()))
}

async function waitReady(page) {
  await page.goto(BASE + '/jerky-munch', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  await dropOverlay(page)
  await page.waitForSelector('button.jm-navbtn', { timeout: 15000 })
}

async function openTab(page, label) {
  await page.locator('button.jm-navbtn', { hasText: label }).click()
  await page.waitForTimeout(500)
}

async function assertTabHealthy(page, tag, label) {
  const main = page.locator('.jm-main')
  const text = await main.innerText()
  check(`${tag} ${label}: no NaN/Infinity`, !/NaN|Infinity/.test(text))
  check(`${tag} ${label}: no undefined`, !/\bundefined\b/i.test(text))
  const overflow = await page.evaluate(() => {
    const el = document.documentElement
    return el.scrollWidth > el.clientWidth + 2
  })
  check(`${tag} ${label}: no horizontal overflow`, !overflow)
}

// "Who owes you money" reads QuickBooks through /api/jerky/owed; stand in for it.
const OWED = {
  total: 450, overdue: 50,
  stores: [
    { key: 'a', store: 'E2E Late Store', owed: 150, overdue: 50, invoices: 2, days_late: 12, next_due: '2027-01-09' },
    { key: 'b', store: 'E2E Current Store', owed: 300, overdue: 0, invoices: 1, days_late: 0, next_due: '2027-01-09' },
  ],
}
async function checkOwed(browser, viewport, tag) {
  const cases = [
    ['stores', 200, OWED, /\$450\.00 unpaid · \$50\.00 late[\s\S]*E2E Late Store[\s\S]*\$50\.00 late, up to 12 days[\s\S]*E2E Current Store/],
    ['nobody owes', 200, { total: 0, overdue: 0, stores: [] }, /Every invoice is paid/],
    ['QuickBooks down', 500, { error: 'QuickBooks could not be read just now.' }, /could not be read[\s\S]*Try again/],
  ]
  for (const [name, status, body, want] of cases) {
    const page = await browser.newPage({ viewport })
    await page.route('**/api/jerky/owed', (r) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }))
    await waitReady(page)
    await openTab(page, 'Overview')
    check(`${tag} owed card: ${name}`, want.test(await page.locator('[data-testid=jerky-owed]').innerText()))
    await assertTabHealthy(page, tag, `Overview (${name})`)
    await page.close()
  }
}

async function runViewport(browser, viewport, tag) {
  const page = await browser.newPage({ viewport })
  await waitReady(page)

  for (const label of OWNER_TABS) {
    await openTab(page, label)
    await assertTabHealthy(page, tag, label)
  }

  await openTab(page, 'Consignment')
  check(`${tag}: invoice-type store not on consignment tab`, await page.locator('.jm-consign').getByText('E2E Invoice Store').count() === 0)
  const partnersKpi = page.locator('.jm-consign').getByText('Partners', { exact: true }).locator('xpath=..')
  check(`${tag}: consignment partners KPI is 5`, /\b5\b/.test(await partnersKpi.innerText()))

  await openTab(page, 'Invoice Stores')
  check(`${tag}: invoice store listed`, await page.getByText('E2E Invoice Store').count() >= 1)

  await openTab(page, 'Advertising')
  check(`${tag}: zero-spend ad channel shows without NaN`, !/NaN/.test(await page.locator('.jm-main').innerText()))

  await page.close()
}

async function main() {
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {})
  await runViewport(browser, { width: 1280, height: 900 }, 'Desktop')
  await runViewport(browser, { width: 390, height: 844 }, 'Mobile')
  await checkOwed(browser, { width: 1280, height: 900 }, 'Desktop')
  await browser.close()

  console.log(`\n${passed} passed, ${failed.length} failed`)
  if (failed.length) {
    failed.forEach(f => console.log('  - ' + f))
    process.exit(1)
  }
}

main().catch(e => { console.error(e); process.exit(1) })
