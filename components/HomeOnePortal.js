// Homepage section: the tools a business already runs, brought into one
// portal. It shows a real screen from the consignment sample instead of a
// diagram, and says in plain sentences where the numbers come from. (It first
// showed the tire shop's Orders screen; the owner said consignment is the
// stronger one.) An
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
        This is the sample snack company that sells through stores on consignment. The store counts, the online
        shop, QuickBooks and the phone line all land on one screen. Matching them against each other is how it finds
        the store that is short 7 pieces, and you can ask it the same thing on WhatsApp.
      </p>
      <a href="/demo" className="m-jk-one__shot">
        <Image
          src="/marketing/one-portal-consignment.png"
          alt="Overview screen from the sample consignment portal: store counts, online shop, QuickBooks and phone line on one screen, with what needs attention today and a WhatsApp answer"
          width={1600}
          height={1093}
          sizes="(max-width: 900px) 100vw, 780px"
        />
      </a>
      <p className="m-jk-one__cap">
        Sample screen with made-up numbers. <a href="/demo">Open it and click around</a>, or pick your own
        kind of business below.
      </p>
    </section>
  )
}
