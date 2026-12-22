// Sample data for /riverpoint-staffing, a staffing agency's CRM.
//
// Everything here is invented: the agency, the candidates, the client
// companies, the phone numbers and the dollar amounts. Never paste a real
// candidate, client or contact in here.
//
// The page is pinned to AS_OF so "today", "late" and "days open" never drift.
// Every count on every screen, and every WhatsApp answer, is computed from
// these arrays, so a number can never disagree with the list under it.

export const AS_OF = '2026-12-15' // a Tuesday
export const NOW = '9:40 AM'

export const REPS = { an: 'Andre', pr: 'Priya', na: 'Naomi' }
export const STATUSES = ['New', 'Contacted', 'Interviewing', 'Offer', 'Placed']
export const SHIFTS = ['Day', 'Evening', 'Overnight']
export const SHIFT_WORD = { Day: 'days', Evening: 'evenings', Overnight: 'overnights' }

// Open jobs at client companies. pay is dollars an hour.
export const JOBS = [
  { id: 'u1', co: 'Brightline Logistics', role: 'Forklift operator', shift: 'Day', town: 'Edison', area: 'Middlesex', pay: 24, contact: 'Sal Moretti', phone: '(732) 555-0171', listed: '2026-12-11', via: 'Client called the office' },
  { id: 'u2', co: 'Okoye Medical Group', role: 'Medical receptionist', shift: 'Day', town: 'Freehold', area: 'Monmouth', pay: 21, contact: 'Ada Okoye', phone: '(732) 555-0184', listed: '2026-12-14', via: 'Client emailed a job order' },
  { id: 'u3', co: 'Larkmoor Foods', role: 'Warehouse associate', shift: 'Overnight', town: 'Linden', area: 'Union', pay: 20, contact: 'Plant office', phone: '(908) 555-0102', listed: '2026-12-03', via: 'Client texted the office' },
  { id: 'u4', co: 'Penhallow Dental', role: 'Bookkeeper', shift: 'Day', town: 'Toms River', area: 'Ocean', pay: 28, contact: 'Victor Hsu', phone: '(732) 555-0158', listed: '2026-12-09', via: 'Client called the office' },
  { id: 'u5', co: 'Wyckham Distribution', role: 'Warehouse associate', shift: 'Evening', town: 'Piscataway', area: 'Middlesex', pay: 21, contact: 'Dana Wyckham', phone: '(732) 555-0193', listed: '2026-12-14', via: 'Client texted the office' },
  { id: 'u6', co: 'Ostrander Insurance', role: 'Customer service rep', shift: 'Day', town: 'Elizabeth', area: 'Union', pay: 19, contact: 'Front office', phone: '(908) 555-0147', listed: '2026-11-24', via: 'Client called the office' },
  { id: 'u7', co: 'Bellweather Freight', role: 'CDL driver', shift: 'Day', town: 'Rahway', area: 'Union', pay: 32, contact: 'Irene Castillo', phone: '(908) 555-0190', listed: '2026-12-08', via: 'Client emailed a job order' },
  { id: 'u8', co: 'Corliss Plastics', role: 'Machine operator', shift: 'Overnight', town: 'Lakewood', area: 'Ocean', pay: 26, contact: 'Plant office', phone: '(732) 555-0125', listed: '2026-12-01', via: 'Client emailed a job order' },
  { id: 'u9', co: 'Hartsell Building Supply', role: 'Forklift operator', shift: 'Day', town: 'Hillside', area: 'Union', pay: 21, contact: 'Front office', phone: '(908) 555-0165', listed: '2026-12-10', via: 'Client emailed a job order' },
]

// tl = the contact timeline: [day, time, kind, who, text]. kind: text-in, text-out, call-in, call-out, note, form
export const PEOPLE = [
  { id: 't1', name: 'Denise Carter', phone: '(732) 555-0142', role: 'Forklift operator', shifts: ['Day'], areas: ['Middlesex'], min: 23, status: 'Interviewing', rep: 'an', from: 'Referred by a placed worker', since: '2026-11-30', tags: ['Paperwork ready'],
    tl: [['2026-11-30', '2:10 PM', 'note', 'an', 'Referred by Kevin Marsh. Six years on a sit-down forklift, license is current.'], ['2026-12-11', '3:32 PM', 'text-out', 'an', 'Sent the Brightline Logistics job.'], ['2026-12-11', '4:05 PM', 'text-in', '', 'Yes I want it. Tuesday morning is good.'], ['2026-12-14', '10:18 AM', 'call-out', 'an', 'Call, 4 min. Confirmed Tuesday 11:00.']] },
  { id: 't2', name: 'Marcus Bell', phone: '(908) 555-0118', role: 'Warehouse associate', shifts: ['Evening', 'Overnight'], areas: ['Union', 'Middlesex'], min: 19, status: 'Contacted', rep: 'pr', from: 'Website form', since: '2026-12-02', follow: '2026-12-14', tags: [],
    tl: [['2026-12-02', '11:40 AM', 'call-out', 'pr', 'Call, 7 min. No car, needs to be near a bus line.'], ['2026-12-09', '1:15 PM', 'text-out', 'pr', 'Checked in. No reply.']] },
  { id: 't3', name: 'Yolanda Reyes', phone: '(732) 555-0107', role: 'Medical receptionist', shifts: ['Day'], areas: ['Monmouth'], min: 20, status: 'New', rep: '', from: 'Website form', since: '2026-12-14', follow: '2026-12-15', tags: [],
    tl: [['2026-12-14', '9:14 PM', 'form', '', 'Filled in the website form: medical receptionist, days, Monmouth County, four years at a pediatric office.']] },
  { id: 't4', name: 'Tanya Brooks', phone: '(732) 555-0129', role: 'Bookkeeper', shifts: ['Day'], areas: ['Ocean'], min: 27, status: 'Offer', rep: 'pr', from: 'Facebook ad', since: '2026-11-18', applied: 'u4', tags: ['Paperwork ready'],
    tl: [['2026-12-10', '12:00 PM', 'note', 'pr', 'Interviewed at Penhallow Dental. Both sides want it.'], ['2026-12-11', '9:30 AM', 'note', 'pr', 'Offer letter sent, $28 an hour.'], ['2026-12-14', '2:44 PM', 'call-in', 'pr', 'Call, 3 min. Accepted. First day is Thursday 9:00.']] },
  { id: 't5', name: 'Luis Ortega', phone: '(908) 555-0166', role: 'CDL driver', shifts: ['Day'], areas: ['Union'], min: 30, status: 'Interviewing', rep: 'pr', from: 'Referred by a placed worker', since: '2026-12-01', tags: ['Paperwork ready'],
    tl: [['2026-12-08', '4:20 PM', 'text-out', 'pr', 'Sent the Bellweather Freight job.'], ['2026-12-09', '8:02 AM', 'text-in', '', 'Can I come in next week? I am on a route until 2.'], ['2026-12-09', '8:30 AM', 'text-out', 'pr', 'Booked Tuesday 2:30.']] },
  { id: 't6', name: 'Aisha Rahman', phone: '(732) 555-0153', role: 'Machine operator', shifts: ['Overnight'], areas: ['Ocean'], min: 25, status: 'Contacted', rep: 'an', from: 'Website form', since: '2026-12-04', follow: '2026-12-12', tags: [],
    tl: [['2026-12-04', '10:05 AM', 'form', '', 'Filled in the website form: machine operator, overnights, Ocean County.'], ['2026-12-11', '11:12 AM', 'text-out', 'an', 'Sent the Corliss Plastics job.'], ['2026-12-11', '6:48 PM', 'text-in', '', 'Is it four tens or five eights? Call me tomorrow please.']] },
  { id: 't7', name: 'Jerome Whitfield', phone: '(908) 555-0191', role: 'Customer service rep', shifts: ['Day'], areas: ['Union'], min: 18, status: 'Contacted', rep: 'an', from: 'Facebook ad', since: '2026-11-21', follow: '2026-12-15', tags: ['Needs ID'],
    tl: [['2026-12-03', '9:50 AM', 'text-out', 'an', 'Asked for a photo of the ID for the I-9.'], ['2026-12-10', '1:02 PM', 'text-out', 'an', 'Sent the Ostrander Insurance job. No reply.'], ['2026-12-12', '3:15 PM', 'call-out', 'an', 'Call, no answer. Left a voicemail.']] },
  { id: 't8', name: 'Carmen Diaz', phone: '(908) 555-0135', role: 'Warehouse associate', shifts: ['Overnight'], areas: ['Union'], min: 20, status: 'Interviewing', rep: 'pr', from: 'Website form', since: '2026-12-05', tags: [],
    tl: [['2026-12-12', '10:40 AM', 'text-out', 'pr', 'Sent the Larkmoor Foods job.'], ['2026-12-12', '10:58 AM', 'text-in', '', 'Yes please. Wednesday works.']] },
  { id: 't9', name: 'Shanice Howard', phone: '(732) 555-0174', role: 'Warehouse associate', shifts: ['Evening'], areas: ['Middlesex'], min: 20, status: 'New', rep: '', from: 'Facebook ad', since: '2026-12-15', follow: '2026-12-15', tags: [],
    tl: [['2026-12-15', '7:52 AM', 'form', '', 'Came in from the Facebook ad: warehouse, evenings, Middlesex County.']] },
  { id: 't10', name: 'Robert Greene', phone: '(908) 555-0120', role: 'Forklift operator', shifts: ['Day'], areas: ['Middlesex', 'Union'], min: 24, status: 'Interviewing', rep: 'an', from: 'Website form', since: '2026-12-07', follow: '2026-12-15', tags: [],
    tl: [['2026-12-11', '3:34 PM', 'text-out', 'an', 'Sent the Brightline Logistics job.'], ['2026-12-12', '9:10 AM', 'text-in', '', 'Friday at noon?'], ['2026-12-12', '9:16 AM', 'text-out', 'an', 'Booked Friday 12:00. Asked for the forklift certificate before then.']] },
  { id: 't11', name: 'Patrice Lemoine', phone: '(732) 555-0188', role: 'Warehouse associate', shifts: ['Evening'], areas: ['Middlesex'], min: 21, status: 'Interviewing', rep: 'an', from: 'Referred by a placed worker', since: '2026-12-09', tags: ['Paperwork ready'],
    tl: [['2026-12-14', '4:30 PM', 'text-out', 'an', 'Sent the Wyckham Distribution job.'], ['2026-12-14', '4:41 PM', 'text-in', '', 'Tomorrow after 4 I can come.']] },
  { id: 't12', name: 'Kevin Marsh', phone: '(732) 555-0110', role: 'Forklift operator', shifts: ['Day'], areas: ['Middlesex'], min: 23, status: 'Placed', rep: 'pr', from: 'Website form', since: '2026-10-19', tags: [], tl: [['2026-12-04', '7:00 AM', 'note', 'pr', 'Started at Fenmore Supply.']] },
  { id: 't13', name: 'Gloria Santos', phone: '(732) 555-0146', role: 'Bookkeeper', shifts: ['Day'], areas: ['Middlesex'], min: 27, status: 'Placed', rep: 'an', from: 'Website form', since: '2026-10-02', tags: [], tl: [['2026-11-20', '9:00 AM', 'note', 'an', 'Started at Brightline Logistics.']] },
  { id: 't14', name: 'Darnell Price', phone: '(908) 555-0161', role: 'CDL driver', shifts: ['Day'], areas: ['Union'], min: 30, status: 'Placed', rep: 'an', from: 'Facebook ad', since: '2026-09-28', tags: [], tl: [['2026-11-06', '6:00 AM', 'note', 'an', 'Started at Dunmore Carting.']] },
  { id: 't15', name: 'Omar Haddad', phone: '(732) 555-0139', role: 'Medical receptionist', shifts: ['Day'], areas: ['Monmouth'], min: 20, status: 'Placed', rep: 'pr', from: 'Facebook ad', since: '2026-10-11', tags: [], tl: [['2026-11-13', '8:30 AM', 'note', 'pr', 'Started at Okoye Medical Group.']] },
]

// What is on the calendar this week.
export const VISITS = [
  { id: 'v1', date: '2026-12-15', time: '11:00 AM', kind: 'Interview', t: 't1', u: 'u1', rep: 'an' },
  { id: 'v2', date: '2026-12-15', time: '2:30 PM', kind: 'Interview', t: 't5', u: 'u7', rep: 'pr' },
  { id: 'v3', date: '2026-12-15', time: '4:15 PM', kind: 'Interview', t: 't11', u: 'u5', rep: 'an' },
  { id: 'v4', date: '2026-12-16', time: '10:30 AM', kind: 'Interview', t: 't8', u: 'u3', rep: 'pr' },
  { id: 'v5', date: '2026-12-17', time: '9:00 AM', kind: 'First day', t: 't4', u: 'u4', rep: 'pr' },
  { id: 'v6', date: '2026-12-18', time: '12:00 PM', kind: 'Interview', t: 't10', u: 'u1', rep: 'an' },
]

// Jobs already texted to a candidate, with no interview booked yet: [person, job, day]
export const SENT = [['t7', 'u6', '2026-12-10'], ['t6', 'u8', '2026-12-11']]

// Placement fees on finished placements. The client company owes them.
export const DEALS = [
  { id: 'd1', person: 'Kevin Marsh', job: 'Forklift operator at Fenmore Supply', started: '2026-12-04', fee: 2950, due: '2026-12-30', rep: 'pr' },
  { id: 'd2', person: 'Gloria Santos', job: 'Bookkeeper at Brightline Logistics', started: '2026-11-20', fee: 3600, due: '2026-12-05', rep: 'an', last: 'Sal said the check was cut Dec 9. Nothing has arrived.' },
  { id: 'd3', person: 'Darnell Price', job: 'CDL driver at Dunmore Carting', started: '2026-11-06', fee: 2300, due: '2026-12-04', rep: 'an', last: 'Their bookkeeper says it is in the next check run.' },
  { id: 'd4', person: 'Omar Haddad', job: 'Medical receptionist at Okoye Medical Group', started: '2026-11-13', fee: 2600, due: '2026-12-13', rep: 'pr' },
  { id: 'd5', person: 'Fatima Noor', job: 'Warehouse associate at Larkmoor Foods', started: '2026-10-22', fee: 2450, due: '2026-11-20', rep: 'pr', paid: '2026-12-09' },
  { id: 'd6', person: 'Renee Abbott', job: 'Medical biller at Okoye Medical Group', started: '2026-10-09', fee: 3050, due: '2026-11-08', rep: 'an', paid: '2026-11-18' },
]

// The office phone line: text threads. who 'them' or a rep id.
export const THREADS = [
  { id: 't1', unread: 1, msgs: [['an', 'Mon 10:22 AM', 'Hi Denise, confirming tomorrow at 11:00 at Brightline Logistics in Edison. Ask for Sal at the front desk. Bring your forklift license.'], ['them', 'Mon 10:40 AM', 'Ok thank you'], ['them', 'Today 8:51 AM', 'Do I need steel toe boots for the interview?']], reply: 'Yes, they walk you through the warehouse. See you at 11:00.' },
  { id: 'l1', name: 'Sal Moretti', sub: 'Client, Brightline Logistics', unread: 1, msgs: [['them', 'Fri 3:05 PM', 'Need a forklift operator on days in Edison. 24 an hour. Start as soon as you have someone.'], ['an', 'Fri 3:20 PM', 'Thanks Sal. It is on the board. Two people fit, I will have interviews this week.'], ['them', 'Today 9:12 AM', 'Also going to need two pickers for second shift in January.']], reply: 'Good to know. Send me the start date and the pay and I will line people up.' },
  { id: 't6', unread: 1, msgs: [['an', 'Fri 11:12 AM', 'Hi Aisha, Corliss Plastics in Lakewood needs a machine operator, overnight shift, $26 an hour. Want to interview?'], ['them', 'Fri 6:48 PM', 'Is it four tens or five eights? Call me tomorrow please.']], reply: 'It is four tens, Sunday to Wednesday. Calling you in a few minutes.' },
  { id: 't11', unread: 0, msgs: [['an', 'Mon 4:30 PM', 'Hi Patrice, Wyckham Distribution in Piscataway needs a warehouse associate, evening shift, $21 an hour. Want to interview?'], ['them', 'Mon 4:41 PM', 'Tomorrow after 4 I can come.'], ['an', 'Mon 4:44 PM', 'Booked for 4:15 tomorrow. Ask for Dana.']], reply: 'See you at 4:15 today.' },
  { id: 'c1', name: 'Irene Castillo', sub: 'Client, Bellweather Freight', unread: 0, msgs: [['pr', 'Mon 1:30 PM', 'Good afternoon. Luis Ortega is coming in tomorrow at 2:30 for the driver job. Clean record, ten years.'], ['them', 'Mon 2:02 PM', 'Thank you. If he works out I have two more routes opening in January.']], reply: 'Understood. I will start lining up drivers now.' },
  { id: 't7', unread: 0, msgs: [['an', 'Dec 3 9:50 AM', 'Hi Jerome, can you text me a photo of your ID so I can start the paperwork?'], ['an', 'Dec 10 1:02 PM', 'Ostrander Insurance in Elizabeth needs a customer service rep, day shift, $19 an hour. Want to interview?']], reply: 'Hi Jerome, the Ostrander job is still open. Is this still a good number for you?' },
]

// Yesterday, per person, read from the phone line and the calendar.
export const YESTERDAY = [
  { rep: 'an', calls: 14, mins: 52, texts: 31, visits: 2, note: 'Booked Patrice Lemoine for today 4:15.' },
  { rep: 'pr', calls: 11, mins: 47, texts: 22, visits: 1, note: 'Tanya Brooks accepted. First day is Thursday.' },
  { rep: 'na', calls: 5, mins: 28, texts: 9, visits: 0, note: 'Signed Wyckham Distribution as a new client.' },
]

/* ---------- the math every screen shares ---------- */

export const person = (id) => PEOPLE.find((t) => t.id === id)
export const job = (id) => JOBS.find((u) => u.id === id)
export const sum = (list, fn) => list.reduce((n, x) => n + fn(x), 0)
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

export const isLooking = (t) => t.status !== 'Placed'
export const holdFor = (u) => PEOPLE.find((t) => t.applied === u.id)
export const isNewJob = (u) => daysBetween(u.listed, AS_OF) <= 1
export const daysOpen = (u) => daysBetween(u.listed, AS_OF)

/** Role, shift and area line up, whatever the pay. */
const lines = (t, u) => isLooking(t) && !t.applied && !holdFor(u) && t.role === u.role && t.shifts.includes(u.shift) && t.areas.includes(u.area)
/** A candidate fits a job when role, shift and area line up and the pay meets what they asked for. */
export const fits = (t, u) => lines(t, u) && u.pay >= t.min

export const peopleFor = (u) => PEOPLE.filter((t) => fits(t, u))
export const jobsFor = (t) => JOBS.filter((u) => fits(t, u))
export const PAIRS = JOBS.flatMap((u) => peopleFor(u).map((t) => ({ t, u, key: `${t.id}-${u.id}` })))

/** Candidates who would fit except the job pays under what they asked. */
export const nearFor = (u) => PEOPLE.filter((t) => lines(t, u) && u.pay < t.min)
/** Dollars an hour the job is short of its closest candidate. 0 when someone already fits or nobody is close. */
export const payGap = (u) => (peopleFor(u).length || !nearFor(u).length ? 0 : Math.min(...nearFor(u).map((t) => t.min)) - u.pay)

export const visitFor = (t, u) => VISITS.find((v) => v.t === t.id && v.u === u.id)
export const sentOn = (t, u) => (SENT.find(([a, b]) => a === t.id && b === u.id) || [])[2]

export const dueToday = (t) => isLooking(t) && t.follow && t.follow <= AS_OF
export const daysLateCall = (t) => (t.follow ? Math.max(0, daysBetween(t.follow, AS_OF)) : 0)
export const CALLS = PEOPLE.filter(dueToday).sort((a, b) => a.follow.localeCompare(b.follow) || a.name.localeCompare(b.name))

export const isOpenDeal = (d) => !d.paid
export const dealLate = (d) => (isOpenDeal(d) ? Math.max(0, daysBetween(d.due, AS_OF)) : 0)
