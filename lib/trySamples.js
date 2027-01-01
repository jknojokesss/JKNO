// Regular links for the industry samples, e.g. /sal-and-ninas instead of
// /try/restaurant.
//
// The industry samples began as one page (public/try.html), the website copy
// of the trade-show booth. Opened as /try/<industry> it used to show the
// booth's welcome screen for a moment before the sample appeared, and the
// link itself read like a trial rather than a sample. Each sample now has
// its own address named after its invented business, like the full
// samples (/stroud-roofing, /hall-on-fulton).
//
// next.config.js reads this to send the old /try/<industry> link to it, so
// links already emailed keep working.
// public/try.html carries the same names in its own list (JK_NAMED); change
// both together.
//
// Not here on purpose: real-estate, roofing, car-leasing and auto-repair have
// a full sample page of their own (lib/sampleList.js), and "other" has no
// business name. Those stay at /try/<industry>.
//
// CommonJS because next.config.js requires it.
const TRY_SAMPLE_PATHS = {
  ecommerce: '/etta-home-goods',
  'plumbing-hvac': '/pasko-plumbing',
  contractor: '/brannock-builders',
  landscaping: '/burdick-landscaping',
  restaurant: '/sal-and-ninas',
  'professional-services': '/hatch-moyer-advisors',
  'medical-dental': '/selby-family-dental',
  retail: '/tobins-clothing',
  wholesale: '/drucker-wholesale',
  'school-daycare': '/arden-street-school',
  salon: '/salon-214',
  nonprofit: '/seventh-street-fund',
  'home-care': '/averill-home-care',
  'aba-therapy': '/kaplow-aba',
  'speech-ot-pt': '/suite-5-therapy',
  'mca-funding': '/calloway-funding',
  'mca-broker': '/sorrell-brokerage',
}

// Every one of them has outgrown the shared page and has its own (pages/<name>.js; all but the contractor are built by
// components/Workbench.js). The addresses stay in the list above so old /try/<industry> links and the tiles still
// find them; they are only left out of what try.html serves, which is now just /try, /try/other and the booth's copies.
// To serve one from try.html again, leave its address out of this list.
const OWN_PAGE = Object.values(TRY_SAMPLE_PATHS)
const SHARED_PATHS = Object.fromEntries(Object.entries(TRY_SAMPLE_PATHS).filter(([, address]) => !OWN_PAGE.includes(address)))

// Where a sample for this industry lives.
const trySampleHref = (slug) => TRY_SAMPLE_PATHS[slug] || `/try/${slug}`

module.exports = { TRY_SAMPLE_PATHS, SHARED_PATHS, trySampleHref }
