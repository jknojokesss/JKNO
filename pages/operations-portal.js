import SampleHead from '../components/SampleHead'
import OperationsPortalSample from '../components/OperationsPortalSample'

// Rendered on the server, including which screen was asked for. It used to load
// only in the browser, so a first visit sat on "Loading sample" before anything
// appeared, and a link to the Operations Center flashed the wrong screen.
export function getServerSideProps({ query }) {
  return { props: { desk: query.desk === 'operations' ? 'operations' : 'hub' } }
}

export default function OperationsPortalPage({ desk }) {
  return (
    <>
      <SampleHead
        title="Three businesses, one login | Owner portal sample"
        description="Sample portal for an owner with several businesses: a tire shop, a property manager and a roofer, plus one cash picture across all of them. Made-up names."
        path="/operations-portal"
      />
      <OperationsPortalSample desk={desk} />
    </>
  )
}
