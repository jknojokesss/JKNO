// One hungry line per sample portal — marketing + demo lobby. Fictitious companies only.

/** @type {Record<string, { hook: string, next?: string, nextLabel?: string }>} */
export const DEMO_HOOKS = {
  '/demo': {
    hook: 'Which store owes you for the shelf you never got paid for?',
    next: '/stroud-roofing',
    nextLabel: 'Stroud & Sons Roofing',
  },
  '/stroud-roofing': {
    hook: 'Which job bled margin before the crew packed up?',
    next: '/odell-imports',
    nextLabel: 'Odell Imports',
  },
  '/odell-imports': {
    hook: 'What did that container actually cost by the time it landed?',
    next: '/gowns-on-third',
    nextLabel: 'Gowns on Third',
  },
  '/gowns-on-third': {
    hook: 'Who still owes a balance on a dress that ships Saturday?',
    next: '/hobart-tire',
    nextLabel: 'Hobart Tire',
  },
  '/hobart-tire': {
    hook: 'What did yesterday’s tickets really make after tire cost?',
    next: '/kittredge-fence',
    nextLabel: 'Kittredge Fence Co.',
  },
  '/kittredge-fence': {
    hook: 'Did Monday’s crew hit the right job code before payroll?',
    next: '/quimby-property-management',
    nextLabel: 'Quimby',
  },
  '/quimby-property-management': {
    hook: 'Who’s late — and which owner statement is still draft?',
    next: '/ar-desk',
    nextLabel: 'AR desk',
  },
  '/ar-desk': {
    hook: 'Send the statement batch without opening QuickBooks.',
    next: '/appliance-repair',
    nextLabel: 'Appliance repair',
  },
  '/appliance-repair': {
    hook: 'Parts on the truck vs. parts on the P&L — same ticket?',
    next: '/sba-lending',
    nextLabel: 'Trask Business Loans',
  },
  '/sba-lending': {
    hook: 'Fees earned this quarter without a loan servicing stack.',
    next: '/demo',
    nextLabel: 'Zelnick Snack Co.',
  },
  '/hall-on-fulton': {
    hook: 'Tonight’s wedding still owes a balance. Did anyone notice?',
    next: '/gowns-on-third',
    nextLabel: 'Gowns on Third',
  },
  '/pruitt-staffing': {
    hook: 'A client sent a job last night. Who fits it, and did anyone text them?',
    next: '/quimby-property-management',
    nextLabel: 'Quimby Property Management',
  },
  '/demos/auto-repair': {
    hook: 'Shelf stock or job COGS — tagged before month-end.',
    next: '/demos/hvac',
    nextLabel: 'HVAC sample',
  },
  '/demos/wholesale': {
    hook: 'Route accounts and invoices that still tie to the GL.',
    next: '/demo',
    nextLabel: 'Zelnick Snack Co.',
  },
}

export function getDemoHook(href) {
  const meta = DEMO_HOOKS[href]
  if (meta) return meta
  return {
    hook: 'Walk it like you own the place — then imagine your name on the tab.',
    next: '/demos',
    nextLabel: 'All samples',
  }
}

