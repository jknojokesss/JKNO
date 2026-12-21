import { useRouter } from 'next/router'
import { BOOKING_URL } from '../lib/marketing'

// The closing call to action under the sample list on /demos. The list itself
// is components/IndustryPicker.js (one list, shared with the homepage).
export default function DemoGalleryIndex() {
  const router = useRouter()
  return (
    <>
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
