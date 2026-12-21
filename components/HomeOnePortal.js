// Homepage section: every tool the business already uses, brought into one
// portal. The tools stay as they are; the owner gets one screen (and
// WhatsApp) where they line up. Drawn in CSS, generic tool names only, and
// no claim about what other companies do or don't offer.

const TOOLS = [
  { name: 'Your register', note: 'Every sale and ticket' },
  { name: 'Supplier invoices', note: 'What each item cost you' },
  { name: 'QuickBooks', note: 'The books' },
  { name: 'Your phone line', note: 'Calls and follow-ups' },
]

const ROWS = [
  { label: 'Profit this week', value: '$6,480' },
  { label: 'Customers owe you', value: '$8,900' },
  { label: 'You owe suppliers', value: '$4,150' },
  { label: 'Calls to return today', value: '5' },
]

export default function HomeOnePortal() {
  return (
    <section className="m-jk-home__panel m-jk-home__panel--one" id="one-portal">
      <p className="m-jk-story__kicker">How it comes together</p>
      <h2 className="m-jk-story__title">Keep the software you have. See all of it in one place.</h2>
      <p className="m-jk-story__body">
        You don&rsquo;t switch anything and nobody retrains. I connect the tools you already run, match them
        to each other, and put the result on one screen that is yours.
      </p>

      <div className="m-jk-one" role="img" aria-label="Your register, supplier invoices, QuickBooks and phone line all feed one portal, which you can also ask on WhatsApp.">
        <ul className="m-jk-one__tools" aria-hidden="true">
          {TOOLS.map((t) => (
            <li key={t.name}>
              <strong>{t.name}</strong>
              <span>{t.note}</span>
            </li>
          ))}
        </ul>
        <div className="m-jk-one__join" aria-hidden="true">
          <span />
        </div>
        <div className="m-jk-one__portal" aria-hidden="true">
          <div className="m-jk-one__portal-head">
            <span>Your portal</span>
            <span className="m-jk-one__portal-sub">One login</span>
          </div>
          <dl>
            {ROWS.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="m-jk-one__wa">Or ask it on WhatsApp</p>
        </div>
      </div>

      <ul className="m-jk-one__points">
        <li>
          <h3>Nothing to replace</h3>
          <p>Your register, your suppliers, your books and your phone keep working the way they do today.</p>
        </li>
        <li>
          <h3>Numbers that line up</h3>
          <p>A sale is matched to what you paid for it, so the profit on your screen agrees with your books.</p>
        </li>
        <li>
          <h3>Built around your shop</h3>
          <p>You tell me what belongs on the screen. I build it, and I change it whenever you ask.</p>
        </li>
      </ul>
    </section>
  )
}
