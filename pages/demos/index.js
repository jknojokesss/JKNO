import MarketingShell, { PageHero } from '../../components/MarketingShell'
import DemoGalleryIndex from '../../components/DemoGalleryIndex'
import IndustryPicker from '../../components/IndustryPicker'
import { TRY_INDUSTRIES } from '../../lib/tryIndustries'

export default function DemoGallery() {
  return (
    <MarketingShell
      title="Sample Portals | JK No Jokes"
      description="Pick your industry and open a sample owner portal built for a business like yours. Made-up names, no sign-in."
    >
      <PageHero
        kicker={`${TRY_INDUSTRIES.length} industries · no sign-in`}
        title={<>Pick your industry.</>}
        lead="Tap yours to open a sample portal built for that kind of business: your money, your work and your customers in one place. Made-up names, real layouts."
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
