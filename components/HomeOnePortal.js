// Homepage section: the tools a business already runs, brought into one
// portal. It shows a real screen from the tire shop sample instead of a
// diagram, and says in plain sentences where each column comes from. An
// earlier version drew boxes feeding a card with three blurb columns under
// it; the owner called it AI slop, so keep this one to a heading, a few
// sentences and the screenshot. No claims about what other companies offer.

import Image from 'next/image'

export default function HomeOnePortal() {
  return (
    <section className="m-jk-home__panel m-jk-home__panel--one" id="one-portal">
      <h2 className="m-jk-story__title">Keep the software you have. See all of it in one place.</h2>
      <p className="m-jk-story__body">
        You don&rsquo;t switch anything and nobody retrains. Your register, your supplier invoices, your books and
        your phone keep working the way they do today. I connect them and build one screen out of them, the way you
        want to look at it.
      </p>
      <p className="m-jk-story__body m-jk-one__second">
        This is the sample tire shop. The sale comes from the register. The cost comes from the supplier&rsquo;s
        invoice for that tire. The profit is worked out per ticket, and the totals agree with QuickBooks.
      </p>
      <a href="/riverside-tires" className="m-jk-one__shot">
        <Image
          src="/marketing/one-portal-orders.png"
          alt="Orders screen from the sample tire shop portal: each ticket shows the sale, the cost, the profit and the margin"
          width={1600}
          height={933}
          sizes="(max-width: 900px) 100vw, 780px"
        />
      </a>
      <p className="m-jk-one__cap">
        Sample screen with made-up numbers. <a href="/riverside-tires">Open it and click around</a>, or pick your own
        kind of business below.
      </p>
    </section>
  )
}
