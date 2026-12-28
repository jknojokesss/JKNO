// The homepage. It opens with the job somebody does by hand today and the
// answer to it on the same screen (home/HomeBefore.js). Then the tools a
// business already runs feed one portal, shown as a working sample for four kinds of business, then the same
// numbers by text, the CRM, the books, the list of samples and how to reach
// Jonathan.
//
// Copy rules Jonathan set: short, plain, first person. Nothing about debts,
// late payers or "who owes you" up front. No "only one" claims, no competitor
// names, no real client names. Claims stay at what is true today: books kept
// in QuickBooks, month closed, portal updated from QuickBooks every night.
import { useEffect, useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import SiteIcon from './SiteIcon'
import { useRouter } from 'next/router'
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from '../lib/marketing'
import { Mark, SiteFooter, SiteHeader, SITE_FONTS, WhatsAppButton } from './home/SiteChrome'
import HomeBefore from './home/HomeBefore'
import { HOME_CSS } from './home/homeStyles'
import { SAMPLE_COUNT } from '../lib/sampleList'
import { startHomeSample } from './home/homeSample'
import { PEOPLE, STATUSES } from './samples/riverpoint/riverpointData'

const TRADES = [
  ['/hobart-tire', 'Tires and auto repair', 'Profit on every ticket'],
  ['/hall-on-fulton', 'Event venues and catering', 'Every event, deposit and balance'],
  ['/demo', 'Consignment and store accounts', 'What sold on every shelf'],
  ['/pruitt-staffing', 'Staffing and recruiting', 'Who fits the job that just opened'],
  ['/odell-imports', 'Import and distribution', 'In transit or ready to sell'],
  ['/stroud-roofing', 'Roofing and contracting', 'Profit on every job'],
  ['/quimby-property-management', 'Real estate and property', 'Rent collected, unit by unit'],
  ['/gowns-on-third', 'Gowns and custom orders', 'Every order, fitting and deposit'],
  ['/colfax-auto-leasing', 'Car sales and leasing', 'Every deal and its commission'],
  ['/operations-portal', 'More than one business', 'All of them on one screen'],
]

// The CRM picture is the staffing sample's own list, so the two always agree.
const STAGES = STATUSES.map((name) => ({ name, people: PEOPLE.filter((p) => p.status === name) }))

// Same choices and the same /api/contact payload the homepage form has always sent.
const FORM_TRADES = [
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
const FORM_BOOKS = ['QuickBooks Online', 'QuickBooks Desktop', 'Spreadsheets, no software', 'Other software']
const EMPTY = { name: '', email: '', business: '', trade: '', quickbooks: '', message: '' }

function ContactForm() {
  const router = useRouter()
  const [form, setForm] = useState(EMPTY)
  const [state, setState] = useState('idle') // idle | sending | sent | failed
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  // /operations-portal links here with ?portfolio=1 to pre-pick the trade.
  useEffect(() => {
    if (!router.isReady) return
    if (router.query.portfolio === '1' || router.query.interest === 'portfolio') {
      setForm((f) => ({
        ...f,
        trade: FORM_TRADES[0],
        message: f.message || 'Interested in the owner portfolio sample on /operations-portal.',
      }))
    }
  }, [router.isReady, router.query.portfolio, router.query.interest])

  const ready = form.name && form.email && form.business && form.trade && form.quickbooks

  const send = async (e) => {
    e.preventDefault()
    if (!ready || state === 'sending') return
    setState('sending')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      setState(res.ok ? 'sent' : 'failed')
    } catch {
      setState('failed')
    }
  }

  if (state === 'sent') return <p className="sent">Got it. I&apos;ll be in touch.</p>

  return (
    <form className="form" onSubmit={send}>
      <label>
        Your name
        <input type="text" value={form.name} onChange={set('name')} autoComplete="name" />
      </label>
      <label>
        Email
        <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
      </label>
      <label>
        Business
        <input type="text" value={form.business} onChange={set('business')} autoComplete="organization" />
      </label>
      <label>
        Trade
        <select value={form.trade} onChange={set('trade')}>
          <option value="">Select</option>
          {FORM_TRADES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <label>
        Books today
        <select value={form.quickbooks} onChange={set('quickbooks')}>
          <option value="">Select</option>
          {FORM_BOOKS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>
      <label className="wide">
        The screen you want
        <textarea rows={3} value={form.message} onChange={set('message')} />
      </label>
      <button type="submit" className="btn" disabled={!ready || state === 'sending'}>
        {state === 'sending' ? 'Sending' : 'Send'}
      </button>
      {state === 'failed' && (
        <p className="failed" role="alert">
          That didn&apos;t send. Email {CONTACT_EMAIL} or text {CONTACT_PHONE} instead.
        </p>
      )}
    </form>
  )
}

export default function HomeNewLook({ title, description }) {
  useEffect(() => startHomeSample(), [])

  return (
    <div className="nj">
      <SiteIcon />
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://www.jknojokes.com/" key="canonical" />
        <meta property="og:url" content="https://www.jknojokes.com" />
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

      <SiteHeader />

      <main id="top">
        <div className="w hero">
          <h1>Right now, somebody in your office types the same invoice in three times.</h1>
          <HomeBefore />
          <h2>
            All the software you run. <span>One portal.</span>
          </h2>
          <div>
            <p className="lead">
              I put your register, supplier, QuickBooks and phone into one portal. Text your books on WhatsApp. Keep
              your leads and clients in a CRM. And I keep the books.
            </p>
            <div className="cta">
              <a className="btn" href="#trades">
                Open a sample portal
              </a>
              <WhatsAppButton />
            </div>
            <p className="orcall">
              Or call or text <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
            </p>
          </div>
        </div>

        {/* Everything with an id below is filled by startHomeSample(). */}
        <div className="w piece" id="how" aria-label="A sample portal and the tools that feed it">
          <div className="tabrow">
            <div className="tabs" id="tabs" role="tablist" aria-label="Kind of business" />
          </div>
          <div className="srcs" id="srcs" />
          <svg className="wires" id="wires" aria-hidden="true" />
          <div className="say">
            <p id="say" />
          </div>

          <div className="win paper">
            <aside className="rail">
              <div className="co">
                <i id="ini" />
                <b id="coname" />
              </div>
              <nav id="rnav" />
              <div className="feed">
                <h5>Feeding this portal</h5>
                <ul id="feed" />
              </div>
              <div className="kept">
                <Mark />
                <span>
                  Built and kept by
                  <br />
                  No Jokes Financials
                </span>
              </div>
            </aside>
            <div className="main">
              <div className="bar">
                <b id="ptitle" />
                <span className="day" id="pday" />
                <span className="ok">
                  <span className="day">In step with QuickBooks as of 6:12 AM</span>
                  <span className="short">QuickBooks 6:12 AM</span>
                </span>
              </div>
              <div className="open num">
                <div className="big">
                  <small id="olab" />
                  <b id="obig" />
                </div>
                <dl id="okv" />
              </div>
              <div className="viz num">
                <div className="vh">
                  <h4 id="stitle" />
                  <span id="sleg" />
                </div>
                <div id="viz" />
              </div>
              <div className="act num">
                <h4 id="tcap" />
                <ol id="act" />
              </div>
            </div>
          </div>
          <div className="cap">
            <span>Sample. Made-up businesses, names and numbers.</span>
            <Link href="/demos">All {SAMPLE_COUNT} samples</Link>
          </div>
        </div>

        <section className="w ask" id="ask">
          <div>
            <h2>Or text it.</h2>
            <p className="sub">Ask on WhatsApp. It answers from the same numbers. Comes with every portal.</p>
            <div className="qs" id="qs" />
          </div>
          <div className="chat" aria-live="polite">
            <div className="bq" id="bq" />
            <p className="from"><b>No Jokes</b> <span id="bt" /></p>
            <div className="ba" id="ba" />
            <p className="note">Sample answers.</p>
          </div>
        </section>

        <section className="w crm" id="crm">
          <h2>A CRM for your leads.</h2>
          <p className="sub">
            Every person, where they stand and who to call next. This one is a staffing office. Yours follows your own
            steps.
          </p>
          <ol className="steps">
            {STAGES.map(({ name, people }) => (
              <li key={name} className={name === 'Interviewing' ? 'on' : ''}>
                <h3>
                  {name} <em>{people.length}</em>
                </h3>
                <ul>
                  {people.map((p) => (
                    <li key={p.id}>
                      {p.name}
                      <span>{p.role}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <p className="more">
            <a href="/pruitt-staffing">Open the CRM sample</a>
          </p>
        </section>

        <section className="w state">
          <p>
            <b>Keep what you have.</b> I don&apos;t replace your register or your books. The portal reads them, and
            updates from QuickBooks every night.
          </p>
        </section>

        <section className="w books" id="books">
          <div>
            <h2>I keep the books too.</h2>
            <p className="sub">
              I do your books in QuickBooks and close each month. The portal is built off those same books, so it
              shows what QuickBooks shows.
            </p>
          </div>
          <div>
            <div
              className="stmt num"
              id="stmt"
              aria-label="A sample month: QuickBooks and the portal show the same numbers"
            />
            <p className="note">November. Sample month, made-up numbers.</p>
          </div>
        </section>

        <section className="w" id="trades">
          <h2>Pick your business.</h2>
          <p className="sub">Each opens a full sample. No sign-in.</p>
          <ul className="trades">
            {TRADES.map(([href, name, hook]) => (
              <li key={href}>
                <a href={href}>
                  <b>{name}</b>
                  <span>{hook}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="more">
            <a href="/demos">See every sample</a>
          </p>
        </section>

        <div className="endwrap" id="about">
          <div className="w end">
            <div>
              <h2>You deal with me.</h2>
              <p>I&apos;m Jonathan. I build the portal and keep the books myself. Call or text and you get me.</p>
            </div>
            <div className="tel">
              <small>Call or text</small>
              <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
              <WhatsAppButton />
            </div>
          </div>
          <div className="w write" id="contact">
            <div>
              <h3>Or write to me.</h3>
              <p>Tell me what you run today and the screen you wish you had.</p>
            </div>
            <ContactForm />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
