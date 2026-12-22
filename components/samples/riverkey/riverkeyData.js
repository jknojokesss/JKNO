// Sample data for /riverkey-rentals, a voucher apartment placement office.
//
// Everything here is invented: the company, the people, the streets, the phone
// numbers and the dollar amounts. The shape follows a CRM built for a real
// placement office (tenants with vouchers, open units, matching, showings, the
// office phone line, fee checks), but no real record was copied. Keep it that
// way: never paste a real tenant, landlord, caseworker or address in here.
//
// The page is pinned to AS_OF so "today", "late" and "days open" never drift.
// Every count on every screen, and every WhatsApp answer, is computed from
// these arrays, so a number can never disagree with the list under it.

export const AS_OF = '2026-12-15' // a Tuesday
export const NOW = '9:40 AM'

export const REPS = { an: 'Andre', pr: 'Priya', na: 'Naomi' }

// Most a voucher pays per month, by bedrooms (sample figures).
export const LIMIT = { 0: 2511, 1: 2646, 2: 3027, 3: 3777, 4: 4070 }
export const BEDS = { 0: 'Studio', 1: '1 bedroom', 2: '2 bedroom', 3: '3 bedroom', 4: '4 bedroom' }
export const BEDS_SHORT = { 0: 'Studio', 1: '1BR', 2: '2BR', 3: '3BR', 4: '4BR' }

export const STATUSES = ['New', 'Contacted', 'Viewing', 'Applied', 'Housed']

export const CASEWORKERS = {
  c1: { name: 'Ms. Okafor', org: 'Arbor House shelter', phone: '(718) 555-0116' },
  c2: { name: 'Mr. Feld', org: 'HASA, Bronx office', phone: '(718) 555-0127' },
  c3: { name: 'Ms. Baptiste', org: 'Linden Family Residence', phone: '(718) 555-0133' },
  c4: { name: 'Mr. Osei', org: 'Queens housing office', phone: '(718) 555-0149' },
}

export const UNITS = [
  { id: 'u1', addr: '2140 Calloway Ave', apt: '3F', hood: 'Fordham', boro: 'Bronx', beds: 2, rent: 2950, takes: ['CityFHEPS', 'Section 8'], landlord: 'Ridgemont Holdings', contact: 'Sal Moretti', phone: '(718) 555-0171', listed: '2026-12-11', via: 'Landlord called the office' },
  { id: 'u2', addr: '88 Tamsin St', apt: '2B', hood: 'East New York', boro: 'Brooklyn', beds: 3, rent: 3700, takes: ['CityFHEPS'], landlord: 'Okoye Properties', contact: 'Ada Okoye', phone: '(718) 555-0184', listed: '2026-12-14', via: 'Listing alert' },
  { id: 'u3', addr: '415 Larkmoor Blvd', apt: '5A', hood: 'Soundview', boro: 'Bronx', beds: 1, rent: 2450, takes: ['HASA', 'CityFHEPS'], landlord: 'Larkmoor Realty', contact: 'Front office', phone: '(718) 555-0102', listed: '2026-12-03', via: 'Landlord texted the office' },
  { id: 'u4', addr: '1027 Penhallow Ave', apt: '1R', hood: 'Jamaica', boro: 'Queens', beds: 2, rent: 2900, takes: ['Section 8'], landlord: 'Penhallow LLC', contact: 'Victor Hsu', phone: '(718) 555-0158', listed: '2026-12-09', via: 'Landlord called the office' },
  { id: 'u5', addr: '36 Wyckham Pl', apt: '4C', hood: 'Brownsville', boro: 'Brooklyn', beds: 1, rent: 2600, takes: ['HASA', 'Section 8', 'CityFHEPS'], landlord: 'Okoye Properties', contact: 'Ada Okoye', phone: '(718) 555-0184', listed: '2026-12-14', via: 'Landlord texted the office' },
  { id: 'u6', addr: '702 Ostrander Ave', apt: '2D', hood: 'Morrisania', boro: 'Bronx', beds: 0, rent: 2300, takes: ['CityFHEPS', 'HASA'], landlord: 'Ridgemont Holdings', contact: 'Sal Moretti', phone: '(718) 555-0171', listed: '2026-11-24', via: 'Landlord called the office' },
  { id: 'u7', addr: '159 Bellweather St', apt: '6B', hood: 'Mott Haven', boro: 'Bronx', beds: 3, rent: 3750, takes: ['CityFHEPS', 'Section 8'], landlord: 'Bellweather Management', contact: 'Irene Castillo', phone: '(718) 555-0190', listed: '2026-12-08', via: 'Listing alert' },
  { id: 'u8', addr: '5 Corliss Ct', apt: '2A', hood: 'Far Rockaway', boro: 'Queens', beds: 4, rent: 4000, takes: ['Section 8'], landlord: 'Corliss Court Owners', contact: 'Victor Hsu', phone: '(718) 555-0158', listed: '2026-12-01', via: 'Listing alert' },
  { id: 'u9', addr: '930 Hartsell Ave', apt: '3A', hood: 'Flatbush', boro: 'Brooklyn', beds: 2, rent: 3200, takes: ['CityFHEPS', 'Section 8'], landlord: 'Hartsell Group', contact: 'Front office', phone: '(718) 555-0165', listed: '2026-12-10', via: 'Listing alert' },
]

// tl = the contact timeline: [day, time, kind, who, text]. kind: text-in, text-out, call-in, call-out, note, form
export const TENANTS = [
  { id: 't1', name: 'Denise Carter', phone: '(347) 555-0142', voucher: 'CityFHEPS', beds: 2, areas: ['Bronx'], status: 'Viewing', rep: 'an', cw: 'c1', from: 'Caseworker referral', since: '2026-11-30', tags: ['Paperwork ready'],
    tl: [['2026-11-30', '2:10 PM', 'note', 'an', 'Referred by Ms. Okafor. Family of four, voucher letter in hand.'], ['2026-12-11', '3:32 PM', 'text-out', 'an', 'Sent 2140 Calloway Ave, 3F.'], ['2026-12-11', '4:05 PM', 'text-in', '', 'Yes I want to see it. Tuesday morning is good.'], ['2026-12-14', '10:18 AM', 'call-out', 'an', 'Call, 4 min. Confirmed Tuesday 11:00.']] },
  { id: 't2', name: 'Marcus Bell', phone: '(646) 555-0118', voucher: 'HASA', beds: 1, areas: ['Bronx', 'Brooklyn'], status: 'Contacted', rep: 'pr', cw: 'c2', from: 'Caseworker referral', since: '2026-12-02', follow: '2026-12-14', tags: [],
    tl: [['2026-12-02', '11:40 AM', 'call-out', 'pr', 'Call, 7 min. Wants a first or second floor, no walk-up above that.'], ['2026-12-09', '1:15 PM', 'text-out', 'pr', 'Checked in. No reply.']] },
  { id: 't3', name: 'Yolanda Reyes', phone: '(929) 555-0107', voucher: 'CityFHEPS', beds: 3, areas: ['Brooklyn'], status: 'New', rep: '', cw: 'c3', from: 'Website form', since: '2026-12-14', follow: '2026-12-15', tags: [],
    tl: [['2026-12-14', '9:14 PM', 'form', '', 'Filled in the website form: 3 bedroom, CityFHEPS, Brooklyn, staying at Linden Family Residence.']] },
  { id: 't4', name: 'Tanya Brooks', phone: '(718) 555-0129', voucher: 'Section 8', beds: 2, areas: ['Queens'], status: 'Applied', rep: 'pr', cw: 'c4', from: 'Facebook ad', since: '2026-11-18', applied: 'u4', tags: ['Paperwork ready'],
    tl: [['2026-12-10', '12:00 PM', 'note', 'pr', 'Saw 1027 Penhallow Ave, 1R. Wants it.'], ['2026-12-11', '9:30 AM', 'note', 'pr', 'Application and voucher packet sent to Victor Hsu.'], ['2026-12-14', '2:44 PM', 'call-in', 'pr', 'Call, 3 min. Inspection is set for Thursday 9:00.']] },
  { id: 't5', name: 'Luis Ortega', phone: '(347) 555-0166', voucher: 'CityFHEPS', beds: 3, areas: ['Bronx'], status: 'Viewing', rep: 'pr', cw: 'c1', from: 'Caseworker referral', since: '2026-12-01', tags: ['Paperwork ready'],
    tl: [['2026-12-08', '4:20 PM', 'text-out', 'pr', 'Sent 159 Bellweather St, 6B.'], ['2026-12-09', '8:02 AM', 'text-in', '', 'Can I see it next week? I work until 2.'], ['2026-12-09', '8:30 AM', 'text-out', 'pr', 'Booked Tuesday 2:30.']] },
  { id: 't6', name: 'Aisha Rahman', phone: '(718) 555-0153', voucher: 'Section 8', beds: 4, areas: ['Queens'], status: 'Contacted', rep: 'an', cw: 'c4', from: 'Website form', since: '2026-12-04', follow: '2026-12-12', tags: [],
    tl: [['2026-12-04', '10:05 AM', 'form', '', 'Filled in the website form: 4 bedroom, Section 8, Queens.'], ['2026-12-11', '11:12 AM', 'text-out', 'an', 'Sent 5 Corliss Ct, 2A.'], ['2026-12-11', '6:48 PM', 'text-in', '', 'Is it near the A train? Call me tomorrow please.']] },
  { id: 't7', name: 'Jerome Whitfield', phone: '(646) 555-0191', voucher: 'HASA', beds: 0, areas: ['Bronx'], status: 'Contacted', rep: 'an', cw: 'c2', from: 'Caseworker referral', since: '2026-11-21', follow: '2026-12-15', tags: ['Needs ID'],
    tl: [['2026-12-03', '9:50 AM', 'text-out', 'an', 'Asked for a photo of the ID.'], ['2026-12-10', '1:02 PM', 'text-out', 'an', 'Sent 702 Ostrander Ave, 2D. No reply.'], ['2026-12-12', '3:15 PM', 'call-out', 'an', 'Call, no answer. Left a voicemail.']] },
  { id: 't8', name: 'Carmen Diaz', phone: '(347) 555-0135', voucher: 'CityFHEPS', beds: 1, areas: ['Bronx'], status: 'Viewing', rep: 'pr', cw: 'c1', from: 'Caseworker referral', since: '2026-12-05', tags: [],
    tl: [['2026-12-12', '10:40 AM', 'text-out', 'pr', 'Sent 415 Larkmoor Blvd, 5A.'], ['2026-12-12', '10:58 AM', 'text-in', '', 'Yes please. Wednesday works.']] },
  { id: 't9', name: 'Shanice Howard', phone: '(929) 555-0174', voucher: 'Section 8', beds: 1, areas: ['Brooklyn'], status: 'New', rep: '', cw: '', from: 'Facebook ad', since: '2026-12-15', follow: '2026-12-15', tags: [],
    tl: [['2026-12-15', '7:52 AM', 'form', '', 'Came in from the Facebook ad: 1 bedroom, Section 8, Brooklyn.']] },
  { id: 't10', name: 'Robert Greene', phone: '(646) 555-0120', voucher: 'CityFHEPS', beds: 2, areas: ['Bronx', 'Brooklyn'], status: 'Viewing', rep: 'an', cw: 'c3', from: 'Website form', since: '2026-12-07', follow: '2026-12-15', tags: [],
    tl: [['2026-12-11', '3:34 PM', 'text-out', 'an', 'Sent 2140 Calloway Ave, 3F.'], ['2026-12-12', '9:10 AM', 'text-in', '', 'Friday at noon?'], ['2026-12-12', '9:16 AM', 'text-out', 'an', 'Booked Friday 12:00. Asked for the voucher letter before then.']] },
  { id: 't11', name: 'Patrice Lemoine', phone: '(718) 555-0188', voucher: 'HASA', beds: 1, areas: ['Brooklyn'], status: 'Viewing', rep: 'an', cw: 'c2', from: 'Caseworker referral', since: '2026-12-09', tags: ['Paperwork ready'],
    tl: [['2026-12-14', '4:30 PM', 'text-out', 'an', 'Sent 36 Wyckham Pl, 4C.'], ['2026-12-14', '4:41 PM', 'text-in', '', 'Tomorrow after 4 I can come.']] },
  { id: 't12', name: 'Kevin Marsh', phone: '(347) 555-0110', voucher: 'CityFHEPS', beds: 2, areas: ['Bronx'], status: 'Housed', rep: 'pr', cw: 'c1', from: 'Caseworker referral', since: '2026-10-19', tags: [], tl: [['2026-12-04', '1:00 PM', 'note', 'pr', 'Moved in at 61 Fenmore Ave, 4B.']] },
  { id: 't13', name: 'Gloria Santos', phone: '(718) 555-0146', voucher: 'Section 8', beds: 3, areas: ['Bronx'], status: 'Housed', rep: 'an', cw: 'c1', from: 'Website form', since: '2026-10-02', tags: [], tl: [['2026-11-20', '11:00 AM', 'note', 'an', 'Moved in at 2140 Calloway Ave, 5C.']] },
  { id: 't14', name: 'Darnell Price', phone: '(646) 555-0161', voucher: 'HASA', beds: 0, areas: ['Bronx'], status: 'Housed', rep: 'an', cw: 'c2', from: 'Caseworker referral', since: '2026-09-28', tags: [], tl: [['2026-11-06', '10:00 AM', 'note', 'an', 'Moved in at 318 Dunmore St, 1A.']] },
  { id: 't15', name: 'Omar Haddad', phone: '(929) 555-0139', voucher: 'CityFHEPS', beds: 1, areas: ['Brooklyn'], status: 'Housed', rep: 'pr', cw: 'c3', from: 'Facebook ad', since: '2026-10-11', tags: [], tl: [['2026-11-13', '2:00 PM', 'note', 'pr', 'Moved in at 36 Wyckham Pl, 2A.']] },
]

// What is on the calendar this week.
export const VISITS = [
  { id: 'v1', date: '2026-12-15', time: '11:00 AM', kind: 'Showing', t: 't1', u: 'u1', rep: 'an' },
  { id: 'v2', date: '2026-12-15', time: '2:30 PM', kind: 'Showing', t: 't5', u: 'u7', rep: 'pr' },
  { id: 'v3', date: '2026-12-15', time: '4:15 PM', kind: 'Showing', t: 't11', u: 'u5', rep: 'an' },
  { id: 'v4', date: '2026-12-16', time: '10:30 AM', kind: 'Showing', t: 't8', u: 'u3', rep: 'pr' },
  { id: 'v5', date: '2026-12-17', time: '9:00 AM', kind: 'Inspection', t: 't4', u: 'u4', rep: 'pr' },
  { id: 'v6', date: '2026-12-18', time: '12:00 PM', kind: 'Showing', t: 't10', u: 'u1', rep: 'an' },
]

// Units already texted to a tenant, with no showing booked yet: [tenant, unit, day]
export const SENT = [['t7', 'u6', '2026-12-10'], ['t6', 'u8', '2026-12-11']]

// Fee checks on finished placements.
export const DEALS = [
  { id: 'd1', tenant: 'Kevin Marsh', addr: '61 Fenmore Ave, 4B', moved: '2026-12-04', fee: 2950, payer: 'The city, CityFHEPS broker fee', due: '2026-12-30', rep: 'pr' },
  { id: 'd2', tenant: 'Gloria Santos', addr: '2140 Calloway Ave, 5C', moved: '2026-11-20', fee: 3600, payer: 'Ridgemont Holdings', due: '2026-12-05', rep: 'an', last: 'Sal said the check was cut Dec 9. Nothing has arrived.' },
  { id: 'd3', tenant: 'Darnell Price', addr: '318 Dunmore St, 1A', moved: '2026-11-06', fee: 2300, payer: 'The city, HASA broker fee', due: '2026-12-04', rep: 'an', last: 'Mr. Feld is checking on the voucher payment.' },
  { id: 'd4', tenant: 'Omar Haddad', addr: '36 Wyckham Pl, 2A', moved: '2026-11-13', fee: 2600, payer: 'Okoye Properties', due: '2026-12-13', rep: 'pr' },
  { id: 'd5', tenant: 'Fatima Noor', addr: '415 Larkmoor Blvd, 2C', moved: '2026-10-22', fee: 2450, payer: 'The city, CityFHEPS broker fee', due: '2026-11-20', rep: 'pr', paid: '2026-12-09' },
  { id: 'd6', tenant: 'Renee Abbott', addr: '88 Tamsin St, 1A', moved: '2026-10-09', fee: 3050, payer: 'Okoye Properties', due: '2026-11-08', rep: 'an', paid: '2026-11-18' },
]

// The office phone line: text threads. who 'them' or a rep id.
export const THREADS = [
  { id: 't1', role: 'Tenant', unread: 1, msgs: [['an', 'Mon 10:22 AM', 'Hi Denise, confirming tomorrow at 11:00 at 2140 Calloway Ave. Andre will meet you at the front door. Bring the voucher letter.'], ['them', 'Mon 10:40 AM', 'Ok thank you'], ['them', 'Today 8:51 AM', 'Is it ok if my sister comes with me?']], reply: 'Of course. See you both at 11:00.' },
  { id: 'l1', name: 'Sal Moretti', sub: 'Landlord, Ridgemont Holdings', unread: 1, msgs: [['them', 'Fri 3:05 PM', '3F at 2140 Calloway is ready. 2 bed, 2950. I take CityFHEPS and Section 8.'], ['an', 'Fri 3:20 PM', 'Thanks Sal. It is on the board. Two families fit, I will have showings this week.'], ['them', 'Today 9:12 AM', 'Also have a studio coming up at 702 Ostrander in January.']], reply: 'Good to know. Send me the date and the rent and I will line people up.' },
  { id: 't6', role: 'Tenant', unread: 1, msgs: [['an', 'Fri 11:12 AM', 'Hi Aisha, a 4 bedroom opened at 5 Corliss Ct in Far Rockaway, $4,000, takes Section 8. Want to see it?'], ['them', 'Fri 6:48 PM', 'Is it near the A train? Call me tomorrow please.']], reply: 'It is a 6 minute walk to the A. Calling you in a few minutes.' },
  { id: 't11', role: 'Tenant', unread: 0, msgs: [['an', 'Mon 4:30 PM', 'Hi Patrice, a 1 bedroom opened at 36 Wyckham Pl in Brownsville, $2,600, takes HASA. Want to see it?'], ['them', 'Mon 4:41 PM', 'Tomorrow after 4 I can come.'], ['an', 'Mon 4:44 PM', 'Booked for 4:15 tomorrow. I will meet you outside.']], reply: 'See you at 4:15 today.' },
  { id: 'c1', name: 'Ms. Okafor', sub: 'Caseworker, Arbor House shelter', unread: 0, msgs: [['pr', 'Mon 1:30 PM', 'Good afternoon. Luis Ortega sees a 3 bedroom in Mott Haven tomorrow at 2:30. I will send you the outcome.'], ['them', 'Mon 2:02 PM', 'Thank you. I have two more families with CityFHEPS, both need 2 bedrooms. Sending their details today.']], reply: 'Please do. Two 2 bedrooms are open in the Bronx right now.' },
  { id: 't7', role: 'Tenant', unread: 0, msgs: [['an', 'Dec 3 9:50 AM', 'Hi Jerome, can you text me a photo of your ID so I can start the paperwork?'], ['an', 'Dec 10 1:02 PM', 'A studio opened at 702 Ostrander Ave in Morrisania, $2,300, takes HASA. Want to see it?']], reply: 'Hi Jerome, the studio is still open. Is this still a good number for you?' },
]

// Yesterday, per person, read from the phone line and the calendar.
export const YESTERDAY = [
  { rep: 'an', calls: 14, mins: 52, texts: 31, showings: 2, note: 'Booked Patrice Lemoine for today 4:15.' },
  { rep: 'pr', calls: 11, mins: 47, texts: 22, showings: 1, note: 'Tanya Brooks inspection set for Thursday.' },
  { rep: 'na', calls: 5, mins: 28, texts: 9, showings: 0, note: 'Signed up Okoye Properties for two more units.' },
]

/* ---------- the math every screen shares ---------- */

export const tenant = (id) => TENANTS.find((t) => t.id === id)
export const unit = (id) => UNITS.find((u) => u.id === id)
export const sum = (list, fn) => list.reduce((n, x) => n + fn(x), 0)
export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

export const isLooking = (t) => t.status !== 'Housed'
export const overLimit = (u) => Math.max(0, u.rent - LIMIT[u.beds])
export const holdFor = (u) => TENANTS.find((t) => t.applied === u.id)
export const isNewUnit = (u) => daysBetween(u.listed, AS_OF) <= 1
export const daysOpen = (u) => daysBetween(u.listed, AS_OF)

/** A tenant fits a unit when bedrooms, voucher and area line up and the rent is inside the voucher limit. */
export const fits = (t, u) =>
  isLooking(t) && !t.applied && !holdFor(u) &&
  t.beds === u.beds && u.takes.includes(t.voucher) && t.areas.includes(u.boro) && overLimit(u) === 0

export const tenantsFor = (u) => TENANTS.filter((t) => fits(t, u))
export const unitsFor = (t) => UNITS.filter((u) => fits(t, u))
export const PAIRS = UNITS.flatMap((u) => tenantsFor(u).map((t) => ({ t, u, key: `${t.id}-${u.id}` })))

export const visitFor = (t, u) => VISITS.find((v) => v.t === t.id && v.u === u.id)
export const sentOn = (t, u) => (SENT.find(([a, b]) => a === t.id && b === u.id) || [])[2]

export const dueToday = (t) => isLooking(t) && t.follow && t.follow <= AS_OF
export const daysLateCall = (t) => (t.follow ? Math.max(0, daysBetween(t.follow, AS_OF)) : 0)
export const CALLS = TENANTS.filter(dueToday).sort((a, b) => a.follow.localeCompare(b.follow) || a.name.localeCompare(b.name))

export const isOpenDeal = (d) => !d.paid
export const dealLate = (d) => (isOpenDeal(d) ? Math.max(0, daysBetween(d.due, AS_OF)) : 0)
