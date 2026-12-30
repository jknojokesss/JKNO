// Sample for a one-person home repair business (Wickham Home Repair, invented).
//
// The link opens straight into the portal and everything is done here by hand.
// It used to have a WhatsApp chat beside it that did the same steps. The owner
// found the two together confusing, so the chat is out. One closed-off section on
// Today shows what WhatsApp does: a voice note, and the job it filled in. It is a
// picture, not a second place to click around in. No opening popup on this one,
// the owner asked for it to open straight on the day. The version with the chat is on the branch
// wickham-with-whatsapp-chat.
//
// One job is one record from first text to paid. Its stage is the only thing
// that decides what can be done next:
//   lead -> addr -> priced -> ok -> booked -> going -> done -> billed -> paid
//
// Nothing here is connected to anything. Pinned to Wednesday, December 30, 2026.
import { useCallback, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import SampleHead from '../components/SampleHead'
import DemoFontLinks from '../components/DemoFontLinks'
import DemoLobby from '../components/DemoLobby'
import { DEMO_PORTAL_ROOT_CLASS, DEMO_RENDER_HINTS, DEMO_UI } from '../lib/demoFonts'

const TODAY = '2026-12-30'
const DAYS = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const at = (d) => new Date(`${d}T12:00:00Z`)
const weekday = (d) => WD[at(d).getUTCDay()]
const short = (d) => `${MON[at(d).getUTCMonth()]} ${at(d).getUTCDate()}`
const dayName = (d) => (d === TODAY ? 'today' : d === DAYS[1] ? 'tomorrow' : weekday(d))
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`
const usd = (n) => '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })
const hrs = (h) => `${h} ${Number(h) === 1 ? 'hour' : 'hours'}`
const first = (j) => j.name.split(' ')[0]
const made = (j) => j.price - (j.parts || 0)
const isDone = (j) => ['done', 'billed', 'paid'].includes(j.stage)
const WAYS = { text: 'text', email: 'email', whatsapp: 'WhatsApp' }
const them = (t) => ({ t })
const us = (t) => ({ me: true, t })

const old = (id, name, what, addr, phone, price, parts, hours, day, more) => ({
  id, name, what, addr, phone, email: '', price, parts, hours, day, time: 600, stage: 'paid', msgs: [], ...more,
})
const JOBS = [
  { id: 'brandt', name: 'Leah Brandt', phone: '(732) 555-0117', email: 'leah@example.com', what: 'Kitchen light', addr: '', price: 0, parts: 0, hours: 0, day: null, time: null, stage: 'lead', isNew: true,
    msgs: [them('Hi, the light in my kitchen stopped working. Can you come fix it?')],
    script: { addr: '48 Linden Ave', a: '48 Linden Ave. It flickers and then goes off.', note: 'Flickers and then goes off', ok: 'Yes please. Can you come today?' } },
  { id: 'marsh', name: 'Missed call', phone: '(732) 555-0148', email: '', what: 'Front door won’t close', addr: '', price: 0, parts: 0, hours: 0, day: null, time: null, stage: 'lead', isNew: true, missed: true,
    msgs: [{ sys: 'Missed call, 8:12 AM. This text went out by itself:' }, us('Sorry I missed you, this is Wickham Home Repair. What do you need fixed?'), them('My front door won’t close all the way')],
    script: { name: 'Theo Marsh', addr: '9 Quarry Lane', a: 'It’s Theo Marsh, 9 Quarry Lane', note: 'Side door is open during the day', ok: 'That works. When can you come?' } },
  { id: 'adler', name: 'Miriam Adler', phone: '(732) 555-0162', email: 'miriam@example.com', what: 'Bedroom door sticks', addr: '31 Holly Court', price: 160, parts: 12, hours: 1, day: TODAY, time: 510, stage: 'done',
    msgs: [them('The bedroom door is sticking again'), us('It’s $160, parts included. I can come Wednesday at 8:30.'), them('Perfect')] },
  { id: 'novak', name: 'Carl Novak', phone: '(732) 555-0135', email: 'carl@example.com', what: 'New garbage disposal', addr: '5 Fenwick Road', note: 'Bring the disposal, it’s in the garage', price: 340, parts: 0, hours: 0, day: TODAY, time: 750, stage: 'booked',
    msgs: [us('It’s $340, disposal included. Does Wednesday at 12:30 work?'), them('Yes, see you then')] },
  { id: 'ortega', name: 'Nina Ortega', phone: '(732) 555-0181', email: '', what: 'Hang three shelves', addr: '220 Birch Street, Apt 4', note: 'Brick wall. Bring the hammer drill', price: 190, parts: 0, hours: 0, day: TODAY, time: 870, stage: 'booked',
    msgs: [us('It’s $190 for the three shelves. Wednesday at 2:30?'), them('Great, thank you')] },
  { id: 'pell', name: 'Judy Pell', phone: '(732) 555-0109', email: '', what: 'Toilet keeps running', addr: '77 Mill Pond Road', price: 175, parts: 0, hours: 0, day: DAYS[1], time: 540, stage: 'booked', msgs: [them('Thursday at 9 is good')] },
  { id: 'okafor', name: 'Ben Okafor', phone: '(732) 555-0173', email: 'ben@example.com', what: 'Patch and paint a ceiling', addr: '14 Summit Place', price: 450, parts: 0, hours: 0, day: DAYS[1], time: 720, stage: 'booked', msgs: [them('Ok for Thursday noon')] },
  { id: 'reese', name: 'Dana Reese', phone: '(732) 555-0126', email: 'dana@example.com', what: 'New storm door', addr: '602 Prospect Street', price: 520, parts: 0, hours: 0, day: DAYS[5], time: 600, stage: 'booked', msgs: [them('Monday works')] },
  { id: 'harlan', name: 'Pete Harlan', phone: '(732) 555-0154', email: '', what: 'Back gate won’t latch', addr: '18 Orchard Street', price: 280, parts: 0, hours: 0, day: null, time: null, stage: 'priced', msgs: [us('It’s $280, parts included. Want me to come?')] },
  { id: 'lind', name: 'Eva Lind', phone: '(732) 555-0192', email: 'eva@example.com', what: 'Patch the hallway wall', addr: '3 Garden Terrace', price: 385, parts: 46, hours: 4, day: '2026-12-28', time: 540, stage: 'billed', billed: '2026-12-28', via: 'email', msgs: [us('All done. Your bill is $385.')] },
  { id: 'duarte', name: 'Luis Duarte', phone: '(732) 555-0140', email: '', what: 'Leaky kitchen faucet', addr: '90 Cedar Bridge', price: 235, parts: 58, hours: 1.5, day: '2026-12-22', time: 540, stage: 'billed', billed: '2026-12-22', via: 'text', msgs: [us('All done. Your bill is $235.')] },
  { id: 'kessel', name: 'Ruth Kessel', phone: '(732) 555-0168', email: 'ruth@example.com', what: 'Rehang cabinet doors', addr: '41 Vine Street', price: 310, parts: 24, hours: 2.5, day: '2026-12-18', time: 540, stage: 'billed', billed: '2026-12-18', via: 'email', match: true, msgs: [us('All done. Your bill is $310.')] },
  old('p1', 'Hal Moreno', 'Fix the porch step', '12 Beech Road', '(732) 555-0111', 265, 38, 3, '2026-12-16', { how: 'card' }),
  old('p2', 'Judy Pell', 'Shower door track', '77 Mill Pond Road', '(732) 555-0109', 210, 31, 1.5, '2026-12-14', { how: 'Zelle' }),
  old('p3', 'Ines Farrow', 'New bathroom faucet', '8 Willow Way', '(732) 555-0133', 290, 96, 2, '2026-12-10', { how: 'card' }),
  old('p4', 'Sol Whitman', 'Three window screens', '25 Park Avenue', '(732) 555-0177', 225, 54, 2, '2026-12-08', { how: 'check' }),
  old('p5', 'Ben Okafor', 'Loose stair railing', '14 Summit Place', '(732) 555-0173', 240, 18, 2, '2026-12-03', { how: 'cash' }),
]
const GOING_OUT = [
  { d: '2027-01-04', t: 'Truck insurance', a: 268 },
  { d: '2027-01-05', t: 'Supply store card', a: 612 },
  { d: '2027-01-08', t: 'Van payment', a: 385 },
]
const START = {
  jobs: JOBS,
  cash: 9640,
  other: [],
  seq: 10,
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}
html body{background:#081627}
.hr{--bg:#081627;--panel:#0E2138;--deep:#050F1C;--line:#22395A;--line2:#34537C;--tap:#2F6FE4;--soft:#16325A;--edge:#5C8FDB;--ink:#F3F6FB;--text:#D3DCE9;--mut:#B9C7DA;--blue:#8DB8FF;--or:#F5935A;
 color:var(--text);font:400 17px/1.45 ${DEMO_UI};background:var(--bg);display:flex;flex-direction:column;height:calc(100vh - var(--top,57px));height:calc(100dvh - var(--top,57px));overflow:hidden}
.hr button,.hr input,.hr select{font:inherit;color:inherit}
.hr button{cursor:pointer;background:none;border:0;text-align:left}
.hr button:focus-visible,.hr a:focus-visible,.hr input:focus-visible,.hr select:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.hr h1{font-size:27px;font-weight:590;letter-spacing:-.025em;line-height:1.15;color:var(--ink)}
.hr h2{font-size:18px;font-weight:590;letter-spacing:-.01em;color:var(--ink);margin:30px 0 8px;display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.hr h2 span{font-weight:400;font-size:16px;color:var(--mut)}
.hr p{color:var(--mut)}
.hr-body{flex:1;min-height:0;display:flex}
.hr-side{display:none}
.hr-main{flex:1;min-width:0;overflow-y:auto;padding:20px 18px 32px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;position:relative}
.hr .mobilenav::after{display:none}
.hr .mobilenav{-webkit-mask:none!important;mask:none!important;flex:none;display:grid;grid-template-columns:repeat(3,1fr);background:var(--deep);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.hr .mobilenav button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:9px 2px 10px;font-size:14px;color:var(--mut);position:relative;min-height:58px}
.hr .mobilenav svg{width:23px;height:23px}
.hr .mobilenav button.on{color:var(--ink);font-weight:590}
.hr .mobilenav button.on{background:#12294A}
.hr .mobilenav i{position:absolute;top:5px;left:calc(50% + 8px);min-width:19px;height:19px;border-radius:10px;background:var(--or);color:#07142A;font:590 13px/19px ${DEMO_UI};text-align:center}
/* rows */
.hr-list{border-top:1px solid var(--line)}
.hr-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 14px;width:100%;padding:14px 0;border-bottom:1px solid var(--line)!important;align-items:baseline}
.hr-row.t{grid-template-columns:82px minmax(0,1fr) auto}
.hr-row b{font-weight:590;color:var(--ink);font-size:18px}
.hr-row time{color:var(--ink);font-size:17px;white-space:nowrap}
.hr-row em{font-style:normal;color:var(--ink);white-space:nowrap}
.hr-row small{font-size:16px;color:var(--mut);grid-column:1/-1}
.hr-row.t small{grid-column:2/-1}
button.hr-row:hover b{text-decoration:underline;text-decoration-color:var(--line2);text-underline-offset:4px}
.hr-row.past time,.hr-row.past b{color:var(--mut)}
.hr-kv{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid var(--line)}
.hr-kv span{color:var(--mut);flex:none}.hr-kv b{font-weight:500;color:var(--ink);text-align:right}
.hr-kv.sum{border-bottom:0}.hr-kv.sum span{color:var(--ink)}.hr-kv.sum b{font-weight:590;font-size:21px}
@keyframes hrnew{from{background:rgba(245,147,90,.26)}to{background:transparent}}
.hr-kv b.new{animation:hrnew 2.6s ease-out;border-radius:4px;box-shadow:0 0 0 4px transparent}
/* next job */
.hr-next{background:var(--panel);border:1px solid var(--line2);border-radius:8px;padding:16px;margin-top:16px}
.hr-next .big{display:block;width:100%;font-size:22px;font-weight:590;letter-spacing:-.02em;color:var(--ink);line-height:1.25;margin:2px 0 4px}
.hr-next p{color:var(--text)}
.hr-btns{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.hr .btn{min-height:50px;border-radius:6px;padding:12px 18px;font-weight:590;font-size:17px;line-height:1.25;border:1px solid var(--line2);color:var(--ink);text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.hr .btn.w{background:#F3F6FB;color:#07142A;border-color:#F3F6FB}
.hr .btn.w:hover{background:#fff}
.hr .btn:hover{border-color:var(--blue)}
.hr .btn[disabled]{opacity:.5;cursor:default}
.hr .grow{flex:1}
.hr .link{color:var(--blue);padding:8px 0;min-height:44px;font-size:17px}
/* job */
.hr-do{display:none}
.hr-back{color:var(--blue)!important;padding:4px 14px 10px 0!important;font-size:17px;min-height:40px}
.hr-steps{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:16px 0 8px}
.hr-steps i{height:5px;background:var(--line);border-radius:2px}.hr-steps i.on{background:var(--blue)}
.hr-foot{position:sticky;bottom:-32px;margin:22px -18px -32px;padding:12px 18px 16px;background:var(--bg);border-top:1px solid var(--line);display:flex;gap:10px}
.hr-foot .btn{flex:1}
.hr-call{display:flex;gap:10px;margin:14px 0 4px}.hr-call .btn{flex:1;min-height:46px;padding:9px 8px;font-weight:500}
/* bubbles */
.hr-bub{max-width:86%;padding:10px 14px;border-radius:14px;background:#142B48;color:var(--ink);width:fit-content;line-height:1.42;overflow-wrap:anywhere}
.hr-bub.me{margin-left:auto;background:#234A7E}
.hr-texts{display:flex;flex-direction:column;gap:8px}
.hr-texts .sys{font-size:15.5px;color:var(--mut)}
.hr-type{display:flex;gap:8px}
.hr input,.hr select{width:100%;min-height:50px;border-radius:6px;border:1px solid var(--line2);background:var(--panel);padding:10px 14px;font-size:17px;color:var(--ink)}
.hr select{appearance:none;background:var(--panel) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23A6B5CA' stroke-width='2'%3E%3Cpath d='M1 1l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center}
.hr ::placeholder{color:#94A2B8;opacity:1}
.hr-type .btn{flex:none;padding:10px 16px}
/* the portal's own bar, phone only: the side menu says it on a computer */
.hr-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:-20px -18px 18px;padding:13px 18px;background:#12294A;border-bottom:1px solid var(--line2)}
.hr-bar b{font-size:17px;font-weight:590;color:var(--ink)}
/* week */
.hr-week{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:16px 0 6px}
.hr-week button{text-align:center;padding:8px 0;border-radius:6px;font-size:15px;color:var(--mut);min-height:64px;border:1px solid transparent}
.hr-week b{display:block;font-size:20px;font-weight:590;color:var(--ink);line-height:1.25}
.hr-week button.on{background:var(--panel);border-color:var(--line2);color:var(--ink)}
.hr-week u{display:block;width:5px;height:5px;border-radius:3px;margin:3px auto 0;background:transparent}.hr-week .has u{background:var(--blue)}
/* sheet + notice */
.hr-veil{position:fixed;inset:0;z-index:40;background:rgba(3,9,18,.6);display:flex;align-items:flex-end}
.hr-sheet{width:100%;max-height:92dvh;overflow-y:auto;background:#0A1A30;border-top:1px solid var(--line2);border-radius:12px 12px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom))}
.hr-sheet h3{font-size:22px;font-weight:590;letter-spacing:-.02em;color:var(--ink);line-height:1.2}
.hr-sheet label{display:block;margin-top:14px;color:var(--mut);font-size:16px}
.hr-sheet label input,.hr-sheet label select{margin-top:5px}
.hr-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.hr-pick{display:grid;gap:8px;margin-top:14px}
.hr-pick button{border:1px solid var(--line2)!important;border-radius:6px;padding:12px 14px!important;min-height:52px;color:var(--ink)!important;display:flex;justify-content:space-between;gap:12px;align-items:center}
.hr-pick.c3{grid-template-columns:repeat(3,1fr)}.hr-pick.c3 button{justify-content:center}
.hr-pick button.on{border-color:var(--blue)!important;background:rgba(141,184,255,.12)!important}
.hr-pick small{color:var(--mut);font-size:15.5px}
.hr-note{position:fixed;z-index:50;left:12px;right:12px;top:calc(var(--top,57px) + 10px);background:#F3F6FB;color:#07142A;border-radius:10px;padding:13px 14px;box-shadow:0 12px 40px rgba(0,0,0,.45);animation:hrin .28s ease-out;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center}
@keyframes hrin{from{transform:translateY(-16px);opacity:0}}
.hr-note b{font-weight:590;font-size:17px}.hr-note span{font-size:16px;line-height:1.35;grid-column:1}
.hr-note div{grid-column:2;grid-row:1/3;display:flex;flex-direction:column;gap:2px}
.hr-note button{color:#0B3E8F!important;font-weight:590;min-height:36px;padding:4px 6px!important;text-align:right!important}
.hr-wa{margin-top:26px;border:1px solid var(--line2);border-radius:10px;overflow:hidden}
.hr .hr-wa h2{margin:0;padding:12px 16px;background:#008069;color:#fff;font-size:18px}
.wa-chat{padding:14px 14px 16px;background:#EFEAE2;color:#111B21;display:flex;flex-direction:column;gap:8px}
.wa-b{position:relative;max-width:90%;width:fit-content;padding:9px 12px 25px;border-radius:9px;border-top-left-radius:0;background:#fff;box-shadow:0 1px 1px rgba(11,20,26,.16);line-height:1.4}
.wa-b.me{margin-left:auto;background:#D9FDD3;border-radius:9px;border-top-right-radius:0}
.wa-b::before{content:"";position:absolute;top:0;left:-7px;border:7px solid transparent;border-top-color:#fff;border-right-width:0}
.wa-b.me::before{left:auto;right:-7px;border-top-color:#D9FDD3;border-right-width:7px;border-left-width:0}
.wa-t{position:absolute;right:10px;bottom:5px;display:flex;align-items:center;gap:4px;font-size:13px;line-height:1.2;color:#54656F}
.wa-v{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.wa-v svg{flex:none;width:22px;height:22px;color:#54656F}.wa-v div{display:flex;align-items:center;gap:2.5px;height:26px}
.wa-v i{width:3px;border-radius:2px;background:#4B7F73}.wa-v span{font-size:14px;color:#54656F}
.hr .wa-job{display:block;width:100%;padding:14px 16px 8px;background:var(--panel)}
.wa-job small{display:block;font-size:15px;color:var(--mut)}.wa-job strong{display:flex;justify-content:space-between;font-size:18px;font-weight:590;color:var(--ink);margin-bottom:4px}
.wa-job .hr-kv{padding:8px 0}.wa-job .hr-kv:last-child{border:0}
.hr-wa+p{margin-top:12px}
.hr-tag{font-size:15px;color:var(--mut);margin-top:26px}
/* What can be tapped. Blue means tap, orange means it needs him, and nothing else
   uses either: solid blue is the main step, blue edge is any other button, a raised
   list with blue arrows opens a job. Plain lines on the page are only to read. */
.hr .btn{background:var(--soft);border-color:var(--edge);color:#CFE1FF}
.hr .btn.w,.hr .btn.w:hover{background:var(--tap);border-color:var(--tap);color:#fff}
.hr-list:has(>.hr-row){background:var(--panel);border:1px solid var(--line2);border-radius:8px}
.hr-row{grid-template-columns:minmax(0,1fr) auto 12px;padding:14px}
.hr-row.t{grid-template-columns:78px minmax(0,1fr) auto 12px}
.hr .hr-row:last-child{border-bottom:0!important}
.hr-row::after{content:"›";grid-column:-2/-1;grid-row:1/span 2;align-self:center;color:var(--blue);font-size:26px;line-height:1;text-align:right}
.hr-row small{grid-column:1/-2}.hr-row.t small{grid-column:2/-2}
.hr-row em.need{color:#FFB184}
.hr-next .big::after{content:" ›";color:var(--blue)}
.wa-job strong span{color:var(--blue);font-size:26px;line-height:1}
.hr-steps i.on{background:#C5D2E4}
.hr-bub.me{background:#2B3A50}
.hr-week button{border-color:var(--line2);background:var(--panel)}
.hr-week button.on{background:var(--tap);border-color:var(--tap);color:#fff}.hr-week .on b{color:#fff}.hr-week .has.on u{background:#fff}
.hr-pick button{background:var(--soft);border-color:var(--edge)!important}
.hr-pick button.on{background:var(--tap)!important;border-color:var(--tap)!important}.hr-pick .on small{color:#fff}
.hr input,.hr select{background-color:#050F1C;border-color:#5A6C86}
.hr .mobilenav button.on svg{color:var(--blue)}
@media(prefers-reduced-motion:reduce){.hr *{animation:none!important}}
@media(min-width:861px){
 .hr{font-size:16px}
 .hr .mobilenav{display:none}
 .hr-side{display:flex;flex-direction:column;width:200px;flex:none;padding:20px 12px;overflow-y:auto}
 .hr-main{padding:28px clamp(24px,4vw,56px) 40px}
 .hr-bar{display:none}
 .hr-main>*{max-width:1080px}
 .hr-foot{display:none}.hr-do{display:block;margin-top:14px}.hr-do .btn{min-width:200px}
 .hr-call .btn{flex:none;padding:9px 18px}
 .hr-veil{align-items:center;justify-content:center}.hr-sheet{width:460px;border:1px solid var(--line2);border-radius:10px;padding:26px}
 .hr-note{left:auto;right:20px;width:380px}
}
@media(min-width:1040px){.hr-cols{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:0 48px;align-items:start}.hr-cols>div:nth-child(2)>h2:first-child{margin-top:16px}}`

const ICON = {
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  jobs: 'M14.5 6.5a4 4 0 0 1 5-2l-2.6 2.6 2 2 2.6-2.6a4 4 0 0 1-5.5 4.7L8 19.200a2 2 0 0 1-2.800-2.800l8-8a4 4 0 0 1 1.300-1.900z',
  money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM6 9v0M18 15v0',
}
const TABS = [['today', 'Today'], ['jobs', 'Jobs'], ['money', 'Money']]
const HEIGHTS = [8, 14, 20, 11, 17, 23, 13, 9, 19, 15, 22, 10, 16, 21, 12, 8, 18, 13]
const KV = ({ k, v, sum, mark }) => <div className={`hr-kv${sum ? ' sum' : ''}`}><span>{k}</span><b key={mark ? String(v) : 'v'} className={mark ? 'new' : ''}>{v}</b></div>

export default function HomeRepair() {
  const [db, setDb] = useState(START)
  const [tab, setTab] = useState('today')
  const [open, setOpen] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [note, setNote] = useState(null)
  const [day, setDay] = useState(TODAY)
  const [find, setFind] = useState('')
  const [allDone, setAllDone] = useState(false)
  const live = useRef(db)
  const undo = useRef(null)
  const timers = useRef([])
  const main = useRef(null)
  const root = useRef(null)
  const openNow = useRef(open)
  openNow.current = open

  // Everything goes through here, so a timer never writes over something newer.
  const change = useCallback((fn) => { live.current = fn(live.current); setDb(live.current) }, [])
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const get = (id) => live.current.jobs.find((j) => j.id === id)
  const edit = (id, patch) => change((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, ...(typeof patch === 'function' ? patch(j) : patch) } : j)) }))
  const text = (id, m) => edit(id, (j) => ({ msgs: [...j.msgs, m] }))
  useEffect(() => { if (main.current) main.current.scrollTop = 0 }, [tab, open])
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), note.stay || 6000); return () => clearTimeout(t) }, [note])
  // The bar above the sample is a different height on a phone, and not there at all inside another page.
  useEffect(() => {
    const fit = () => { const b = document.querySelector('.m-sample-lobby'); if (root.current) root.current.style.setProperty('--top', `${b ? b.offsetHeight : 0}px`) }
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [])

  // The phone's back button closes what is open instead of leaving the sample.
  const deep = open || sheet
  const pushed = useRef(false)
  useEffect(() => {
    if (deep && !pushed.current) { try { window.history.pushState({ ...window.history.state, hr: 1 }, ''); pushed.current = true } catch (e) { /* framed page */ } }
  }, [deep])
  useEffect(() => {
    const back = () => { if (!pushed.current) return; pushed.current = false; setSheet(null); setOpen(null) }
    window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back)
  }, [])
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') setSheet(null) }
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc)
  }, [])

  const goTab = (t) => { setOpen(null); setTab(t) }
  // Says what came in, unless that job is already on the screen.
  const tell = (id, n) => { if (openNow.current !== id) setNote(n) }

  /* ── The steps ── */

  const ask = (id) => {
    const j = get(id); if (!j || j.stage !== 'lead') return
    text(id, us('Yes, I can fix that. What’s the address?'))
    edit(id, { isNew: false, asked: true })
    if (!j.script) return
    later(1800, () => {
      const s = j.script
      text(id, them(s.a))
      edit(id, { stage: 'addr', addr: s.addr, note: s.note, name: s.name || j.name, missed: false })
      const n = get(id)
      tell(id, { t: n.name, s: s.a, go: () => setOpen(id) })
    })
  }
  const sendPrice = (id, price) => {
    const j = get(id); if (!j || !['addr', 'priced'].includes(j.stage) || !(price > 0)) return
    text(id, us(`It’s ${usd(price)}, parts included. Want me to come?`))
    edit(id, { stage: 'priced', price, isNew: false })
    if (!j.script) return
    later(1800, () => {
      if (get(id).stage !== 'priced') return
      text(id, them(j.script.ok))
      edit(id, { stage: 'ok' })
      tell(id, { t: `${first(get(id))} said yes to ${usd(price)}`, s: j.script.ok, go: () => setOpen(id) })
    })
  }
  const openTimes = (d) => {
    const busy = live.current.jobs.filter((j) => j.day === d && j.time != null).map((j) => j.time)
    return [600, 660, 990, 1050, 540, 720, 840, 900].filter((t) => busy.every((b) => Math.abs(b - t) >= 90)).slice(0, 4).sort((a, b) => a - b)
  }
  const book = (id, { day: d, time }) => {
    const j = get(id); if (!j) return
    const moved = j.stage === 'booked'
    text(id, us(`You’re booked for ${dayName(d)} at ${clock(time)}. See you then.`))
    edit(id, { stage: 'booked', day: d, time, isNew: false })
    setDay(d)
    if (d !== TODAY || moved) return
    later(5500, () => {
      if (get(id).stage !== 'booked') return
      setNote({ t: `${first(j)} at ${clock(time)}`, s: `Time to leave. ${j.addr}`, act: 'On my way', go: () => going(id), stay: 9000 })
    })
  }
  const going = (id) => {
    const j = get(id); if (!j || j.stage !== 'booked') return
    setNote(null)
    text(id, us('I’m on my way.'))
    edit(id, { stage: 'going' })
  }
  const logJob = (id, { parts, hours }) => {
    const j = get(id); if (!j) return
    edit(id, { stage: isDone(j) ? j.stage : 'done', parts, hours, day: j.day || TODAY })
    setOpen(id)
  }
  const bill = (id, { via, price }) => {
    const j = get(id); if (!j || j.stage !== 'done') return
    const amount = price || j.price
    if (via !== 'email') text(id, us(`All done. Your bill for the ${j.what.toLowerCase()} is ${usd(amount)}. You can pay from the link, or by cash, check or Zelle.`))
    else text(id, { sys: `Bill for ${usd(amount)} sent by email` })
    edit(id, { stage: 'billed', billed: TODAY, via, price: amount })
  }
  const paid = (id, how) => {
    const j = get(id); if (!j || j.stage !== 'billed') return
    undo.current = live.current
    // A deposit QuickBooks already has is in the bank balance already.
    if (!j.match || how !== 'Zelle') change((d) => ({ ...d, cash: d.cash + j.price }))
    edit(id, { stage: 'paid', how, match: false })
    setNote({ t: `${first(j)} is marked paid`, s: `${usd(j.price)}, ${how}`, act: 'Undo', go: () => change(() => undo.current) })
  }
  const saveJob = (f) => {
    const id = f.id || `n${live.current.seq}`
    const given = { name: f.name.trim(), what: f.what.trim(), addr: f.addr.trim(), phone: f.phone, email: f.email, note: f.note, price: Number(f.price) || 0 }
    if (f.id) {
      const j = get(id)
      edit(id, { ...given, missed: false, parts: Number(f.parts) || 0, hours: Number(f.hours) || 0, stage: j.stage === 'lead' && given.addr ? 'addr' : j.stage })
      return id
    }
    change((d) => ({ ...d, seq: d.seq + 1, jobs: [...d.jobs, { id, parts: 0, hours: 0, msgs: [], day: null, time: null, stage: given.price ? 'ok' : given.addr ? 'addr' : 'lead', ...given }] }))
    return id
  }
  const spend = (what, amount) => { change((d) => ({ ...d, cash: d.cash - amount, other: [...d.other, { what, amount }] })) }

  /* ── Screens ── */
  const jobs = db.jobs
  const J = jobs.find((j) => j.id === open)
  const todays = jobs.filter((j) => j.day === TODAY && j.time != null).sort((a, b) => a.time - b.time)
  const left = todays.filter((j) => !isDone(j))
  const next = todays.find((j) => j.stage === 'going') || left[0]
  const answer = jobs.filter((j) => ['lead', 'addr'].includes(j.stage))
  const toBook = jobs.filter((j) => ['priced', 'ok'].includes(j.stage))
  const toBill = jobs.filter((j) => j.stage === 'done')
  const waiting = jobs.filter((j) => j.stage === 'billed').sort((a, b) => (a.billed < b.billed ? -1 : 1))
  // A deposit that fits a bill is already in the bank balance, so that bill is not still coming in.
  const landed = waiting.filter((j) => j.match)
  const owed = waiting.filter((j) => !j.match)
  const coming = owed.reduce((n, j) => n + j.price, 0)
  const out = GOING_OUT.reduce((n, g) => n + g.a, 0)
  const M = month(jobs)
  const said = jobs.find((j) => j.id === 'adler')
  const RIGHT = { done: 'Bill it', billed: 'Billed', paid: 'Paid' }
  const people = jobs.filter((j) => ['lead', 'addr'].includes(j.stage) || (j.stage === 'ok' && j.script))

  const NEEDS = ['New text', 'Missed call', 'Needs a price', 'Pick a time', 'Said yes, pick a time', 'Bill it']
  const Row = ({ j, time, right, sub }) => (
    <button type="button" className={`hr-row${time ? ' t' : ''}${time && isDone(j) ? ' past' : ''}`} onClick={() => setOpen(j.id)}>
      {time && <time>{clock(j.time)}</time>}<b>{j.missed ? j.phone : j.name}</b><em className={NEEDS.includes(right) ? 'need' : ''}>{right}</em><small>{sub}</small>
    </button>
  )
  const STATUS = { lead: 'New text', addr: 'Needs a price', priced: 'Price sent', ok: 'Said yes, pick a time', booked: 'Booked', going: 'On the way', done: 'Done, not billed', billed: 'Billed', paid: 'Paid' }

  const todayScreen = (
    <>
      <h1>{left.length ? `${left.length} ${left.length === 1 ? 'job' : 'jobs'} left today` : 'You’re done for today'}</h1>
      <p>Wednesday, December 30</p>
      <div className="hr-cols"><div>
      {next && (
        <section className="hr-next">
          <p>{next.stage === 'going' ? 'On the way' : `Next, ${clock(next.time)}`}</p>
          <button type="button" className="big" onClick={() => setOpen(next.id)}>{next.name}, {next.what.toLowerCase()}</button>
          <p>{next.addr}</p>
          {next.note && <p>{next.note}</p>}
          <div className="hr-btns">
            {next.stage === 'going'
              ? <button type="button" className="btn w grow" onClick={() => setSheet({ k: 'log', id: next.id })}>Job’s done</button>
              : <button type="button" className="btn w grow" onClick={() => going(next.id)}>I’m on my way</button>}
            <a className="btn" href={mapLink(next)} target="_blank" rel="noopener noreferrer">Directions</a>
          </div>
        </section>
      )}
      <section className="hr-wa">
        <h2>Or just say it on WhatsApp</h2>
        <div className="wa-chat">
          <div className="wa-b me">
            <div className="wa-v" aria-label="Voice note, 6 seconds"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z" /></svg><div aria-hidden="true">{HEIGHTS.map((h, i) => <i key={i} style={{ height: h }} />)}</div><span>0:06</span></div>
            “Adler’s door is done. Twelve for hinges, one hour.”
            <span className="wa-t">9:22 AM<svg viewBox="0 0 18 11" width="17" height="11" fill="none" stroke="#4FB6EC" strokeWidth="1.6" aria-hidden="true"><path d="M1 6l3.500 3.500L11 1.500M7.500 8.500l1 1L16 1.500" /></svg></span>
          </div>
          <div className="wa-b">Saved on Miriam Adler’s job. Want me to send the bill?<span className="wa-t">9:22 AM</span></div>
        </div>
        <button type="button" className="wa-job" onClick={() => setOpen('adler')}>
          <small>What it saved in your portal</small>
          <strong>{said.name}<span aria-hidden="true">›</span></strong>
          <KV k="Parts" v={usd(said.parts)} /><KV k="Time" v={hrs(said.hours)} /><KV k="You made" v={usd(made(said))} />
        </button>
      </section>
      <p>Same way to book a job, send a bill or ask who hasn’t paid.</p>
      </div><div>
      {people.length > 0 && <><h2>New customers</h2><div className="hr-list">{people.map((j) => <Row key={j.id} j={j} right={j.stage === 'ok' ? 'Pick a time' : j.stage === 'addr' ? 'Needs a price' : j.asked ? 'Asked' : j.missed ? 'Missed call' : 'New text'} sub={j.what} />)}</div></>}
      <h2>The day</h2>
      <div className="hr-list">{todays.map((j) => <Row key={j.id} j={j} time right={RIGHT[j.stage] || usd(j.price)} sub={j.what} />)}</div>
      <h2>Your cash</h2>
      <div className="hr-list">
        <KV k="Bank and cash today" v={usd(db.cash)} />
        <KV k="Billed, still coming in" v={usd(coming)} />
        <KV k="Going out by Jan 8" v={usd(out)} />
      </div>
      <button type="button" className="link" onClick={() => goTab('money')}>See the money</button>
      </div></div>
      <p className="hr-tag">Sample. The business and every number are made up.</p>
    </>
  )

  const q = find.trim().toLowerCase()
  const hits = q ? jobs.filter((j) => `${j.name} ${j.what} ${j.addr} ${j.phone}`.toLowerCase().includes(q)) : []
  const dayJobs = jobs.filter((j) => j.day === day && j.time != null).sort((a, b) => a.time - b.time)
  const jobsScreen = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <h1>Jobs</h1><button type="button" className="btn" onClick={() => setSheet({ k: 'job' })}>New job</button>
      </div>
      <input type="search" aria-label="Find a customer" placeholder="Find a customer or address" value={find} onChange={(e) => setFind(e.target.value)} />
      {q ? (
        <><h2>{hits.length ? `${hits.length} found` : 'Nobody by that name'}</h2>{hits.length > 0 && <div className="hr-list">{hits.map((j) => <Row key={j.id} j={j} right={STATUS[j.stage]} sub={`${j.what}${j.day ? `, ${short(j.day)}` : ''}`} />)}</div>}</>
      ) : (
        <div className="hr-cols"><div>
          <div className="hr-week">
            {DAYS.map((d) => {
              const n = jobs.filter((j) => j.day === d && j.time != null).length
              return <button type="button" key={d} aria-pressed={d === day} aria-label={`${weekday(d)} ${short(d)}, ${n} jobs`} className={`${d === day ? 'on' : ''}${n ? ' has' : ''}`} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)}<b>{at(d).getUTCDate()}</b><u /></button>
            })}
          </div>
          <h2>{cap(dayName(day))}{day > DAYS[1] ? `, ${short(day)}` : ''}</h2>
          {dayJobs.length ? <div className="hr-list">{dayJobs.map((j) => <Row key={j.id} j={j} time right={RIGHT[j.stage] || usd(j.price)} sub={j.what} />)}</div> : <p>Nothing booked.</p>}
          </div><div>
          {toBook.length > 0 && <><h2>Not booked yet</h2><div className="hr-list">{toBook.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={`${j.what}. ${STATUS[j.stage]}`} />)}</div></>}
          {answer.length > 0 && <><h2>New customers</h2><div className="hr-list">{answer.map((j) => <Row key={j.id} j={j} right={STATUS[j.stage]} sub={j.what} />)}</div></>}
        </div></div>
      )}
    </>
  )

  const moneyScreen = (
    <>
      <h1>Money</h1>
      <div className="hr-cols"><div>
      <div style={{ marginTop: 12 }}>
        <KV k="Bank and cash today" v={usd(db.cash)} />
        <KV k="Billed, still coming in" v={`+ ${usd(coming)}`} />
        <KV k="Going out by Jan 8" v={`− ${usd(out)}`} />
        <KV k="Left after that" v={usd(db.cash + coming - out)} sum />
      </div>
      {toBill.length > 0 && <><h2>Ready to bill</h2><div className="hr-list">{toBill.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={j.what} />)}</div></>}
      {landed.length > 0 && <><h2>Looks paid, check it</h2><div className="hr-list">{landed.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub="A Zelle deposit from Dec 29 fits this bill. It’s already in your bank balance." />)}</div></>}
      <h2>Billed, not paid yet <span>{usd(coming)}</span></h2>
      {owed.length ? <div className="hr-list">{owed.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={`Billed ${j.billed === TODAY ? 'today' : short(j.billed)} by ${WAYS[j.via]}`} />)}</div> : <p>Nothing. Every bill is paid.</p>}
      </div><div>
      <h2>December jobs <span>{M.list.length} done</span></h2>
      <div className="hr-list">
        <KV k="Charged" v={usd(M.price)} /><KV k="Parts" v={usd(M.parts)} /><KV k="You made" v={usd(M.price - M.parts)} /><KV k="Per hour of work" v={usd(Math.round((M.price - M.parts) / M.hours))} />
      </div>
      <h2>What each job made</h2>
      <div className="hr-list">{M.list.slice(0, allDone ? 99 : 4).map((j) => <Row key={j.id} j={j} right={usd(made(j))} sub={`${j.what}, ${hrs(j.hours)}`} />)}</div>
      {!allDone && M.list.length > 4 && <button type="button" className="link" onClick={() => setAllDone(true)}>Show all {M.list.length}</button>}
      <h2>Going out <span>{usd(out)}</span></h2>
      <div className="hr-list">{GOING_OUT.map((g) => <KV key={g.t} k={`${short(g.d)}, ${g.t.toLowerCase()}`} v={usd(g.a)} />)}</div>
      {db.other.length > 0 && <><h2>Other costs today</h2><div className="hr-list">{db.other.map((o, i) => <KV key={i} k={o.what} v={usd(o.amount)} />)}</div></>}
      <button type="button" className="link" onClick={() => setSheet({ k: 'cost' })}>Add a cost, like gas</button>
      </div></div>
      <p className="hr-tag">Bills, payments and costs are saved in QuickBooks too.</p>
    </>
  )

  const jobScreen = J && (() => {
    const step = { lead: 1, addr: 1, priced: 2, ok: 2, booked: 3, going: 3, done: 4, billed: 5, paid: 6 }[J.stage]
    const say2 = {
      lead: J.asked ? 'Asked for the address.' : 'New customer. Get the address first.', addr: 'Has an address. Needs a price.', priced: 'Price sent. Waiting for a yes.', ok: `Said yes to ${usd(J.price)}. Pick a time.`,
      booked: `Booked for ${J.day ? dayName(J.day) : ''} at ${J.time != null ? clock(J.time) : ''}.`, going: 'You’re on the way.', done: 'Done. Ready to bill.',
      billed: `Billed ${J.billed === TODAY ? 'today' : J.billed ? short(J.billed) : ''} by ${WAYS[J.via]}. ${J.match ? 'Looks paid.' : 'Not paid yet.'}`, paid: `Paid, ${J.how}.`,
    }[J.stage]
    const before = jobs.filter((x) => x.name === J.name && x.id !== J.id && x.stage === 'paid')
    const foot = {
      lead: !J.asked ? ['Ask for the address', () => ask(J.id)] : !J.script && ['Add the address', () => setSheet({ k: 'job', id: J.id })], addr: ['Send a price', () => setSheet({ k: 'price', id: J.id })], priced: ['Pick a time', () => setSheet({ k: 'time', id: J.id })], ok: ['Pick a time', () => setSheet({ k: 'time', id: J.id })],
      booked: ['I’m on my way', () => going(J.id)], going: ['Job’s done', () => setSheet({ k: 'log', id: J.id })], done: ['Send the bill', () => setSheet({ k: 'bill', id: J.id })], billed: ['Mark it paid', () => setSheet({ k: 'paid', id: J.id })], paid: null,
    }[J.stage]
    return (
      <>
        <button type="button" className="hr-back" onClick={() => setOpen(null)}>‹ {TABS.find((t) => t[0] === tab)[1]}</button>
        <h1>{J.missed ? J.phone : J.name}</h1>
        <p style={{ fontSize: 18, color: '#D3DCE9' }}>{J.what}</p>
        <div className="hr-steps" role="img" aria-label={`Step ${step} of 6`}>{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} className={n <= step ? 'on' : ''} />)}</div>
        <p style={{ color: '#F3F6FB' }} aria-live="polite">{say2}</p>
        {foot && <div className="hr-do"><button type="button" className="btn w" onClick={foot[1]}>{foot[0]}</button></div>}
        <div className="hr-cols"><div>
        {J.match && J.stage === 'billed' && (
          <div className="hr-next"><p>A {usd(J.price)} Zelle deposit from Dec 29 is in QuickBooks. It fits this bill.</p><div className="hr-btns"><button type="button" className="btn grow" onClick={() => paid(J.id, 'Zelle')}>That’s the one</button></div></div>
        )}
        <div className="hr-call">
          {J.phone && <a className="btn" href={`tel:${J.phone.replace(/\D/g, '')}`}>Call</a>}
          {J.addr && <a className="btn" href={mapLink(J)} target="_blank" rel="noopener noreferrer">Directions</a>}
          <button type="button" className="btn" onClick={() => setSheet({ k: 'job', id: J.id })}>Edit</button>
        </div>
        <div style={{ marginTop: 10 }}>
          <KV k="Address" v={J.addr || 'Not yet'} mark={!!J.addr && !!J.script} />
          {J.day && <KV k="When" v={`${cap(dayName(J.day) === weekday(J.day) ? `${weekday(J.day)}, ${short(J.day)}` : dayName(J.day))}, ${clock(J.time)}`} mark={!!J.script} />}
          <KV k="Phone" v={J.phone || 'None'} />
          {J.note && <KV k="Note" v={J.note} />}
          <KV k="Price" v={J.price ? usd(J.price) : 'Not yet'} mark={!!J.price && !!J.script} />
          {isDone(J) && <><KV k="Parts" v={usd(J.parts)} mark={!!J.script} /><KV k="Time" v={hrs(J.hours)} mark={!!J.script} /><KV k="You made" v={usd(made(J))} sum mark={!!J.script} /></>}
        </div>
        {isDone(J) && J.hours > 0 && <p>That’s {usd(Math.round(made(J) / J.hours))} for each hour you worked.</p>}
        </div><div>
        {J.msgs.length > 0 && <h2>Texts</h2>}
        <div className="hr-texts">{J.msgs.map((m, i) => (m.sys ? <p key={i} className="sys">{m.sys}</p> : <div key={i} className={`hr-bub${m.me ? ' me' : ''}`}>{m.t}</div>))}</div>
        <Reply key={J.id} name={first(J)} onSend={(t) => text(J.id, us(t))} />
        {before.length > 0 && <><h2>Before this</h2><div className="hr-list">{before.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={`${j.what}, ${short(j.day)}`} />)}</div></>}
        </div></div>
        {foot && <div className="hr-foot"><button type="button" className="btn w" onClick={foot[1]}>{foot[0]}</button></div>}
      </>
    )
  })()

  const count = answer.filter((j) => j.isNew).length
  return (
    <>
      <SampleHead title="Wickham Home Repair | Home repair sample" description="Sample for a home repair business: every job, bill and payment in one place, and it all works through WhatsApp too. Made-up business." path="/wickham" />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </Head>
      <DemoLobby />
      <div className={`hr ${DEMO_PORTAL_ROOT_CLASS}`} ref={root}>
        <div className="hr-body">
          <aside className="hr-side jk-rail">
            <div className="jk-rail-brand"><b>Wickham</b><span>Home repair</span></div>
            <nav>{TABS.map(([id, l]) => <button type="button" key={id} className={tab === id ? 'on' : ''} onClick={() => goTab(id)}>{l}</button>)}</nav>
          </aside>
          <main className="hr-main" ref={main}><div className="hr-bar"><b>Wickham Home Repair</b></div>{J ? jobScreen : tab === 'jobs' ? jobsScreen : tab === 'money' ? moneyScreen : todayScreen}</main>
        </div>
        <nav className="mobilenav" aria-label="Screens">
          {TABS.map(([id, l]) => (
            <button type="button" key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => goTab(id)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={ICON[id]} /></svg>{l}{id === 'today' && count > 0 && <i>{count}</i>}
            </button>
          ))}
        </nav>
        {note && (
          <div className="hr-note" role="status"><b>{note.t}</b><span>{note.s}</span><div><button type="button" onClick={() => { const g = note.go; setNote(null); g() }}>{note.act || 'Open'}</button><button type="button" onClick={() => setNote(null)}>Close</button></div></div>
        )}
        {sheet && (
          <div className="hr-veil" onClick={(e) => { if (e.target === e.currentTarget) setSheet(null) }}>
            <div className="hr-sheet" role="dialog" aria-modal="true">
              <Sheet
                key={sheet.k + (sheet.id || '')} s={sheet} j={jobs.find((j) => j.id === sheet.id)} times={openTimes} close={() => setSheet(null)}
                done={(v) => {
                  setSheet(null)
                  if (sheet.k === 'price') sendPrice(sheet.id, v.price)
                  if (sheet.k === 'time') book(sheet.id, v)
                  if (sheet.k === 'log') logJob(sheet.id, v)
                  if (sheet.k === 'bill') bill(sheet.id, v)
                  if (sheet.k === 'paid') paid(sheet.id, v.how)
                  if (sheet.k === 'cost') spend(v.what, v.amount)
                  if (sheet.k === 'job') { const id = saveJob({ ...v, id: sheet.id }); setOpen(id) }
                }}
              />
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function month(jobs) {
  const list = jobs.filter((j) => isDone(j) && j.day && j.day.startsWith('2026-12')).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.time - a.time))
  const sum = (k) => list.reduce((n, j) => n + Number(j[k] || 0), 0)
  return { list, price: sum('price'), parts: sum('parts'), hours: sum('hours') || 1 }
}
const mapLink = (j) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(j.addr)}`

function Reply({ name, onSend }) {
  const [t, setT] = useState('')
  return (
    <form className="hr-type" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (t.trim()) onSend(t.trim()); setT('') }}>
      <input aria-label={`Text ${name}`} placeholder={`Text ${name === 'Missed' ? 'them' : name}`} value={t} onChange={(e) => setT(e.target.value)} enterKeyHint="send" autoComplete="off" /><button type="submit" className="btn">Send</button>
    </form>
  )
}

function Sheet({ s, j, times, done, close }) {
  const [f, setF] = useState(() => ({
    price: { price: j?.price || '' }, time: { day: j?.day || TODAY, time: null }, log: { parts: s.parts ?? '', hours: s.hours ?? '' }, bill: { price: j?.price, via: 'text' }, paid: { how: j?.match ? 'Zelle' : 'cash' }, cost: { what: '', amount: '' },
    job: { name: j && !j.missed ? j.name : '', what: j?.what || '', addr: j?.addr || '', phone: j?.phone || '', email: j?.email || '', note: j?.note || '', price: j?.price || '', parts: j?.parts || '', hours: j?.hours || '' },
  })[s.k])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const num = (k, l, hint) => <label>{l}<input type="number" inputMode="decimal" min="0" step="any" value={f[k]} onChange={set(k)} placeholder={hint} /></label>
  const send = (e) => { e.preventDefault(); done(out()) }
  const out = () => (s.k === 'log' ? { parts: Number(f.parts) || 0, hours: Number(f.hours) } : s.k === 'price' ? { price: Number(f.price) } : s.k === 'bill' ? { via: f.via, price: Number(f.price) } : s.k === 'cost' ? { what: cap(f.what.trim()), amount: Number(f.amount) } : f)
  const ok = { price: Number(f.price) > 0, time: f.time != null, log: Number(f.hours) > 0, bill: Number(f.price) > 0, paid: true, cost: f.what?.trim() && Number(f.amount) > 0, job: f.name && f.what }[s.k]
  const T = {
    price: [`Price for ${j && first(j)}`, 'Text the price'], time: ['Pick a time', 'Book it'], log: [`Done at ${j && first(j)}’s`, 'Save it'], bill: [`Bill for ${j && first(j)}`, 'Send the bill'], paid: [`${j && first(j)} paid ${j && usd(j.price)}`, 'Mark it paid'], cost: ['Add a cost', 'Save it'], job: [j ? 'Edit this job' : 'New job', 'Save it'],
  }[s.k]
  const days = [TODAY, ...DAYS.slice(1).filter((d) => !['Friday', 'Saturday'].includes(weekday(d)))]
  return (
    <form onSubmit={send}>
      <h3>{T[0]}</h3>
      {s.k === 'price' && num('price', 'Price, parts included', '$')}
      {s.k === 'cost' && <><label>What was it<input value={f.what} onChange={set('what')} placeholder="Gas" autoComplete="off" /></label>{num('amount', 'How much', '$')}</>}
      {s.k === 'log' && <div className="hr-two">{num('parts', 'Parts', '$')}{num('hours', 'Hours')}</div>}
      {s.k === 'time' && (
        <>
          <label>Day<select value={f.day} onChange={(e) => setF({ day: e.target.value, time: null })}>{days.map((d) => <option key={d} value={d}>{cap(dayName(d))}, {short(d)}</option>)}</select></label>
          <div className="hr-pick">{times(f.day).map((t) => <button type="button" key={t} className={f.time === t ? 'on' : ''} aria-pressed={f.time === t} onClick={() => setF({ ...f, time: t })}>{clock(t)}<small>Free</small></button>)}</div>
        </>
      )}
      {s.k === 'bill' && (
        <>
          {num('price', 'Amount')}
          <div className="hr-pick">
            {[['text', 'Text', j.phone], ['email', 'Email', j.email || 'No email yet, add it in Edit'], ['whatsapp', 'WhatsApp', j.phone]].map(([v, l, to]) => <button type="button" key={v} disabled={v === 'email' && !j.email} className={f.via === v ? 'on' : ''} aria-pressed={f.via === v} onClick={() => setF({ ...f, via: v })}>{l}<small>{to}</small></button>)}
          </div>
        </>
      )}
      {s.k === 'paid' && <div className="hr-pick">{[['cash', 'Cash'], ['check', 'Check'], ['Zelle', 'Zelle'], ['card', 'Card']].map(([v, l]) => <button type="button" key={v} className={f.how === v ? 'on' : ''} aria-pressed={f.how === v} onClick={() => setF({ how: v })}>{l}</button>)}</div>}
      {s.k === 'job' && (
        <>
          <label>Customer<input value={f.name} onChange={set('name')} autoComplete="off" /></label>
          <label>What needs fixing<input value={f.what} onChange={set('what')} autoComplete="off" /></label>
          <label>Address<input value={f.addr} onChange={set('addr')} autoComplete="off" /></label>
          <div className="hr-two"><label>Phone<input type="tel" value={f.phone} onChange={set('phone')} autoComplete="off" /></label>{num('price', 'Price', '$')}</div>
          {j && isDone(j) && <div className="hr-two">{num('parts', 'Parts', '$')}{num('hours', 'Hours')}</div>}
          {j && <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="off" /></label>}
          <label>Note<input value={f.note} onChange={set('note')} autoComplete="off" /></label>
        </>
      )}
      <div className="hr-btns"><button type="button" className="btn" onClick={close}>Cancel</button><button type="submit" className="btn w grow" disabled={!ok}>{T[1]}</button></div>
    </form>
  )
}
