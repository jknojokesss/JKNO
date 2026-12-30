// The look shared by the samples a business can run its whole day in: the fence company
// (pages/kittredge-fence.js), the general contractor (pages/brannock-builders.js) and the
// plumber (pages/pasko-plumbing.js).
// Side menu, day list, cash column, week schedule, side panel, and all of it on a phone.
//
// It lived inside the fence page until the contractor needed the same thing. Class names
// keep the "kf-" they started with; scripts/save-sample-screens.mjs relies on them.
import { DEMO_RENDER_HINTS, DEMO_UI as ui } from './demoFonts'

const INK = '#F3F6FB', BG = '#081627', CARD = '#0E2138', BORDER = '#1D3350', MUTED = '#A6B5CA', FAINT = '#94A2B8'

export default `
*{box-sizing:border-box;margin:0;padding:0}
${DEMO_RENDER_HINTS}
html body{background:${BG};color:${INK}}
input,select,textarea,button{font-family:${ui}}
input:focus,select:focus,textarea:focus{border-color:${INK}!important}
.num{font-variant-numeric:tabular-nums}
.fresh{animation:pop 1.6s ease}
@keyframes pop{0%,70%{background:rgba(95,211,154,.10)}100%{background:transparent}}
.qbrow:hover{background:#0B1B2F}
.kf{display:flex;min-height:calc(100vh - 44px);font:400 16px/1.45 ${ui};color:${INK};background:${BG}}
.kf button,.kf-panel>header button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left}
.kf button:focus-visible,.kf-panel button:focus-visible{outline:2px solid #8DB8FF;outline-offset:2px}
.kf-top{display:none}
.kf-side{width:212px;flex:none;background:#050F1C;border-right:1px solid ${BORDER};padding:24px 12px 20px;display:flex;flex-direction:column;position:sticky;top:44px;height:calc(100vh - 44px)}
.kf-biz{font-size:20px;font-weight:600;letter-spacing:-.02em;padding:0 10px 18px}
.kf-nav{display:grid;gap:2px}
.kf-nav button{padding:11px 10px;border-radius:5px;color:#C6D1E2}
.kf-nav button:hover{color:${INK}}
.kf-nav button.on{background:rgba(190,215,255,.11);color:${INK};font-weight:600}
.kf-role{margin-top:auto;padding:14px 10px 0;border-top:1px solid ${BORDER};color:${MUTED};font-size:15px}
.kf-role span{display:block;margin-bottom:2px}
.kf-role button{min-height:40px;margin-right:16px;color:${MUTED};border-bottom:2px solid transparent}
.kf-role button[aria-pressed=true]{color:${INK};border-color:#8DB8FF}
.kf-main{flex:1;min-width:0;padding:34px clamp(22px,3.4vw,52px) 60px}
.kf h1{font-size:30px;font-weight:600;letter-spacing:-.025em;line-height:1.15}
.kf h2{font-size:18px;font-weight:600;letter-spacing:-.01em;margin:34px 0 10px}
.kf-h{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:24px}
.kf-h div{display:flex;gap:8px;flex-wrap:wrap}
.kf-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,350px);gap:clamp(34px,4.6vw,76px);align-items:start}
.kf-two>*>h2:first-child{margin-top:0}
.kf .kf-b,.kf-panel .kf-b{min-height:42px;padding:9px 15px;border:1px solid #34537C;border-radius:5px;font-weight:600;font-size:15px;line-height:1.3;text-align:center;white-space:nowrap}
.kf .kf-b:hover{border-color:#8DB8FF}
.kf .kf-b.w{background:${INK};border-color:${INK};color:#07142A}
.kf-new{border:1px solid #34537C;border-radius:6px;background:${CARD};padding:16px 18px;margin-bottom:10px}
.kf-new b,.kf-r b{font-weight:600}
.kf-new p{margin:3px 0}
.kf-new small,.kf-r small{display:block;font-size:15px;color:${MUTED}}
.kf-new div{display:flex;gap:8px;margin-top:13px;flex-wrap:wrap}
.kf-r{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 18px;align-items:center;padding:13px 0;border-bottom:1px solid ${BORDER};width:100%}
.kf-r>span:first-child{min-width:0}
.kf-r.act{grid-template-columns:minmax(0,1fr) auto}
.kf-r em{font-style:normal;font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
.kf-r em small{font-weight:400}
.kf button.kf-r{border-bottom:1px solid ${BORDER}}
.kf button.kf-r:hover b{text-decoration:underline;text-underline-offset:4px;text-decoration-color:#34537C}
.kf .kf-l{display:inline;font-weight:600}
.kf .kf-l:hover{text-decoration:underline;text-underline-offset:4px}
.kf-none{color:${MUTED};padding:6px 0 10px}
.kf-big{font-size:42px;font-weight:600;letter-spacing:-.035em;line-height:1.1;font-variant-numeric:tabular-nums}
.kf-kv{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:6px 0;font-variant-numeric:tabular-nums}
.kf-kv span{color:#C6D1E2}
.kf-kv b{font-weight:600;white-space:nowrap}
.kf-kv.sum{border-top:1px solid ${BORDER};margin-top:7px;padding-top:12px}
.kf-kv .kf-b{min-height:34px;padding:5px 11px;font-size:14px;margin-left:8px}
.kf-due{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:0 10px;align-items:center;padding:6px 0;font-variant-numeric:tabular-nums}
.kf-due.p{grid-template-columns:62px minmax(0,1fr) auto auto}
.kf-due time{color:${MUTED};white-space:nowrap}
.kf-due small{color:${MUTED};font-size:15px}
.kf-due b{font-weight:600}
.kf-fold{display:none}
.kf-week{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0 14px;margin-bottom:30px}
.kf-day{border-top:1px solid #34537C;padding:10px 0 0;min-height:120px;min-width:0}
.kf-day.past{border-color:${BORDER}}.kf-day.past *{color:${FAINT}!important}
.kf-day h3{font-size:15px;font-weight:400;color:${MUTED};margin-bottom:8px}
.kf-day.now{border-color:${INK}}.kf-day.now h3{color:${INK};font-weight:600}
.kf-day>button{display:block;width:100%;background:${CARD};border-radius:5px;padding:9px 11px;margin-bottom:7px;font-size:15px;line-height:1.35}
.kf-day>button:hover{background:#14304F}
.kf-day>button b{display:block;font-weight:600}
.kf-day>button,.kf-day p{color:#C6D1E2}.kf-day>button b{color:${INK}}
.kf-day p{font-size:14.5px;color:${MUTED}}
.kf-acts{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 32px}
.kf-back{color:#8DB8FF!important;padding:0 0 12px!important}
.kf-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(30px,5vw,80px);max-width:900px}
.kf-cols h2{margin-top:0}
.kf-stock{columns:2;column-gap:56px}
.kf-stock .kf-r{break-inside:avoid;grid-template-columns:minmax(0,1fr) auto}
.kf-veil{position:fixed;inset:0;z-index:40;background:rgba(3,9,18,.62);display:flex;justify-content:flex-end}
.kf-panel{width:min(460px,100%);height:100%;overflow-y:auto;background:#0A1A30;border-left:1px solid #34537C;padding:0 24px 34px;font:400 16px/1.45 ${ui};color:${INK};overscroll-behavior:contain}
.kf-panel>header{position:sticky;top:0;z-index:2;background:#0A1A30;display:flex;justify-content:space-between;align-items:center;padding:20px 0 12px}
.kf-panel>header h2{font-size:22px;font-weight:600;letter-spacing:-.02em}
.kf-panel>header button{min-height:44px;color:#8DB8FF}
.kf-for{color:${MUTED};margin:0 0 18px}
.kf-pick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:6px}
.kf-pick button{min-height:54px;border:1px solid ${BORDER};border-radius:5px;background:${CARD};color:${INK};font-size:15px;line-height:1.25;cursor:pointer}
.kf-pick button.on,.kf-who button.on{background:${INK};color:#07142A;border-color:${INK}}
.kf-pick button:disabled{opacity:.35;cursor:default}
.kf-who{display:grid;gap:7px;margin-bottom:22px}
.kf-who button{display:flex;justify-content:space-between;gap:10px;min-height:50px;padding:12px 14px;border:1px solid ${BORDER};border-radius:5px;background:${CARD};color:${INK};font-size:16px;cursor:pointer;text-align:left}
.kf-who button small{font-size:15px;color:${MUTED}}
.kf-who button:disabled{cursor:default;color:${MUTED}}
.kf-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:60;background:${INK};color:#07142A;padding:13px 20px;border-radius:5px;font:500 16px/1.35 ${ui};width:max-content;max-width:calc(100vw - 32px);text-align:center}
.kf-crew{max-width:640px}
.kf-crew .kf-new{padding:20px;margin-bottom:16px}
.kf-crew .kf-new>b{display:block;font-size:21px;letter-spacing:-.015em}
.kf-crew ul{list-style:none;margin:12px 0 0}
.kf-crew li{padding:3px 0}
.kf-qb{margin:-34px calc(-1*clamp(22px,3.4vw,52px)) -60px}
.qbbody{min-height:calc(100vh - 44px)!important}
@media(max-width:1100px){.kf-stock{columns:1}.kf-two{grid-template-columns:minmax(0,1fr) 290px;gap:32px}}
@media(max-width:860px){
 .kf{display:block;font-size:17px}
 .kf-top{display:flex;justify-content:space-between;align-items:center;padding:9px 16px;border-bottom:1px solid ${BORDER};background:#050F1C;position:relative;z-index:31}
 .kf-top b{font-size:20px;font-weight:600;letter-spacing:-.02em}
 .kf-top b small{display:block;font-size:15px;font-weight:400;color:${MUTED};letter-spacing:0}
 .kf-side{display:none}
 .kf.mo .kf-side{display:flex;position:static;width:auto;height:auto;min-height:calc(100vh - 118px);border:0;padding:14px 8px 24px}
 .kf.mo .kf-main,.kf-biz{display:none}
 .kf-nav button{font-size:19px;padding:13px 10px}
 .kf-role{margin-top:26px;font-size:16px}
 .kf-main{padding:22px 16px 44px}
 .kf h1{font-size:27px}
 .kf-two,.kf-cols{display:flex;flex-direction:column;gap:30px;align-items:stretch}
 .kf-two>.kf-cash{order:-1}
 .kf-two>*>h2:first-child{margin-top:0}
 .kf-fold{display:flex!important;justify-content:space-between;width:100%;padding:13px 0!important;border-top:1px solid ${BORDER}!important;border-bottom:1px solid ${BORDER}!important;margin-top:16px;min-height:50px}
 .kf-fold span{color:${MUTED}}
 .kf-bills.shut,.kf-bills>h2{display:none}
 .kf-r{gap:4px 12px}
 .kf-new div .kf-b{flex:1;min-height:48px}
 .kf .kf-b{min-height:44px}
 .kf-week{display:block;margin:0}
 .kf-day{min-height:0;padding:10px 0 12px}
 .kf-day.past{display:none}
 .kf-day h3{font-size:16px}
 .kf-day>button{font-size:16px;padding:12px 14px}
 .kf-day p{font-size:16px}
 .kf-acts .kf-b{flex:1 1 40%}
 .kf-panel{border:0;padding:0 16px 34px}
 .kf-qb{margin:-22px -16px -44px}
}
@media (max-width:760px){
 .qbbody{flex-direction:column}
 .qbbody .qbnav{display:flex;width:100%!important;border-right:0!important;border-bottom:1px solid #1D3350;padding:8px 12px!important;overflow-x:auto;overflow-y:hidden!important;scrollbar-width:none}
 .qbnav>div{display:flex;flex:none;margin:0!important}
 .qbnav .qbhead,.qbhide{display:none!important}
 .qbnav button{width:auto!important;white-space:nowrap;padding:9px 11px!important;font-size:15px!important;border-radius:5px}
 .qbpad{padding:20px 16px 40px!important}
 .qbgrid{grid-template-columns:minmax(0,1fr) auto auto!important;gap:12px!important}
 .qbgrid>:nth-child(1),.qbgrid>:nth-child(2){display:none}
}`
