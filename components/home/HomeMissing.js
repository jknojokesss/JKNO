// What QuickBooks alone doesn't show an owner. Jonathan, Dec 28 2026: "i like
// all my things that add value that people arent getting without me. if they
// only had QB", and "tons of companies that dont know what they are missing".
//
// Both examples are things the client portals do today: a supplier invoice
// matched to a register sale, and a store's pieces sold next to pieces still on
// its shelf. The numbers are the sample's own rows (homeSample.js: ticket 1040,
// Monday's sales, Lakeside Market), so change them together.
// Say "QuickBooks alone": add-ons do pieces of this, so never "nobody else".
const PAIRS = [
  {
    who: 'In a tire shop, QuickBooks shows',
    qb: [
      ['Register sales, Nov 30', '$4,870.00'],
      ['Tire supplier bill', '$162.00'],
    ],
    got: 'You made $106 on two tires.',
    how: 'Ticket 1040. Sold for $268, cost $162.',
  },
  {
    who: 'For a snack brand, QuickBooks shows',
    qb: [['Payment, Lakeside Market', '$102.00']],
    got: '12 sold. 8 still on the shelf.',
    how: 'Lakeside Market, counted November 27.',
  },
]

export default function HomeMissing() {
  return (
    <section className="w miss num" id="missing">
      <h2>What QuickBooks alone doesn&apos;t show you.</h2>
      <p className="sub">You keep QuickBooks. I add what it&apos;s missing.</p>
      <div className="pairs">
        {PAIRS.map(({ who, qb, got, how }) => (
          <div className="pair" key={got}>
            <div>
              <h3>{who}</h3>
              <div className="qb">
                {qb.map(([what, amount]) => (
                  <p key={what}>
                    <span>{what}</span>
                    <b>{amount}</b>
                  </p>
                ))}
              </div>
            </div>
            <div className="add">
              <h3>Your portal adds</h3>
              <p className="got">{got}</p>
              <p className="how">{how}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="note">Sample. Made-up names and numbers.</p>
      <p className="sit">
        <b>You don&apos;t have to know what&apos;s missing.</b> I sit with you, see how things run, and show you what
        you&apos;re not seeing. Then I build the screen for it.
      </p>
    </section>
  )
}
