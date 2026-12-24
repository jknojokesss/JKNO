// Where each sample used to live. The samples were renamed in December 2026,
// and the old addresses are in emails already sent, so next.config.js sends
// every one of them to its new address. Never remove a line from this list.
//
// The last four were older versions of samples that now have a full page.
//
// CommonJS because next.config.js requires it.
const MOVED_SAMPLES = {
  '/riverside-tires': '/hobart-tire',
  '/harborfield-properties': '/quimby-property-management',
  '/riverfall-gowns': '/gowns-on-third',
  '/northline-global': '/odell-imports',
  '/westview-auto': '/colfax-auto-leasing',
  '/riverbend-fence': '/kittredge-fence',
  '/riverpoint-staffing': '/pruitt-staffing',
  '/riverlight-hall': '/hall-on-fulton',
  '/rivermill-market': '/lipkins-market',
  '/riverstone-roofing': '/stroud-roofing',
  '/tidewell-home-goods': '/etta-home-goods',
  '/quillfield-plumbing': '/pasko-plumbing',
  '/fernhollow-landscape': '/burdick-landscaping',
  '/copperleaf-kitchen': '/sal-and-ninas',
  '/halverton-advisors': '/hatch-moyer-advisors',
  '/larkmoor-dental': '/selby-family-dental',
  '/wrenfield-goods': '/tobins-clothing',
  '/stillbrook-distribution': '/drucker-wholesale',
  '/maplewren-academy': '/arden-street-school',
  '/ivelle-salon': '/salon-214',
  '/kindlewood-foundation': '/seventh-street-fund',
  '/hollisford-home-care': '/averill-home-care',
  '/tallowbrook-aba': '/kaplow-aba',
  '/pebblefield-therapy': '/suite-5-therapy',
  '/try/real-estate': '/quimby-property-management',
  '/try/roofing': '/stroud-roofing',
  '/try/car-leasing': '/colfax-auto-leasing',
  '/try/auto-repair': '/hobart-tire',
}

module.exports = { MOVED_SAMPLES }
