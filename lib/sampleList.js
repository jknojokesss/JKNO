// The one list of samples the website shows. The homepage and /demos both
// render it through components/IndustryPicker.js, so the two pages cannot
// disagree about which samples exist or where a tile leads.
//
// Before this, the homepage showed the booth industries (/try/<slug>) and
// /demos showed those plus a separate "Full builds" grid from ALL_DEMOS. A new
// full sample had to be added in two places, and the same kind of business
// could lead to two different samples depending on which page you were on.
//
// Rules:
// - One tile per kind of business.
// - Where a full sample page exists for a booth industry, the tile opens the
//   full sample (FULL_FOR_BOOTH). The booth page stays reachable by its URL.
// - Full samples with no booth industry get a tile of their own (FULL_ONLY).
// - To add a sample, add it here and nowhere else.

import { TRY_INDUSTRIES } from './tryIndustries'
import { trySampleHref } from './trySamples'

const svg = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="square"><path d="${d}"/></svg>`

// booth slug -> the full sample that replaces it in the list
const FULL_FOR_BOOTH = {
  'real-estate': { href: '/quimby-property-management', name: 'Real estate / Property', hook: 'Rent collected, unit by unit' },
  roofing: { href: '/stroud-roofing', name: 'Roofing', hook: 'Profit on every job' },
  'car-leasing': { href: '/colfax-auto-leasing', name: 'Car sales / Leasing', hook: 'Every deal and its commission' },
  'auto-repair': { href: '/hobart-tire', name: 'Tires / Auto repair', hook: 'Profit on every ticket' },
}

const FULL_FIRST = [
  {
    slug: 'simcha-hall',
    href: '/hall-on-fulton',
    name: 'Event venue / Caterer',
    hook: 'Every event, deposit and balance',
    icon: svg('M4 5h16v15H4z M4 10h16 M8 3v4 M16 3v4 M8 14h3 M13 14h3 M8 17h3'),
  },
  {
    slug: 'staffing-crm',
    href: '/pruitt-staffing',
    name: 'Staffing / Recruiting',
    hook: 'Who fits the job that just opened',
    icon: svg('M9 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 21v-5a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v5 M17 8l2 2 4-4'),
  },
]

const FULL_ONLY = [
  {
    slug: 'consignment',
    href: '/demo',
    name: 'Consignment / Store accounts',
    hook: 'What sold on every shelf',
    icon: svg('M4 9h16v11H4z M4 9l2-5h12l2 5 M9 20v-6h6v6'),
  },
  {
    slug: 'import',
    href: '/odell-imports',
    name: 'Import / Distribution',
    hook: 'In transit or ready to sell',
    icon: svg('M3 16h18l-2 4H5z M6 16V9h12v7 M9 9V5h6v4 M12 5V3'),
  },
  {
    slug: 'gowns',
    href: '/gowns-on-third',
    name: 'Gowns / Custom orders',
    hook: 'Every order, fitting and deposit',
    icon: svg('M9 3l3 4 3-4 M12 7l-6 14h12z M8.5 14h7'),
  },
  {
    slug: 'appliance-repair',
    href: '/appliance-repair',
    name: 'Appliance repair',
    hook: 'Profit per open ticket',
    icon: svg('M6 3h12v18H6z M6 8h12 M9 5.5h2 M12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'),
  },
  {
    slug: 'home-repair',
    href: '/wickham-home-repair',
    name: 'Home repair / Handyman',
    hook: 'Run the day from WhatsApp',
    icon: svg('M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6'),
  },
  {
    slug: 'fencing',
    href: '/kittredge-fence',
    name: 'Fencing / Trade crews',
    hook: 'Crew logs on the right job',
    icon: svg('M5 21V7l2-3 2 3v14 M11 21V7l2-3 2 3v14 M17 21V7l2-3 2 3v14 M3 11h18 M3 16h18'),
  },
  {
    slug: 'lending',
    href: '/sba-lending',
    name: 'Business lending',
    hook: 'Who to call back first',
    icon: svg('M3 9l9-5 9 5 M5 9v9 M9.5 9v9 M14.5 9v9 M19 9v9 M3 20h18'),
  },
  {
    slug: 'collections',
    href: '/ar-desk',
    name: 'Customer statements',
    hook: 'Send every statement at once',
    icon: svg('M3 6h18v12H3z M3 7l9 6 9-6'),
  },
  {
    slug: 'multi-business',
    href: '/operations-portal',
    name: 'More than one business',
    hook: 'All your companies, one login',
    icon: svg('M3 4h7v7H3z M14 4h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'),
  },
]

const booth = TRY_INDUSTRIES.filter((it) => it.slug !== 'other').map((it) =>
  FULL_FOR_BOOTH[it.slug] ? { ...it, ...FULL_FOR_BOOTH[it.slug] } : { ...it, href: trySampleHref(it.slug) },
)
const other = TRY_INDUSTRIES.filter((it) => it.slug === 'other').map((it) => ({ ...it, href: trySampleHref(it.slug) }))

export const SAMPLE_TILES = [...FULL_FIRST, ...booth, ...FULL_ONLY, ...other]

// Kinds of business with a sample, not counting the "Something else" tile.
export const SAMPLE_COUNT = SAMPLE_TILES.length - other.length
