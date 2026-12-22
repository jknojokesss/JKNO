// ── What we build, as the website tells it ───────────────────────────────
// Shared so the homepage and /what-we-do cannot drift apart: the homepage
// shows the three headings and the item names only (it got too long to
// scroll once every item carried its description), and /what-we-do renders
// the same rows in full with their tags.
//
// `tag` is an internal note, not rendered anywhere. It was a LIVE/DEMO badge
// on the page, which amounted to advertising which features were only demos.

export const BUILD_STACK = [
  {
    kicker: 'Bookkeeping',
    title: 'Books done for you, answers on WhatsApp',
    blurb: 'I keep the books. Every bookkeeping client gets a WhatsApp assistant that answers from them, so you are never waiting on a report.',
    items: [
      { t: 'Bookkeeping by a person', d: 'Your QuickBooks kept up and checked by me, month after month. You get me, not a ticket queue.', tag: 'LIVE' },
      { t: 'Ask about your money', d: 'Text a question: what did I make this month, who owes me, who do I owe. The answer comes from your own books in seconds, at any hour.', tag: 'LIVE' },
      { t: 'Send a receipt, bill or check', d: 'Take a picture and send it. The assistant reads it back to you and saves it to QuickBooks when you say yes.', tag: 'LIVE' },
      { t: 'Nothing saves without your yes', d: 'It shows you what it is about to record first. Change your mind and it takes back what it saved.', tag: 'LIVE' },
      { t: 'No app, no login', d: 'It lives in WhatsApp, on the phone you already carry.', tag: 'LIVE' },
    ],
  },
  {
    kicker: 'Connections',
    title: 'What it connects to',
    blurb: 'QuickBooks, your register, your suppliers and your bank. I build the connections, and they update every night.',
    items: [
      { t: 'QuickBooks Online, both directions', d: 'Your profit and loss, balance sheet and every transaction come in each night. Month-end entries go back into QuickBooks for you.', tag: 'LIVE' },
      { t: 'Cash registers', d: 'Every ticket and line item synced each night: items, sizes, and mix your register never sends to QuickBooks on its own.', tag: 'LIVE' },
      { t: 'Distributor & vendor portals', d: 'One click on your supplier\u2019s site pulls unit cost and PO number into your books. Stock orders vs. same-day jobs classified automatically.', tag: 'LIVE' },
      { t: 'Bank & card activity', d: 'Sorted into the right buckets: business spending, loans, and the owner\u2019s personal, so your profit number means something.', tag: 'LIVE' },
      { t: 'Invoice email & payment links', d: 'Statements and invoices go out from your address, with card or bank checkout when you want them.', tag: 'LIVE' },
    ],
  },
  {
    kicker: 'Dashboard',
    title: 'Screens for how you run',
    blurb: 'Margin per ticket, inventory on hand, who still owes you: the screens QuickBooks doesn\u2019t ship.',
    items: [
      { t: 'Profit per ticket, job, or order', d: 'Revenue, cost, and margin on every sale, matched back to what you actually paid for that item or that day\u2019s work.', tag: 'LIVE' },
      { t: 'Inventory that matches your books', d: 'What you bought, when, and what it cost, used up oldest first. The cost of what you sold is ready to post at month-end, and the dollars match QuickBooks.', tag: 'LIVE' },
      { t: 'Financials vs. QuickBooks', d: 'Your portal and the official QuickBooks statement on the same screen. If they don\u2019t match, you see it. Not a surprise at tax time.', tag: 'LIVE' },
      { t: 'Your own login', d: 'Each login sees only its own company\u2019s books, nobody else\u2019s.', tag: 'LIVE' },
      { t: 'Ask a question', d: 'Type it in plain English. The answer comes from your books, computed, not generated.', tag: 'LIVE' },
    ],
  },
  {
    kicker: 'By trade',
    title: 'Portals by trade',
    blurb: 'Each demo started as one owner\u2019s mess. Yours gets wired the same way, not a template.',
    items: [
      { t: 'Multi-business owner hub', d: 'One Operations Center for cash across all your companies; each company opens its own portal.', tag: 'DEMO', href: '/operations-portal' },
      { t: 'Simcha hall & catering', d: 'Every event on one calendar: who still owes before the wedding, what each event kept after food and staff, and the answers on WhatsApp.', tag: 'DEMO', href: '/riverlight-hall' },
      { t: 'Staffing agency CRM', d: 'Every candidate and open job on one board: who to call back, who fits the job that just came in, texts from the office line, and the placement fees still owed.', tag: 'DEMO', href: '/riverpoint-staffing' },
      { t: 'Property management', d: 'Who paid rent, who is late and what happens next, and owner statements ready on the 1st for every unit.', tag: 'DEMO', href: '/harborfield-properties' },
      { t: 'Import & distribution', d: 'Every order from factory to shelf, with freight and duty added in so you know what each item really cost.', tag: 'DEMO', href: '/northline-global' },
      { t: 'Wholesale & route accounts', d: 'Create an invoice per store, email the PDF, mark paid, and keep QuickBooks in sync without re-keying.', tag: 'DEMO', href: '/demos/wholesale' },
      { t: 'Consignment store accounts', d: 'Units out per partner, sell-through, and what each store still owes, matched to QuickBooks at month-end.', tag: 'DEMO', href: '/demo' },
      { t: 'Custom order retail', d: 'Deposits, alterations, pickup dates, and balances on every order. Owner and floor staff on different screens, same data.', tag: 'DEMO', href: '/riverfall-gowns' },
      { t: 'Field crew log', d: 'The crew logs a day from a phone in ten seconds. It lands in QuickBooks already coded to the job.', tag: 'DEMO', href: '/riverbend-fence' },
      { t: 'Commercial job margin', d: 'What you have earned but not billed, money held back until the job closes, and jobs drifting off budget, flagged while the job is still open.', tag: 'DEMO', href: '/riverstone-roofing' },
      { t: 'Repair shop job board', d: 'Open tickets, parts, labor, and profit per repair order updating as the day moves.', tag: 'DEMO', href: '/appliance-repair' },
      { t: 'Lending & deal pipeline', d: 'Every deal from first call to funded, and the fees you earned, on one screen.', tag: 'DEMO', href: '/sba-lending' },
    ],
  },
  {
    kicker: 'Month-end',
    title: 'Month-end, handled',
    blurb: 'I don\u2019t hand off a dashboard and disappear. Everything keeps updating, and each month gets closed out properly.',
    items: [
      { t: 'Month-end inventory entry', d: 'The cost of what you sold, worked out from your purchases and drafted for you to review and post.', tag: 'LIVE' },
      { t: 'Statements desk', d: 'Reads open invoices out of QuickBooks and sends every statement in one pass, from your own email address.', tag: 'LIVE', href: '/ar-desk' },
      { t: 'Team statements portal', d: 'Your customer-service team logs in, sees only what your customers owe you, and sends statements without touching admin tools.', tag: 'LIVE' },
      { t: 'Buyer package & cash flow', d: 'True yearly earnings with one-time costs taken out, plus a 13-week cash forecast with held-back money and slow insurance claims in their own column. Print-ready.', tag: 'DEMO', href: '/riverstone-roofing' },
    ],
  },
]

// Four product shapes prospects map to — used on /demos and /what-we-do.
export const SERVICE_PACKAGES = [
  {
    title: 'Owner portfolio',
    blurb: 'Several businesses, one login: what is due on the cards and whether you have the cash.',
    href: '/operations-portal',
  },
  {
    title: 'Operating margin',
    blurb: 'Every sale matched to what you paid for it, so you see profit per sale while the month is still open.',
    href: '/riverside-tires',
  },
  {
    title: 'Distribution & inventory',
    blurb: 'Freight and duty added into every order, so you see the real margin and a shelf count that matches your books.',
    href: '/northline-global',
  },
  {
    title: 'Consignment & packaged goods',
    blurb: 'Units out by store, who paid, what is still on the shelf: direct and wholesale in one login.',
    href: '/demo',
  },
  {
    title: 'Job profit',
    blurb: 'Which jobs are winning or losing while they are still open: cash, billing, and a buyer-ready package on big projects.',
    href: '/riverstone-roofing',
  },
]

// Short labels for the homepage “who we build for” strip. No client names.
// Each row maps to a product shape we actually build (pipes + portal + month-end).
export const BUSINESS_TYPES = [
  { label: 'Multi-business owners', detail: 'One hub login: each shop on QuickBooks, books & cash across entities' },
  { label: 'Repair & tire shops', detail: 'Register + distributor cost: gross per ticket, inventory that ties to QBO' },
  { label: 'Route & wholesale', detail: 'Per-store margin, invoicing, AR, not just monthly revenue' },
  { label: 'Import & distribution', detail: 'PO → landed cost → margin per order; bins and layers, not one COGS %' },
  { label: 'Consignment & packaged goods', detail: 'Units out by partner, collections, direct vs. wholesale in one close' },
  { label: 'Contractors & trades', detail: 'Job cost, crew log, WIP / retainage on bigger commercial work' },
  { label: 'Made-to-order retail', detail: 'Deposits, queue, balances: owner and floor on different screens' },
  { label: 'Property managers', detail: 'Rent roll, delinquency, owner statements from the same books' },
  { label: 'Brokers & lenders', detail: 'Pipeline and fees on one screen: books stay in QuickBooks' },
]

