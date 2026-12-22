// Homepage section: the tools a business already runs, brought into one
// portal. It shows a real screen from the consignment sample instead of a
// diagram: the Consignment tab itself (stores, pieces out, paid, missing, owed),
// because the owner wants the homepage to show the consignment function, not
// the tire shop and not the sample's Overview. An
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
        This is the sample snack company that sells through stores on consignment. It shows what is out on the
        shelves, what the stores sold and have not paid for yet, which invoice is late and which check is due. Pieces
        that are gone from a shelf with nobody paying are counted and flagged. Every store has its own card with a
        statement, a WhatsApp message and, when the store owes you, a bill in QuickBooks.
      </p>
      <a href="/demo" className="m-jk-one__shot">
        <Image
          src="/marketing/one-portal-consignment-cards.png"
          alt="Consignment screen from the sample portal: 95 pieces out on shelves, $436 sold and not paid yet across four stores, 10 pieces missing, and a card for each store with what is on the shelf, sold and paid"
          width={1600}
          height={1640}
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
