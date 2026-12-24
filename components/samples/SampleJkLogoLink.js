import Link from 'next/link'
import { useRouter } from 'next/router'
import { MarketingLogo } from '../MarketingShell'
import { isDemoEmbedQuery } from '../../lib/demoEmbed'

const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Playfair+Display:wght@700&display=swap'

const LOGO_CSS = `
.sample-jk-credit{padding:8px 16px 2px;font-family:'Inter',system-ui,sans-serif;line-height:1}
.sample-jk-credit a{display:inline-flex;align-items:center;text-decoration:none}
.sample-jk-credit .m-logo{gap:0}
.sample-jk-credit .m-logo__jk{font-family:'Playfair Display',Georgia,serif;font-size:22px;font-weight:700;letter-spacing:-0.5px;color:#F3F6FB;line-height:1}
.sample-jk-credit .m-logo__dot{color:#F08A4B}
@media(min-width:861px){.sample-jk-credit{padding:8px 30px 2px}}
html.demo-embed .sample-jk-credit{display:none!important}
`

/** Small JK wordmark link for prospect sample pages only (not the marketing nav). */
export default function SampleJkLogoLink() {
  const router = useRouter()
  const embedded =
    (typeof window !== 'undefined' && /[?&]embed=(?:1|true)(?:&|$)/.test(window.location.search))
    || router.asPath.includes('embed=1')
    || (router.isReady && isDemoEmbedQuery(router.query))
  if (embedded) return null

  return (
    <>
      <link rel="stylesheet" href={FONT_LINK} />
      <style dangerouslySetInnerHTML={{ __html: LOGO_CSS }} />
      <div className="sample-jk-credit">
        <Link href="https://jknojokes.com" aria-label="JK No Jokes home">
          <MarketingLogo size={22} tagline={false} />
        </Link>
      </div>
    </>
  )
}
