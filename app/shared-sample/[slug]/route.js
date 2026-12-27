// Serves the shared industry samples at their own addresses (rewrites in
// next.config.js). See lib/sampleText.js for what is added to the page and why.
//
// Built with the site and refreshed hourly in the background, so a visitor
// never waits for it. If a refresh fails, the last good page keeps being served.
import { SHARED_SAMPLES, sharedSamplePage } from '../../../lib/sampleText'

export const dynamic = 'force-static'
export const dynamicParams = false
export const revalidate = 3600

export const generateStaticParams = () => SHARED_SAMPLES.map(({ slug }) => ({ slug }))

export function GET(request, { params }) {
  const html = sharedSamplePage(params.slug)
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
