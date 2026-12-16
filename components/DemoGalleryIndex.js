import { useRouter } from 'next/router'
import { ALL_DEMOS } from '../lib/industryDemos'
import { painLineForDemo } from '../lib/homeSamplePains'
import DemoGalleryCard from './DemoGalleryCard'
import { BOOKING_URL } from '../lib/marketing'

// The deeper samples ("Full builds"). The quick per-industry samples sit above
// this on /demos (IndustryPicker -> /try/<slug>). The old trade filter chips and
// "Start here" row were dropped: with 12 builds they mostly led to near-empty lists.
export default function DemoGalleryIndex() {
  const router = useRouter()
  return (
    <>
      <section className="m-section" style={{ paddingTop: 'clamp(24px,3vw,40px)' }}>
        <div className="m-wrap">
          <h2 className="m-h2" style={{ marginBottom: 6 }}>Full builds</h2>
          <p className="m-about-p" style={{ marginTop: 0, marginBottom: 16, maxWidth: '42rem' }}>
            Deeper samples, each built out for one kind of business, including one owner with several businesses under
            one login.
          </p>
          <div className="m-demo-grid m-demo-grid--gallery">
            {ALL_DEMOS.map((d) => (
              <DemoGalleryCard
                key={d.href}
                href={d.href}
                biz={d.biz}
                pain={painLineForDemo(d.href) || undefined}
                compact
                featured={d.href === '/operations-portal'}
                featuredLabel="Multi-business"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="m-cta-slab">
        <div className="m-wrap m-cta-slab__inner">
          <h2 className="m-h2 m-cta-slab__title">Want this on your name and your data?</h2>
          <p className="m-cta-slab__lead">Describe the screen in your head. I&rsquo;ll show you the closest sample or sketch yours first.</p>
          <div className="m-cta-slab__actions">
            <button type="button" className="m-btn m-btn--primary m-btn--pop" onClick={() => router.push('/#contact')}>Tell me what you need</button>
            <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="m-btn m-btn--secondary m-btn--pop-dark">Book a call</a>
          </div>
        </div>
      </section>
    </>
  )
}
