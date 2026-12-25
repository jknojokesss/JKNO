// The header and footer every public page shares. Styles are the .nj rules in
// homeStyles.js; pages other than the homepage get them through MarketingShell.
//
// The JK. mark stays Playfair Display, in the header and the footer.
import { useState } from 'react'
import { BOOKING_URL, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF, NAV_LINKS, WHATSAPP_HREF } from '../../lib/marketing'

export const SITE_FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Playfair+Display:wght@700&display=swap'

export function Mark() {
  return (
    <b>
      JK<i>.</i>
    </b>
  )
}

export function WhatsAppButton() {
  return (
    <a className="btn wa" href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
        <path
          fill="currentColor"
          d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.59-.49-.51-.67-.52h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.83 9.83 0 0 1 6.99 2.9 9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.42z"
        />
      </svg>
      Message me on WhatsApp
    </a>
  )
}

export function SiteHeader({ current }) {
  // Phones hide the row of links, so they get a Menu button that opens the same links as a list.
  const [open, setOpen] = useState(false)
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
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="nj-menu" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close' : 'Menu'}
          </button>
          <a className="btn" href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
            Book a call
          </a>
        </nav>
      </div>
      {open && (
        <div className="menu" id="nj-menu">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} aria-current={current === l.href ? 'page' : undefined}>
              {l.label}
            </a>
          ))}
          <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">Message me on WhatsApp</a>
          <a href="/#contact" onClick={() => setOpen(false)}>Contact</a>
          <a href="/login">Log in</a>
        </div>
      )}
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
            <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer">Message me on WhatsApp</a>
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
