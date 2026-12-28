/* What a stranger sees first on a sample: the job as it is done by hand today, in plain words, then the same job in the portal.

   One entry per sample, by its address. No entry, no popup. Two kinds of pages use this file:
   - the shared samples in public/try.html load it as a script (lib/sampleText.js puts it inside the page),
   - the samples with their own page get it from components/SampleBefore.js.
   It started as one entry inside try.html, for the distributor. With thirty samples and two kinds of pages it moved here,
   so there is one popup to look after.

   Writing an entry:
   - Pick a small annoyance everybody in that trade knows, and a job the sample visibly takes care of. If the sentence would
     fit another trade, it is the wrong sentence. Keep it about work, never about debts or late payers.
   - now / then: the two sentences. go: the button.
   - paper: what is being copied from. [caption, line, line...]. A line starting with "-" is left out on phones.
   - form: what is being filled in by hand. [caption, row, row...]. A cell "Potato ch~Potato chips" is typed up to the "~",
     and "Show me" fills in what comes after it. A row starting with "=" has a plain label in front ("=Brisket").
     The typing stops partway through, which is the point.
   - to: the screen that waits behind the popup (a screen number in try.html, the tab's name on a page of its own).
   - find: the card it leads to. A selector, or [selector, words it holds]. */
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
      form: ['New order, Morrow Mart', ['40', 'Spring water'], ['25', 'Potato ch~Potato chips'], ['~10', '~Paper cups']],
      to: 15, find: CARD,
    },
    'sal-and-ninas': {
      now: 'Right now, somebody holds this week’s meat bill next to last week’s to see what went up.',
      then: 'In your portal, the prices that went up are already marked, with the dishes that use them.',
      paper: ['Meat bill, this week', 'Ground beef, $5.55 a pound<br>Brisket, $8.88 a pound<br>Sausage, $4.80 a pound'],
      form: ['Last week’s prices', ['=Ground beef', '$5.00'], ['=Brisket', '$8~$8.00'], ['=Sausage', '~$4.80']],
      to: 15, find: CARD,
    },
    'tobins-clothing': {
      now: 'Right now, somebody walks the floor with a clipboard to see what’s running low.',
      then: 'In your portal, what’s running low is already on the list, with the reorder written.',
      paper: ['On the clipboard', 'Leather belt, 12 left<br>Dress shirt, plenty<br>Leather gloves, plenty'],
      form: ['Email to the belt vendor', ['=Item', 'Leather belt'], ['=How many', '30~300'], ['=Terms', '~Same as last']],
      to: 15, find: CARD,
    },
    'brannock-builders': {
      now: 'Right now, sending a draw means digging up the percent done, the last bill and the job photos.',
      then: 'In your portal, the draw is already put together. You look it over and send it.',
      paper: ['Where it all is', 'Percent done: the job software<br>Last bill: QuickBooks<br>Photos: the super’s phone'],
      form: ['Next draw, Okafor', ['=Work done', '58%'], ['=Billed already', '4~41%'], ['=This draw', '~$96,135']],
      to: 15, find: CARD,
    },
    'operations-portal': {
      now: 'Right now, checking on each business means another program and another password.',
      then: 'In your portal, one login shows you all of them.',
      paper: ['This morning’s rounds', 'Tire shop: the register<br>Property: the rent program<br>Roofing: the job software'],
      form: ['Sign in, 2 of 3', ['=Program', 'Rent payments'], ['=Name', 'owner'], ['=Password', '•••••~••••••••']],
      find: '.op-boxes', skip: 'desk',
    },
    'odell-imports': {
      now: 'Right now, somebody adds up three different bills to know what a shipment really cost you.',
      then: 'In your portal, freight and duty are already added in, so you see the real cost.',
      paper: ['Shipment PO-2841', 'Factory bill, $48,200<br>Freight bill, $2,950<br>Customs bill, $1,690'],
      form: ['Cost sheet', ['=Factory', '$48,200'], ['=Freight', '$2,9~$2,950'], ['=Duty', '~$1,690']],
      to: 'Purchase orders', find: ['tr,.ph-list>*', 'PO-2841'],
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
      '<div class="bfa"><p data-say>' + b.then + '</p><div class="bfn"><button type="button" class="bfx">Skip to the portal</button>' +
      '<button type="button" class="bfg">' + (b.go || 'Show me') + '</button></div></div></div>'
  }

  /* w: the popup element, already on the page. behind: what cannot be used while it is open. show: opens the screen it leads to. */
  function start(w, slug, behind, show, gone) {
    var b = ENTRIES[slug], tm = null, dead = false, filled = false
    var still = !window.matchMedia || matchMedia('(prefers-reduced-motion:reduce)').matches
    function card() {
      var f = b.find
      if (typeof f === 'string') return document.querySelector(f)
      return [].filter.call(document.querySelectorAll(f[0]), function (e) { return e.offsetParent && e.textContent.indexOf(f[1]) >= 0 }).pop()
    }
    function mark() { var c = card(); if (c) c.setAttribute('data-lead', '') ; return c }
    if (show && b.to) show(b.to)
    mark()
    var tm2 = setTimeout(mark, 120)
    behind.forEach(function (e) { e.inert = true })

    var f = [].slice.call(w.querySelectorAll('[data-t]')), car = document.createElement('s')
    function put(u, n) { u.textContent = u.getAttribute('data-t').slice(0, n) }
    function at(u) { f.forEach(function (x) { x.classList.toggle('at', x === u) }); u.appendChild(car) }
    /* Types into the form at an office pace and stops partway through. */
    if (still) { f.forEach(function (u) { put(u, 99) }); at(f[f.length - 1]) }
    else {
      var i = 0, n = 0
      at(f[0]);
      (function step() {
        var u = f[i]
        n++; put(u, n); at(u)
        if (n < u.getAttribute('data-t').length) tm = setTimeout(step, 110)
        else if (++i < f.length) { n = 0; tm = setTimeout(step, 420) }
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
      var c = mark(), r = c && c.getBoundingClientRect()
      if (r && (r.top < 60 || r.bottom > innerHeight)) c.scrollIntoView({ block: r.height > innerHeight * 0.8 ? 'start' : 'center' })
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
#before .bfb{position:relative;margin:auto;width:100%;max-width:900px;padding:44px 48px 42px;background:#0A1A30;border:1px solid #34537C;border-radius:8px;box-shadow:0 24px 70px rgba(0,0,0,.5);transition:transform .28s ease}
#before.out .bfb{transform:translateY(-10px)}
#before h2{font:590 38px/1.18 "Inter",system-ui,sans-serif;letter-spacing:-.028em;text-align:left;margin:0;text-wrap:balance}
#before .bfn{display:flex;gap:10px;flex:none}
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
#before .bfa{display:flex;align-items:center;justify-content:space-between;gap:32px}
#before .bfa p{margin:0;font:400 20px/1.4 "Inter",sans-serif;color:#D3DCE9;text-wrap:balance}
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
 #before .bfa{display:block}
 #before .bfa p{font-size:17.5px}
 #before .bfn{margin-top:14px}#before .bfx{font-size:16px;padding:17px 14px}#before .bfg{flex:1}
}
@media(max-width:380px){#before{padding:8px}#before .bfb{padding:18px 16px 16px}#before h2{font-size:24px}#before .bfp{margin:12px 0;gap:8px}}
@media(prefers-reduced-motion:reduce){#before,#before .bfb{transition:none}#before .bff s{animation:none}}
[data-lead]{scroll-margin:76px}.op-boxes[data-lead]{outline:0!important}[data-lead]:not(.qw){outline:1px solid #8DB8FF;outline-offset:-1px;border-radius:8px}tr[data-lead]{border-radius:0}
`
  return { ENTRIES: ENTRIES, CSS: CSS, html: html, start: start, open: open }
})
