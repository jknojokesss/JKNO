import { useRouter } from 'next/router'
import Head from 'next/head'
import SiteIcon from './SiteIcon'
import { HOME_CSS } from './home/homeStyles'
import { SiteFooter, SiteHeader, SITE_FONTS } from './home/SiteChrome'

export function MarketingLogo({ size = 26, tagline = true, onClick, light = false }) {
  const inner = (
    <div className={`m-logo${light ? ' m-logo--light' : ''}`} style={{ '--m-logo-size': `${size}px` }}>
      <span className="m-logo__jk">
        JK<span className="m-logo__dot">.</span>
      </span>
      {tagline && (
        <span className="m-logo__tag nav-tagline">No Jokes Financials</span>
      )}
    </div>
  )
  if (!onClick) return inner
  return (
    <button type="button" onClick={onClick} aria-label="JK No Jokes home"
      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
      {inner}
    </button>
  )
}

// Every public page except the homepage renders through this shell: the shared
// header and footer (components/home/SiteChrome.js) around the page's content.
// The content keeps its m-* class names; styles/new-look.css turns them into
// the navy look, so pages only had to change their look, not their markup.
//
// The old props (padTop, darkHeader, flightHome, marketingHome, jkTheme,
// flightTheme) picked between earlier designs. They are accepted and ignored
// so existing callers keep working.
export default function MarketingShell({ title, description, children }) {
  const router = useRouter()
  return (
    <div className="marketing-site marketing-site--jk">
      <SiteIcon />
      <Head>
        {title && <title>{title}</title>}
        {description && <meta name="description" content={description} />}
        {description && <meta property="og:description" content={description} />}
        {title && <meta property="og:title" content={title} />}
        <meta property="og:type" content="website" />
        <link rel="canonical" href={`https://www.jknojokes.com${router.pathname}`} key="canonical" />
        <meta property="og:url" content={`https://www.jknojokes.com${router.pathname}`} />
        <meta property="og:site_name" content="JK No Jokes Financials" />
        <meta property="og:image" content="https://www.jknojokes.com/marketing/share-card.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://www.jknojokes.com/marketing/share-card.png" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href={SITE_FONTS} rel="stylesheet" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: HOME_CSS }} />

      <div className="nj njc">
        <SiteHeader current={router.pathname} />
      </div>
      <div className="m-jk-page">{children}</div>
      <div className="nj njc">
        <SiteFooter />
      </div>
    </div>
  )
}

export function PageHero({ eyebrow, kicker, title, lead, children, align = 'left' }) {
  const label = eyebrow || (kicker ? kicker.replace(/^—\s*/, '') : null)
  return (
    <section className={`m-inner-hero${align === 'center' ? ' m-inner-hero--center' : ''}`}>
      <div className="m-wrap m-inner-hero__inner">
        {label && <div className="m-kicker">{label}</div>}
        {title && <h1 className="m-h1 m-inner-hero__title">{title}</h1>}
        {lead && <p className="m-lead m-inner-hero__lead">{lead}</p>}
        {children}
      </div>
    </section>
  )
}
