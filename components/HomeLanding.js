import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/router'
import { BOOKING_URL, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from '../lib/marketing'
import { HERO_SAMPLE_BARS } from '../lib/samplePortals'
import { painLineForDemo } from '../lib/homeSamplePains'
import DemoGalleryCard from './DemoGalleryCard'

const START_STEPS = [
  'Quick call: how you work today, what software never got right, and the screen you want.',
  'I connect QuickBooks and your tools, then build the portal around how you work. Not a generic login.',
  'You sign in on real data; we tune it until you trust the numbers.',
]

const ALSO = [
  {
    title: 'Your customers and follow-ups',
    body: 'Who to call back today and where each deal stands, in the same login as your numbers.',
  },
  {
    title: 'Want it different? Ask.',
    body: 'Portals come with a Request a change button. Tell me what is off or missing and I change it. Nothing is set in stone.',
  },
  {
    title: 'Checked before you see it',
    body: 'I check the books before the numbers reach your screen. If something is off, I catch it first.',
  },
  {
    title: 'The answer, every Monday',
    body: 'A short text every Monday morning: cash in the bank, what is coming in, and what needs you this week.',
  },
  {
    title: 'Ask it from your phone',
    body: 'Ask your portal a question, or tell it what happened, through the AI assistant on your phone. It reads every change back before it saves.',
  },
]

const TRADES = [
  'Multiple businesses / portfolio',
  'Tire / auto',
  'Contractor / trades',
  'Import / wholesale',
  'Retail / custom orders',
  'Property / professional services',
  'Health care / therapy',
  'Funding / lending',
  'Other',
]

const BOOKS = [
  'QuickBooks Online',
  'QuickBooks Desktop',
  'Spreadsheets, no software',
  'Other software',
]

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function HomeLanding({
  form,
  setForm,
  onSubmit,
  submitted,
  submitting,
}) {
  const router = useRouter()
  const [motionOn, setMotionOn] = useState(false)

  useEffect(() => {
    setMotionOn(true)
  }, [])

  return (
    <div className={`m-jk-home${motionOn ? ' m-jk-home--motion-on' : ''}`}>
      <header className={`m-jk-home__hero m-jk-home__hero--enter${motionOn ? ' m-jk-home__hero--motion' : ''}`} id="top">
        <p className="m-jk-home__mark" aria-hidden="true">
          JK<span className="m-jk-home__mark-dot">.</span>
        </p>
        <h1 className="m-jk-home__h1">
          Tailor-made owner portals, built around how you work.
        </h1>
        <p className="m-jk-home__lead">
          Your money, your work and your customers in one place. You tell me what you want on screen, I build it, and I change it whenever you ask.
          Keep your bookkeeper, or have me handle the books.
        </p>
        <div className="m-jk-home__hero-actions">
          <button
            type="button"
            className="m-jk-home__btn m-jk-home__btn--primary"
            onClick={() => scrollTo('samples')}
          >
            Open sample portals
          </button>
        </div>
        <p className="m-jk-home__hero-secondary">
          <button type="button" className="m-jk-home__link" onClick={() => scrollTo('contact')}>
            Tell me what you need
          </button>
          <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="m-jk-home__link">
            Book a call
          </a>
        </p>
      </header>

      <div className="m-jk-home__flow">
        <section className="m-jk-home__panel m-jk-home__panel--samples" id="samples">
          <h2 className="m-jk-story__title">Sample portals</h2>
          <p className="m-jk-story__body m-jk-story__body--tight">
            Fictitious company names. No password: click one and look around.
          </p>
          <div className="m-jk-home__demos m-jk-home__demos--lead m-jk-stagger-cards">
            {HERO_SAMPLE_BARS.map((p) => (
              <DemoGalleryCard
                key={p.href}
                href={p.href}
                biz={p.name}
                pain={painLineForDemo(p.href)}
                compact
              />
            ))}
          </div>

          <div className="m-jk-home__multi">
            <div className="m-jk-home__multi-inner">
              <a href="/operations-portal" className="m-jk-home__multi-shot">
                <Image
                  src="/marketing/operations-portal-preview.png"
                  alt="Sample owner hub with Operations Center and three business portals"
                  width={960}
                  height={540}
                  sizes="(max-width: 768px) 100vw, 520px"
                />
              </a>
              <div className="m-jk-home__multi-copy">
                <h3>Own more than one business?</h3>
                <p>
                  See the multi-business sample: a hub with an Operations Center plus three trade portals you can open
                  (fictitious data, same screens we ship on this site).
                </p>
                <a href="/operations-portal">Open multi-business sample →</a>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="m-jk-text-link"
            onClick={() => router.push('/demos')}
          >
            All samples
          </button>
        </section>

        <section className="m-jk-home__panel m-jk-home__panel--also" id="also">
          <h2 className="m-jk-story__title">More than the money side</h2>
          <p className="m-jk-story__body m-jk-story__body--tight">
            The numbers are where most owners start. The same portal can run the day-to-day too.
          </p>
          <ul className="m-jk-also">
            {ALSO.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="m-jk-home__panel m-jk-home__panel--offer" id="offer">
          <h2 className="m-jk-story__title">Built for you, not off a shelf</h2>
          <p className="m-jk-story__body">
            Every build starts with what you want: margin per ticket, jobs in progress, who still owes you. Not a template
            everyone else uses. Keep your bookkeeper or bring me the books. QuickBooks stays the books; the portal is where
            you actually look. You get me, not a ticket queue.
          </p>
          <ol className="m-jk-steps">
            {START_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            className="m-jk-text-link"
            onClick={() => router.push('/how-it-works')}
          >
            More on how it works
          </button>
        </section>

        <section className="m-jk-home__panel m-jk-home__panel--form" id="contact">
          <h2>Tell me what you need</h2>
          <p className="m-jk-home__lede">
            Your trade and the screen you wish you had. I&rsquo;ll send the closest sample or point you at{' '}
            <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
              a call
            </a>
            .
          </p>
          <p className="m-jk-home__direct">
            Rather just reach me? Call or text <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>, or email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
          {submitted ? (
            <p className="m-jk-home__lede" style={{ marginBottom: 0 }}>Got it. I&rsquo;ll be in touch.</p>
          ) : (
            <>
              {[
                { key: 'name', label: 'Your name', type: 'text', placeholder: 'Your name' },
                { key: 'email', label: 'Email', type: 'email', placeholder: 'you@yourshop.com' },
                { key: 'business', label: 'Business', type: 'text', placeholder: 'Shop name' },
              ].map(({ key, label, type, placeholder }) => (
                <label key={key} className="m-label" style={{ marginTop: key === 'name' ? 0 : 14, display: 'block' }}>
                  {label}
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  />
                </label>
              ))}

              <label className="m-label" style={{ marginTop: 14, display: 'block' }}>
                Trade
                <select
                  className="m-select"
                  value={form.trade}
                  onChange={(e) => setForm({ ...form, trade: e.target.value })}
                >
                  <option value="">Select</option>
                  {TRADES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>

              <label className="m-label" style={{ marginTop: 14, display: 'block' }}>
                Books today
                <select
                  className="m-select"
                  value={form.quickbooks}
                  onChange={(e) => setForm({ ...form, quickbooks: e.target.value })}
                >
                  <option value="">Select</option>
                  {BOOKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </label>

              <label className="m-label" style={{ marginTop: 14, display: 'block' }}>
                The screen you want
                <textarea
                  rows={3}
                  placeholder="Profit per ticket, who still owes me, jobs in progress…"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </label>

              <button
                type="button"
                className="m-btn m-btn--gold m-btn--pop"
                style={{ width: '100%', marginTop: 18 }}
                onClick={onSubmit}
                disabled={
                  submitting
                  || !form.name
                  || !form.email
                  || !form.business
                  || !form.trade
                  || !form.quickbooks
                }
              >
                {submitting ? 'Sending…' : 'Send'}
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
