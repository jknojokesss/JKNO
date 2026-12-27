// Next's standard page frame, plus one thing: on a sample page, the words from
// the tabs a visitor has not opened yet.
//
// A sample arrives with only its first tab drawn. Visitors click to the rest,
// but anything that reads the page without clicking (most AI assistants) took
// the other tabs for missing. The text is saved from the samples themselves by
// scripts/save-sample-screens.mjs. A browser hides it before the first paint,
// so visitors see no difference. Every other page gets the standard frame.
import Document, { Html, Head, Main, NextScript } from 'next/document'
import SCREENS from '../data/sample-screens.json'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function otherTabs(page) {
  const rest = (SCREENS[page] || []).filter((s) => !s.onArrival)
  if (!rest.length) return null
  return `<p>The other tabs of this sample portal: ${esc(rest.map((s) => s.title).join(', '))}.</p>\n${rest
    .map((s) => `<h2>${esc(s.title)}</h2>\n${s.body}`)
    .join('')}`
}

export default class SiteDocument extends Document {
  render() {
    const text = otherTabs(this.props.__NEXT_DATA__.page)
    return (
      <Html>
        <Head>
          {text && <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.className+=" jk-js"' }} />}
          {text && <style dangerouslySetInnerHTML={{ __html: 'html.jk-js #sample-text{display:none!important}' }} />}
        </Head>
        <body>
          <Main />
          {text && <div id="sample-text" dangerouslySetInnerHTML={{ __html: text }} />}
          <NextScript />
        </body>
      </Html>
    )
  }
}
