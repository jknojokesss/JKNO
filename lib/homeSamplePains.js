/** Homepage + gallery copy — owner question first, not industry category. */

export const SAMPLE_PAIN_BY_HREF = {
  '/demo': 'Stores sold your snacks: who still owes you?',
  '/stroud-roofing': 'Which jobs are losing money?',
  '/odell-imports': 'What’s stuck in transit vs. what you can sell?',
  '/hobart-tire': 'Which tickets actually made money this week?',
  '/gowns-on-third': 'Who still owes on a gown order?',
  '/hall-on-fulton': 'Who still owes on tonight’s wedding, and which events made money?',
  '/pruitt-staffing': 'Who do we call back today, and who fits the job that just opened?',
  '/kittredge-fence': 'Did this job make money when it closed?',
  '/ar-desk': 'Who owes you, and send statements in one click.',
  '/quimby-property-management': 'Which units are late on rent?',
  '/appliance-repair': 'Profit per job while the tech is still on site.',
  '/sba-lending': 'Who do I call back first on the pipeline?',
  '/operations-portal': 'Three companies, one login: what\'s due on the cards and do we have the cash?',
  '/colfax-auto-leasing': 'Which deals are holding my commission check?',
  '/buckle-up': 'Which deals are holding my commission check?',
  '/bayline-leasing': 'Which deals are holding my commission check?',
}

/** Four samples to try first on /demos */
export const STARTER_DEMOS = [
  { href: '/operations-portal', pain: SAMPLE_PAIN_BY_HREF['/operations-portal'], why: 'Flagship — multi-business hub' },
  { href: '/demo', pain: SAMPLE_PAIN_BY_HREF['/demo'], why: 'Consignment & store counts' },
  { href: '/colfax-auto-leasing', pain: SAMPLE_PAIN_BY_HREF['/colfax-auto-leasing'], why: 'Lease desk & funding' },
  { href: '/stroud-roofing', pain: SAMPLE_PAIN_BY_HREF['/stroud-roofing'], why: 'Job margin on big projects' },
  { href: '/hobart-tire', pain: SAMPLE_PAIN_BY_HREF['/hobart-tire'], why: 'Register matched to cost' },
]

export const DEMO_TRADE_FILTERS = [
  { id: 'all', label: 'All trades' },
  { id: 'auto', label: 'Auto & tires' },
  { id: 'trades', label: 'Contractors & trades' },
  { id: 'retail', label: 'Retail & food' },
  { id: 'import', label: 'Import & wholesale' },
  { id: 'property', label: 'Property & services' },
]

/** @param {string} href */
export function tradeTagForDemo(href) {
  if (['/hobart-tire', '/appliance-repair', '/colfax-auto-leasing', '/buckle-up', '/bayline-leasing'].includes(href)) return 'auto'
  if (['/stroud-roofing', '/kittredge-fence'].includes(href)) return 'trades'
  if (['/demo', '/gowns-on-third', '/hall-on-fulton', '/next-level-taste', '/crave-jerky', '/jerky-joy'].includes(href)) return 'retail'
  if (['/odell-imports', '/demos/wholesale'].includes(href)) return 'import'
  if (['/quimby-property-management', '/ar-desk', '/sba-lending', '/operations-portal', '/pruitt-staffing'].includes(href)) return 'property'
  return 'other'
}

/** @param {string} href @returns {string | undefined} */
export function painLineForDemo(href) {
  const line = SAMPLE_PAIN_BY_HREF[href]
  return line || undefined
}
