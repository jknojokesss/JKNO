// Sample data for the multi-business Operations Center. Every business,
// vendor, lender and address here is made up.
//
// The three businesses are the same three the hub opens (Hobart Tire,
// Quimby Property Management, Stroud & Sons Roofing), sized like those samples, so a
// visitor who opens a business and then this desk sees one owner's picture.
// An earlier version used placeholders ("Freight carrier" billed to
// "Property Co.") and ended in a seven-figure shortage because it counted
// whole loan balances as cash going out and no money coming in. Keep vendors
// named, keep entities matching the hub, and keep the runway two-sided.
export const OPS_SAMPLE = {
  asOf: 'December 15, 2026',
  entities: ['Hobart Tire', 'Quimby Property Management', 'Stroud & Sons Roofing', 'Owner real estate'],
  banks: [
    { name: 'Hobart Tire checking', balance: 38412.6 },
    { name: 'Quimby Property Management checking', balance: 61930.25 },
    { name: 'Stroud & Sons Roofing checking', balance: 212804.18 },
    { name: 'Owner reserve savings', balance: 96500.0 },
  ],
  payables: [
    { vendor: 'Haskett Building Products', entity: 'Stroud & Sons Roofing', method: 'ACH', amount: 48615.0, due: '2026-12-17', entered: '2026-11-17' },
    { vendor: 'Brightwater Tire Distributors', entity: 'Hobart Tire', method: 'ACH', amount: 6840.0, due: '2026-12-18', entered: '2026-12-04' },
    { vendor: 'Delmar Plumbing & Heating', entity: 'Quimby Property Management', method: 'Check', amount: 3120.0, due: '2026-12-19', entered: '2026-12-05' },
    { vendor: 'Corvane Sheet Metal', entity: 'Stroud & Sons Roofing', method: 'Check', amount: 17280.0, due: '2026-12-21', entered: '2026-11-21' },
    { vendor: 'Hollis Auto Parts', entity: 'Hobart Tire', method: 'Card', amount: 1265.4, due: '2026-12-22', entered: '2026-12-08' },
    { vendor: 'Kestrel Landscaping', entity: 'Quimby Property Management', method: 'ACH', amount: 1450.0, due: '2026-12-23', entered: '2026-12-09' },
    { vendor: 'Halden Crane Rental', entity: 'Stroud & Sons Roofing', method: 'ACH', amount: 9400.0, due: '2026-12-28', entered: '2026-11-28' },
    { vendor: 'Brightwater Tire Distributors', entity: 'Hobart Tire', method: 'ACH', amount: 5910.0, due: '2026-12-29', entered: '2026-12-11' },
    { vendor: 'Pinebrook Insurance Agency', entity: 'Stroud & Sons Roofing', method: 'ACH', amount: 6125.0, due: '2026-12-30', entered: '2026-12-01' },
    { vendor: 'Alder Elevator Service', entity: 'Quimby Property Management', method: 'ACH', amount: 2640.0, due: '2027-01-05', entered: '2026-12-06' },
    { vendor: 'Brightwater Tire Distributors', entity: 'Hobart Tire', method: 'ACH', amount: 7220.0, due: '2027-01-08', entered: '2026-12-12' },
    { vendor: 'Marlow Dumpster & Haul', entity: 'Stroud & Sons Roofing', method: 'Card', amount: 3860.0, due: '2027-01-09', entered: '2026-12-09' },
    { vendor: 'Shoreway Electric & Gas', entity: 'Hobart Tire', method: 'ACH', amount: 1184.75, due: '2027-01-10', entered: '2026-12-14' },
    { vendor: 'Delmar Plumbing & Heating', entity: 'Quimby Property Management', method: 'Check', amount: 4820.0, due: '2027-01-12', entered: '2026-12-13' },
    { vendor: 'Shoreway Electric & Gas', entity: 'Quimby Property Management', method: 'ACH', amount: 5275.3, due: '2027-01-14', entered: '2026-12-14' },
    { vendor: 'Pinebrook Insurance Agency', entity: 'Hobart Tire', method: 'ACH', amount: 2310.0, due: '2027-01-15', entered: '2026-12-10' },
    { vendor: 'Haskett Building Products', entity: 'Stroud & Sons Roofing', method: 'ACH', amount: 52300.0, due: '2027-01-16', entered: '2026-12-14' },
    { vendor: 'Northgate Insulation Supply', entity: 'Stroud & Sons Roofing', method: 'Wire', amount: 21450.0, due: '2027-01-20', entered: '2026-12-10' },
    { vendor: 'Corvane Sheet Metal', entity: 'Stroud & Sons Roofing', method: 'Check', amount: 12940.0, due: '2027-01-27', entered: '2026-12-12' },
    { vendor: 'Pinebrook Insurance Agency', entity: 'Quimby Property Management', method: 'ACH', amount: 8950.0, due: '2027-02-01', entered: '2026-12-01' },
    { vendor: 'Brightwater Tire Distributors', entity: 'Hobart Tire', method: 'ACH', amount: 6480.0, due: '2027-02-05', entered: '2026-12-14' },
    { vendor: 'Halden Crane Rental', entity: 'Stroud & Sons Roofing', method: 'ACH', amount: 7800.0, due: '2027-02-10', entered: '2026-12-12' },
    { vendor: 'Haskett Building Products', entity: 'Stroud & Sons Roofing', method: 'ACH', amount: 31700.0, due: '2027-02-12', entered: '2026-12-14' },
  ],
  shortTermLoans: [
    {
      entity: 'Hobart Tire',
      lender: 'Ironbridge Equipment Finance',
      type: 'Alignment rack loan',
      original: 42000.0,
      balance: 27300.0,
      rate: '8.5%',
      monthly: 1325.0,
      nextPayment: '2027-01-10',
      payoff: '2028-10-10',
    },
    {
      entity: 'Quimby Property Management',
      lender: 'Ironbridge Bank',
      type: 'Short-term loan',
      original: 60000.0,
      balance: 36000.0,
      rate: '8.25%',
      monthly: 3000.0,
      nextPayment: '2027-01-03',
      payoff: '2027-12-03',
    },
    {
      entity: 'Stroud & Sons Roofing',
      lender: 'Ironbridge Bank',
      type: 'Line of credit',
      original: 250000.0,
      balance: 140000.0,
      rate: '9.0%',
      monthly: 1050.0,
      nextPayment: '2027-01-18',
      payoff: '2027-11-30',
    },
    {
      entity: 'Stroud & Sons Roofing',
      lender: 'Ironbridge Equipment Finance',
      type: 'Truck loan',
      original: 86000.0,
      balance: 58450.0,
      rate: '7.9%',
      monthly: 1740.0,
      nextPayment: '2027-01-22',
      payoff: '2029-12-22',
    },
  ],
  // Money expected in through February. The runway is cash + this - what is going out.
  incoming: [
    { item: 'Stroud & Sons Roofing: customer payments expected by the end of February', amount: 286400.0 },
    { item: 'Quimby Property Management: management fees, Jan and Feb', amount: 22300.0 },
    { item: 'Hobart Tire: fleet accounts on terms', amount: 6180.0 },
  ],
  purchaseOrders: [
    { item: 'Stroud & Sons Roofing: materials ordered for the next job', amount: 64200.0 },
    { item: 'Hobart Tire: winter tire stock order', amount: 18500.0 },
  ],
  obligations: [
    { entity: 'Hobart Tire', obligation: 'Shop mortgage', lender: 'Ironbridge Bank', payment: 3480.0, rate: '6.25%', balance: 412000.0 },
    { entity: 'Stroud & Sons Roofing', obligation: 'Yard and warehouse mortgage', lender: 'Ironbridge Bank', payment: 5940.0, rate: '6.40%', balance: 688500.0 },
    { entity: 'Owner real estate', obligation: 'Mortgage, 214 Alder St', lender: 'Calloway Mortgage', payment: 6420.0, rate: '5.85%', balance: 948000.0 },
    { entity: 'Owner real estate', obligation: 'Mortgage, 88 Marsh Rd', lender: 'Ironbridge Bank', payment: 7105.0, rate: '6.40%', balance: 1067500.0 },
  ],
  buildings: [
    { entity: 'Owner real estate', building: '214 Alder St (12 units)', rent: 21600.0, debtSvc: 6420.0, balance: 948000.0, net: 15180.0 },
    { entity: 'Owner real estate', building: '88 Marsh Rd (16 units)', rent: 27840.0, debtSvc: 7105.0, balance: 1067500.0, net: 20735.0 },
    { entity: 'Owner real estate', building: '9 Quarry Ln (6 units)', rent: 9150.0, debtSvc: 0.0, balance: 0.0, net: 9150.0 },
  ],
}
