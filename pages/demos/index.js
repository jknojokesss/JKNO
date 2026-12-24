import MarketingShell, { PageHero } from '../../components/MarketingShell'
import DemoGalleryIndex from '../../components/DemoGalleryIndex'
import IndustryPicker from '../../components/IndustryPicker'
import { SAMPLE_COUNT } from '../../lib/sampleList'

export default function DemoGallery() {
  return (
    <MarketingShell
      title="Sample Portals | JK No Jokes"
      description="Pick your industry and open a sample owner portal built for a business like yours. Made-up names, no sign-in."
    >
      <PageHero
        kicker={`${SAMPLE_COUNT} kinds of business, no sign-in`}
        title="Pick your business."
        lead="These are examples of what I build, with made-up names and numbers. Yours is built around your software."
        align="center"
      />

      <section className="m-section" style={{ paddingTop: 0, paddingBottom: 'clamp(16px,2.5vw,28px)' }}>
        <div className="m-wrap">
          <IndustryPicker />
        </div>
      </section>

      <DemoGalleryIndex />
    </MarketingShell>
  )
}
