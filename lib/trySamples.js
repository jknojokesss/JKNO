// Regular links for the industry samples, e.g. /copperleaf-kitchen instead of
// /try/restaurant.
//
// The industry samples all live in one page (public/try.html), which is the
// website copy of the trade-show booth. Opened as /try/<industry> it used to
// show the booth's welcome screen for a moment before the sample appeared,
// and the link itself read like a trial rather than a sample. Each sample now
// has its own address named after its invented business, like the full
// samples (/riverstone-roofing, /riverlight-hall).
//
// next.config.js reads this to serve each address from try.html and to send
// the old /try/<industry> link to it, so links already emailed keep working.
// public/try.html carries the same names in its own list (JK_NAMED); change
// both together.
//
// Not here on purpose: real-estate, roofing, car-leasing and auto-repair have
// a full sample page of their own (lib/sampleList.js), and "other" has no
// business name. Those stay at /try/<industry>.
//
// CommonJS because next.config.js requires it.
const TRY_SAMPLE_PATHS = {
  ecommerce: '/tidewell-home-goods',
  'plumbing-hvac': '/quillfield-plumbing',
  contractor: '/brannock-builders',
  landscaping: '/fernhollow-landscape',
  restaurant: '/copperleaf-kitchen',
  'professional-services': '/halverton-advisors',
  'medical-dental': '/larkmoor-dental',
  retail: '/wrenfield-goods',
  wholesale: '/stillbrook-distribution',
  'school-daycare': '/maplewren-academy',
  salon: '/ivelle-salon',
  nonprofit: '/kindlewood-foundation',
  'home-care': '/hollisford-home-care',
  'aba-therapy': '/tallowbrook-aba',
  'speech-ot-pt': '/pebblefield-therapy',
  'mca-funding': '/calloway-funding',
  'mca-broker': '/sorrell-brokerage',
}

// Where a sample for this industry lives.
const trySampleHref = (slug) => TRY_SAMPLE_PATHS[slug] || `/try/${slug}`

module.exports = { TRY_SAMPLE_PATHS, trySampleHref }
