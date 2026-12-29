// Styles for the homepage (components/HomeNewLook.js). Every rule is scoped
// under .nj so nothing here reaches the sample pages or the old marketing
// pages, which share styles/*.css through _app.js.
//
// Look agreed with Jonathan, Dec 2026: deep navy, thin crisp outlines, Inter,
// white numbers. Orange appears only on the one traced figure and its wire.
// No gold, no gradients, no glow, no cream surfaces, no coloured left edges on
// boxes, no row of number boxes at the top of a portal, no ruled tables.
export const HOME_CSS = `
.nj{--bg:#07142A; --deep:#050E1F; --s1:#0C1D3A; --s2:#12274A;
  --line:rgba(170,200,255,.10); --line2:rgba(170,200,255,.17);
  --t1:#F3F6FB; --t2:#BCC7D8; --t3:#8492A8; --t4:#5C6B84;
  --or:#F08A4B; --ok:#58C594;
  --gut:clamp(20px,5.5vw,160px); --sec:clamp(96px,11vw,168px);}
.nj,.nj *{box-sizing:border-box;margin:0;padding:0}
.nj{min-height:100vh;background:var(--bg);color:var(--t1);font-family:Inter,system-ui,-apple-system,sans-serif;font-feature-settings:"cv01","ss03","cv11";font-size:16px;line-height:1.55;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.nj a{color:inherit;text-decoration:none}
.nj ul,.nj ol{list-style:none}
.nj button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.nj :focus-visible{outline:2px solid var(--t1);outline-offset:3px;border-radius:2px}
.nj .w{max-width:calc(1120px + 2*var(--gut));margin:0 auto;padding:0 var(--gut)}
.nj .num{font-variant-numeric:tabular-nums}
.nj header{position:sticky;top:0;z-index:20;background:rgba(7,20,42,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.nj header .w{display:flex;align-items:center;justify-content:space-between;height:68px}
.nj .mark{display:flex;align-items:baseline;gap:11px;font-weight:560;font-size:15px;letter-spacing:-.005em}
.nj .mark b{font-family:"Playfair Display",Georgia,serif;font-weight:700;font-size:27px;letter-spacing:-.01em}
.nj .mark b i{font-style:normal;color:var(--or)}
.nj header nav{display:flex;align-items:center;gap:30px;font-size:14px;color:var(--t2)}
.nj header nav a:hover{color:var(--t1)}
.nj .btn{display:inline-flex;align-items:center;height:44px;padding:0 18px;border-radius:4px;font-weight:580;font-size:15.5px;letter-spacing:-.008em;background:var(--t1);color:#07142A;white-space:nowrap}
.nj .btn:hover{background:#fff}
.nj .btn.ghost{background:transparent;color:var(--t1);box-shadow:inset 0 0 0 1px var(--line2)}
.nj .btn.ghost:hover{box-shadow:inset 0 0 0 1px rgba(170,200,255,.34)}
.nj header .menu-btn,.nj header .menu{display:none}
.nj header .btn{height:36px;padding:0 14px;font-size:14px;color:#07142A}
.nj .hero{padding-top:clamp(48px,5.4vw,84px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,480px);column-gap:64px;align-items:end}
.nj h1{font-weight:590;font-size:clamp(31px,3.9vw,54px);line-height:1.08;letter-spacing:-.03em;max-width:17em;grid-column:1/-1;text-wrap:balance}
.nj .hero .one{font-size:clamp(28px,3.3vw,46px);line-height:1.1;align-self:start}
.nj .hero .one span{display:block}
.nj .now{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto auto;grid-auto-flow:column;column-gap:28px;row-gap:26px;margin-bottom:52px}
.nj .now h1,.nj .now h2{grid-column:auto;font-weight:590;font-size:clamp(27px,3vw,42px);line-height:1.12;letter-spacing:-.03em;max-width:none;text-wrap:balance;margin:0;align-self:start}
.nj .now .pic{background:#0A1A33;box-shadow:inset 0 0 0 1px var(--line2);border-radius:6px;padding:18px 22px 20px}
.nj .now .done{box-shadow:inset 0 0 0 1px #8DB8FF}
.nj .now small{display:block;font-size:15px;color:var(--t3);margin-bottom:12px}
.nj .now .pic>div{display:grid;grid-template-columns:104px minmax(0,1fr) minmax(0,.9fr);gap:10px;align-items:center;margin-top:8px;font-size:17px}
.nj .now .pic b{font-weight:440;color:var(--t2)}
.nj .now span{display:flex;align-items:center;justify-content:space-between;gap:6px;height:38px;padding:0 0 0 12px;white-space:nowrap}
.nj .now svg{color:var(--ok);flex:none}
.nj .now u{display:block;height:38px;line-height:36px;padding:0 12px;border:1px solid #2B4567;border-radius:4px;background:#0E2138;text-decoration:none;white-space:nowrap;overflow:hidden}
.nj .now u.at{border-color:#8DB8FF}
.nj .now s{display:inline-block;width:2px;height:18px;margin-left:1px;vertical-align:-3px;background:var(--or);animation:njk 1.1s steps(1) infinite}
@media(max-width:1020px){.nj .now .pic>div{grid-template-columns:88px minmax(0,1.1fr) minmax(0,1fr);gap:6px;font-size:15px}.nj .now .pic{padding:16px 16px 18px}.nj .now u{padding:0 8px}.nj .now span{padding-left:8px}}
@keyframes njk{50%{opacity:0}}
.nj .lead{font-size:clamp(16.5px,1.25vw,17.5px);line-height:1.58;color:var(--t2);max-width:33em;letter-spacing:-.006em}
.nj .cta{margin-top:24px;display:flex;flex-wrap:wrap;gap:12px}
.nj .btn.wa{gap:9px;background:transparent;color:var(--t1);box-shadow:inset 0 0 0 1px var(--line2)}
.nj .btn.wa:hover{box-shadow:inset 0 0 0 1px rgba(170,200,255,.34)}
.nj .btn.wa svg{color:var(--ok);flex:none}
.nj .orcall{margin-top:16px;font-size:15px;color:var(--t3)}
.nj .orcall a{color:var(--t1);white-space:nowrap}
.nj .crm .sub{max-width:34em;line-height:1.6}
.nj .steps{margin-top:44px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));column-gap:26px}
.nj .steps>li{border-top:2px solid var(--line2);padding-top:14px}
.nj .steps>li.on{border-top-color:var(--ok)}
.nj .steps h3{font-size:16px;font-weight:590;letter-spacing:-.01em}
.nj .steps h3 em{font-style:normal;font-weight:440;color:var(--t3);margin-left:5px;font-variant-numeric:tabular-nums}
.nj .steps ul{margin-top:16px;display:grid;gap:13px;font-size:15px;line-height:1.35}
.nj .steps ul span{display:block;margin-top:2px;font-size:13.5px;color:var(--t3)}
@media (max-width:760px){
.nj .steps{grid-template-columns:1fr;margin-top:30px}
.nj .steps>li,.nj .steps>li.on{border-top:0;padding:9px 0 9px 20px;position:relative}
.nj .steps>li:before{content:"";position:absolute;left:0;top:17px;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--t4)}
.nj .steps>li.on:before{background:var(--ok);box-shadow:none}
.nj .steps h3{display:flex;justify-content:space-between}
.nj .steps>li:not(.on) ul{display:none}
.nj .steps ul{margin-top:10px;gap:9px}
}
.nj .piece{margin-top:clamp(44px,4.4vw,64px)}
.nj .srcs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.nj .src{text-align:left;color:var(--t1);border-radius:4px;background:#0A1A33;box-shadow:inset 0 0 0 1px var(--line2);padding:15px 16px 16px;transition:box-shadow .2s;display:block;width:100%}
.nj .src[aria-pressed=true]{box-shadow:inset 0 0 0 1px rgba(240,138,75,.6)}
.nj .src h3{display:flex;align-items:center;gap:9px;font-size:13.5px;font-weight:580;letter-spacing:-.005em}
.nj .src h3 svg{width:15px;height:15px;flex:none;stroke:var(--t3);fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;transition:stroke .2s}
.nj .src[aria-pressed=true] h3 svg{stroke:var(--or)}
.nj .src h3 em{margin-left:auto;font-style:normal;font-weight:400;font-size:12px;color:var(--t4)}
.nj .doc{margin-top:13px;padding-top:12px;border-top:1px dashed var(--line2);font-size:12.5px;line-height:1.5;color:var(--t3)}
.nj .doc div{display:flex;justify-content:space-between;gap:10px;white-space:nowrap}
.nj .doc div span:first-child{overflow:hidden;text-overflow:ellipsis}
.nj .doc .k{color:var(--t1);font-weight:560;transition:color .2s}
.nj .src[aria-pressed=true] .doc .k{color:var(--or)}
.nj .wires{display:block;width:100%;height:76px;overflow:visible}
.nj .wires path{fill:none;stroke:rgba(170,200,255,.2);stroke-width:1}
.nj .wires path.hot{stroke:var(--or);stroke-width:1.25}
.nj .say{height:0;position:relative}
.nj .say p{position:absolute;left:calc(50% + 18px);bottom:12px;font-size:13px;color:var(--t2);white-space:nowrap}
.nj .say p b{color:var(--or);font-weight:560}
.nj .tabrow{display:flex;align-items:flex-start;gap:24px;margin-bottom:22px;border-bottom:1px solid var(--line)}
.nj .tabs{display:flex;gap:28px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}
.nj.nj .paper{--s1:#081627;--s2:#0E2138;--line:#1D3350;--line2:#2B4567;--t1:#F5F8FC;--t2:#D3DCE9;--t3:#A6B5CA;--t4:#8A9BB3;--or:#FF8A52;--ok:#5FD39A}
.nj.nj .rail{background:#050F1C;border-right:1px solid #1D3350}
.nj.nj .win{box-shadow:0 0 0 1px #2B4567,0 50px 90px -50px rgba(0,0,0,.8)}
.nj.nj .chat{box-shadow:0 0 0 1px #2B4567}
.nj.nj .bq{background:#1D3350}
.nj .bar{padding:18px 24px 14px}
.nj .tabs::-webkit-scrollbar{display:none}
.nj .tabs button{padding:0 0 13px;margin-bottom:-1px;font-size:15px;color:var(--t3);white-space:nowrap;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .2s}
.nj .tabs button:hover{color:var(--t1)}
.nj .tabs button[aria-selected=true]{color:var(--t1);font-weight:590;border-bottom-color:var(--t1)}
.nj .win{border-radius:6px;background:var(--s1);overflow:hidden;display:grid;grid-template-columns:212px minmax(0,1fr);box-shadow:0 0 0 1px rgba(170,200,255,.2),0 50px 90px -50px rgba(0,0,0,.75)}
.nj .rail{background:#0E2143;color:#F3F6FB;padding:18px 12px 16px;display:flex;flex-direction:column;border-right:1px solid rgba(11,23,48,.3)}
.nj .co{display:flex;align-items:center;gap:10px;padding:0 8px 18px;font-size:14px}
.nj .co i{width:26px;height:26px;border-radius:4px;background:#F3F6FB;color:#0E2143;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:700;letter-spacing:.02em}
.nj .co b{font-weight:590}
.nj .rail nav{display:flex;flex-direction:column;gap:2px;font-size:14px}
.nj .rail nav span{padding:8px 10px;border-radius:4px;color:#AAB8D0}
.nj .rail nav span.on{background:rgba(190,215,255,.1);color:#fff;font-weight:560}
.nj .feed{margin-top:22px;padding:18px 10px 0;border-top:1px solid rgba(190,215,255,.12)}
.nj .feed h5{font-size:12px;font-weight:500;color:#8FA0BD;letter-spacing:0}
.nj .feed ul{list-style:none;margin-top:10px;display:flex;flex-direction:column;gap:9px;font-size:13px;color:#D3DCE9}
.nj .feed li{display:flex;align-items:center;gap:9px}
.nj .feed li:before{content:"";width:6px;height:6px;border-radius:50%;background:#5FD39A;flex:none}
.nj .kept{margin-top:auto;display:flex;align-items:center;gap:10px;padding:16px 8px 0;border-top:1px solid rgba(190,215,255,.12);font-size:11.5px;line-height:1.35;color:#8FA0BD}
.nj .kept b{font-family:"Playfair Display",serif;font-size:20px;color:#fff}
.nj .kept b i{font-style:normal;color:#F08A4B}
.nj .bar{display:flex;align-items:baseline;gap:14px;padding:20px 26px 16px;font-size:13px;color:var(--t3)}
.nj .bar b{color:var(--t1);font-weight:590;font-size:21px;letter-spacing:-.02em;white-space:nowrap}
.nj .bar .ok{margin-left:auto;display:flex;align-items:center;gap:8px;white-space:nowrap}
.nj .bar .ok:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--ok)}
.nj .bar .short{display:none}
.nj [data-s]{transition:color .2s}
.nj [data-s].on{color:var(--or)!important;font-weight:590}
.nj .cap{margin-top:18px;display:flex;justify-content:space-between;gap:24px;font-size:14px;color:var(--t3)}
.nj .cap a{color:var(--t1);font-weight:560;border-bottom:1px solid var(--line2);padding-bottom:1px;white-space:nowrap}
.nj .cap a:hover{border-color:var(--t1)}
.nj section.w{margin-top:var(--sec)}
.nj h2{font-weight:590;font-size:clamp(28px,3.3vw,44px);line-height:1.08;letter-spacing:-.03em}
.nj .sub{margin-top:14px;font-size:17px;color:var(--t2)}
.nj .trades{list-style:none;margin-top:44px;columns:2;column-gap:72px;border-top:1px solid var(--line2)}
.nj .trades li{break-inside:avoid;border-bottom:1px solid var(--line)}
.nj .trades a{display:flex;justify-content:space-between;align-items:baseline;gap:20px;padding:15px 0;font-size:15.5px}
.nj .trades b{font-weight:560;letter-spacing:-.008em}
.nj .trades span{color:var(--t3);font-size:14.5px;text-align:right;transition:color .2s}
.nj .trades a:hover span{color:var(--t1)}
.nj .state p{font-size:clamp(22px,2.6vw,34px);line-height:1.34;letter-spacing:-.02em;color:var(--t2);max-width:27em;font-weight:440}
.nj .state p b{color:var(--t1);font-weight:590}
.nj .bh{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);column-gap:88px;align-items:end}
.nj .bh .sub{margin:0;line-height:1.6;max-width:30em}
.nj .note{margin-top:16px;font-size:14px;color:var(--t3)}
.nj .ask{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);column-gap:88px;align-items:center}
.nj .ask .sub{max-width:27em;line-height:1.6}
.nj .qs{margin-top:28px;display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.nj .qs button{font-size:17px;color:var(--t4);padding:6px 0;text-align:left;transition:color .2s;letter-spacing:-.01em}
.nj .qs button:hover{color:var(--t1)}
.nj .qs button[aria-pressed=true]{color:var(--t1);font-weight:560}
.nj .chat{border-radius:12px;background:var(--s1);box-shadow:0 0 0 1px rgba(170,200,255,.2);padding:22px 22px 20px;min-height:250px;display:flex;flex-direction:column;gap:12px}
.nj .bq{align-self:flex-end;max-width:80%;background:#0E2143;color:#fff;border-radius:12px 12px 3px 12px;padding:9px 13px;font-size:15px;margin-top:6px}
.nj .chat .from{align-self:flex-start;font-size:13px;line-height:1.3;color:var(--t2);margin:4px 0 -6px 2px}
.nj .chat .from b{font-weight:590;color:var(--t1);margin-right:5px}
.nj .ba{align-self:flex-start;max-width:90%;background:var(--s2);box-shadow:0 0 0 1px var(--line);border-radius:12px 12px 12px 3px;padding:11px 14px;font-size:15px;line-height:1.52;color:var(--t1)}
.nj .ba small{display:block;margin-top:7px;font-size:12px;color:var(--t3)}
.nj .endwrap{margin-top:var(--sec);background:var(--deep);border-top:1px solid var(--line)}
.nj .end{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:72px;align-items:end;padding-top:clamp(72px,8vw,120px);padding-bottom:clamp(48px,5vw,72px)}
.nj .end p{margin-top:22px;font-size:clamp(17px,1.45vw,19px);line-height:1.6;color:var(--t2);max-width:31em}
.nj .tel small{display:block;font-size:14px;color:var(--t3)}
.nj .tel .btn.wa{margin-top:22px}
.nj .tel a:not(.btn){display:block;margin-top:4px;font-size:clamp(38px,4.6vw,60px);font-weight:590;letter-spacing:-.035em;line-height:1.05}
.nj footer{background:var(--deep);border-top:1px solid var(--line)}
.nj footer .w{display:flex;justify-content:space-between;gap:20px;padding-top:24px;padding-bottom:28px;font-size:13px;color:var(--t4)}
@media (max-width:1000px){
.nj .hero{grid-template-columns:1fr}
.nj .hero{row-gap:24px}
.nj .ask,.nj .bh{grid-template-columns:1fr;row-gap:16px}
.nj .end{grid-template-columns:1fr;row-gap:40px}
.nj header nav a:not(.btn){display:none}
.nj header nav{gap:10px}
.nj header .mark{white-space:nowrap;gap:8px;font-size:13.5px}
.nj header .w{padding-left:16px;padding-right:16px}
.nj header .menu-btn,.nj header .btn{padding:0 11px}
.nj header .menu-btn{display:inline-flex;align-items:center;height:36px;padding:0 12px;border:1px solid var(--line);border-radius:4px;background:none;color:var(--t1);font:inherit;font-size:14px;font-weight:500;cursor:pointer}
.nj header .menu{display:flex;flex-direction:column;padding:6px 20px 14px;border-top:1px solid var(--line);background:#07142A}
.nj header .menu a{padding:13px 0;font-size:16px;color:var(--t1);border-bottom:1px solid var(--line)}
.nj header .menu a:last-child{border-bottom:0}
.nj footer nav{gap:0}
.nj .doc{font-size:13px}
.nj .doc div{white-space:normal}
.nj .doc div span:first-child{overflow:visible}
.nj .doc div span:last-child{white-space:nowrap}
.nj .src h3 em{font-size:13px}
.nj footer nav a{padding:9px 0;font-size:15px}
.nj footer .foot p a{display:inline-block;padding:6px 0;font-size:15px}
}
@media (max-width:760px){
.nj .hero{padding-top:30px;row-gap:0}
.nj .hero .one{margin-bottom:14px}
.nj .now{grid-template-columns:1fr;grid-template-rows:none;grid-auto-flow:row;row-gap:16px;margin-bottom:34px}
.nj .now h2{margin:14px 0 0}
.nj .now .pic{padding:12px 14px 13px}
.nj .now small{margin-bottom:6px}
.nj .now .pic>div{grid-template-columns:92px minmax(0,1.1fr) minmax(0,1fr);gap:7px;font-size:16px;margin-top:6px}
.nj .now span{height:34px;padding-left:9px}
@media(max-width:350px){.nj .now .pic{padding:12px 10px 13px}.nj .now small{font-size:14px}.nj .now .pic>div{grid-template-columns:70px minmax(0,1.05fr) minmax(0,1fr);gap:4px;font-size:13.5px}.nj .now u{padding:0 5px}.nj .now span{padding-left:6px}.nj .now span{padding-left:4px;gap:2px}.nj .now svg{width:12px}}
.nj .now u{height:34px;line-height:32px;padding:0 9px}
.nj .srcs{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.nj .src{padding:13px 13px 14px}
.nj .src h3 em{display:none}
.nj .doc{font-size:12px}
.nj .wires{height:44px}
.nj .say p{position:static;white-space:normal;text-align:center;padding:0 0 10px}
.nj .say{height:auto}
.nj .tabrow{flex-direction:column-reverse;gap:14px;border-bottom:0}
.nj .tabs{width:100%;border-bottom:1px solid var(--line)}
.nj .win{grid-template-columns:1fr}
.nj .rail{display:none}
.nj .bar{padding:16px 14px 12px}
.nj .bar .day{display:none}
.nj .bar .short{display:inline}
.nj .bar b{font-size:18px}
.nj .cap{flex-direction:column;gap:10px}
.nj .trades{columns:1}
.nj .trades a{display:block}
.nj .trades span{display:block;text-align:left;margin-top:2px}
.nj .btn{flex:1 1 auto;justify-content:center}
.nj footer .w{flex-direction:column;gap:4px}
}
@media (prefers-reduced-motion:reduce){
.nj,.nj *{transition:none!important}
.nj .now s{animation:none}
}
.nj .open{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:44px;align-items:end;padding:8px 26px 0}
.nj .open small{display:block;font-size:13px;color:var(--t3)}
.nj .open b#obig{display:block;font-size:54px;font-weight:590;letter-spacing:-.04em;line-height:1.02;margin-top:4px;color:var(--t1)}
.nj .viz{margin:30px 26px 0;padding-top:22px;border-top:1px solid var(--line)}
.nj .vh{display:flex;justify-content:space-between;align-items:baseline;gap:16px}
.nj .viz h4,.nj .act h4{font-size:13px;font-weight:590;color:var(--t1)}
.nj .vh span{font-size:12.5px;color:var(--t3)}
.nj #viz{margin-top:16px}
.nj .rack{display:grid;row-gap:9px}
.nj .rack div{display:grid;grid-template-columns:96px minmax(0,1fr) 78px;align-items:center;font-size:13.5px}
.nj .rack b{font-weight:590;color:var(--t1)}
.nj .rack em{font-style:normal;color:var(--t3);text-align:right;font-size:13px}
.nj .rack span{display:flex;flex-wrap:wrap;gap:5px}
.nj .rack i{width:17px;height:17px;border-radius:50%;border:4.5px solid #54709F;box-sizing:border-box}
.nj .rack i.s{border-color:var(--or);border-width:1.5px;border-style:dashed;opacity:.9}
.nj .week{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));border-top:1px solid var(--line2);border-bottom:1px solid var(--line)}
.nj .week div{min-height:132px;padding:10px 10px 12px;font-size:12.5px;color:var(--t4)}
.nj .week div+div{border-left:1px solid var(--line)}
.nj .week em{display:block;font-style:normal;color:var(--t3)}
.nj .week em b{color:var(--t1);font-weight:590;margin-left:5px}
.nj .week p{margin-top:12px;padding:9px 9px 10px;border-radius:3px;background:var(--s2);color:var(--t2);line-height:1.35}
.nj .week p b{display:block;color:var(--t1);font-weight:590;margin-bottom:3px}
.nj .week p span{display:block}
.nj .week div.ev{background:rgba(141,184,255,.03)}
.nj .shelf{display:grid;row-gap:12px}
.nj .shelf div{display:grid;grid-template-columns:132px minmax(0,1fr) 150px;align-items:end;font-size:13.5px}
.nj .shelf b{font-weight:590;color:var(--t1);padding-bottom:5px}
.nj .shelf em{font-style:normal;color:var(--t3);text-align:right;font-size:13px;padding-bottom:5px}
.nj .shelf span{display:flex;flex-wrap:wrap;gap:4px;padding:0 4px 5px;border-bottom:2px solid #2B4567}
.nj .shelf i{width:11px;height:19px;border-radius:2px 2px 1px 1px;background:#54709F}
.nj .shelf i.o{background:none;box-shadow:inset 0 0 0 1px #2B4567}
.nj .shelf div.t i.o{box-shadow:inset 0 0 0 1px var(--or);opacity:.85}
.nj .bld{display:flex;gap:34px;align-items:flex-end;flex-wrap:wrap}
.nj .bld section{display:flex;flex-direction:column;gap:9px}
.nj .bld ol{list-style:none;display:grid;gap:4px;padding:6px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:5px 5px 0 0}
.nj .bld li{width:44px;height:30px;border-radius:3px;display:grid;place-items:center;font-size:12px;font-weight:500;background:var(--s2);color:var(--t1);box-shadow:inset 0 0 0 1px var(--line)}
.nj .bld li.n{background:none;color:var(--t4);box-shadow:inset 0 0 0 1px var(--line)}
.nj .bld li.t{box-shadow:inset 0 0 0 1.5px var(--or);color:var(--or)}
.nj .bld h6{font-size:13px;font-weight:590;color:var(--t1)}
.nj .bld h6 span{display:block;font-weight:400;color:var(--t3);font-size:12.5px}
.nj .act{margin:30px 26px 26px;padding-top:22px;border-top:1px solid var(--line)}
.nj .act ol{list-style:none;margin-top:8px}
.nj .act li{display:flex;justify-content:space-between;align-items:baseline;gap:18px;padding:9px 0;font-size:14px}
.nj .act li b{font-weight:590;color:var(--t1)}
.nj .act li span{color:var(--t3);margin-left:10px;font-size:13.5px}
.nj .act li em{font-style:normal;color:var(--t2)}
.nj .act li.tr{display:block;margin:6px -14px 8px;padding:13px 14px 14px;border-radius:4px;background:var(--s2);}
.nj .act li.tr dl{display:flex;flex-wrap:wrap;gap:10px 34px;margin-top:11px}
.nj .act li.tr dt{font-size:12px;color:var(--t3)}
.nj .act li.tr dd{font-size:17px;font-weight:590;color:var(--t1);letter-spacing:-.015em;margin-top:1px}
.nj .act li.tr dd.ok{font-size:14px;font-weight:500;letter-spacing:0;padding-top:3px;color:var(--t2)}
.nj .act li.tr dd.ok:before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--ok);margin-right:7px;vertical-align:1px}
.nj .act li.tr dd.ok.on:before{background:var(--or)}
.nj .act li.tr .sep{align-self:flex-end;color:var(--t4);font-size:15px;padding-bottom:1px;margin:0 -18px}
@media (max-width:760px){
.nj .open{grid-template-columns:1fr;row-gap:12px;padding:4px 14px 0}
.nj .open b#obig{font-size:44px}
.nj .viz,.nj .act{margin-left:14px;margin-right:14px}
.nj .vh{flex-direction:column;gap:2px}
.nj .rack div{grid-template-columns:82px minmax(0,1fr) 30px}
.nj .rack em u{display:none}
.nj .week{grid-template-columns:1fr 1fr}
.nj .week div:not(.ev){display:none}
.nj .week div{border-left:0!important;min-height:0}
.nj .week div.ev:nth-child(n){border-top:1px solid var(--line);margin-top:-1px}
.nj .shelf div{grid-template-columns:1fr;row-gap:2px}
.nj .shelf em{text-align:left}
.nj .shelf b{padding:0}
.nj .bld{gap:22px}
.nj .bld li{width:36px;height:26px}
.nj .act li{font-size:13.5px}
.nj .act li span{display:block;margin:1px 0 0}
.nj .act li.tr{margin-left:-8px;margin-right:-8px}
.nj .act li.tr dl{gap:10px 22px}
.nj .act li.tr .sep{display:none}
}
.nj .open dl{display:flex;gap:44px;padding-bottom:7px;flex-wrap:wrap}
.nj .open dt{font-size:13px;color:var(--t3)}
.nj .open dd{font-size:21px;font-weight:590;letter-spacing:-.02em;color:var(--t1);margin-top:3px}
.nj .open dd.up{font-size:12.5px;font-weight:500;letter-spacing:0;color:var(--ok);margin-top:2px}
.nj .open{align-items:start}
.nj .open dl{padding-top:1px}
.nj .rack{row-gap:11px}
.nj .rack i{width:22px;height:22px;border-width:6px}
.nj .rack i.s{border-width:1.5px}
.nj .rack span{gap:6px}
.nj .week div{min-height:176px}
.nj .shelf{row-gap:16px}
.nj .shelf i{width:14px;height:26px}
.nj .shelf span{gap:5px}
.nj .bld{gap:44px}
.nj .bld li{width:56px;height:36px;font-size:13px}
.nj .bld ol{gap:5px;padding:7px}
@media (max-width:760px){
.nj .open dl{gap:18px 26px}
.nj .open dd{font-size:18px}
.nj .rack i{width:16px;height:16px;border-width:4.5px}
.nj .shelf i{width:11px;height:20px}
.nj .bld li{width:38px;height:28px}
.nj .week div{min-height:0}
}
.nj .shelf div{grid-template-columns:minmax(0,1fr) auto;align-items:baseline;row-gap:7px}
.nj .shelf b,.nj .shelf em{padding:0}
.nj .shelf span{grid-column:1/3;gap:4px;padding:0 3px 5px}
.nj .shelf i{width:13px;height:30px;border-radius:1px}
.nj .shelf{row-gap:20px}
.nj .rack i{width:28px;height:28px;border-width:7px;position:relative}
.nj .rack i.s{border-width:1.5px}
.nj .rack span{gap:7px}
.nj .rack{row-gap:13px}
.nj .week div{min-height:210px;padding:12px 12px 14px;font-size:13px}
.nj .week div.ev{background:none}
.nj .bld{gap:28px;border-bottom:1px solid var(--line2);padding:0 10px;flex-wrap:nowrap}
.nj .bld section{flex-direction:column-reverse;gap:0}
.nj .bld h6{order:-1;padding:10px 0 0;position:relative;top:44px;margin-top:-44px}
.nj .bld ol{border-radius:0;border-bottom:0;padding:7px 7px 9px}
.nj .bld li{width:46px;height:34px;border-radius:1px}
.nj #viz.bld{margin-bottom:56px}
.nj .books{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);column-gap:88px;align-items:start}
.nj .books .sub{font-size:clamp(17px,1.5vw,19px);line-height:1.6;color:var(--t2);max-width:24em;margin-top:18px}
.nj .stmt div{display:grid;grid-template-columns:minmax(0,1fr) 150px 150px;align-items:baseline;font-size:19px;letter-spacing:-.012em;color:var(--t2)}
.nj .stmt span{padding:11px 0}
.nj .stmt b{font-weight:440;color:var(--t1);text-align:right;padding:11px 0 11px 18px;margin-left:26px}
.nj .stmt .sh{font-size:13.5px;letter-spacing:0}
.nj .stmt .sh b{color:var(--t3);font-weight:500;padding-bottom:8px}
.nj .stmt .mid b,.nj .stmt .tot b{border-top:1px solid var(--t3)}
.nj .stmt .mid,.nj .stmt .tot{color:var(--t1)}
.nj .stmt .mid span,.nj .stmt .tot span{font-weight:590}
.nj .stmt .mid b,.nj .stmt .tot b{font-weight:590}
.nj .stmt .tot b{border-bottom:3px double var(--t3);padding-bottom:9px}
.nj .books .note{margin-top:22px}
.nj .chat{background:none;box-shadow:none!important;padding:0;min-height:230px;gap:14px}
.nj .bq{background:#12274A;border-radius:14px 14px 2px 14px;padding:11px 16px;font-size:17px}
.nj .ba{background:none;box-shadow:inset 0 0 0 1px var(--line2);border-radius:14px 14px 14px 2px;padding:14px 18px;font-size:17px;max-width:86%}
.nj .ba small{font-size:13px}
.nj .chat .note{margin-top:auto}
.nj section.state{margin-top:clamp(64px,7vw,104px)}
.nj .act li.tr{margin-left:0;margin-right:0;padding:14px 16px 15px}
@media (min-width:761px){
.nj .main{display:grid;grid-template-columns:minmax(0,1fr);align-content:start}
.nj .main.L1{grid-template-columns:236px minmax(0,1fr)}
.nj .main.L1 .bar{grid-column:1/3}
.nj .main.L1 .viz{grid-column:1/3;grid-row:2;border-top:0;margin-top:0;padding-top:4px}
.nj .main.L1 .open{grid-row:3;display:block;margin:30px 0 26px 26px;padding:22px 0 0;border-top:1px solid var(--line)}
.nj .main.L1 .act{grid-row:3;margin-left:0;padding-left:34px}
.nj .main.L1 .open dl,.nj .main.L3 .open dl{flex-direction:column;gap:16px;margin-top:22px}
.nj .main.L2{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}
.nj .main.L2 .bar,.nj .main.L2 .open{grid-column:1/3}
.nj .main.L2 .viz{margin-right:0;margin-bottom:26px}
.nj .main.L2 .act{margin-left:0;padding-left:36px}
.nj .main.L2 .act li{display:block}
.nj .main.L2 .act li em{display:block;margin-top:1px;color:var(--t1)}
.nj .main.L2 .act li span{display:block;margin:1px 0 0}
.nj .main.L2 .act li.tr{margin-left:-16px}
.nj .main.L2 .vh{flex-direction:column;gap:2px}
.nj .main.L3{grid-template-columns:minmax(0,1fr) 216px}
.nj .main.L3 .bar{grid-column:1/3}
.nj .main.L3 .viz{grid-column:1;grid-row:2;border-top:0;margin-top:0;padding-top:4px;margin-right:0}
.nj .main.L3 .open{grid-column:2;grid-row:2;display:block;padding:4px 26px 0 0;margin-left:30px}
.nj .main.L3 .open b#obig{font-size:40px}
.nj .week p{padding:9px 8px 10px}
.nj .week p span{white-space:nowrap}
.nj .main.L3 .act{grid-column:1/3}
}
@media (max-width:1000px){
.nj .books{grid-template-columns:1fr;row-gap:36px}
}
@media (max-width:760px){
.nj .main{display:flex;flex-direction:column}
.nj .main.L1 .viz,.nj .main.L3 .viz{order:1;border-top:0;margin-top:0;padding-top:0}
.nj .main.L1 .open,.nj .main.L3 .open{order:2;margin-top:26px}
.nj .main .act{order:3}
.nj .stmt div{grid-template-columns:minmax(0,1fr) 96px 96px;font-size:15.5px}
.nj .stmt b{margin-left:10px;padding-left:0}
.nj .rack i{width:19px;height:19px;border-width:5px}
.nj .rack i.s{border-width:1.5px}
.nj .rack span{gap:5px}
.nj .shelf i{width:9px;height:22px}
.nj .shelf span{gap:3px}
.nj .bld{flex-wrap:wrap;border-bottom:0;gap:22px 18px;padding:0}
.nj .bld ol{border-bottom:1px solid var(--line2)}
.nj .bld h6{position:static;margin:0;order:0;padding-top:8px}
.nj .bld section{flex-direction:column}
.nj #viz.bld{margin-bottom:0}
.nj .bld li{width:38px;height:28px}
.nj .week div{min-height:0}
.nj .qs button,.nj .bq,.nj .ba{font-size:15.5px}
}
.nj.njc{display:contents}
.nj header nav a[aria-current=page]{color:var(--t1)}
.nj footer .w{flex-wrap:wrap}
.nj footer .foot{justify-content:flex-start;gap:28px 72px;padding-top:44px;padding-bottom:36px;border-bottom:1px solid var(--line);color:var(--t3);font-size:14px}
.nj footer .foot>div{margin-right:auto}
.nj footer .foot .mark{color:var(--t1)}
.nj footer .foot p{margin-top:12px;line-height:1.7}
.nj footer nav{display:flex;flex-direction:column;gap:9px}
.nj footer a:hover{color:var(--t1)}
@media (max-width:760px){.nj footer .foot{gap:26px}.nj footer .foot>div{margin-right:0}}
.nj .more{margin-top:26px;font-size:15px}
.nj .more a{color:var(--t1);font-weight:560;border-bottom:1px solid var(--line2);padding-bottom:1px}
.nj .more a:hover{border-color:var(--t1)}
.nj .write{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);column-gap:88px;padding-bottom:clamp(72px,8vw,120px);align-items:start}
.nj .write h3{font-size:22px;font-weight:590;letter-spacing:-.02em}
.nj .write p{margin-top:10px;color:var(--t2);font-size:16px;max-width:24em}
.nj .form{display:grid;grid-template-columns:1fr 1fr;gap:16px 16px}
.nj .form label{display:block;font-size:13px;color:var(--t3)}
.nj .form label.wide{grid-column:1/3}
.nj .form input,.nj .form select,.nj .form textarea{display:block;width:100%;margin-top:6px;padding:11px 12px;font:inherit;font-size:15.5px;color:var(--t1);background:#07142A;border:1px solid var(--line2);border-radius:4px;appearance:none;-webkit-appearance:none}
.nj .form select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%23BCC7D8' stroke-width='1.5'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 13px center;padding-right:32px}
.nj .form input:focus,.nj .form select:focus,.nj .form textarea:focus{outline:none;border-color:var(--t1)}
.nj .form textarea{resize:vertical}
.nj .form .btn{justify-self:start;border:0}
.nj .form .btn:disabled{opacity:.45;cursor:default}
.nj .form .failed,.nj .sent{grid-column:1/3;font-size:15px;color:var(--t1);margin:0}
@media (max-width:1000px){.nj .write{grid-template-columns:1fr;row-gap:28px}}
@media (max-width:560px){.nj .form{grid-template-columns:1fr}.nj .form label.wide,.nj .form .failed{grid-column:1}}
.nj .miss .pairs{margin-top:44px;display:grid;row-gap:52px}
.nj .miss .pair{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);column-gap:64px;align-items:start}
.nj .miss h3{font-size:15px;font-weight:500;color:var(--t2);margin-bottom:10px}
.nj .miss .qb{background:#0A1A33;box-shadow:inset 0 0 0 1px var(--line2);border-radius:6px;padding:18px 22px}
.nj .miss .qb p{display:flex;justify-content:space-between;gap:16px;font-size:17px;line-height:1.4;color:var(--t2)}
.nj .miss .qb p+p{margin-top:10px}
.nj .miss .qb b{font-weight:440;color:var(--t1);white-space:nowrap}
.nj .miss .add .got{font-size:clamp(26px,2.7vw,36px);font-weight:590;line-height:1.15;letter-spacing:-.025em}
.nj .miss .add .how{margin-top:9px;font-size:17px;color:var(--t2)}
.nj .miss .sit{margin-top:60px;font-size:clamp(22px,2.6vw,34px);line-height:1.34;letter-spacing:-.02em;color:var(--t2);max-width:27em;font-weight:440}
.nj .miss .sit b{color:var(--t1);font-weight:590}
@media (max-width:760px){
.nj .miss .pairs{margin-top:32px;row-gap:40px}
.nj .miss .pair{grid-template-columns:1fr;row-gap:20px}
.nj .miss .qb{padding:14px 16px}
.nj .miss .qb p{font-size:16px}
.nj .miss .sit{margin-top:44px}
}
`
