const { TRY_SAMPLE_PATHS, SHARED_PATHS, trySampleHref } = require('./lib/trySamples')
const { MOVED_SAMPLES } = require('./lib/movedSamples')

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The shared samples are refreshed on the server from this file (lib/sampleText.js), so it has to ship with them.
  experimental: {
    outputFileTracingIncludes: { '/shared-sample/[slug]': ['./public/try.html', './public/sample-before.js'] },
  },
  // Preview-only demo logs (e.g. Evergreen Lakewood sold row). Never on production (`VERCEL_ENV`).
  env: {
    NEXT_PUBLIC_JERKY_CONSIGN_PREVIEW_OVERLAY:
      process.env.VERCEL_ENV === 'preview' &&
      (process.env.JERKY_CONSIGN_PREVIEW_OVERLAY === '1' ||
        process.env.VERCEL_GIT_COMMIT_REF === 'cursor/jerky-shelf-dates-4e09')
        ? '1'
        : '0',
    NEXT_PUBLIC_JERKY_CHANGE_REQUEST_PREVIEW_MOCK:
      process.env.VERCEL_ENV === 'preview' &&
      process.env.VERCEL_GIT_COMMIT_REF === 'cursor/jerky-change-requests-4e09'
        ? '1'
        : '0',
  },
  images: {
    domains: ['lh3.googleusercontent.com', 'storage.googleapis.com'],
  },
  async rewrites() {
    // Jerky Munch connector sign-in (OAuth discovery). Clients look these up at
    // fixed well-known paths, with or without the resource path appended.
    return {
      beforeFiles: [
        // LINC Summit booth demo: one self-contained page in public/.
        { source: '/booth', destination: '/booth.html' },
        // MCA funder desk demo (standalone page in public/).
        { source: '/mca', destination: '/mca.html' },
        // Website copy of the booth: pick an industry, see a sample. /try/<industry> opens one directly.
        { source: '/try', destination: '/try.html' },
        { source: '/try/other', destination: '/shared-sample/other' },
        { source: '/try/:ind', destination: '/try.html' },
        // Each industry sample under its own regular address (lib/trySamples.js), with its own title and text (lib/sampleText.js).
        ...Object.values(SHARED_PATHS).map((source) => ({ source, destination: `/shared-sample${source}` })),
        { source: '/.well-known/oauth-protected-resource', destination: '/api/jerky/oauth/metadata?doc=resource' },
        { source: '/.well-known/oauth-protected-resource/:path*', destination: '/api/jerky/oauth/metadata?doc=resource' },
        { source: '/.well-known/oauth-authorization-server', destination: '/api/jerky/oauth/metadata?doc=server' },
        { source: '/.well-known/oauth-authorization-server/:path*', destination: '/api/jerky/oauth/metadata?doc=server' },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  async headers() {
    return [
      {
        source: '/booth',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/mca',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/mca.html',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/booth.html',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/amazon-demo',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/amazon-demo/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
  async redirects() {
    // The shul vote moved to its own project on saratogashteibel.org.
    // Keep old jknojokes.com/shul-vote links working for the 36 voters.
    // Host-scoped so this NEVER fires when saratogashteibel.org is (even
    // briefly, mid-propagation) served by this project — avoids a self-loop.
    return [
      // Samples renamed since their links were emailed out (lib/movedSamples.js).
      ...Object.entries(MOVED_SAMPLES).map(([source, destination]) => ({ source, destination, permanent: false })),
      // The roofing and fencing demos were named after the real prospects they
      // were built for. Renamed to invented businesses; these keep any link
      // already sent out working. Delete them once nothing points here.
      // Industry samples moved to regular addresses; old /try/<industry> links follow.
      ...Object.entries(TRY_SAMPLE_PATHS).map(([slug, destination]) => ({
        source: `/try/${slug}`,
        destination,
        permanent: false,
      })),
      // The old template samples were replaced by the booth-style industry samples.
      { source: '/demos/auto-repair', destination: '/hobart-tire', permanent: false },
      { source: '/demos/cleaning', destination: trySampleHref('landscaping'), permanent: false },
      { source: '/demos/construction', destination: trySampleHref('contractor'), permanent: false },
      { source: '/demos/ecommerce', destination: trySampleHref('ecommerce'), permanent: false },
      { source: '/demos/electrician', destination: trySampleHref('plumbing-hvac'), permanent: false },
      { source: '/demos/hvac', destination: trySampleHref('plumbing-hvac'), permanent: false },
      { source: '/demos/landscaping', destination: trySampleHref('landscaping'), permanent: false },
      { source: '/demos/liquor-store', destination: trySampleHref('retail'), permanent: false },
      { source: '/demos/plumbing', destination: trySampleHref('plumbing-hvac'), permanent: false },
      { source: '/demos/restaurant', destination: trySampleHref('restaurant'), permanent: false },
      { source: '/demos/trucking', destination: trySampleHref('other'), permanent: false },
      { source: '/demos/wholesale', destination: trySampleHref('wholesale'), permanent: false },
      { source: '/roofing', destination: '/stroud-roofing', permanent: false },
      { source: '/srl', destination: '/stroud-roofing', permanent: false },
      { source: '/quefence', destination: '/kittredge-fence', permanent: false },
      { source: '/bayline-leasing', destination: '/colfax-auto-leasing', permanent: false },
      { source: '/buckle-up', destination: '/colfax-auto-leasing', permanent: false },
      ...['dental', 'law-firm', 'gym', 'barbershop', 'boutique', 'property-management'].map((slug) => ({
        source: `/demos/${slug}`,
        destination: '/demos',
        permanent: false,
      })),
      // Reydel portal lives in jknojokesss/reydel under /reydel-tire.
      // QBO nightly pull + Intuit connect/callback stay here (token rotation).
      // Clover cron + Weldon import moved to the reydel project — do not
      // re-add /api/cron/clover-sync here or two syncs will race.
      // Leave /reset-password here — recovery tokens sit in the URL hash and
      // a redirect would drop them. NOT /login — that is the router page.
      ...[
        '/dashboard',
        '/financials',
        '/inventory',
        '/orders',
        '/stock',
        '/ai',
        '/admin/sync',
        '/admin/qbo-push',
      ].map((source) => ({
        source,
        destination: `https://reydel.vercel.app/reydel-tire${source}`,
        permanent: false,
      })),
      // LEW Imports gown shop lives in jknojokesss/gowns.
      // Keep the morning task cron HERE until copy-gowns-env.sh has run on
      // the gowns Vercel project (receipts/cron need Gmail + service role).
      // Then drop /api/cron/gown-tasks from this vercel.json so two crons
      // do not double-email. Do not edit pages/gowns.js here.
      {
        source: '/gowns',
        destination: 'https://gowns-nine.vercel.app/gowns',
        permanent: false,
      },
      {
        source: '/shul-vote',
        has: [{ type: 'host', value: 'jknojokes.com' }],
        destination: 'https://saratogashteibel.org/shul-vote',
        permanent: false,
      },
      {
        source: '/shul-vote',
        has: [{ type: 'host', value: 'www.jknojokes.com' }],
        destination: 'https://saratogashteibel.org/shul-vote',
        permanent: false,
      },
    ]
  },
}

module.exports = nextConfig
