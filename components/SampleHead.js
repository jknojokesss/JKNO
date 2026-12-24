// Title, description and shared-link card for a sample page.
//
// These used to be written by hand on each sample. Six titles went out broken:
// `<title>{BIZ} — Demo</title>` is two children to React, so the server put a
// `<!-- -->` between them and it showed in the browser tab; and
// /operations-portal, which only renders in the browser, had no title at all.
// Always pass plain strings here.
import Head from 'next/head'
import SiteIcon from './SiteIcon'

const IMAGE = 'https://www.jknojokes.com/marketing/share-card.png'

export default function SampleHead({ title, description, path }) {
  return (
    <>
      <SiteIcon />
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} key="description" />
        <link rel="canonical" href={`https://www.jknojokes.com${path}`} key="canonical" />
        <meta property="og:title" content={title} key="og:title" />
        <meta property="og:description" content={description} key="og:description" />
        <meta property="og:type" content="website" key="og:type" />
        <meta property="og:url" content={`https://www.jknojokes.com${path}`} key="og:url" />
        <meta property="og:site_name" content="JK No Jokes Financials" key="og:site_name" />
        <meta property="og:image" content={IMAGE} key="og:image" />
        <meta property="og:image:width" content="1200" key="og:image:width" />
        <meta property="og:image:height" content="630" key="og:image:height" />
        <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
      </Head>
    </>
  )
}
