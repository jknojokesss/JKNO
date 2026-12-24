// The sample portal on the homepage: four made-up businesses, the four tools
// that feed each one, and one figure traced from its tool into the portal.
//
// This is plain DOM code on purpose. It was designed and approved as a
// standalone page, and it fills empty containers that React renders once and
// never touches again (see components/HomeNewLook.js), so the two do not fight.
// Everything is written with textContent. Every business, name and number in
// T is invented; keep the arithmetic true when editing (sale - cost = profit,
// guests x plate price, pieces x piece price, units paid vs. filled units).
//
// Returns a cleanup function for useEffect.
export function startHomeSample() {

  var IC={
    slip:'<path d="M3.5 1.5h9v13l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1z"/><path d="M6 5h4M6 8h4"/>',
    doc:'<path d="M4 1.5h5.5L12.5 4.5v10h-8.5z"/><path d="M9.5 1.5v3h3M6.5 8.5h4M6.5 11h4"/>',
    book:'<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6h12M6 6v7.5"/>',
    chat:'<path d="M2.5 3.5h11v7.5h-6l-3 2.5v-2.5h-2z"/>',
    cal:'<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/>',
    list:'<path d="M3 4h10M3 8h10M3 12h10"/>'
  };
  var M='Matched';
  var T=[
   {tab:'Tire shop',co:'Hobart Tire',ini:'HT',nav:['Today','Tickets','Stock','Profit and loss','Month-end'],title:'Today',day:'Monday, November 30',
    src:[['slip','Your register','2:14 PM','Ticket 1042','Adler','4 × 225/65R17','$612.00'],['doc','Supplier invoice','Nov 25','Invoice 88213','4 pcs','225/65R17 at $104.50','$418.00'],['book','QuickBooks','Nov 30','Deposit, checking','$612.00','Sales, tires',M],['chat','Phone and WhatsApp','1:52 PM','Call from Adler','3 min','Booked the tires','2:00 PM']],
    say:[['The sale','comes from the register.'],['The cost','comes from the supplier invoice.'],['The deposit','is matched in QuickBooks.'],['The customer','and the call sit next to the ticket.']],
    olab:'Sales today',obig:'$4,870',okv:[['Profit today','$1,412'],['Tickets','12'],['Cash in the bank','$48,210','Up $5,120 this month']],
    st:'On the rack',leg:'1 ring = 1 tire. Dashed = sold on ticket 1042.',viz:'rack',
    rack:[['225/65R17',14,4],['235/65R17',16,0],['245/60R18',12,0],['205/55R16',9,0],['215/60R16',6,0]],
    cap:'Latest tickets',
    trace:{name:'Adler',ns:3,detail:'Ticket 1042, 4 × 225/65R17',parts:[['Sale','$612.00',0],['-'],['Cost','$418.00',1],['='],['Profit','$194.00'],['QuickBooks',M,2,1]]},
    rows:[['Brenner','Ticket 1041, front brake pads','$285.00'],['Weiss','Ticket 1040, 2 × 205/55R16','$268.00'],['Feldman','Ticket 1039, oil change and filter','$89.00']]},
   {tab:'Event venue',co:'The Hall on Fulton',ini:'HF',nav:['This week','Events','Deposits','Vendors','Profit and loss'],title:'This week',day:'December 6 to 13',
    src:[['cal','Booking calendar','Sun, Dec 6','Weiss wedding','Main hall','Doors open 6:00 PM','320 guests'],['doc','Caterer invoice','Dec 2','Invoice 4471','320 plates','At $38.00 a plate','$12,160.00'],['book','QuickBooks','Nov 12','Deposit received','$9,000.00','Event income',M],['chat','Phone and WhatsApp','Yesterday','Text from Mrs. Weiss','4:10 PM','Final count confirmed','320']],
    say:[['The event','comes from your booking calendar.'],['The cost','comes from the caterer invoice.'],['The deposit','is matched in QuickBooks.'],['The final count','came in by text.']],
    olab:'Booked this month',obig:'$86,400',okv:[['Events this week','4'],['Guests this week','870'],['Cash in the bank','$63,750','Up $8,300 this month']],
    st:'The week in the hall',leg:'Dec 6 to 13',viz:'week',
    week:[['Sun',6,'Weiss wedding','320 guests, 6:00 PM',1],['Mon',7],['Tue',8,'Klein bar mitzvah','180 guests, 6:30 PM'],['Wed',9],['Thu',10,'Roth sheva brachos','90 guests, 7:00 PM'],['Fri',11],['Shabbos',12],['Sun',13,'Gold wedding','280 guests, 6:00 PM']],
    cap:'Coming events',
    trace:{name:'Weiss wedding',detail:'Sunday, December 6, main hall',parts:[['Guests','320',3],['Price','$24,800.00'],['Caterer so far','$12,160.00',1],['Deposit in','$9,000.00'],['QuickBooks',M,2,1]]},
    rows:[['Klein bar mitzvah','Tuesday, December 8, 180 guests','$13,500.00'],['Roth sheva brachos','Thursday, December 10, 90 guests','$6,300.00'],['Gold wedding','Sunday, December 13, 280 guests','$21,700.00']]},
   {tab:'Consignment brand',co:'Zelnick Snack Co.',ini:'ZS',nav:['Stores','Direct sales','Ads','Profit and loss','Month-end'],title:'Stores',day:'Monday, November 30',
    src:[['list','Store counts','Nov 29','Midtown Market','6 left there','Counted on the shelf','16 sold'],['doc','Your price list','Per piece','Jerky, 3 oz','Midtown Market','Store pays','$8.50'],['book','QuickBooks','Nov 30','Payment, Midtown','$136.00','Sales, consignment',M],['chat','Phone and WhatsApp','9:05 AM','Text from Midtown','','Send more Thursday','24 pcs']],
    say:[['What sold','comes from the store count.'],['The amount','comes from your price list.'],['The payment','is matched in QuickBooks.'],['The reorder','came in by text.']],
    olab:'Pieces sold this month',obig:'212',okv:[['Sales this month','$1,802'],['Out on shelves','95 pieces'],['Cash in the bank','$12,940','Up $1,360 this month']],
    st:'On the shelves',leg:'Filled = on the shelf. Outlined = sold. 5 of 9 stores.',viz:'shelf',
    shelf:[['Midtown Market',6,16,1],['Parkway Foods',14,10],['Lakeside Market',8,12],['Hillside Grocery',6,12],['Harbor Foods',4,8]],
    cap:'Latest payments',
    trace:{name:'Midtown Market',detail:'Counted November 29',parts:[['Sold','16',0],['x'],['Per piece','$8.50',1],['='],['Paid','$136.00'],['QuickBooks',M,2,1],['Reorder','24, Thursday',3]]},
    rows:[['Lakeside Market','12 sold, counted November 27','$102.00'],['Hillside Grocery','12 sold, counted November 25','$102.00'],['Parkway Foods','10 sold, counted November 27','$85.00']]},
   {tab:'Property manager',co:'Quimby Property Management',ini:'QP',nav:['This month','Buildings','Rent roll','Repairs','Profit and loss'],title:'December',day:'Tuesday, December 1',
    src:[['slip','Rent payments','Dec 1','Unit 3B, 12 Oak St','Levy','Rent, December','$1,850.00'],['doc','Vendor invoice','Nov 30','Invoice 771, plumber','3B','Kitchen faucet','$240.00'],['book','QuickBooks','Dec 1','Deposit, operating','$1,850.00','Rental income',M],['chat','Phone and WhatsApp','8:40 AM','Text from 3B','','Faucet works, thanks','Done']],
    say:[['The rent','comes from your payment system.'],['The repair','comes from the vendor invoice.'],['The deposit','is matched in QuickBooks.'],['The tenant\u2019s text','sits next to the unit.']],
    olab:'Rent in, December',obig:'$41,300',okv:[['Units paid','22 of 24'],['Repairs, November','$1,120'],['Cash in the bank','$58,400','Up $6,200 this month']],
    st:'Your buildings',leg:'Filled = December rent in.',viz:'bld',
    bld:[['12 Oak St','8 units',2,['4A','4B','3A','3B*','2A','2B','1A','1B-']],['40 Elm Ave','6 units',3,['2A','2B','2C','1A','1B','1C']],['7 River Rd','6 units',2,['5-','6','3','4','1','2']],['215 Main St','4 units',2,['3','4','1','2']]],
    cap:'Latest rent in',
    trace:{name:'Unit 3B, 12 Oak St',detail:'Levy',parts:[['Rent','$1,850.00',0],['-'],['Faucet repair','$240.00',1],['='],['Net','$1,610.00'],['QuickBooks',M,2,1],['Tenant','Faucet works',3]]},
    rows:[['Unit 4, 7 River Rd','Feldman','$2,100.00'],['Unit 1C, 40 Elm Ave','Weiss','$1,950.00'],['Unit 2A, 12 Oak St','Brenner','$1,700.00']]}
  ];
  var $=function(id){return document.getElementById(id);};
  // Start from empty containers, so mounting twice (React strict mode, fast refresh) cannot double anything.
  ['tabs','qs','stmt'].forEach(function(id){$(id).textContent='';});
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
  var svg=$('wires'), say=$('say'), srcBox=$('srcs'), srcs=[];
  var ti=0, cur=0, timer=null, NS='http://www.w3.org/2000/svg';
  var still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pathFor(x,c,h){
    var m=h*0.46, r=Math.min(10,Math.abs(c-x)/2), d=c>x?1:-1;
    if(Math.abs(c-x)<1) return 'M'+c+' 0V'+h;
    return 'M'+x+' 0V'+(m-r)+'Q'+x+' '+m+' '+(x+d*r)+' '+m+'H'+(c-d*r)+'Q'+c+' '+m+' '+c+' '+(m+r)+'V'+h;
  }
  function draw(anim){
    var box=svg.getBoundingClientRect(), w=box.width, h=box.height, c=Math.round(w/2)+.5;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    while(svg.firstChild) svg.removeChild(svg.firstChild);
    var narrow=w<700, hot=null;
    srcs.forEach(function(s,i){
      var r=s.getBoundingClientRect();
      var x=narrow?c:Math.round(r.left-box.left+r.width/2)+.5;
      var p=document.createElementNS(NS,'path');
      p.setAttribute('d',pathFor(x,c,h));
      svg.appendChild(p);
      if(i===cur){hot=p.cloneNode(false);hot.setAttribute('class','hot');}
    });
    if(hot){
      svg.appendChild(hot);
      if(anim && !still && hot.getTotalLength){
        var L=hot.getTotalLength();
        hot.style.strokeDasharray=L; hot.style.strokeDashoffset=L;
        hot.getBoundingClientRect();
        hot.style.transition='stroke-dashoffset .9s cubic-bezier(.4,0,.2,1)';
        hot.style.strokeDashoffset=0;
      }
    }
  }
  function show(i){
    cur=i;
    srcs.forEach(function(s,k){s.setAttribute('aria-pressed',k===i?'true':'false');});
    [].forEach.call(document.querySelectorAll('[data-s]'),function(e){
      e.classList.toggle('on',+e.getAttribute('data-s')===i);
    });
    var l=T[ti].say[i];
    say.textContent='';
    say.appendChild(el('b',null,l[0])); say.appendChild(document.createTextNode(' '+l[1]));
    draw(true);
  }
  function play(){ if(still) return; clearInterval(timer); timer=setInterval(function(){show((cur+1)%4);},4200); }

  function trade(i){
    ti=i; var t=T[i];
    [].forEach.call($('tabs').children,function(b,k){b.setAttribute('aria-selected',k===i?'true':'false');});
    $('ini').textContent=t.ini; $('coname').textContent=t.co; $('ptitle').textContent=t.title; $('pday').textContent=t.day;
    var rn=$('rnav'); rn.textContent=''; t.nav.forEach(function(n,k){rn.appendChild(el('span',k===0?'on':'',n));});
    var fd=$('feed'); fd.textContent=''; t.src.forEach(function(s){fd.appendChild(el('li',null,s[1]));});
    srcBox.textContent=''; srcs=[];
    t.src.forEach(function(s,k){
      var b=el('button','src'); b.type='button';
      var h=el('h3'); var ic=document.createElementNS(NS,'svg'); ic.setAttribute('viewBox','0 0 16 16'); ic.innerHTML=IC[s[0]];
      h.appendChild(ic); h.appendChild(document.createTextNode(s[1])); h.appendChild(el('em',null,s[2]));
      var d=el('div','doc num'), r1=el('div'), r2=el('div');
      r1.appendChild(el('span',null,s[3])); r1.appendChild(el('span',null,s[4]));
      r2.appendChild(el('span',null,s[5])); r2.appendChild(el('span','k',s[6]));
      d.appendChild(r1); d.appendChild(r2); b.appendChild(h); b.appendChild(d);
      b.addEventListener('click',function(){show(k);play();});
      b.addEventListener('mouseenter',function(){show(k);clearInterval(timer);});
      b.addEventListener('mouseleave',play);
      srcBox.appendChild(b); srcs.push(b);
    });
    $('olab').textContent=t.olab; $('obig').textContent=t.obig;
    var ok=$('okv'); ok.textContent='';
    t.okv.forEach(function(s){ var g=el('div'); g.appendChild(el('dt',null,s[0])); g.appendChild(el('dd',null,s[1])); if(s[2]) g.appendChild(el('dd','up',s[2])); ok.appendChild(g); });
    $('stitle').textContent=t.st; $('sleg').textContent=t.leg;
    var vz=$('viz'); vz.textContent=''; vz.className=t.viz; document.querySelector('.main').className='main L'+i;
    if(t.viz==='rack') t.rack.forEach(function(r){
      var d=el('div'); d.appendChild(el('b',null,r[0])); var s=el('span'), k;
      for(k=0;k<r[1];k++) s.appendChild(el('i'));
      for(k=0;k<r[2];k++) s.appendChild(el('i','s'));
      d.appendChild(s); var e=el('em',null,String(r[1])); e.appendChild(el('u',null,' in stock')); e.lastChild.style.textDecoration='none'; d.appendChild(e); vz.appendChild(d);
    });
    if(t.viz==='week') t.week.forEach(function(w){
      var d=el('div',w[2]?'ev':''); var e=el('em',null,w[0]); e.appendChild(el('b',null,String(w[1]))); d.appendChild(e);
      if(w[2]){ var b=el('p'), nb=el('b',null,w[2]); if(w[4]) nb.setAttribute('data-s','0'); b.appendChild(nb); w[3].split(', ').forEach(function(x){b.appendChild(el('span',null,x));}); d.appendChild(b); }
      vz.appendChild(d);
    });
    if(t.viz==='shelf') t.shelf.forEach(function(r){
      var d=el('div',r[3]?'t':''); d.appendChild(el('b',null,r[0])); d.appendChild(el('em',null,r[1]+' on shelf, '+r[2]+' sold')); var s=el('span'), k;
      for(k=0;k<r[1];k++) s.appendChild(el('i'));
      for(k=0;k<r[2];k++) s.appendChild(el('i','o'));
      d.appendChild(s); vz.appendChild(d);
    });
    if(t.viz==='bld') t.bld.forEach(function(b){
      var sec=el('section'), ol=el('ol'); ol.style.gridTemplateColumns='repeat('+b[2]+',auto)';
      b[3].forEach(function(u){ var c=u.slice(-1); ol.appendChild(el('li',c==='*'?'t':c==='-'?'n':'',u.replace(/[*-]$/,''))); });
      var h=el('h6',null,b[0]); h.appendChild(el('span',null,b[1])); sec.appendChild(ol); sec.appendChild(h); vz.appendChild(sec);
    });
    $('tcap').textContent=t.cap;
    var ac=$('act'); ac.textContent='';
    var tr=el('li','tr'), nm=el('b',null,t.trace.name); if(t.trace.ns!=null) nm.setAttribute('data-s',t.trace.ns);
    tr.appendChild(nm); tr.appendChild(el('span',null,t.trace.detail));
    var dl=el('dl');
    t.trace.parts.forEach(function(pt){
      if(pt.length===1){ dl.appendChild(el('div','sep',pt[0]==='-'?'\u2212':pt[0]==='x'?'\u00d7':'=')); return; }
      var g=el('div'); g.appendChild(el('dt',null,pt[0])); var dd=el('dd',pt[3]?'ok':'',pt[1]);
      if(typeof pt[2]==='number') dd.setAttribute('data-s',pt[2]);
      g.appendChild(dd); dl.appendChild(g);
    });
    tr.appendChild(dl); ac.appendChild(tr);
    t.rows.forEach(function(r){
      var li=el('li'), l=el('div'); l.appendChild(el('b',null,r[0])); l.appendChild(el('span',null,r[1]));
      li.appendChild(l); li.appendChild(el('em',null,r[2])); ac.appendChild(li);
    });
    show(0); play();
  }
  T.forEach(function(t,i){
    var b=el('button',null,t.tab); b.type='button'; b.setAttribute('role','tab');
    b.addEventListener('click',function(){trade(i);});
    $('tabs').appendChild(b);
  });
  var rt; function onResize(){clearTimeout(rt);rt=setTimeout(function(){draw(false);},120);}
  window.addEventListener('resize',onResize);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){draw(false);});
  trade(0);
  var rows=[['Sales','$131,400'],['Cost of what you sold','$88,960'],['Gross profit','$42,440',1],['Expenses','$27,310'],['Net profit','$15,130',1]];
  var st=document.getElementById('stmt');
  [['','QuickBooks','Your portal','sh']].concat(rows).forEach(function(r){
    var d=el('div',r[3]||(r[2]?(r[0]==='Net profit'?'r tot':'r mid'):'r'));
    d.appendChild(el('span',null,r[0])); d.appendChild(el('b',null,r[1])); d.appendChild(el('b',null,r[3]?r[2]:r[1])); st.appendChild(d);
  });
  var qa=[
    ['How did we do this week?','Sales $18,240. Profit $4,960, up $410 from last week. Best day was Thursday.','From the register and supplier invoices','2:05 PM'],
    ['What\u2019s in the bank after payroll?','$41,380. Friday payroll is $6,830.','From QuickBooks','6:15 AM'],
    ['What made me the most this month?','225/65R17 all-seasons. 38 sold, $1,843 profit.','From the register and supplier invoices','8:40 PM']
  ];
  var qs=document.getElementById('qs'), bq=document.getElementById('bq'), ba=document.getElementById('ba');
  function ask(i){
    [].forEach.call(qs.children,function(b,k){b.setAttribute('aria-pressed',k===i?'true':'false');});
    bq.textContent=qa[i][0];
    document.getElementById('bt').textContent=qa[i][3];
    ba.textContent=qa[i][1];
    var s=document.createElement('small'); s.textContent=qa[i][2]; ba.appendChild(s);
  }
  qa.forEach(function(q,i){
    var b=document.createElement('button'); b.textContent=q[0];
    b.addEventListener('click',function(){ask(i);});
    qs.appendChild(b);
  });
  ask(0);
  return function(){clearInterval(timer);clearTimeout(rt);window.removeEventListener('resize',onResize);};
}
