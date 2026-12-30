// Sample for a one-person home repair business (Wickham Home Repair, invented).
//
// The pitch, in the owner's words: run the business through WhatsApp, and the
// portal just holds all of it neatly. So the phone opens on the WhatsApp chat,
// and everything said there lands on the job, the day and the money screens.
// Every step can also be done by hand in the portal.
//
// The chat looks like WhatsApp itself (light, green bubbles) and the portal is
// navy with its own bar on top. Both were navy at first and the owner could not
// tell which one he was looking at. Keep the two apart.
//
// One job is one record from first text to paid. Its stage is the only thing
// that decides what can be done next, in the chat and in the portal, so the two
// can never disagree:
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
  clock: 566,
  ctx: 'brandt',
  chat: [
    { id: 1, tm: 450, bot: true, t: 'Good morning. You have 3 jobs today. First is Miriam Adler at 8:30, the bedroom door.' },
    { id: 2, tm: 562, voice: true, t: 'Adler’s door is done. Twelve for hinges, one hour.' },
    { id: 3, tm: 562, bot: true, t: 'Saved on Miriam’s job.', rows: [['Price', '$160'], ['Parts', '$12'], ['Time', '1 hour'], ['You made', '$148']], see: 'adler' },
    { id: 4, tm: 566, bot: true, t: 'New text from Leah Brandt:', quote: 'Hi, the light in my kitchen stopped working. Can you come fix it?', job: 'brandt', at: 'lead', acts: [['Ask for the address', 'ask']] },
  ],
}

/* ── What the owner said, in plain rules ───────────────────────────── */

const NUM = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
function digits(s) {
  return s.toLowerCase().replace(/’/g, "'")
    .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g, (_, a, b) => NUM[a] + NUM[b])
    .replace(/\b(an?|one) hour and a half\b/g, '1.5 hours')
    .replace(/\b(\w+) and a half hours\b/g, (m, a) => (NUM[a] || Number(a) ? `${(NUM[a] || Number(a)) + 0.5} hours` : m))
    .replace(/\bhalf an hour\b/g, '0.5 hours').replace(/\ban hour\b/g, '1 hour')
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g, (w) => NUM[w])
    .replace(/\b(\d) hundred( and)?( (\d+))?\b/g, (_, a, b, c, d) => Number(a) * 100 + Number(d || 0))
}
function readTime(s) {
  const m = s.match(/\bat (\d{1,2})(?::(\d\d))?\s*(am|pm)?/) || s.match(/\b(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/)
  if (!m || +m[1] > 12 || +m[1] < 1) return null
  let h = Number(m[1]) % 12
  if (m[3] === 'pm' || (!m[3] && h < 7)) h += 12
  return h * 60 + Number(m[2] || 0)
}
function readDay(s) {
  if (/\btomorrow\b/.test(s)) return DAYS[1]
  if (/\btoday\b/.test(s)) return TODAY
  return DAYS.find((d) => s.includes(weekday(d).toLowerCase())) || null
}
function readHours(s) { const m = s.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/); return m ? Number(m[1]) : null }
function readMoney(s) {
  const t = s.replace(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/g, '').replace(/\bat \d{1,2}(:\d\d)?\s*(am|pm)?/g, '').replace(/\b\d{1,2}(:\d\d)?\s*(am|pm)\b/g, '')
  const m = t.match(/\$\s?(\d[\d,]*(?:\.\d+)?)/) || t.match(/\b(\d[\d,]*(?:\.\d+)?)\b/)
  return m ? Number(m[1].replace(/,/g, '')) : null
}
function findJob(s, jobs, ok) {
  const list = jobs.filter(ok)
  const has = (w) => w.length > 2 && new RegExp(`\\b${w.toLowerCase()}(?:'?s)?\\b`).test(s)
  return list.find((j) => !j.missed && j.name.split(' ').some(has)) || list.find((j) => j.what.split(' ').some((w) => w.length > 4 && has(w))) || null
}

/* The one thing worth saying next, so a visitor never has to think of it. */
function nextLine(db) {
  const j = db.jobs.find((x) => x.id === db.ctx)
  const say = {
    addr: () => (j.id === 'brandt' ? 'Tell her 220, parts included' : 'Tell them 180, parts included'),
    priced: null,
    ok: () => 'Book it for tomorrow at 2',
    booked: () => (j.id === 'brandt' ? 'Done at Leah’s. Forty for the light, two hours' : `Done at ${first(j)}’s. Sixty in parts, two hours`),
    going: () => (j.id === 'brandt' ? 'Done at Leah’s. Forty for the light, two hours' : `Done at ${first(j)}’s. Sixty in parts, two hours`),
    done: () => `Send ${first(j)} the bill`,
    billed: () => `${first(j)} paid me cash`,
    paid: () => 'What did I make this month?',
  }[j && j.stage]
  return say ? say() : null
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}${DEMO_RENDER_HINTS}
html body{background:#081627}
.hr{--bg:#081627;--panel:#0E2138;--deep:#050F1C;--line:#1D3350;--line2:#34537C;--ink:#F3F6FB;--text:#D3DCE9;--mut:#A6B5CA;--blue:#8DB8FF;--or:#F5935A;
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
.hr-chat{flex:1;min-width:0;display:flex;flex-direction:column}
.hr[data-tab=chat] .hr-main{display:none}
.hr:not([data-tab=chat]) .hr-chat{display:none}
.hr .mobilenav::after{display:none}
.hr .mobilenav{-webkit-mask:none!important;mask:none!important;flex:none;display:grid;grid-template-columns:repeat(4,1fr);background:var(--deep);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.hr .mobilenav button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:9px 2px 10px;font-size:14px;color:var(--mut);position:relative;min-height:58px}
.hr .mobilenav svg{width:23px;height:23px}
.hr .mobilenav button.on{color:var(--ink);font-weight:590}
.hr .mobilenav button:not(:first-child).on{background:#12294A}
.hr .mobilenav button:first-child{border-right:1px solid var(--line2);color:#5FD3A6}
.hr .mobilenav button:first-child.on{background:#008069;color:#fff}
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
.hr-back{color:var(--blue)!important;padding:4px 14px 10px 0!important;font-size:17px;min-height:40px}
.hr-steps{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin:16px 0 8px}
.hr-steps i{height:5px;background:var(--line);border-radius:2px}.hr-steps i.on{background:var(--blue)}
.hr-foot{position:sticky;bottom:-32px;margin:22px -18px -32px;padding:12px 18px 16px;background:var(--bg);border-top:1px solid var(--line);display:flex;gap:10px}
.hr-foot .btn{flex:1}
.hr-call{display:flex;gap:10px;margin:14px 0 4px}.hr-call .btn{flex:1;min-height:46px;padding:9px 8px;font-weight:500}
/* bubbles */
.hr-bub{max-width:86%;padding:10px 14px;border-radius:14px;background:#142B48;color:var(--ink);width:fit-content;line-height:1.42;overflow-wrap:anywhere}
.hr-bub.me{margin-left:auto;background:#1E4A41}
.hr-texts .hr-bub.me{background:#234A7E}
.hr-texts{display:flex;flex-direction:column;gap:8px}
.hr-texts .sys{font-size:15.5px;color:var(--mut)}
/* WhatsApp: its own colors on purpose, see the note at the top */
.hr-chat{color:#111B21;background:#EFEAE2}
.hr .hr-chat :focus-visible{outline-color:#008069}
.hr-ch{display:flex;align-items:center;gap:11px;flex:none;padding:9px 14px;background:#008069;color:#fff}
.hr-ch>i{flex:none;width:40px;height:40px;border-radius:50%;background:#fff;color:#07142A;font:700 16px/40px 'Playfair Display',Georgia,serif;text-align:center}
.hr-ch>div{flex:1}.hr-ch b{display:block;font-size:18px;font-weight:590;line-height:1.25}.hr-ch span{font-size:15px;color:#E3F6F0}
.hr .hr-ch button{color:#fff;min-height:44px;padding:0 4px;font-size:16px;text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(255,255,255,.5)}
.hr-log{flex:1;overflow-y:auto;padding:16px 12px 16px;display:flex;flex-direction:column;gap:7px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.hr-log>:first-child{margin-top:auto}
.wa-b{position:relative;max-width:86%;width:fit-content;min-width:108px;padding:8px 11px 24px;border-radius:9px;border-top-left-radius:0;background:#fff;box-shadow:0 1px 1px rgba(11,20,26,.16);line-height:1.4;overflow-wrap:anywhere}
.wa-b::before{content:"";position:absolute;top:0;left:-7px;border:7px solid transparent;border-top-color:#fff;border-right-width:0}
.wa-b.me{margin-left:auto;background:#D9FDD3;border-radius:9px;border-top-right-radius:0}
.wa-b.me::before{left:auto;right:-7px;border-top-color:#D9FDD3;border-right-width:7px;border-left-width:0}
.wa-t{position:absolute;right:10px;bottom:5px;display:flex;align-items:center;gap:4px;font-size:13px;line-height:1.2;color:#54656F;white-space:nowrap}
.wa-b blockquote{margin:7px 0 3px;padding:7px 10px;border-left:4px solid #06A77D;border-radius:5px;background:#F2F5F6;color:#3B4A54}
.wa-rows{margin:5px 0 3px}
.wa-b .hr-kv{padding:6px 0;gap:30px;border-color:#E4E8EA}.wa-b .hr-kv:last-child{border:0}.wa-b .hr-kv span{color:#54656F}.wa-b .hr-kv b{color:#111B21;font-weight:590}
.hr .wa-card{display:flex;justify-content:space-between;align-items:center;gap:14px;width:100%;margin:8px 0 5px;padding:10px 13px;min-height:54px;border-radius:6px;background:#0E2138;color:#F3F6FB;line-height:1.3}
.wa-card small{display:block;font-size:14px;color:#A6B5CA}.wa-card b{font-size:24px;font-weight:400;line-height:1}
.hr .wa-card:hover{background:#16304F}
.wa-acts{display:grid;gap:5px;width:86%;max-width:340px}
.hr .wa-acts button{min-height:48px;padding:10px 14px;border-radius:9px;background:#fff;box-shadow:0 1px 1px rgba(11,20,26,.16);color:#00735E;font-weight:590;text-align:center}
@media(hover:hover){.hr .wa-acts button:hover,.hr .hr-more button:hover{background:#F2F5F6}}
.hr-wave{display:flex;align-items:center;gap:2.5px;height:24px;margin-bottom:4px}
.hr-wave i{width:3px;border-radius:2px;background:#4B7F73}
.hr-wave span{font-size:14.5px;color:#54656F;margin-left:8px}
@keyframes hrw{50%{transform:scaleY(.35)}}
.hr-wave.live i{animation:hrw .6s ease-in-out infinite}
.hr-in{flex:none;padding:8px 10px 10px}
.hr .hr-say{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;border-radius:12px;padding:9px 9px 9px 15px;margin-bottom:8px;background:#fff;color:#111B21;min-height:60px;line-height:1.3;box-shadow:0 1px 1px rgba(11,20,26,.16)}
.hr-say small{display:block;font-size:14.5px;color:#54656F}
.hr-say i,.hr .wa-type button{flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:#008F72;color:#fff}
.hr-say svg{width:25px;height:25px}.wa-type svg{width:22px;height:22px;margin-left:3px}
.hr-more{margin-bottom:8px;border-radius:12px;background:#fff;overflow:hidden}
.hr .hr-more button{display:block;width:100%;padding:0 15px;color:#111B21;min-height:48px;border-bottom:1px solid #E4E8EA}
.wa-type{display:flex;gap:8px}
.hr-type{display:flex;gap:8px}
.hr input,.hr select{width:100%;min-height:50px;border-radius:6px;border:1px solid var(--line2);background:var(--panel);padding:10px 14px;font-size:17px;color:var(--ink)}
.hr .wa-type input{min-height:48px;border:0;border-radius:24px;background:#fff;color:#111B21;padding:10px 18px}
.hr .wa-type input::placeholder{color:#5E6D76}
.hr-chat [data-lead]:not(.qw){outline:0}
.hr select{appearance:none;background:var(--panel) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23A6B5CA' stroke-width='2'%3E%3Cpath d='M1 1l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center}
.hr ::placeholder{color:#94A2B8;opacity:1}
.hr-type .btn{flex:none;padding:10px 16px}
/* the portal's own bar, phone only: the side menu says it on a computer */
.hr-bar{position:sticky;top:-20px;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:-20px -18px 18px;padding:13px 18px;background:#12294A;border-bottom:1px solid var(--line2)}
.hr-bar b{font-size:17px;font-weight:590;color:var(--ink)}.hr-bar span{font-size:15px;color:var(--mut)}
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
.hr-tag{font-size:15px;color:var(--mut);margin-top:26px}
@media(prefers-reduced-motion:reduce){.hr *{animation:none!important}}
@media(min-width:861px){
 .hr{font-size:16px}
 .hr .mobilenav{display:none}
 .hr-side{display:flex;flex-direction:column;width:200px;flex:none;padding:20px 12px;overflow-y:auto}
 .hr:not([data-tab=chat]) .hr-chat,.hr-chat{display:flex;flex:none;width:clamp(360px,33vw,460px);order:2;border-left:1px solid var(--line)}
 .hr[data-tab=chat] .hr-main,.hr-main{display:block;padding:28px clamp(24px,4vw,56px) 40px}
 .hr-bar{display:none}
 .hr-main>*{max-width:720px}
 .hr-foot{position:static;margin:24px 0 0;padding:0;border:0;background:none}.hr-foot .btn{flex:none;min-width:200px}
 .hr-call .btn{flex:none;padding:9px 18px}
 .hr-veil{align-items:center;justify-content:center}.hr-sheet{width:460px;border:1px solid var(--line2);border-radius:10px;padding:26px}
 .hr-note{left:auto;right:20px;width:380px}
}`

const Mic = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
const ICON = {
  chat: 'M4 20l1.4-4A8 8 0 1 1 8.5 19L4 20z',
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  jobs: 'M14.5 6.5a4 4 0 0 1 5-2l-2.6 2.6 2 2 2.6-2.6a4 4 0 0 1-5.5 4.7L8 19.200a2 2 0 0 1-2.800-2.800l8-8a4 4 0 0 1 1.300-1.900z',
  money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM6 9v0M18 15v0',
}
const TABS = [['chat', 'WhatsApp'], ['today', 'Today'], ['jobs', 'Jobs'], ['money', 'Money']]
const HEIGHTS = [8, 14, 20, 11, 17, 23, 13, 9, 19, 15, 22, 10, 16, 21, 12, 8, 18, 13]
const Wave = ({ live, secs }) => (
  <div className={`hr-wave${live ? ' live' : ''}`} aria-hidden="true">
    {HEIGHTS.map((h, i) => <i key={i} style={{ height: h, animationDelay: `${i * 0.05}s` }} />)}
    <span>{live ? 'Recording' : `0:0${secs}`}</span>
  </div>
)
const KV = ({ k, v, sum, mark }) => <div className={`hr-kv${sum ? ' sum' : ''}`}><span>{k}</span><b key={mark ? String(v) : 'v'} className={mark ? 'new' : ''}>{v}</b></div>
const wide = () => typeof window !== 'undefined' && window.matchMedia('(min-width:861px)').matches

export default function HomeRepair() {
  const [db, setDb] = useState(START)
  const [tab, setTab] = useState('chat')
  const [open, setOpen] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [note, setNote] = useState(null)
  const [rec, setRec] = useState(null)
  const [day, setDay] = useState(TODAY)
  const [find, setFind] = useState('')
  const [draft, setDraft] = useState('')
  const [allDone, setAllDone] = useState(false)
  const [tips, setTips] = useState(false)
  const live = useRef(db)
  const undo = useRef(null)
  const timers = useRef([])
  const log = useRef(null)
  const main = useRef(null)
  const root = useRef(null)
  const tabNow = useRef(tab)
  tabNow.current = tab

  // Everything goes through here, so a timer never writes over something newer.
  const change = useCallback((fn) => { live.current = fn(live.current); setDb(live.current) }, [])
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const get = (id) => live.current.jobs.find((j) => j.id === id)
  const edit = (id, patch) => change((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, ...(typeof patch === 'function' ? patch(j) : patch) } : j)) }))
  const post = (...ms) => change((d) => ({ ...d, seq: d.seq + ms.length, clock: Math.min(d.clock + 1, 1439), chat: [...d.chat, ...ms.map((m, i) => ({ id: d.seq + i + 1, tm: Math.min(d.clock + 1, 1439), ...m }))] }))
  const bot = (t, more) => post({ bot: true, t, ...more })
  // The clock on the messages moves with the day: to the reminder, then to the end of the job.
  const passTo = (m) => change((d) => ({ ...d, clock: Math.max(d.clock, Math.min(m, 1430)) }))
  const text = (id, m) => edit(id, (j) => ({ msgs: [...j.msgs, m] }))
  const about = (id) => { change((d) => ({ ...d, ctx: id })); if (wide()) setOpen(id) }

  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight }, [db.chat, rec, tab])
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
  const see = (id) => { if (tabNow.current === 'chat' && !wide()) setTab('today'); setOpen(id) }
  // On a phone the chat is not on screen while the portal is, so what comes in shows on top.
  const tell = (n) => { if (tabNow.current !== 'chat' && !wide()) setNote(n) }

  /* ── The steps. The chat and the portal both call these. ── */

  const ask = (id) => {
    const j = get(id); if (!j || j.stage !== 'lead') return
    about(id)
    text(id, us('Yes, I can fix that. What’s the address?'))
    edit(id, { isNew: false, asked: true })
    bot(`Asked ${j.missed ? 'them' : first(j)} for the address.`)
    if (!j.script) return
    later(1800, () => {
      const s = j.script
      text(id, them(s.a))
      edit(id, { stage: 'addr', addr: s.addr, note: s.note, name: s.name || j.name, missed: false })
      const n = get(id)
      bot(`${n.name} answered. The address is saved. What’s the price?`, { quote: s.a, see: id })
      tell({ t: n.name, s: s.a, go: () => setOpen(id) })
    })
  }
  const askPrice = (id, price) => {
    const j = get(id)
    about(id)
    bot(`Ready to text ${first(j)}:`, { quote: `It’s ${usd(price)}, parts included. Want me to come?`, job: id, at: 'addr', acts: [['Send it', 'price', price]] })
  }
  const sendPrice = (id, price) => {
    const j = get(id); if (!j || !['addr', 'priced'].includes(j.stage) || !(price > 0)) return
    about(id)
    text(id, us(`It’s ${usd(price)}, parts included. Want me to come?`))
    edit(id, { stage: 'priced', price, isNew: false })
    bot(`Sent. I’ll tell you when ${first(j)} answers.`)
    if (!j.script) return
    later(1800, () => {
      if (get(id).stage !== 'priced') return
      text(id, them(j.script.ok))
      edit(id, { stage: 'ok' })
      const free = openTimes(TODAY).slice(0, 2)
      bot(`${first(get(id))} said yes to ${usd(price)}. You’re free today at ${free.map(clock).join(' and ')}.`, { quote: j.script.ok, job: id, at: 'ok', acts: free.map((t) => [clock(t), 'book', { day: TODAY, time: t }]) })
      tell({ t: `${first(get(id))} said yes to ${usd(price)}`, s: j.script.ok, go: () => setOpen(id) })
    })
  }
  const openTimes = (d) => {
    const busy = live.current.jobs.filter((j) => j.day === d && j.time != null).map((j) => j.time)
    return [600, 660, 990, 1050, 540, 720, 840, 900].filter((t) => busy.every((b) => Math.abs(b - t) >= 90)).slice(0, 4).sort((a, b) => a - b)
  }
  const book = (id, { day: d, time }) => {
    const j = get(id); if (!j) return
    const moved = j.stage === 'booked'
    about(id)
    text(id, us(`You’re booked for ${dayName(d)} at ${clock(time)}. See you then.`))
    edit(id, { stage: 'booked', day: d, time, isNew: false })
    setDay(d)
    bot(`${moved ? 'Moved' : 'Booked'}. ${first(j)} got a text with the time, and it’s on your calendar.`, { rows: [['When', `${cap(dayName(d))}, ${clock(time)}`], ['Where', j.addr || 'No address yet'], ['Job', j.what], ...(j.price ? [['Price', usd(j.price)]] : [])], see: id })
    if (d !== TODAY || moved) return
    later(5500, () => {
      if (get(id).stage !== 'booked') return
      passTo(time - 16)
      bot(`Reminder: ${first(j)} at ${clock(time)}. ${j.addr}.`, { job: id, at: 'booked', acts: [['I’m on my way', 'going']] })
      setNote({ t: `${first(j)} at ${clock(time)}`, s: `Time to leave. ${j.addr}`, act: 'On my way', go: () => going(id), stay: 9000 })
    })
  }
  const going = (id) => {
    const j = get(id); if (!j || j.stage !== 'booked') return
    about(id)
    setNote(null)
    text(id, us('I’m on my way.'))
    edit(id, { stage: 'going' })
    bot(`Told ${first(j)} you’re on the way. When you’re done, tell me the parts and the hours.`)
  }
  const askLog = (id, parts, hours) => {
    const j = get(id)
    about(id)
    bot(`${j.name}, ${j.what.toLowerCase()}. Did I get it right?`, { rows: [['Parts', usd(parts)], ['Time', hrs(hours)]], job: id, at: j.stage, acts: [['Save it', 'log', { parts, hours }], ['Fix it', 'fixlog', { parts, hours }]] })
  }
  const logJob = (id, { parts, hours }) => {
    const j = get(id); if (!j) return
    about(id)
    undo.current = live.current
    edit(id, { stage: isDone(j) ? j.stage : 'done', parts, hours, day: j.day || TODAY })
    const n = get(id)
    bot(`Saved on ${first(n)}’s job.`, { rows: [['Price', usd(n.price)], ['Parts', usd(parts)], ['Time', hrs(hours)], ['You made', usd(made(n))]], see: id, job: id, at: 'done', acts: [[`Send ${first(n)} the bill`, 'askbill']] })
  }
  const askBill = (id) => {
    const j = get(id)
    about(id)
    bot(`${first(j)}’s bill is ${usd(j.price)}. How should I send it?`, { job: id, at: 'done', acts: [['Text', 'bill', { via: 'text' }], ...(j.email ? [['Email', 'bill', { via: 'email' }]] : []), ['WhatsApp', 'bill', { via: 'whatsapp' }]] })
  }
  const bill = (id, { via, price }) => {
    const j = get(id); if (!j || j.stage !== 'done') return
    const amount = price || j.price
    about(id)
    if (via !== 'email') text(id, us(`All done. Your bill for the ${j.what.toLowerCase()} is ${usd(amount)}. You can pay from the link, or by cash, check or Zelle.`))
    else text(id, { sys: `Bill for ${usd(amount)} sent by email` })
    edit(id, { stage: 'billed', billed: TODAY, via, price: amount })
    bot(`Sent by ${WAYS[via]} and saved in QuickBooks. It’s on your list of bills not paid yet, ${usd(amount)}.`, { see: id })
  }
  const askPaid = (id, how) => {
    const j = get(id)
    about(id)
    bot(`Mark ${j.name}’s ${usd(j.price)} as paid, ${how}?`, { job: id, at: 'billed', acts: [['Yes, mark it paid', 'paid', how]] })
  }
  const paid = (id, how) => {
    const j = get(id); if (!j || j.stage !== 'billed') return
    about(id)
    undo.current = live.current
    // A deposit QuickBooks already has is in the bank balance already.
    if (!j.match || how !== 'Zelle') change((d) => ({ ...d, cash: d.cash + j.price }))
    edit(id, { stage: 'paid', how, match: false })
    bot(`Done. ${first(j)} is paid, ${usd(j.price)} ${how}, and it’s in QuickBooks. You made ${usd(made(j))} on that job.`, { see: id })
    tell({ t: `${first(j)} is marked paid`, s: `${usd(j.price)}, ${how}`, act: 'Undo', go: () => change(() => undo.current) })
  }
  const saveJob = (f) => {
    const id = f.id || `n${live.current.seq}`
    const given = { name: f.name.trim(), what: f.what.trim(), addr: f.addr.trim(), phone: f.phone, email: f.email, note: f.note, price: Number(f.price) || 0 }
    if (f.id) {
      const j = get(id)
      edit(id, { ...given, parts: Number(f.parts) || 0, hours: Number(f.hours) || 0, stage: j.stage === 'lead' && given.addr ? 'addr' : j.stage })
      return id
    }
    change((d) => ({ ...d, seq: d.seq + 1, jobs: [...d.jobs, { id, parts: 0, hours: 0, msgs: [], day: null, time: null, stage: given.price ? 'ok' : given.addr ? 'addr' : 'lead', ...given }] }))
    return id
  }
  const spend = (what, amount) => { change((d) => ({ ...d, cash: d.cash - amount, other: [...d.other, { what, amount }] })); bot(`Saved in QuickBooks: ${what}, ${usd(amount)}.`) }

  const doIt = (m, a, said) => {
    const [, kind, v] = a
    const id = m.job
    if (!said) post({ t: a[0], tap: true })
    change((d) => ({ ...d, chat: d.chat.map((x) => (x.id === m.id ? { ...x, used: true } : x)) }))
    later(420, () => ({
      ask: () => ask(id), price: () => sendPrice(id, v), book: () => book(id, v), going: () => going(id), log: () => logJob(id, v), fixlog: () => setSheet({ k: 'log', id, ...v }),
      askbill: () => askBill(id), bill: () => bill(id, v), paid: () => paid(id, v), spend: () => spend(v.what, v.amount), pick: () => askLog(v.id, v.parts, v.hours),
    })[kind]())
  }

  /* ── Reads what he said and does it. ── */
  const heard = (raw) => {
    const s = digits(raw)
    const jobs = live.current.jobs
    const ctx = jobs.find((j) => j.id === live.current.ctx)
    const hours = readHours(s)
    const money = readMoney(s)
    const time = readTime(s)
    // "Yes" answers the last question, the same as tapping its first button.
    const last = [...live.current.chat].reverse().find((m) => m.bot)
    if (/^(yes|yep|yeah|ok|okay|sure|save it|send it|correct|right)\b[.! ]*$/.test(s) && last && last.acts && !last.used && (!last.job || get(last.job).stage === last.at)) return doIt(last, last.acts[0], true)
    if (/^forwarded:/.test(s)) {
      const id = saveJob({ name: 'Sam Whitlock', what: 'Bathroom fan is loud', addr: '12 Alder Court', phone: '(732) 555-0186', email: '', note: 'Texted your own cell', price: 0 })
      about(id)
      return bot('Added. Sam Whitlock is a new customer. What’s the price?', { rows: [['Job', 'Bathroom fan is loud'], ['Where', '12 Alder Court'], ['Phone', '(732) 555-0186']], see: id })
    }
    if (/^new job/.test(s)) {
      const bits = raw.replace(/^new job[,: ]*(for|at)?\s*/i, '').split(/,\s*/).filter(Boolean)
      const f = { name: '', what: '', addr: '', phone: '', email: '', note: '', price: 0 }
      bits.forEach((b) => {
        const l = digits(b)
        if (/^\$?\d+(\.\d+)?$/.test(l.trim())) f.price = Number(l.replace(/\D/g, ''))
        else if (readDay(l) || readTime(l) != null) return
        else if (/^\d+ \D/.test(b)) f.addr = b
        else if (!f.name) f.name = cap(b); else if (!f.what) f.what = cap(b); else f.note = b
      })
      if (!f.name) return bot('Who is it for? Say it like this: “New job, Dan Rivers, 12 Oak Street, loose railing, 180, tomorrow at 4.”')
      f.what = f.what || 'Repair'
      const id = saveJob(f)
      const d = readDay(s)
      if (time != null) return book(id, { day: d || TODAY, time })
      about(id)
      return bot(`Added ${f.name}. ${f.price ? 'When should I book it?' : 'What’s the price?'}`, { see: id })
    }
    if (/\bpaid\b|\bgave me\b/.test(s) && !/\b(who|hasn'?t|not paid|what)\b/.test(s)) {
      const j = findJob(s, jobs, (x) => x.stage === 'billed') || (ctx && ctx.stage === 'billed' ? ctx : null)
      if (!j) return bot('I don’t see a bill waiting for that name. Which customer paid?')
      return askPaid(j.id, (s.match(/\b(cash|check|zelle|card)\b/) || ['', 'cash'])[1].replace('zelle', 'Zelle'))
    }
    if (hours != null || (/\b(done|finished)\b/.test(s) && !/\bhow\b/.test(s))) {
      const ok = (x) => ['booked', 'going', 'ok'].includes(x.stage)
      const j = findJob(s, jobs, ok) || (ctx && ok(ctx) ? ctx : null) || jobs.find((x) => x.stage === 'going')
      if (j) about(j.id)
      if (hours == null) return bot(j ? `Nice. How much were the parts at ${first(j)}’s, and how many hours?` : 'Which job, how much were the parts, and how many hours?')
      if (!j) return bot('Which job was it?', { job: null, acts: jobs.filter((x) => x.stage === 'booked').slice(0, 3).map((x) => [x.name, 'pick', { id: x.id, parts: money || 0, hours }]) })
      return askLog(j.id, money || 0, hours)
    }
    if (/\b(bill|invoice)\b/.test(s) && !/\b(who|what|which)\b/.test(s)) {
      const j = findJob(s, jobs, (x) => x.stage === 'done') || (ctx && ctx.stage === 'done' ? ctx : null) || jobs.find((x) => x.stage === 'done')
      return j ? askBill(j.id) : bot('Every finished job is billed already.')
    }
    if (/on my way|leaving now/.test(s)) {
      const j = findJob(s, jobs, (x) => x.stage === 'booked') || jobs.filter((x) => x.stage === 'booked' && x.day === TODAY).sort((a, b) => a.time - b.time)[0]
      return j ? going(j.id) : bot('Nothing is left on today’s list.')
    }
    if (time != null) {
      const ok = (x) => ['ok', 'priced', 'booked', 'addr'].includes(x.stage)
      const j = findJob(s, jobs, ok) || (ctx && ok(ctx) ? ctx : null)
      return j ? book(j.id, { day: readDay(s) || j.day || TODAY, time }) : bot('Which job should I book?')
    }
    if (/\b(gas|lunch|tools?|parking|dump)\b/.test(s) && money) {
      const w = cap(s.match(/\b(gas|lunch|tools?|parking|dump)\b/)[1])
      return bot(`Save ${usd(money)} for ${w.toLowerCase()} as a business expense?`, { job: null, acts: [['Save it', 'spend', { what: w, amount: money }]] })
    }
    if (/\b(not paid|hasn'?t paid|still coming|coming in|waiting|owe)/.test(s)) {
      const w = jobs.filter((x) => x.stage === 'billed')
      return bot(w.length ? `${usd(w.reduce((n, x) => n + x.price, 0))} is billed and still coming in.` : 'Everything you billed is paid.', { rows: w.map((x) => [x.name, usd(x.price)]) })
    }
    if (/\b(make|made|month|profit)\b/.test(s)) {
      const m = month(jobs)
      return bot(`December so far: ${m.list.length} jobs.`, { rows: [['Charged', usd(m.price)], ['Parts', usd(m.parts)], ['You made', usd(m.price - m.parts)], ['Per hour of work', usd(Math.round((m.price - m.parts) / m.hours))]] })
    }
    if (/\b(today|day|next|tomorrow|schedule)\b/.test(s)) {
      const d = readDay(s) || TODAY
      const list = jobs.filter((x) => x.day === d && x.time != null && !isDone(x)).sort((a, b) => a.time - b.time)
      return bot(list.length ? `${cap(dayName(d))} you have ${list.length} ${list.length === 1 ? 'job' : 'jobs'} left.` : `Nothing left ${dayName(d)}.`, { rows: list.map((x) => [clock(x.time), `${x.name}, ${x.what.toLowerCase()}`]) })
    }
    if (/\baddress\b/.test(s)) {
      const j = findJob(s, jobs, (x) => x.stage === 'lead') || (ctx && ctx.stage === 'lead' ? ctx : null)
      if (j) return ask(j.id)
    }
    if (money) {
      const ok = (x) => ['addr', 'priced'].includes(x.stage)
      const j = (ctx && ok(ctx) ? ctx : null) || findJob(s, jobs, ok)
      if (j && j.stage === 'addr') return askPrice(j.id, money)
    }
    return bot('I didn’t catch that. Try “What’s my day?”, “Done at Novak’s, 110 in parts, two hours” or “Kessel paid by check”.')
  }
  const say = (t, voice) => {
    const v = t.trim(); if (!v || rec) return
    setDraft('')
    const h = readHours(digits(v))
    const j = findJob(digits(v), live.current.jobs, (x) => ['booked', 'going'].includes(x.stage)) || get(live.current.ctx)
    if (h && j && j.day === TODAY && ['booked', 'going'].includes(j.stage)) passTo(j.time + h * 60)
    if (!voice) { post({ t: v }); later(500, () => heard(v)); return }
    setRec(v)
    later(1500, () => { setRec(null); post({ voice: true, t: v }); later(600, () => heard(v)) })
  }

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
  const coming = waiting.reduce((n, j) => n + j.price, 0)
  const out = GOING_OUT.reduce((n, g) => n + g.a, 0)
  const M = month(jobs)
  const line = nextLine(db)

  const Row = ({ j, time, right, sub }) => (
    <button type="button" className={`hr-row${time ? ' t' : ''}${time && isDone(j) ? ' past' : ''}`} onClick={() => setOpen(j.id)}>
      {time && <time>{clock(j.time)}</time>}<b>{j.missed ? j.phone : j.name}</b><em>{right}</em><small>{sub}</small>
    </button>
  )
  const STATUS = { lead: 'New text', addr: 'Needs a price', priced: 'Price sent', ok: 'Said yes, pick a time', booked: 'Booked', going: 'On the way', done: 'Done, not billed', billed: 'Billed', paid: 'Paid' }

  const todayScreen = (
    <>
      <h1>{left.length ? `${left.length} ${left.length === 1 ? 'job' : 'jobs'} left today` : 'You’re done for today'}</h1>
      <p>Wednesday, December 30</p>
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
      {answer.length > 0 && <><h2>New customers</h2><div className="hr-list">{answer.map((j) => <Row key={j.id} j={j} right={j.stage === 'addr' ? 'Needs a price' : j.asked ? 'Asked' : j.missed ? 'Missed call' : 'New text'} sub={j.what} />)}</div></>}
      <h2>The day</h2>
      <div className="hr-list">{todays.map((j) => <Row key={j.id} j={j} time right={isDone(j) ? 'Done' : usd(j.price)} sub={j.what} />)}</div>
      <h2>Your cash</h2>
      <div className="hr-list">
        <KV k="Bank and cash today" v={usd(db.cash)} />
        <KV k="Billed, still coming in" v={usd(coming)} />
        <KV k="Going out by Jan 8" v={usd(out)} />
      </div>
      <button type="button" className="link" onClick={() => goTab('money')}>See the money</button>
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
        <>
          <div className="hr-week">
            {DAYS.map((d) => {
              const n = jobs.filter((j) => j.day === d && j.time != null).length
              return <button type="button" key={d} aria-pressed={d === day} aria-label={`${weekday(d)} ${short(d)}, ${n} jobs`} className={`${d === day ? 'on' : ''}${n ? ' has' : ''}`} onClick={() => setDay(d)}>{weekday(d).slice(0, 3)}<b>{at(d).getUTCDate()}</b><u /></button>
            })}
          </div>
          <h2>{cap(dayName(day))}{day > DAYS[1] ? `, ${short(day)}` : ''}</h2>
          {dayJobs.length ? <div className="hr-list">{dayJobs.map((j) => <Row key={j.id} j={j} time right={isDone(j) ? 'Done' : usd(j.price)} sub={j.what} />)}</div> : <p>Nothing booked.</p>}
          {toBook.length > 0 && <><h2>Not booked yet</h2><div className="hr-list">{toBook.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={`${j.what}. ${STATUS[j.stage]}`} />)}</div></>}
          {answer.length > 0 && <><h2>New customers</h2><div className="hr-list">{answer.map((j) => <Row key={j.id} j={j} right={STATUS[j.stage]} sub={j.what} />)}</div></>}
        </>
      )}
    </>
  )

  const moneyScreen = (
    <>
      <h1>Money</h1>
      <div style={{ marginTop: 12 }}>
        <KV k="Bank and cash today" v={usd(db.cash)} />
        <KV k="Billed, still coming in" v={`+ ${usd(coming)}`} />
        <KV k="Going out by Jan 8" v={`− ${usd(out)}`} />
        <KV k="Left after that" v={usd(db.cash + coming - out)} sum />
      </div>
      {toBill.length > 0 && <><h2>Ready to bill</h2><div className="hr-list">{toBill.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={j.what} />)}</div></>}
      <h2>Billed, not paid yet <span>{usd(coming)}</span></h2>
      {waiting.length ? <div className="hr-list">{waiting.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={j.match ? `A ${usd(j.price)} deposit in QuickBooks fits this bill` : `Billed ${j.billed === TODAY ? 'today' : short(j.billed)} by ${WAYS[j.via]}`} />)}</div> : <p>Everything you billed is paid.</p>}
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
      <p className="hr-tag">Bills, payments and costs are saved in QuickBooks too.</p>
    </>
  )

  const jobScreen = J && (() => {
    const step = { lead: 1, addr: 1, priced: 2, ok: 2, booked: 3, going: 3, done: 4, billed: 5, paid: 6 }[J.stage]
    const say2 = {
      lead: J.asked ? 'Asked for the address.' : 'New customer. Get the address first.', addr: 'Has an address. Needs a price.', priced: 'Price sent. Waiting for a yes.', ok: `Said yes to ${usd(J.price)}. Pick a time.`,
      booked: `Booked for ${J.day ? dayName(J.day) : ''} at ${J.time != null ? clock(J.time) : ''}.`, going: 'You’re on the way.', done: 'Done. Ready to bill.',
      billed: `Billed ${J.billed === TODAY ? 'today' : J.billed ? short(J.billed) : ''} by ${WAYS[J.via]}. Not paid yet.`, paid: `Paid, ${J.how}.`,
    }[J.stage]
    const before = jobs.filter((x) => x.name === J.name && x.id !== J.id && x.stage === 'paid')
    const foot = {
      lead: !J.asked && ['Ask for the address', () => ask(J.id)], addr: ['Send a price', () => setSheet({ k: 'price', id: J.id })], priced: ['Pick a time', () => setSheet({ k: 'time', id: J.id })], ok: ['Pick a time', () => setSheet({ k: 'time', id: J.id })],
      booked: ['I’m on my way', () => going(J.id)], going: ['Job’s done', () => setSheet({ k: 'log', id: J.id })], done: ['Send the bill', () => setSheet({ k: 'bill', id: J.id })], billed: ['Mark it paid', () => setSheet({ k: 'paid', id: J.id })], paid: null,
    }[J.stage]
    return (
      <>
        <button type="button" className="hr-back" onClick={() => setOpen(null)}>‹ {tab === 'chat' ? 'Today' : TABS.find((t) => t[0] === tab)[1]}</button>
        <h1>{J.missed ? J.phone : J.name}</h1>
        <p style={{ fontSize: 18, color: '#D3DCE9' }}>{J.what}</p>
        <div className="hr-steps" role="img" aria-label={`Step ${step} of 6`}>{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} className={n <= step ? 'on' : ''} />)}</div>
        <p style={{ color: '#F3F6FB' }} aria-live="polite">{say2}</p>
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
        {J.msgs.length > 0 && <h2>Texts</h2>}
        <div className="hr-texts">{J.msgs.map((m, i) => (m.sys ? <p key={i} className="sys">{m.sys}</p> : <div key={i} className={`hr-bub${m.me ? ' me' : ''}`}>{m.t}</div>))}</div>
        <Reply key={J.id} name={first(J)} onSend={(t) => text(J.id, us(t))} />
        {before.length > 0 && <><h2>Before this</h2><div className="hr-list">{before.map((j) => <Row key={j.id} j={j} right={usd(j.price)} sub={`${j.what}, ${short(j.day)}`} />)}</div></>}
        {foot && <div className="hr-foot"><button type="button" className="btn w" onClick={foot[1]}>{foot[0]}</button></div>}
      </>
    )
  })()

  const lastId = db.chat[db.chat.length - 1].id
  const canAct = (m) => m.acts && !m.used && (m.job ? jobs.find((j) => j.id === m.job)?.stage === m.at && !(m.at === 'lead' && jobs.find((j) => j.id === m.job).asked) : m.id === lastId)
  const pending = canAct(db.chat[db.chat.length - 1])
  const chat = (
    <section className="hr-chat" aria-label="WhatsApp chat">
      <header className="hr-ch"><i aria-hidden="true">JK</i><div><b>Your assistant</b><span>WhatsApp</span></div><button type="button" aria-expanded={tips} onClick={() => setTips(!tips)}>{tips ? 'Close' : 'More to try'}</button></header>
      <div className="hr-log" ref={log} aria-live="polite">
        {db.chat.map((m) => (
          <Msg key={m.id} m={m} job={m.see && jobs.find((j) => j.id === m.see)} acts={canAct(m)} onAct={(a) => doIt(m, a)} onSee={() => see(m.see)} />
        ))}
        {rec && <div className="wa-b me"><Wave live /></div>}
      </div>
      <div className="hr-in">
        {line && !rec && !pending && !tips && <button type="button" className="hr-say" onClick={() => say(line, true)}><span><small>Tap to send this voice note</small>“{line}”</span><i><Mic /></i></button>}
        {tips && !rec && <div className="hr-more">
          {['What’s my day?', 'What’s still coming in?', 'What did I make this month?', 'Gas, 52 dollars'].map((t) => <button type="button" key={t} onClick={() => { setTips(false); say(t) }}>{t}</button>)}
          {!jobs.some((j) => j.name === 'Sam Whitlock') && <button type="button" onClick={() => { setTips(false); say('Forwarded: Hi, it’s Sam Whitlock, 12 Alder Court. My bathroom fan got really loud. Can you look at it?') }}>Forward a text from your own phone</button>}
        </div>}
        <form className="wa-type" onSubmit={(e) => { e.preventDefault(); say(draft) }}>
          <input aria-label="Message your assistant" placeholder={line && !pending ? 'Or type it' : 'Type a message'} value={draft} onChange={(e) => setDraft(e.target.value)} enterKeyHint="send" autoComplete="off" />
          <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 20.500l18.500-8.500L3 3.500V10l12 2-12 2z" /></svg></button>
        </form>
      </div>
    </section>
  )

  const count = answer.filter((j) => j.isNew).length
  return (
    <>
      <SampleHead title="Wickham Home Repair | Home repair sample" description="Sample for a home repair business: run the day from WhatsApp, and the portal keeps every job, bill and payment in one place. Made-up business." path="/wickham" />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <DemoFontLinks />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
      </Head>
      <DemoLobby />
      <div className={`hr ${DEMO_PORTAL_ROOT_CLASS}`} data-tab={tab} ref={root}>
        <div className="hr-body">
          <aside className="hr-side jk-rail">
            <div className="jk-rail-brand"><b>Wickham</b><span>Home repair</span></div>
            <nav>{TABS.slice(1).map(([id, l]) => <button type="button" key={id} className={(tab === 'chat' ? 'today' : tab) === id ? 'on' : ''} onClick={() => goTab(id)}>{l}</button>)}</nav>
          </aside>
          <main className="hr-main" ref={main}><div className="hr-bar"><b>Wickham Home Repair</b><span>Your portal</span></div>{J ? jobScreen : tab === 'jobs' ? jobsScreen : tab === 'money' ? moneyScreen : todayScreen}</main>
          {chat}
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

function Msg({ m, job, acts, onAct, onSee }) {
  return (
    <>
      <div className={`wa-b hr-msg${m.bot ? '' : ' me'}`}>
        {m.voice && <Wave secs={Math.min(9, 2 + Math.round(m.t.length / 14))} />}
        {m.t}
        {m.quote && <blockquote>{m.quote}</blockquote>}
        {m.rows && <div className="wa-rows">{m.rows.map(([k, v]) => <KV key={k} k={k} v={v} />)}</div>}
        {m.see && job && <button type="button" className="wa-card" onClick={onSee}><span><small>In your portal</small>{job.missed ? job.phone : job.name}, {job.what.toLowerCase()}</span><b aria-hidden="true">›</b></button>}
        <span className="wa-t">{clock(m.tm)}{!m.bot && <svg viewBox="0 0 18 11" width="17" height="11" fill="none" stroke="#4FB6EC" strokeWidth="1.6" aria-hidden="true"><path d="M1 6l3.500 3.500L11 1.500M7.500 8.500l1 1L16 1.500" /></svg>}</span>
      </div>
      {acts && <div className="wa-acts">{m.acts.map((x) => <button type="button" key={x[0]} onClick={() => onAct(x)}>{x[0]}</button>)}</div>}
    </>
  )
}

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
    price: { price: j?.price || '' }, time: { day: j?.day || TODAY, time: null }, log: { parts: s.parts ?? '', hours: s.hours ?? '' }, bill: { price: j?.price, via: 'text' }, paid: { how: 'cash' },
    job: { name: j && !j.missed ? j.name : '', what: j?.what || '', addr: j?.addr || '', phone: j?.phone || '', email: j?.email || '', note: j?.note || '', price: j?.price || '', parts: j?.parts || '', hours: j?.hours || '' },
  })[s.k])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const num = (k, l, hint) => <label>{l}<input type="number" inputMode="decimal" min="0" step="any" value={f[k]} onChange={set(k)} placeholder={hint} /></label>
  const send = (e) => { e.preventDefault(); done(out()) }
  const out = () => (s.k === 'log' ? { parts: Number(f.parts) || 0, hours: Number(f.hours) } : s.k === 'price' ? { price: Number(f.price) } : s.k === 'bill' ? { via: f.via, price: Number(f.price) } : f)
  const ok = { price: Number(f.price) > 0, time: f.time != null, log: Number(f.hours) > 0, bill: Number(f.price) > 0, paid: true, job: f.name && f.what }[s.k]
  const T = {
    price: [`Price for ${j && first(j)}`, 'Text the price'], time: ['Pick a time', 'Book it'], log: [`Done at ${j && first(j)}’s`, 'Save it'], bill: [`Bill for ${j && first(j)}`, 'Send the bill'], paid: [`${j && first(j)} paid ${j && usd(j.price)}`, 'Mark it paid'], job: [j ? 'Edit this job' : 'New job', 'Save it'],
  }[s.k]
  const days = [TODAY, ...DAYS.slice(1).filter((d) => !['Friday', 'Saturday'].includes(weekday(d)))]
  return (
    <form onSubmit={send}>
      <h3>{T[0]}</h3>
      {s.k === 'price' && num('price', 'Price, parts included', '$')}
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
