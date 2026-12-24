// The header and footer every public page shares. Styles are the .nj rules in
// homeStyles.js; pages other than the homepage get them through MarketingShell.
//
// The JK. mark stays Playfair Display, in the header and the footer.
import { BOOKING_URL, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF, NAV_LINKS } from '../../lib/marketing'

export const SITE_FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Playfair+Display:wght@700&display=swap'

export function Mark() {
  return (
    <b>
      JK<i>.</i>
    </b>
  )
}

export function SiteHeader({ current }) {
  return (
    <header>
      <div className="w">
        <a className="mark" href="/">
          <Mark />
          No Jokes Financials
        </a>
        <nav>
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} aria-current={current === l.href ? 'page' : undefined}>
              {l.label}
            </a>
          ))}
          <a href="/login">Log in</a>
          <a className="btn" href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
            Book a call
          </a>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer>
      <div className="w foot">
        <div>
          <a className="mark" href="/">
            <Mark />
            No Jokes Financials
          </a>
          <p>
            <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
            <br />
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </div>
        <nav>
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <nav>
          <a href="/#contact">Contact</a>
          <a href="/login">Log in</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </nav>
      </div>
      <div className="w">
        <span>© {new Date().getFullYear()} JK No Jokes Financials</span>
        <span>Built in Jersey. No jokes.</span>
      </div>
    </footer>
  )
}
