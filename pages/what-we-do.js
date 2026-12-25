import { useRouter } from 'next/router'
import MarketingShell, { PageHero } from '../components/MarketingShell'
import { BOOKING_URL } from '../lib/marketing'

// Kept short on purpose: five things, a line or two each, then the samples.
const PARTS = [
  {
    title: 'One screen',
    lines: [
      'Profit on each ticket, job or order. What is on the shelf. What came in this week.',
      'Set up for your business, with your own login.',
    ],
  },
  {
    title: 'Your software, connected',
    lines: [
      'QuickBooks, your register, your supplier\u2019s site. You keep all of it.',
      'QuickBooks updates every night. I never move money or touch your bank logins.',
    ],
  },
  {
    title: 'Your books, kept',
    lines: [
      'I keep your QuickBooks up and close out each month.',
      'The portal and QuickBooks sit side by side, so you can see that they match.',
    ],
  },
  {
    title: 'Answers by text',
    lines: [
      'Every portal comes with a WhatsApp assistant. Ask it a question, or send a picture of a receipt.',
      'It shows you what it will save, and waits for your yes.',
    ],
  },
  {
    title: 'A CRM for your leads',
    lines: ['Every lead and client, where they stand and who to call next.'],
  },
]

export default function WhatWeDo() {
  const router = useRouter()
  return (
    <MarketingShell title="What You Get | JK No Jokes Financials" description="One portal for the software you already run, your books kept in QuickBooks, answers by text, and a CRM for your leads.">
      <PageHero
        kicker="What we build"
        title="What you get."
        lead="One portal for the software you already run. Your books kept too, if you want that."
        align="center"
      />

      <section className="m-section" style={{ paddingTop: 'clamp(28px,4vw,44px)' }}>
        <div className="m-wrap">
          {PARTS.map((p) => (
            <div key={p.title} className="wwd-part">
              <h2>{p.title}</h2>
              <div>
                {p.lines.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </div>
            </div>
          ))}
          <p className="wwd-more">
            The quickest way to get it is to open one. <a href="/demos">Pick your business</a>, or see <a href="/operations-portal">several businesses in one login</a>.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '28px' }}>
            <button type="button" className="m-btn m-btn--primary m-btn--pop" onClick={() => router.push('/#contact')}>Tell me what you run</button>
            <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="m-btn m-btn--secondary m-btn--pop">Book a call</a>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
