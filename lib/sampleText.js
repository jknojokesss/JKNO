// Builds the page that is served at each shared industry sample's address
// (/drucker-wholesale, /sal-and-ninas and the rest of lib/trySamples.js).
//
// The shared samples all live in public/try.html, which draws the right one in
// the visitor's browser. A visitor sees it fine, but anything that reads the
// page without running it (most AI assistants, link previews) got the same
// generic page for all of them: the trade-show welcome screen's words and none
// of the sample's screens or numbers. Someone asking an AI about one sample got
// an opinion on a page the AI never saw.
//
// So the server runs the same page once, walks through the same tabs a visitor
// can open, and puts what they say into the page as plain text, with the
// sample's own title and link preview. Nothing is written by hand here: the
// text is read off the sample, so it cannot drift from what visitors see.
// A visitor's browser hides the text before the first paint and draws the
// sample as before.
//
// Several numbers follow today's date ("profit in November"), which is why
// this is refreshed on a timer (app/shared-sample) and not saved in the repo.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { JSDOM, VirtualConsole } from 'jsdom'
import { TRY_SAMPLE_PATHS } from './trySamples'

const SITE = 'https://www.jknojokes.com'
const BLOCKS = new Set(['P', 'DIV', 'SECTION', 'UL', 'OL', 'LI', 'TABLE', 'H1', 'H2', 'H3', 'H4', 'H5', 'BUTTON', 'BR', 'FORM', 'LABEL'])
const SKIP = new Set(['SVG', 'STYLE', 'SCRIPT', 'INPUT', 'TEXTAREA', 'SELECT'])

export const SHARED_SAMPLES = [
  ...Object.entries(TRY_SAMPLE_PATHS).map(([industry, address]) => ({ slug: address.slice(1), industry, address })),
  // "Something else" on the samples list has no business name, so no address of its own.
  { slug: 'other', industry: 'other', address: '/try/other' },
]

// The popup in front of the samples is its own file. It goes inside the page here: jsdom does not load outside
// scripts, and a visitor should not wait for a second file before the first paint.
const readPage = () => swap(
  readFileSync(path.join(process.cwd(), 'public', 'try.html'), 'utf8'),
  '<script src="/sample-before.js"></script>',
  `<script>\n${readFileSync(path.join(process.cwd(), 'public', 'sample-before.js'), 'utf8')}</script>`,
)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const tidy = (s) => s.replace(/\s+/g, ' ').trim()
const hidden = (el) => el.style && el.style.display === 'none'

// The page swaps its dots for commas just after drawing (deChrome in try.html); same here.
const words = (node) => node.textContent.split(' · ').join(', ')

// All the words in an element on one line, with a space where the screen has a gap.
function line(el) {
  let out = ''
  for (const n of el.childNodes) {
    if (n.nodeType === 3) out += words(n)
    else if (n.nodeType === 1 && !SKIP.has(n.tagName.toUpperCase()) && !hidden(n)) out += ` ${line(n)} `
  }
  return tidy(out).replace(/ ([.,;:!?)])/g, '$1')
}

// The element as headings, paragraphs and tables.
function toHtml(el) {
  const tag = el.tagName.toUpperCase()
  if (SKIP.has(tag) || hidden(el)) return ''
  if (tag === 'TABLE') {
    const rows = [...el.querySelectorAll('tr')].map((tr) =>
      `<tr>${[...tr.children].map((c) => `<${c.tagName === 'TH' ? 'th' : 'td'}>${esc(line(c))}</${c.tagName === 'TH' ? 'th' : 'td'}>`).join('')}</tr>`)
    return `<table>${rows.join('')}</table>\n`
  }
  const hasBlocks = [...el.querySelectorAll('*')].some((c) => BLOCKS.has(c.tagName.toUpperCase()))
  if (!hasBlocks || tag === 'BUTTON') {
    const text = line(el)
    if (!text) return ''
    return /^H[1-6]$/.test(tag) ? `<h4>${esc(text)}</h4>\n` : `<p>${esc(text)}</p>\n`
  }
  let out = ''
  let run = ''
  const flush = () => { if (tidy(run)) out += `<p>${esc(tidy(run))}</p>\n`; run = '' }
  for (const n of el.childNodes) {
    if (n.nodeType === 3) { run += words(n); continue }
    if (n.nodeType !== 1 || SKIP.has(n.tagName.toUpperCase()) || hidden(n)) continue
    const block = BLOCKS.has(n.tagName.toUpperCase()) || [...n.querySelectorAll('*')].some((c) => BLOCKS.has(c.tagName.toUpperCase()))
    if (n.tagName === 'BR') flush()
    else if (block) { flush(); out += toHtml(n) }
    else run += ` ${line(n)} `
  }
  flush()
  return out
}

// Opens the sample the way a visitor's browser does and reads every tab.
function readSample(page, sample) {
  // Styles and fonts only cost time here; the words do not depend on them.
  const bare = page.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<link\b[^>]*>/g, '')
  // Default VirtualConsole: page errors stay out of the server log, and nothing outside the page is loaded.
  const dom = new JSDOM(bare, { url: SITE + sample.address, runScripts: 'dangerously', virtualConsole: new VirtualConsole() })
  try {
    const doc = dom.window.document
    const $ = (id) => doc.getElementById(id)
    if (!$('s-dash').classList.contains('on')) throw new Error(`${sample.address}: the sample did not open`)

    const name = line($('sname'))
    const trade = line($('sind'))
    const screens = []
    const seen = new Set()
    const tabs = () => [...$('nav').querySelectorAll('button')].filter((b) => !hidden(b))
    const tabName = (b) => tidy([...b.childNodes].filter((n) => !(n.classList && n.classList.contains('nct'))).map((n) => n.textContent).join(''))
    const readScreen = () => {
      const copy = $('page').cloneNode(true)
      // The line above every heading repeats the business and trade; the greeting depends on the hour.
      copy.querySelectorAll('.eyb').forEach((e) => e.remove())
      return toHtml(copy).replace(/Good (morning|afternoon|evening)\.\s*/g, '')
    }
    // Screens with their own inner tabs (reports, statements): read each one.
    const readInner = (attr) => {
      const count = $('page').querySelectorAll(`[${attr}]`).length
      const intro = $('page').querySelector('.psub')
      let out = intro ? toHtml(intro) : ''
      for (let i = 0; i < count; i++) {
        $('page').querySelector(`[${attr}="${i}"]`).click()
        const title = line($('page').querySelector(`[${attr}="${i}"]`))
        const cards = [...$('page').querySelectorAll('.cardw')].filter((c) => !c.querySelector(`[${attr}]`)).map(toHtml).join('')
        const heading = `<h4>${esc(title)}</h4>\n`
        out += cards.startsWith(heading) ? cards : heading + cards
      }
      return out
    }
    const readTabs = () => {
      for (const p of tabs().map((b) => b.getAttribute('data-p'))) {
        if (seen.has(p)) continue
        seen.add(p)
        const button = tabs().find((b) => b.getAttribute('data-p') === p)
        const title = tabName(button)
        // Already open when the sample opens. Opening it again redraws it, and a few sample amounts move when it does.
        if (!button.classList.contains('on')) button.click()
        let body
        if ($('page').querySelector('[data-rep]')) body = readInner('data-rep')
        else if ($('page').querySelector('[data-ft]')) body = readInner('data-ft')
        else {
          body = readScreen()
          // Most rows open a panel with the detail behind them. Show one, so a reader knows it is there.
          const row = $('page').querySelector('[data-card]')
          if (row) {
            row.click()
            if ($('drawer').classList.contains('on')) {
              body += `<h4>Tapping a row opens its detail, for example: ${esc(line($('dtitle')))}</h4>\n${toHtml($('dbody'))}`
              $('dclose').click()
            }
          }
        }
        screens.push({ title, body })
      }
    }

    // The popup in front of the sample: what the job looks like by hand, and what changes.
    const before = [...doc.querySelectorAll('#before [data-say]')].map((e) => `<p>${esc(line(e))}</p>\n`).join('')

    readTabs()
    if (!hidden($('vsw'))) {
      doc.querySelector('#vsw [data-sw2="crm"]').click()
      readTabs()
      $('rq4').click()
      const bubbles = [...$('dbody').querySelectorAll('.bub')].map(toHtml).join('')
      if (bubbles) screens.push({ title: 'Monday update, by text every Monday morning', body: bubbles })
    }
    // The distributor sample has a second login. It shows the same orders without the money.
    const warehouse = doc.querySelector('#s-dash[data-ind="whole"] #wrole [data-wr="w"]')
    if (warehouse) {
      warehouse.click()
      screens.push({ title: 'Warehouse login', body: readScreen() })
    }
    if (!screens.length || screens.some((s) => !s.body)) throw new Error(`${sample.address}: a screen came out empty`)
    return { name, trade, before, screens }
  } finally {
    dom.window.close()
  }
}

function headTags({ title, description, address, listed }) {
  const url = SITE + address
  const image = `${SITE}/marketing/share-card.png`
  // Same tags as components/SampleHead.js on the samples with their own page.
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    listed ? '' : '<meta name="robots" content="noindex,nofollow">',
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:url" content="${url}">`,
    '<meta property="og:site_name" content="JK No Jokes Financials">',
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
  ].filter(Boolean).join('\n')
}

function swap(html, find, put) {
  if (html.split(find).length !== 2) throw new Error(`public/try.html changed: expected exactly one ${find}`)
  return html.replace(find, () => put)
}

export function sharedSamplePage(slug) {
  const sample = SHARED_SAMPLES.find((s) => s.slug === slug)
  if (!sample) return null
  const page = readPage()
  const { name, trade, before, screens } = readSample(page, sample)

  const title = `${name} | Sample portal | JK No Jokes`
  const description = `Sample owner portal${sample.slug === 'other' ? '' : `, ${trade}`}: ${[...new Set(screens.map((s) => s.title.split(',')[0]))].join(', ')}. Made-up business, made-up numbers.`
  const text = `<div id="sample-text">
<h1>${esc(name)}: sample owner portal</h1>
<p>${sample.slug === 'other' ? '' : `${esc(trade)}. `}A made-up business with made-up numbers, showing the kind of portal JK No Jokes builds for an owner. The screens below are the tabs of the portal, in order.</p>
${before}<p>Screens: ${esc(screens.map((s) => s.title).join('; '))}.</p>
${screens.map((s) => `<h2>${esc(s.title)}</h2>\n${s.body}`).join('')}<p><a href="/">JK No Jokes</a> builds these for owners. <a href="/demos">See the other samples</a>.</p>
</div>`

  let html = page
  html = swap(html, '<meta name="robots" content="noindex,nofollow">\n', '')
  html = html.replace(/<meta name="description"[^>]*>\n/, '')
  html = html.replace(/<title>[^<]*<\/title>/, () => headTags({ title, description, address: sample.address, listed: sample.slug !== 'other' }))
  // The page's styles (130 KB with the wordmark's font) move below the text. Many readers only take the first
  // part of a page, and ahead of the text they used it all up. Same styles, same order, still before anything shows.
  const styles = []
  const headEnd = html.indexOf('</head>')
  html = html.slice(0, headEnd).replace(/<style[^>]*>[\s\S]*?<\/style>\n?/g, (block) => { styles.push(block.trim()); return '' }) + html.slice(headEnd)
  // A browser hides the text before anything is painted, on the page's own background. Without scripts it is the page.
  html = swap(html, '</head>', `<script>document.documentElement.className+=" jk-js"</script>
<style>html{background:#050F1C;color:#F3F6FB;font-family:Inter,system-ui,sans-serif}html.jk-js #sample-text{display:none!important}html:not(.jk-js),html:not(.jk-js) body{overflow:auto;height:auto}#sample-text{max-width:900px;margin:0 auto;padding:24px}</style>
</head>`)
  // The booth's own screens (welcome, picker, screen saver, forms) go in as a script block that the browser
  // unpacks on the spot, before the page's code runs. Left as page text they are most of what a reader saw.
  const start = html.indexOf('<body>') + '<body>'.length
  const end = html.indexOf('<script>', start)
  const parts = html.slice(start, end)
  if (/<\/?script/i.test(parts)) throw new Error('public/try.html changed: a script sits among the screens')
  return `${html.slice(0, start)}
${text}
${styles.join('\n')}
<script type="text/html" id="sample-screens">${parts}</script>
<script>(function(){var s=document.getElementById("sample-screens");s.insertAdjacentHTML("beforebegin",s.textContent);s.remove()})();</script>
${html.slice(end)}`
}
