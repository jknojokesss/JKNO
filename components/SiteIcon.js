// Browser tab and phone home-screen icon for our own public pages and samples.
//
// Linked page by page on purpose, not from _app.js: client portals share this
// deployment and keep their own icons. /apple-touch-icon.png is Jerky Munch's,
// and phones fall back to it on any page that names no icon, so ours has to be
// named. Browsers hold on to icons for a long time: a new drawing needs new
// file names.
import Head from 'next/head'

export default function SiteIcon() {
  return (
    <Head>
      <link rel="icon" type="image/png" sizes="16x16" href="/icons/jk-navy-16.png" key="icon-16" />
      <link rel="icon" type="image/png" sizes="32x32" href="/icons/jk-navy-32.png" key="icon-32" />
      <link rel="icon" type="image/png" sizes="48x48" href="/icons/jk-navy-48.png" key="icon-48" />
      <link rel="icon" type="image/png" sizes="192x192" href="/icons/jk-navy-192.png" key="icon-192" />
      <link rel="apple-touch-icon" sizes="180x180" href="/icons/jk-navy-apple-180.png" key="icon-apple" />
    </Head>
  )
}
