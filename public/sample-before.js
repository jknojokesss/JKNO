/* What a stranger sees first on a sample: the job as it is done by hand today, in plain words, then the same job in the portal.

   One entry per sample, by its address. No entry, no popup. Two kinds of pages use this file:
   - the shared samples in public/try.html load it as a script (lib/sampleText.js puts it inside the page),
   - the samples with their own page get it from components/SampleBefore.js.
   It started as one entry inside try.html, for the distributor. With thirty samples and two kinds of pages it moved here,
   so there is one popup to look after.

   Writing an entry:
   - Pick a small annoyance everybody in that trade knows, and a job the sample visibly takes care of. If the sentence would
     fit another trade, it is the wrong sentence. Keep it about work, never about debts or late payers.
   - now / then: the two sentences. then starts with "In your portal," and the popup puts "The solution:" in front. go: the button.
   - paper: what is being copied from. [caption, line, line...]. A line starting with "-" is left out on phones.
   - form: what is being filled in by hand. [caption, row, row...]. A cell starting with "~" stays empty until "Show me"
     fills it in; every entry ends on one. A row starting with "=" has a plain label in front ("=Brisket").
     The form stops partway through, which is the point, but always between boxes: when it stopped inside a number
     ("$41" of "$418.00"), Jonathan read it as a wrong number.
   - to: the screen that waits behind the popup (a screen number in try.html, the tab's name on a page of its own).
   - find: the card it leads to. A selector, or [selector, words it holds...]. tap: it opens when tapped, so "Show me" opens it
     (a selector if only part of it can be tapped). opens: the line to outline on
     the screen that tap opens. up: the outline goes around the box the card sits in. */
(function (root, make) {
  var api = make()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.JK_BEFORE = api
})(typeof self !== 'undefined' ? self : this, function () {
  var CARD = '#page .qw'
  var ENTRIES = {
    'drucker-wholesale': {
      now: 'Right now, a store emails an order and somebody in your office types it all in again.',
      then: 'In your portal, the order is already filled in. You look it over and tap once.',
      paper: ['Email from Morrow Mart', 'Hi, for Thursday please:', '40 cases spring water<br>25 cases potato chips<br>10 cases paper cups', '-Thanks!'],
      form: ['New order, Morrow Mart', ['40', 'Spring water'], ['25', 'Potato chips'], ['~10', '~Paper cups']],
      to: 15, find: CARD,
    },
    'sal-and-ninas': {
      now: 'Right now, somebody holds this week’s meat bill next to last week’s to see what went up.',
      then: 'In your portal, the prices that went up are already marked, with the dishes that use them.',
      paper: ['Meat bill, this week', 'Ground beef, $5.55 a pound<br>Brisket, $8.88 a pound<br>Sausage, $4.80 a pound'],
      form: ['Last week’s prices', ['=Ground beef', '$5.00'], ['=Brisket', '$8.00'], ['=Sausage', '~$4.80']],
      to: 15, find: CARD,
    },
    'tobins-clothing': {
      now: 'Right now, somebody walks the floor with a clipboard to see what’s running low.',
      then: 'In your portal, what’s running low is already on the list, with the reorder written.',
      paper: ['On the clipboard', 'Leather belt, 12 left<br>Dress shirt, plenty<br>Leather gloves, plenty'],
      form: ['Email to the belt vendor', ['=Item', 'Leather belt'], ['=How many', '300'], ['=Terms', '~Same as last']],
      to: 15, find: CARD,
    },
    'brannock-builders': {
      now: 'Right now, sending a draw means digging up the percent done, the last bill and the job photos.',
      then: 'In your portal, the draw is already put together. You look it over and send it.',
      paper: ['Where it all is', 'Percent done: the job software<br>Last bill: QuickBooks<br>Photos: the super’s phone'],
      form: ['Next draw, Okafor', ['=Work done', '$279,600'], ['=Billed already', '$210,000'], ['=This draw', '~$69,600']],
      to: 'Today', find: ['.kf-r', 'Next draw, Okafor addition'], tap: '.kf-b', opens: ['.kf-kv', 'This draw', '$69,600'],
    },
    'operations-portal': {
      now: 'Right now, checking on each business means another program and another password.',
      then: 'In your portal, one login shows you all of them.',
      paper: ['This morning’s rounds', 'Tire shop: the register<br>Property: the rent program<br>Roofing: the job software'],
      form: ['Sign in, 2 of 3', ['=Program', 'Rent payments'], ['=Name', 'owner'], ['=Password', '~••••••••']],
      find: '.op-boxes', skip: 'desk',
    },
    'odell-imports': {
      now: 'Right now, somebody adds up three different bills to know what a shipment really cost you.',
      then: 'In your portal, freight and duty are already added in, so you see the real cost.',
      paper: ['Shipment PO-2841', 'Factory bill, $48,200<br>Freight bill, $2,950<br>Customs bill, $1,690'],
      form: ['Cost sheet', ['=Factory', '$48,200'], ['=Freight', '$2,950'], ['=Duty', '~$1,690']],
      to: 'Purchase orders', find: ['tr,.ph-list>*', 'PO-2841'],
    },
    'etta-home-goods': {
      now: 'Right now, an Amazon payout comes in short and somebody goes line by line to find out why.',
      then: 'In your portal, the difference is already found, with what each piece is for.',
      paper: ['Amazon payout, Dec 3', '$1,850 less than the orders<br>Which fee was it?<br>Which order was it?'],
      form: ['Going line by line', ['=Storage fee', '$1,240'], ['=Refund', '$610'], ['=Left to find', '~$0']],
      to: 15, find: CARD,
    },
    'pasko-plumbing': {
      now: 'Right now, the tech writes up the call on a slip and the office types the bill from it.',
      then: 'In your portal, the bill is ready when the tech is done. You look it over and send it.',
      paper: ['Mike’s slip, no heat', 'Service call<br>2 hours labor<br>Ignitor, flame sensor'],
      form: ['Bill for Ortiz', ['=Service call', '$120'], ['=Labor', '$290'], ['=Parts', '~$140']],
      to: 'Today', find: ['.kf-r', 'Bill for Elena Ortiz'], tap: '.kf-b', opens: ['.kf-kv', 'The bill', '$550'],
    },
    'burdick-landscaping': {
      now: 'Right now, a new customer calls and somebody pulls out the map to see which day you’re nearby.',
      then: 'In your portal, the new stop is already matched to the day your truck is in the area.',
      paper: ['On the map', 'Tuesday, near Ashford<br>Thursday, near Delgado<br>Friday, other side of town'],
      form: ['New customer, Delgado', ['=Service', 'Weekly'], ['=Best day', 'Thursday'], ['=Room', '~2 open stops']],
      to: 15, find: CARD,
    },
    'hatch-moyer-advisors': {
      now: 'Right now, at the end of the month everybody tries to remember what they worked on, so the bill can go out.',
      then: 'In your portal, the hours are already on the bill, client by client.',
      paper: ['Notes on the desk', 'Castellane, year-end, long<br>Castellane, payroll thing<br>Castellane, bank called'],
      form: ['Bill for Castellane', ['=Year-end', '3 hours'], ['=Payroll', '2 hours'], ['=Bank call', '~45 minutes']],
      to: 15, find: CARD,
    },
    'selby-family-dental': {
      now: 'Right now, a claim comes back and somebody digs through the chart to write the appeal.',
      then: 'In your portal, the appeal is already written, with the authorization and the visit notes attached.',
      paper: ['Letter from the insurance', 'Visit on Nov 14<br>Not approved<br>Authorization missing'],
      form: ['Appeal letter', ['=Visit', 'Nov 14'], ['=Authorization', '44718'], ['=Notes', '~Attached']],
      to: 15, find: CARD,
    },
    'arden-street-school': {
      now: 'Right now, a parent asks about a spot and somebody pulls the class lists to count heads.',
      then: 'In your portal, the open spots are already counted, class by class.',
      paper: ['Class lists', 'Pre-1A, two pages<br>Kindergarten, two pages<br>Playgroup, one page'],
      form: ['Pre-1A', ['=Seats', '22'], ['=On the list', '20'], ['=Open', '~2']],
      to: 15, find: ['#page [data-qo]', 'Pre-1A'],
    },
    'salon-214': {
      now: 'Right now, somebody flips back through the appointment book to see who’s due for color.',
      then: 'In your portal, who’s due is already on the list, with the text written.',
      paper: ['Appointment book', 'Marchetti, color<br>Barros, balayage<br>Osei, blowout'],
      form: ['Last time in', ['=Marchetti', '7 weeks ago'], ['=Barros', '5 weeks ago'], ['=Osei', '~3 weeks ago']],
      to: 15, find: CARD,
    },
    'seventh-street-fund': {
      now: 'Right now, somebody adds up what each donor gave this year, one donor at a time, to write the receipts.',
      then: 'In your portal, every donor’s year is already added up and the receipts are written.',
      paper: ['Rosner family, 2026', 'March, $180<br>June, $360<br>September, $500'],
      form: ['Year-end receipt', ['=Donor', 'Rosner family'], ['=Total', '$1,040'], ['=Next donor', '~2 of 142']],
      to: 15, find: CARD,
    },
    'averill-home-care': {
      now: 'Right now, an aide calls out at 6 in the morning and somebody starts down the phone list.',
      then: 'In your portal, who’s free for that shift is already found, with the text written.',
      paper: ['Phone list', 'Maria, no answer<br>Ana, afternoons only<br>Rivka, not called yet'],
      form: ['Cover for Mr. Adler', ['=Shift', '8 to 2'], ['=Tried', 'Maria, Ana'], ['=Found', '~Rivka']],
      to: 15, find: CARD,
    },
    'kaplow-aba': {
      now: 'Right now, somebody opens every session, one by one, to see if the BCBA signed the note.',
      then: 'In your portal, the ones still missing a signature are already listed, with the text to the BCBA.',
      paper: ['This week’s sessions', 'Dovid K., Monday<br>Dovid K., Tuesday<br>Shira L., Tuesday'],
      form: ['Is it signed?', ['=Dovid, Monday', 'No'], ['=Dovid, Tuesday', 'No'], ['=Shira, Tuesday', '~Yes']],
      to: 15, find: CARD,
    },
    'suite-5-therapy': {
      now: 'Right now, somebody counts visits on a calendar to know when a plan of care runs out.',
      then: 'In your portal, the visits are already counted, and the note to the doctor is written.',
      paper: ['Mr. Weiss, PT', 'October, 9 visits<br>November, 8 visits<br>December, 4 visits'],
      form: ['Plan of care', ['=Approved', '24 visits'], ['=Used', '21'], ['=Left', '~3']],
      to: 15, find: CARD,
    },
    'calloway-funding': {
      now: 'Right now, a merchant asks for a payoff letter and somebody adds up every payment to get the number.',
      then: 'In your portal, the payoff number is already worked out and the letter is written.',
      paper: ['Payments, Brindle Pizza', 'October, $15,000<br>November, $4,960<br>December, $2,320'],
      form: ['Payoff letter', ['=To pay back', '$33,750'], ['=Paid so far', '$22,280'], ['=Payoff', '~$11,470']],
      to: 15, find: CARD,
    },
    'sorrell-brokerage': {
      now: 'Right now, somebody goes back through every funded deal to work out what each broker gets.',
      then: 'In your portal, each broker’s deals and commission are already added up.',
      paper: ['Funded this week', 'Monday, 2 deals<br>Tuesday, 3 deals<br>Thursday, 2 deals'],
      form: ['Commission sheet', ['=Avi, 3 deals', '$2,400'], ['=Shloimy, 2 deals', '$1,900'], ['=Moshe, 1 deal', '~$800']],
      to: 15, find: CARD,
    },
    'hall-on-fulton': {
      now: 'Right now, somebody holds the kitchen’s plate count next to the booking sheet to see if extra plates went out.',
      then: 'In your portal, the two counts are already compared, and the extra plates are ready to bill.',
      paper: ['Kitchen count, Nov 25', 'Fischer–Hirsch wedding<br>498 plates went out'],
      form: ['Booking sheet', ['=Booked', '460'], ['=Extra', '38'], ['=At $52 each', '~$1,976']],
      to: 'Balances', find: ['tr', 'Fischer–Hirsch'],
    },
    'pruitt-staffing': {
      now: 'Right now, a job comes in and somebody scrolls through every résumé to see who fits.',
      then: 'In your portal, who fits is already picked out, with the text to them written.',
      paper: ['New job, just emailed in', 'Medical receptionist<br>Freehold, days<br>$21 an hour'],
      form: ['Résumé 14 of 60', ['=Does', 'Receptionist'], ['=Lives near', 'Monmouth'], ['=Wants', '~$20 an hour']],
      to: 'Matches', find: ['*', 'Yolanda Reyes', 'Text it to Yolanda'],
    },
    'hobart-tire': {
      now: 'Right now, somebody digs up the supplier’s invoice to know what you made on a set of tires.',
      then: 'In your portal, the ticket and the tire invoice are already matched, so the profit is right there.',
      paper: ['Ticket, Dec 12', '4 × 245/70R17<br>Plus alignment<br>Sold for $620.00'],
      form: ['What did we make?', ['=Sold for', '$620.00'], ['=Tires cost', '$340.00'], ['=Profit', '~$280.00']],
      to: 'Orders', find: ['*', '245/70R17 A/T', '$280.00'],
    },
    'demo': {
      now: 'Right now, you come back from the stores with a page of counts and write up a statement for each one.',
      then: 'In your portal, you put in the count and the store’s statement is written.',
      paper: ['Counted on the shelf', 'Midtown Market, 6 left<br>Hillside Grocery, 6 left<br>Parkway Foods, 14 left'],
      form: ['Statement, Midtown', ['=Sold', '16'], ['=Each', '$8.50'], ['=Total', '~$136.00']],
      to: 'Consignment', find: ['*', 'Midtown Market', 'Store statement'],
    },
    'quimby-property-management': {
      now: 'Right now, at the end of the month somebody builds each owner’s statement, building by building.',
      then: 'In your portal, every owner’s statement builds itself. You look it over and send it.',
      paper: ['Pine Gardens, December', 'Rent in, $41,850<br>Repair bills, $4,820<br>Your fee, 8%'],
      form: ['Statement, Radcliffe LP', ['=Rent', '$41,850'], ['=Repairs', '$4,820'], ['=To the owner', '~$33,682']],
      to: 'Owner statements', find: ['*', 'Radcliffe LP', '$33,682'], up: true, tap: true,
    },
    'gowns-on-third': {
      now: 'Right now, a Zelle comes in with no order number and somebody goes through the book to see whose gown it is.',
      then: 'In your portal, the payment is already on the right order.',
      paper: ['Zelle, just came in', '$1,000<br>From P. Patel<br>Note: gown'],
      form: ['Looking in the order book', ['=G-004', 'Not her'], ['=G-005', 'Not her'], ['=G-006', '~Priya Patel']],
      to: 'Orders', find: ['tr', 'Priya Patel'],
    },
    'appliance-repair': {
      now: 'Right now, somebody goes through the parts bills to figure out which repair each part was for.',
      then: 'In your portal, every part is already on the repair it was bought for.',
      paper: ['Parts bill', 'Run capacitors, $240<br>Contactor, $170<br>Hot surface igniter, $88'],
      form: ['Which job was it?', ['=Capacitors', 'Oakwood'], ['=Contactor', 'Oakwood'], ['=Igniter', '~Tony’s Diner']],
      to: 'Jobs', find: ['tr', 'Oakwood Apartments'], tap: 'td',
    },
    'wickham': {
      now: 'Right now, the address is in a text, the price is in your head and the parts receipt is in the truck.',
      then: 'In your portal, it’s all on the job, because you said it once on WhatsApp.',
      paper: ['The kitchen light job', 'Address: in a text<br>Price: you said it on the phone<br>Light: receipt in the truck'],
      form: ['Adding it up at night', ['=Price', '$220'], ['=Parts', '$40'], ['=Hours', '~2']],
      to: 'WhatsApp', find: ['.hr-msg', 'the light in my kitchen'],
    },
    'kittredge-fence': {
      now: 'Right now, the crew hands in their hours on a scrap of paper and the office works out which job it was.',
      then: 'In your portal, the crew’s hours go straight onto the right job.',
      paper: ['Scrap of paper, Dec 28', 'Miguel, 8<br>Danny, 8<br>The white fence, back yard'],
      form: ['Hours by job', ['=Job', 'Delgado'], ['=Miguel', '8 hours'], ['=Danny', '~8 hours']],
      to: 'Today', find: ['.kf-r', 'Delgado backyard'], tap: '.kf-l', opens: ['.kf-kv', 'Crew time', '30 hours', '$1,260'],
    },
    'stroud-roofing': {
      now: 'Right now, you find out what a roof made after it’s done, when somebody adds up the bills.',
      then: 'In your portal, you see it on every roof while the crew is still up there.',
      paper: ['The folder for SR-2422', 'Shingle bills<br>Crew hours<br>Dumpster and permit'],
      form: ['Adding it up', ['=Contract', '$45,850'], ['=Spent', '$34,750'], ['=Margin', '~17.6%']],
      to: 'Job Margin', find: ['tr', 'SR-2422'],
    },
    'colfax-auto-leasing': {
      now: 'Right now, you keep your own notebook of which deals the bank paid and what your cut is on each.',
      then: 'In your portal, every deal, how long it’s been at the bank and your commission are on one list.',
      paper: ['Your notebook', 'Weiss, RAV4<br>Kramer, Camry<br>Goldberg, CR-V'],
      form: ['Commission', ['=Weiss', '$125'], ['=Kramer', '$322'], ['=Goldberg', '~$94']],
      to: 'Getting paid', find: ['tr', 'David Kramer'],
    },
    'ar-desk': {
      now: 'Right now, somebody makes every customer’s statement by hand, one at a time.',
      then: 'In your portal, all 24 are already made. You check the list and press Send once.',
      paper: ['Statements to make', 'Orchard Lane, 4 invoices<br>Brightside, 4 invoices<br>21 more after that'],
      form: ['Statement 3 of 24', ['=Customer', 'Fairview Schools'], ['=Invoices', '3'], ['=Total', '~$34,760']],
      find: 'button.primary',
    },
    'sba-lending': {
      now: 'Right now, leads come in from the website, the phone and referrals, and you keep them on sticky notes.',
      then: 'In your portal, they’re all on one list, with who to call first.',
      paper: ['Sticky notes', 'Hector R., called 4:50<br>Tom, his bookkeeper sent him<br>Bell Boutique, website'],
      form: ['Call list', ['=First', 'Hector Ruiz'], ['=Then', 'Maria Gonzalez'], ['=After that', '~Dave Kim']],
      to: 'Leads', find: ['.opb-item', 'Hector Ruiz'],
    },
    'lipkins-market': {
      now: 'Right now, paying a brand means counting the shelf to work out what sold.',
      then: 'In your portal, the register already knows what sold, and what to pay each brand.',
      paper: ['Sweet Table, drop-off slip', 'Chocolate gift boxes<br>24 dropped off<br>$11.00 each'],
      form: ['Counting the shelf', ['=On the shelf', '8'], ['=So we sold', '16'], ['=Pay them', '~$176.00']],
      to: 'To pay brands', find: ['*', 'Sweet Table', '$176.00'],
    },
  }

  function cells(row) {
    var lab = row[0].charAt(0) === '='
    return '<i class="' + (lab ? 'lb' : '') + '">' + row.map(function (c) {
      if (c.charAt(0) === '=') return '<b>' + c.slice(1) + '</b>'
      var p = c.split('~')
      return '<u' + (p[0] ? ' data-t="' + p[0] + '"' : '') + ' data-f="' + (p.length > 1 ? p[1] : p[0]) + '"></u>'
    }).join('') + '</i>'
  }

  /* The popup itself. data-say marks the words an AI reader should get. */
  function html(slug) {
    var b = ENTRIES[slug]
    return '<div class="bfb" tabindex="-1"><h2 id="bfh" data-say>' + b.now + '</h2><div class="bfp" aria-hidden="true">' +
      '<div class="bfm' + (b.form[1][0].charAt(0) === '=' ? ' rw' : '') + '"><span class="bfc">' + b.paper[0] + '</span>' + b.paper.slice(1).map(function (l) {
        return l.charAt(0) === '-' ? '<p class="bfd">' + l.slice(1) + '</p>' : '<p>' + l + '</p>'
      }).join('') + '</div><div class="bff"><span class="bfc">' + b.form[0] + '</span>' + b.form.slice(1).map(cells).join('') + '</div></div>' +
      '<div class="bfa"><p data-say>The solution: i' + b.then.slice(1) + '</p><div class="bfn"><button type="button" class="bfx">Skip to the portal</button>' +
      '<button type="button" class="bfg">' + (b.go || 'Show me') + '</button></div></div></div>'
  }

  /* w: the popup element, already on the page. behind: what cannot be used while it is open. show: opens the screen it leads to. */
  function start(w, slug, behind, show, gone) {
    var b = ENTRIES[slug], tm = null, dead = false, filled = false
    var still = !window.matchMedia || matchMedia('(prefers-reduced-motion:reduce)').matches
    function card(f) {
      f = f || b.find
      if (typeof f === 'string') return document.querySelector(f)
      return [].filter.call(document.querySelectorAll(f[0]), function (e) {
        return e.offsetParent && !w.contains(e) && f.slice(1).every(function (t) { return e.textContent.indexOf(t) >= 0 })
      }).pop()
    }
    function mark() {
      var c = card()
      if (c) (b.up ? c.parentElement : c).setAttribute('data-lead', '')
      return c
    }
    if (show && b.to) show(b.to)
    mark()
    var tm2 = setTimeout(mark, 120)
    behind.forEach(function (e) { e.inert = true })

    var f = [].slice.call(w.querySelectorAll('[data-t]')), car = document.createElement('s')
    function put(u, n) { u.textContent = u.getAttribute('data-t').slice(0, n) }
    function at(u) { f.forEach(function (x) { x.classList.toggle('at', x === u) }); u.appendChild(car) }
    /* Types into the form at an office pace, then waits with the cursor in the first empty box. */
    var rest = [].slice.call(w.querySelectorAll('.bff u')).filter(function (u) { return !u.getAttribute('data-t') })[0]
    if (still) { f.forEach(function (u) { put(u, 99) }); at(rest) }
    else {
      var i = 0, n = 0
      at(f[0]);
      (function step() {
        var u = f[i]
        n++; put(u, n); at(u)
        if (n < u.getAttribute('data-t').length) tm = setTimeout(step, 110)
        else if (++i < f.length) { n = 0; tm = setTimeout(step, 420) }
        else tm = setTimeout(function () { at(rest) }, 420)
      })()
    }
    function clean() {
      if (dead) return
      dead = true
      clearTimeout(tm); clearTimeout(tm2)
      behind.forEach(function (e) { e.inert = false })
      document.removeEventListener('keydown', key, true)
    }
    function shut() { if (dead) return; clean(); w.classList.add('out'); setTimeout(gone, 300) }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); shut() } }
    document.addEventListener('keydown', key, true)
    w.querySelector('.bfx').addEventListener('click', shut)
    /* The change itself: the rest fills in at once, then the popup lifts off that same job. */
    w.querySelector('.bfg').addEventListener('click', function () {
      if (filled || dead) return
      filled = true
      clearTimeout(tm); car.remove();
      [].forEach.call(w.querySelectorAll('.bff u'), function (u) { u.className = ''; u.textContent = u.getAttribute('data-f') })
      var c = mark()
      if (c && b.tap) (b.tap === true ? c : c.querySelector(b.tap)).click()
      /* On a phone the distributor's orders are folded to one line each; this opens the one the popup is about. */
      var fold = c && c.querySelector('.fb[aria-expanded="false"]')
      if (fold && fold.offsetParent) fold.click()
      function bring(e) {
        var r = e && e.getBoundingClientRect()
        if (r && (r.top < 60 || r.bottom > innerHeight)) e.scrollIntoView({ block: r.height > innerHeight * 0.8 ? 'start' : 'center' })
      }
      bring(c)
      if (b.opens) setTimeout(function () { var o = card(b.opens); if (o) { o.setAttribute('data-lead', 'line'); bring(o) } }, 80)
      setTimeout(shut, still ? 0 : 650)
    })
    try { w.querySelector('.bfb').focus({ preventScroll: true }) } catch (e) {}
    return clean
  }

  /* For try.html: builds the popup before the first paint, so the portal never flashes on its own first. */
  function open(slug) {
    if (!ENTRIES[slug]) return
    var st = document.createElement('style'), w = document.createElement('div')
    st.textContent = CSS
    document.head.appendChild(st)
    w.id = 'before'
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'bfh')
    w.innerHTML = html(slug)
    document.body.appendChild(w)
    start(w, slug, [document.getElementById('s-dash')], window.JK_SHOW, function () { w.remove() })
  }

  /* The portal stays visible behind it on purpose. It was a full screen for a day; the owner wanted the portal showing. */
  var CSS = `
#before{position:fixed;inset:0;z-index:9999;display:flex;overflow-y:auto;padding:24px;background:rgba(3,9,18,.42);font-family:"Inter",system-ui,sans-serif;color:#F3F6FB;transition:opacity .28s ease;-webkit-overflow-scrolling:touch}
#before.out{opacity:0;pointer-events:none}
#before,#before *{box-sizing:border-box}
#before *{letter-spacing:0;text-transform:none}
#before .bfb{position:relative;margin:auto;width:100%;max-width:900px;padding:38px 48px 36px;background:#0A1A30;border:1px solid #34537C;border-radius:8px;box-shadow:0 24px 70px rgba(0,0,0,.5);transition:transform .28s ease}
#before.out .bfb{transform:translateY(-10px)}
#before h2{font:590 38px/1.18 "Inter",system-ui,sans-serif;letter-spacing:-.028em;text-align:left;margin:0;text-wrap:balance}
#before .bfn{display:flex;gap:10px;margin-top:24px}
#before .bfx{border:1px solid #34537C;border-radius:5px;color:#D3DCE9;font:500 17px/1 "Inter",sans-serif;padding:18px 20px;white-space:nowrap}
#before .bfx:hover{border-color:#8DB8FF;color:#F3F6FB}
#before .bfp{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:32px 0 32px}
#before .bfp>div{background:#07142A;border:1px solid #1D3350;border-radius:6px;padding:20px 22px;font:400 17px/1.5 "Inter",sans-serif;color:#D3DCE9;min-width:0}
#before .bfc{display:block;font:400 15px/1.4 "Inter",sans-serif;color:#A6B5CA;margin-bottom:12px}
#before .bfm p{margin:0 0 10px}#before .bfm p:last-child{margin:0}
#before .bfm.rw p{line-height:48px;margin:0}
#before .bff i{display:grid;grid-template-columns:60px 1fr;gap:8px;margin-top:8px;font-style:normal}
#before .bff i.lb{grid-template-columns:minmax(0,.8fr) minmax(0,1fr);align-items:center}
#before .bff b{font-weight:400;color:#D3DCE9}
#before .bff u{display:block;text-decoration:none;height:40px;line-height:38px;padding:0 12px;border:1px solid #2B4567;border-radius:4px;background:#0E2138;color:#F3F6FB;white-space:nowrap;overflow:hidden}
#before .bff u.at{border-color:#8DB8FF}
#before .bff s{display:inline-block;width:2px;height:18px;margin-left:1px;vertical-align:-3px;background:#F08A4B;animation:bfk 1.1s steps(1) infinite}
@keyframes bfk{50%{opacity:0}}
@media(max-width:360px){#before .bff u{padding:0 7px;font-size:14px}}
#before .bfa{display:block}
#before .bfa p{margin:0;font:590 26px/1.25 "Inter",sans-serif;letter-spacing:-.02em;color:#F3F6FB;text-wrap:balance}
#before .bfg{flex:none;background:#F3F6FB;color:#07142A;border-radius:5px;font:590 18px/1 "Inter",sans-serif;padding:18px 28px}
#before .bfg:hover{background:#fff}
#before .bfb:focus{outline:none}
#before button{cursor:pointer;margin:0}#before .bfx{background:none}#before .bfg{border:0}
#before button:focus-visible{outline:2px solid #8DB8FF;outline-offset:3px}
@media(max-width:760px){
 #before{padding:14px}
 #before .bfb{padding:22px 18px 18px}
 #before h2{font-size:26px;line-height:1.2}
 #before .bfp{grid-template-columns:minmax(0,1fr);gap:10px;margin:16px 0}
 #before .bfp>div{padding:11px 14px 12px;font-size:16px}#before .bff u{height:34px;line-height:32px}
 #before .bfm .bfd{display:none}#before .bfm p:not(:has(~p:not(.bfd))){margin:0}
 #before .bfc{margin-bottom:6px}#before .bfm p{margin-bottom:4px}
 #before .bff i{margin-top:6px}
 #before .bfm.rw p{line-height:1.5}
 #before .bfa p{font-size:20px}
 #before .bfn{margin-top:14px}#before .bfx{font-size:16px;padding:17px 14px}#before .bfg{flex:1}
}
@media(max-width:380px){#before{padding:8px}#before .bfb{padding:18px 16px 16px}#before h2{font-size:23px}#before .bfa p{font-size:17px}#before .bfp{margin:10px 0;gap:8px}}
@media(prefers-reduced-motion:reduce){#before,#before .bfb{transition:none}#before .bff s{animation:none}}
[data-lead]{scroll-margin:76px}.op-boxes[data-lead]{outline:0!important}[data-lead]:not(.qw){outline:1px solid #8DB8FF;outline-offset:-1px;border-radius:8px}tr[data-lead]{border-radius:0;position:relative;z-index:1}.opb-item[data-lead]{outline-offset:8px;border-radius:2px}[data-lead="line"]:not(.qw){outline-offset:6px;border-radius:4px}@media(max-width:760px){.job-margin-table tr[data-lead]:not(.qw){outline:0}.job-margin-table tr[data-lead] td{box-shadow:inset 0 1px #8DB8FF,inset 0 -1px #8DB8FF}.job-margin-table tr[data-lead] td:nth-child(1){box-shadow:inset 1px 0 #8DB8FF,inset 0 1px #8DB8FF,inset 0 -1px #8DB8FF}.job-margin-table tr[data-lead] td:nth-child(9){box-shadow:inset -1px 0 #8DB8FF,inset 0 1px #8DB8FF,inset 0 -1px #8DB8FF}}
`
  return { ENTRIES: ENTRIES, CSS: CSS, html: html, start: start, open: open }
})
