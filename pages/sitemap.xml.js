// The addresses search engines should know: the public pages and every sample.
// Samples come from lib/sampleList.js, so a new one is listed by itself.
import { SAMPLE_TILES } from '../lib/sampleList'

const PAGES = ['/', '/what-we-do', '/how-it-works', '/demos', '/about', '/privacy', '/terms']

export function getServerSideProps({ res }) {
  const paths = [...PAGES, ...SAMPLE_TILES.map((t) => t.href).filter((h) => !h.startsWith('/try/'))]
  const urls = [...new Set(paths)].map((p) => `<url><loc>https://www.jknojokes.com${p}</loc></url>`)
  res.setHeader('Content-Type', 'application/xml')
  res.setHeader('Cache-Control', 'public, s-maxage=86400')
  res.write(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`)
  res.end()
  return { props: {} }
}

export default function Sitemap() {
  return null
}
