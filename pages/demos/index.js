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
        kicker={`${SAMPLE_COUNT} kinds of business · no sign-in`}
        title={<>Pick your industry.</>}
        lead="Tap yours to open a sample portal built for that kind of business: the software you already run, brought into one screen. Made-up names, real layouts."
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
