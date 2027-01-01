// The look of the shared daily samples (components/Workbench.js). Same rules as /tarrow, which it was copied from:
// if it can be tapped it has a blue edge and a lighter fill (or is solid blue), and rows that open something get a blue
// arrow. Orange means it needs the owner. Anything else is plain text, never blue and never boxed.
import { DEMO_RENDER_HINTS, DEMO_UI } from './demoFonts'

export const WORKBENCH_CSS = `
*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}
html body{background:#081627}
.tr{--bg:#081627;--panel:#0E2138;--deep:#050F1C;--ink:#F3F6FB;--mut:#B9C7DA;--line:#22395A;--line2:#34537C;--tap:#2F6FE4;--go:#8DB8FF;--soft:#1C3F6E;--edge:#6FA0EC;--box:#142D4E;--owe:#FFB184;--or:#F5935A;
 color:var(--ink);background:var(--bg);font:400 17px/1.45 ${DEMO_UI};display:flex;flex-direction:column;height:calc(100vh - var(--top,57px));height:calc(100dvh - var(--top,57px));overflow:hidden}
.tr button,.tr input,.tr select,.tr textarea{font:inherit;color:inherit}
.tr button{cursor:pointer;background:none;border:0;text-align:left}
.tr :is(button,a,input,select,textarea):focus-visible{outline:3px solid #8DB8FF;outline-offset:2px}
.tr :is(h1,h2,h3,.tr-nm,.tr-sum){color:var(--ink)}
.tr h1{font-size:30px;font-weight:590;letter-spacing:-.02em;line-height:1.1}
.tr h2{font-size:19px;font-weight:590;letter-spacing:-.01em;line-height:1.25;margin:32px 0 10px;display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.tr p{color:var(--mut)}.tr h1+p{margin-top:6px}
.tr-body{flex:1;min-height:0;display:flex}
.tr-side{display:none}
.tr-main{flex:1;min-width:0;overflow-y:auto;padding:22px 18px 36px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.tr .mobilenav::after{display:none}
.tr .mobilenav{-webkit-mask:none!important;mask:none!important;flex:none;display:grid;grid-template-columns:repeat(5,1fr);background:var(--deep);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.tr .mobilenav button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 2px 10px;color:var(--mut);position:relative;min-height:60px}
.tr .mobilenav svg{width:24px;height:24px}
.tr .mobilenav .on{color:var(--go);font-weight:590}
.tr .mobilenav .on::before{content:"";position:absolute;top:-1px;left:22%;right:22%;height:3px;background:var(--tap);border-radius:0 0 3px 3px}
.tr .mobilenav i{position:absolute;top:8px;left:calc(50% + 11px);width:9px;height:9px;border-radius:50%;background:var(--or);font-size:0}
.tr .jk-rail nav button i{margin-left:auto;min-width:20px;padding:0 6px;border-radius:10px;background:var(--or);color:#07142A;font:600 12.5px/20px ${DEMO_UI};text-align:center}
/* buttons */
.tr .btn{min-height:48px;border-radius:6px;padding:11px 18px;font-weight:590;line-height:1.25;border:1.5px solid var(--edge);background:var(--soft);color:#fff;text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.tr .btn:hover{background:#28558F}
.tr .btn.w{background:var(--tap);border-color:var(--tap);color:#fff}.tr .btn.w:hover{background:#2660CC}
.tr .btn[disabled]{opacity:.45;cursor:default}
.tr .btn svg{width:20px;height:20px;flex:none}
.tr .grow{flex:1}
.tr-btns{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.tr .link,.tr .tr-tab button,.tr .tr-back{display:inline-block;border:1.5px solid var(--edge);border-radius:6px;background:var(--soft);color:#fff;font-weight:550;padding:8px 14px;min-height:42px}
.tr :is(.link,.tr-tab button,.tr-back):hover{background:#28558F}.tr-list+.link,.tr-tab+.link{margin-top:12px}
/* the pack: marks only, nothing here looks like a button or a checkbox */
.tr-punch{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;margin-top:14px;max-width:420px}
.tr-punch i{height:10px;border-radius:2px;background:#3A4F6C}
.tr-punch i.on{background:#C5D2E4}
.tr-punch i.new{animation:trpunch .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes trpunch{from{transform:scaleX(.1);opacity:0}}
.tr-card{margin-top:20px}
.tr-card p{color:#D3DCE9}
.tr-nm{display:block;font-size:27px;font-weight:590;letter-spacing:-.02em;line-height:1.15;margin:2px 0 6px}
.tr button.tr-nm{font-size:24px;font-weight:590;line-height:1.15;width:100%;min-height:52px;display:flex;justify-content:space-between;align-items:center;margin:8px 0 10px;padding:8px 14px;background:var(--box);border:1.5px solid var(--edge);border-radius:8px}.tr button.tr-nm:hover{background:var(--soft)}.tr button.tr-nm::after{content:"›";color:var(--go);font-size:28px;line-height:1}
.tr-card .left{display:flex;justify-content:space-between;gap:12px;font-weight:590;color:var(--ink);margin-top:14px}
.tr-card .left+.tr-punch{margin-top:10px}
.tr-card .say{margin-top:8px}
/* week */
.tr-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:18px}
.tr-week button{text-align:center;padding:8px 0 7px;border-radius:6px;font-size:14px;color:#D3DCE9;border:1.5px solid var(--edge);background:var(--box);min-height:76px}
.tr-week b{display:block;font-size:20px;font-weight:590;color:var(--ink);line-height:1.25}
.tr-week small{font-size:13px;display:block;min-height:18px}
.tr-week .on,.tr-week .on b{background:var(--tap);color:#fff}.tr-week .on{border-color:#fff}
.tr-weeknav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}
.tr-weeknav b{font-weight:590;font-size:18px}.tr .tr-weeknav .btn{width:48px;padding:0;font-size:24px}
.tr-grid{display:none}
/* rows */
.tr-list{border-top:1px solid var(--line2)}.tr-list>:last-child{border-bottom:1px solid var(--line2)}
.tr-list:has(>button.tr-row,>.tr-who>button.tr-row){background:var(--box);border:1.5px solid var(--edge);border-radius:8px;overflow:hidden}.tr-list:has(>button.tr-row,>.tr-who>button.tr-row)>:last-child{border-bottom:0}
.tr-list:has(>button.tr-row,>.tr-who>button.tr-row)>*+*{border-top:1px solid #47689A!important}
button.tr-row,.tr-who:has(>button.tr-row)>.tr-btns{padding-left:14px!important;padding-right:14px!important}
.tr-list>*+:not(.tr-btns){border-top:1px solid var(--line)!important}
.tr-row{display:grid;grid-template-columns:minmax(0,1fr) auto 12px;gap:1px 12px;width:100%;padding:13px 0;align-items:baseline}
.tr-row.t{grid-template-columns:80px minmax(0,1fr) auto 12px}
.tr-row.flat{grid-template-columns:minmax(0,1fr) auto}
button.tr-row:hover{background:var(--soft)}
.tr-row b{font-weight:590;font-size:18px;overflow-wrap:anywhere}
.tr-row time{white-space:nowrap}
.tr-row em{font-style:normal;white-space:nowrap}
.tr-row small{font-size:15.5px;color:var(--mut);grid-column:1/-2}.tr-row.t small{grid-column:2/-2}.tr-row.flat small{grid-column:1/-1}
button.tr-row::after{content:"›";grid-column:-2/-1;grid-row:1/span 2;align-self:center;color:var(--go);font-size:28px;line-height:1;text-align:right}
.tr-row.past time,.tr-row.past b{color:var(--mut);font-weight:500}
.tr .owe{color:var(--owe);font-weight:590}
.tr-who .tr-btns{padding:0 0 13px;margin:0}.tr-who .btn{min-height:44px;padding:9px 16px}.tr-who:has(>button.tr-row) .btn{background:#28558F}
.tr-who .tr-row{padding-bottom:9px}
.tr-kv{display:flex;justify-content:space-between;gap:16px;padding:11px 0}
.tr-kv span{color:var(--mut)}.tr-kv b{font-weight:590;text-align:right}
.tr-news .tr-who>:first-child{display:block;font-weight:590;font-size:18px;padding:13px 0 0}.tr-news p{padding:2px 0 10px}.tr h1+p+.tr-news{margin-top:20px}
.tr-sum{font-size:22px;font-weight:590!important}
/* profit and loss */
.tr .tr-when{width:auto;padding-right:38px}
.tr-pl .tr-kv{padding:7px 0}.tr-pl h2{margin:22px 0 4px}.tr-head+.tr-cols .tr-pl>h2:first-child{margin-top:0}
.tr-kv.tot{border-top:1px solid var(--line2);padding-top:10px}.tr-kv.tot span{color:var(--ink);font-weight:590}
.tr-pl .net{border-top:3px double #7C93B5;margin-top:18px;padding:12px 0;align-items:baseline;font-size:24px}.tr-pl .net span{color:var(--ink);font-weight:590}
.tr-tab{width:100%;border-collapse:collapse}.tr-tab :is(th,td){text-align:right;padding:10px 0;border-bottom:1px solid var(--line);font-weight:400}.tr-tab thead th{color:var(--mut);font-size:15px;padding:0 0 6px}.tr-tab th:first-child{text-align:left}.tr-tab td:last-child{font-weight:590}.tr .tr-tab button{min-width:58px;min-height:36px;padding:5px 12px;text-align:center}.tr-tab :is(td,tbody th){padding:6px 0}
/* whatsapp, closed off from the portal */
.tr-wa{margin-top:34px;border:1.5px solid #008069;border-radius:8px;overflow:hidden}
.tr .tr-wa h2{margin:0;padding:12px 16px;background:#008069;color:#fff;font-size:18px}
.wa-chat{padding:14px 16px 16px;background:#EFEAE2;color:#111B21;display:flex;flex-direction:column;gap:8px}
.wa-b{position:relative;max-width:90%;width:fit-content;padding:9px 12px 25px;border-radius:9px;border-top-left-radius:0;background:#fff;box-shadow:0 1px 1px rgba(11,20,26,.16);line-height:1.4}
.wa-b.me{margin-left:auto;background:#D9FDD3;border-radius:9px;border-top-right-radius:0;min-width:120px}
.wa-b u{display:block;color:#0A6FA3}.tr button.wa-b{background:#fff;width:100%;max-width:90%}
.wa-t{position:absolute;right:10px;bottom:5px;font-size:13px;line-height:1.2;color:#54656F;white-space:nowrap}
.tr .wa-save{display:block;width:100%;background:var(--soft);padding:13px 16px;border-top:1.5px solid var(--edge)}.tr .wa-save:hover{background:#28558F}
.wa-save small{display:block;font-size:15px;color:var(--mut)}.wa-save strong{display:flex;justify-content:space-between;gap:12px;font-weight:590;font-size:18px}
.wa-save strong span{color:var(--go);font-size:26px;line-height:1}
/* client */
.tr .tr-back{margin-bottom:16px}
.tr-foot{position:sticky;bottom:-36px;margin:26px -18px -36px;padding:12px 18px 14px;background:var(--bg);border-top:1px solid var(--line);display:flex;gap:10px}.tr-foot .btn{flex:1}
.tr .tr-do{display:none}
.tr-chips{display:flex;flex-wrap:wrap;gap:8px;padding:2px 14px 14px}
.tr .chip{background:var(--soft);border:1.5px solid var(--edge);border-radius:6px;padding:9px 16px;min-height:44px;color:#fff;font-weight:550}
.tr .chip:hover{background:#28558F}.tr .chip.on{background:var(--tap);border-color:#fff}
.tr :is(input,select,textarea){width:100%;min-height:50px;border-radius:6px;border:1.5px solid #7F93B0;background:var(--deep);padding:11px 14px;font-size:17px}
.tr textarea{display:block;min-height:128px;resize:vertical;line-height:1.45}
.tr select{appearance:none;background:var(--soft) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%238DB8FF' stroke-width='2'%3E%3Cpath d='M1 1l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center;border-color:var(--edge)}
.tr ::placeholder{color:#94A2B8;opacity:1}
.tr-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}
/* sheet and notice */
.tr-veil{position:fixed;inset:0;z-index:40;background:rgba(3,9,18,.66);display:flex;align-items:flex-end}
.tr-sheet{width:100%;max-height:92dvh;overflow-y:auto;background:#0D2039;border:1px solid #47689A;border-radius:12px 12px 0 0;padding:22px 18px calc(18px + env(safe-area-inset-bottom))}
.tr-sheet h3{font-size:23px;font-weight:590;letter-spacing:-.02em;line-height:1.2}
.tr-sheet h3+p{margin-top:5px}
.tr-sheet label,.tr-lab{display:block;margin-top:16px;color:var(--mut);font-size:16px}
.tr-sheet label>*{margin-top:5px}
/* what a client sees: its own header, so it is never taken for the portal */
.tr-pub{padding:0!important}.tr-pub>p{background:#234A7E;color:#fff;padding:12px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px;position:sticky;top:0;z-index:1}
.tr .tr-pub>p button{color:#fff;font-weight:590;min-height:40px;border:1.5px solid #fff;border-radius:6px;padding:6px 14px}.tr-pub>div{padding:22px 18px 24px}
.tr-offer .link{margin-top:10px}.tr-sheet h3+.tr-pick{margin-top:14px}.tr-sheet select{color:#fff}
.tr-offer{border-top:1px solid var(--line);margin-top:16px}.tr-offer:first-of-type{border:0;margin-top:0}
.tr-part{margin-top:14px;color:var(--mut);font-size:16px}
.tr-times{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px}.tr .tr-times .chip{padding:9px 4px;text-align:center}
.tr-hours{display:grid;grid-template-columns:52px 1fr 1fr;gap:8px 10px;align-items:center;margin-top:14px}
.tr-sign{display:block;width:100%;height:130px;border:1.5px solid #7F93B0;border-radius:6px;touch-action:none;cursor:crosshair;background:var(--deep)}
.tr-signed{display:block;height:70px;max-width:100%}
.tr-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tr-pick{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.tr-pick .chip{flex:1 1 auto;text-align:center;min-height:48px}
.tr-send{display:grid;gap:10px;margin-top:16px}
.tr-note{position:fixed;z-index:50;left:12px;right:12px;bottom:calc(72px + env(safe-area-inset-bottom));background:#F3F6FB;color:#07142A;border-radius:8px;padding:13px 16px;box-shadow:0 12px 40px rgba(0,0,0,.45);display:flex;justify-content:space-between;gap:14px;align-items:center;animation:trin .25s ease-out}
@keyframes trin{from{transform:translateY(14px);opacity:0}}
.tr-body:has(.tr-foot)~.tr-note{bottom:calc(146px + env(safe-area-inset-bottom))}
.tr-note b{display:block;font-weight:590}.tr-note span{font-size:16px;color:#33455F}
.tr .tr-note button{color:#0B3E8F;font-weight:590;min-height:44px;padding:4px 12px;border:1.5px solid #2F6FE4;border-radius:6px}
.tr-note div+div{display:flex;gap:8px;flex:none}
.tr-tag{font-size:15.5px;margin-top:30px}
@media(max-width:380px){.tr-row.t{grid-template-columns:74px minmax(0,1fr) auto 12px}}
@media(min-width:600px){.tr-main{padding:28px 32px 40px}.tr-foot{margin:26px -32px -40px;padding:12px 32px 14px;bottom:-40px}
 .tr-veil{align-items:center;justify-content:center}.tr-sheet{width:480px;border-radius:12px;padding:26px}.tr-note{left:auto;right:20px;width:400px}}
@media(min-width:861px){
 .tr-news .tr-who{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center}.tr-news p{padding-bottom:13px}.tr-news .tr-btns{grid-column:2;grid-row:1/span 2;padding:0}.tr-news .btn{flex:none}
 .tr{font-size:16px}.tr .mobilenav{display:none}
 .tr-side{display:flex;flex-direction:column;width:200px;flex:none;padding:20px 12px;overflow-y:auto}
 .tr-main{padding:30px clamp(24px,4vw,56px) 44px}.tr-main>*{max-width:1080px}
 .tr-foot{display:none}.tr .tr-do{display:inline-flex}
 .tr-week{display:none}.tr .tr-note{bottom:20px}
 .tr-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid #47689A;border-radius:8px;overflow:hidden;margin-top:12px}
 .tr-grid>div{min-height:250px;padding:0 6px 10px}.tr-grid>div+div{border-left:1px solid #2C486E}
 .tr .tr-grid .d{display:block;width:calc(100% + 12px);margin:0 -6px 8px;text-align:center;padding:8px 0;color:#fff;background:var(--soft);border-bottom:1.5px solid var(--edge)}.tr .tr-grid .d:hover{background:#28558F}
 .tr-grid .d b{display:block;font-size:20px;font-weight:590;line-height:1.2}.tr-grid .d.on{background:var(--tap)!important;color:#fff!important}
 .tr .tr-grid .s{display:block;width:100%;background:#2A5C9E;border:1.5px solid #A9CBFF;border-radius:6px;color:#fff;padding:6px 8px;margin-top:6px;font-size:14px;line-height:1.3}
 .tr .tr-grid .s:hover{background:#3469B3}.tr-grid .s b{display:block;font-weight:590;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .tr .tr-grid .s.past{background:transparent;border-color:#5577A8;color:var(--mut)}.tr .tr-grid .s.past:hover{background:var(--box)}.tr-grid em{display:block;text-align:center;font-style:normal;color:var(--mut);padding-top:10px}
}
@media(min-width:1040px){.tr-cols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 48px;align-items:start}.tr-cols>div+div>:first-child{margin-top:18px}.tr-cols>div:first-child>h2:first-child{margin-top:18px}}
@media(prefers-reduced-motion:reduce){.tr *{animation:none!important}}
.tr-bar{height:8px;border-radius:2px;background:#22395A;margin:2px 0 12px;position:relative;overflow:hidden}
.tr-bar i{position:absolute;left:0;top:0;bottom:0;background:#C5D2E4}.tr-bar.lo i{background:var(--or)}
.tr-who>.tr-bar{margin:0 0 13px}
.tr-lines{margin-top:10px}.tr-lines .tr-kv{padding:5px 0}.tr-lines .tr-kv b{font-weight:500}.tr-lines .sum{border-top:1px solid var(--line2);margin-top:4px;padding-top:9px}.tr-lines .sum :is(span,b){color:var(--ink);font-weight:590}
.tr-news .tr-lines{padding-bottom:12px;max-width:520px;margin-top:0}
.tr-news .tr-btns{padding-bottom:14px}
.tr-tab tfoot :is(th,td){border-top:1px solid var(--line2);border-bottom:0;font-weight:590;padding-top:11px}
.tr-tab td{white-space:nowrap}
.tr-feed{margin-top:auto;padding:24px 10px 4px;font-size:14px;color:#D3DCE9}.tr-feed span{display:block;color:var(--mut);margin-bottom:6px}.tr-feed em{display:block;font-style:normal;padding:3px 0 3px 16px;position:relative}.tr-feed em::before{content:"";position:absolute;left:0;top:11px;width:7px;height:7px;border-radius:50%;background:#3FBF7F}
.tr-list>.tr-who>.tr-row:not(button){cursor:default}
.tr-qty{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:8px 14px;align-items:center;margin-top:16px}.tr-qty span small{display:block;color:var(--mut);font-size:15px}
@media(max-width:599px){.tr-tab :is(td,tfoot th){font-size:15px}.tr-tab td+td{padding-left:8px}}
@media(min-width:861px){.tr-news .tr-who>.tr-lines{grid-column:1}.tr-news .tr-btns{padding-bottom:0;max-width:420px;justify-content:flex-end}}
/* The card the opening popup leads to: its outline stands off the words. */
.tr [data-lead]:not(.qw){outline-offset:9px}
.tr .tr-list .tr-who[data-lead]:not([data-alert]):not([data-seat]){outline-offset:-3px}
.tr [data-alert][data-lead]{margin:14px 0 22px;border-color:transparent}.tr .tr-news:has([data-lead]){border-color:transparent}
@media(min-width:861px){.tr-news .tr-who{column-gap:28px}.tr-news .tr-btns{max-width:460px;margin:12px 0}}
`
