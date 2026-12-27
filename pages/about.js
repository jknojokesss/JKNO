import { useRouter } from 'next/router'
import MarketingShell, { PageHero } from '../components/MarketingShell'
import { BOOKING_URL } from '../lib/marketing'

export default function About() {
  const router = useRouter()
  return (
    <MarketingShell title="About | JK No Jokes Financials" description="One person builds the portal and keeps it: your QuickBooks and your tools on one screen, made for how you work.">
      <PageHero
        kicker="About"
        title="One person builds it and keeps it."
        lead="Off-the-shelf software never matched how I ran things. So I build the opposite: your QuickBooks and your tools on one screen, made for how you work."
        align="center"
      />

      <section className="m-section" style={{ paddingTop: 'clamp(32px,4vw,48px)' }}>
        <div className="m-wrap" style={{ maxWidth: '640px' }}>
          <div className="m-about-founder">
            <div className="m-photo-pop">
              <img src="/1779727210800.jpg" alt="Jonathan Katz" />
            </div>
            <div>
              <div className="m-about-name">Jonathan (Chaim) Katz</div>
              <div className="m-about-role">Founder</div>
            </div>
          </div>
          <p className="m-about-p">
            I build the connections and the screens you ask for. QuickBooks updates every night. You get one login, and it
            shows your company only.
          </p>
          <p className="m-about-p">
            You deal with me. Nothing goes live until it matches QuickBooks.
          </p>
          <p className="m-about-p">
            I come from finance. I&rsquo;ve worked in healthcare, real estate and e-commerce. The samples here use made-up
            names. The portals my clients sign in to run on their own books.
          </p>
          <p className="m-about-p m-about-p--proof">
            <strong>References:</strong> Ask on a call. I can point you at owners already set up this way. Public demos are
            fictitious; I don&rsquo;t post quotes here without permission.
          </p>
          <p className="m-about-p">
            <strong>How your data is handled:</strong> Your QuickBooks connection and your books sit in a private database.
            Each login sees only its own company.
          </p>
          <p className="m-about-p" style={{ marginBottom: '28px' }}>
            If your margin, inventory and profit-and-loss live in three places and never agree, that&rsquo;s what I fix.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button type="button" className="m-btn m-btn--primary m-btn--pop" onClick={() => router.push('/#contact')}>Tell me what you need</button>
            <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="m-btn m-btn--secondary m-btn--pop">Book a call</a>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}

