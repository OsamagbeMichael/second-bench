/** What is really on the invented papers. Only the picture maker and the scoring use this file. The app never reads it. */
export type RepairRow = { day: string; iso: string; who: string; tag: string; work: string; ready: string }
export type Sheet = { slug: string; month: string; rows: RepairRow[] }

const r = (day: string, iso: string, who: string, tag: string, work: string, ready = '✓'): RepairRow => ({ day, iso, who, tag, work, ready })

/** `day` is what is written. A " means "same as the line above". */
export const sheets: Sheet[] = [
  {
    slug: 'sheet-september', month: 'September', rows: [
      r('Aug 25', '2026-08-25', 'Jordan P.', '200', 'new brake cable'),
      r('Sept 8', '2026-09-08', 'Maya T.', '201', 'flat + chain'),
      r('"', '2026-09-08', 'Théo B.', '202', 'rear wheel true'),
      r('"', '2026-09-08', 'Amina H.', '203', 'brakes'),
      r('Sept 15', '2026-09-15', 'Sam K.', '204', 'tires x2'),
      r('"', '2026-09-15', 'Sami K.', '205', 'bottom bracket'),
      r('"', '2026-09-15', 'Lucas R.', '206', 'gears'),
      r('"', '2026-09-15', 'maya T', '207', 'seat post, brakes'),
      r('Sept 22', '2026-09-22', 'Chloé D.', '208', 'chain'),
      r('"', '2026-09-22', 'Will N.', '209', 'flat'),
      r('"', '2026-09-22', 'Jordan P.', '214', 'needs crank arm', 'no'),
      r('"', '2026-09-22', 'Théo B', '210', 'front brake'),
      r('"', '2026-09-22', 'Ines F.', '211', 'headset'),
      r('Sept 29', '2026-09-29', 'Amina H.', '212', 'cables'),
      r('"', '2026-09-29', 'Devon C.', '213', 'wheel + tire'),
      r('"', '2026-09-29', 'Sam K.', '215', 'pedals'),
      r('"', '2026-09-29', 'Lucas R.', '216', 'full tune-up'),
    ],
  },
  {
    slug: 'sheet-october', month: 'October', rows: [
      r('Oct 6', '2026-10-06', 'Jordan P.', '214', 'crank arm is in!'),
      r('"', '2026-10-06', 'Priya S.', '217', 'flat'),
      r('"', '2026-10-06', 'Noor A.', '218', 'brakes'),
      r('"', '2026-10-06', 'Chloé D.', '219', 'chain + cassette'),
      r('"', '2026-10-06', 'Will N.', '209', 'checked again'),
      r('Oct 13', '2026-10-13', 'Sami K.', '220', 'rear hub'),
      r('"', '2026-10-13', 'Maya T.', '221', 'gears'),
      r('"', '2026-10-13', 'Mateo G.', '222', 'flat'),
      r('"', '2026-10-13', 'Ines F.', '223', 'brake pads'),
      r('"', '2026-10-13', 'Devon C.', '224', 'spokes'),
      r('Oct 20', '2026-10-20', 'THEO B.', '225', 'saddle + chain'),
      r('"', '2026-10-20', 'Amina H.', '226', 'tires'),
      r('"', '2026-10-20', 'Priya S.', '227', 'cables'),
      r('"', '2026-10-20', 'Lucas R.', '233', 'no 26 in. tube', 'no'),
      r('"', '2026-10-20', 'Noor A.', '228', 'front wheel'),
      r('Oct 27', '2026-10-27', 'Mateo G.', '229', 'brakes'),
      r('"', '2026-10-27', 'Sam K.', '230', 'gears'),
      r('"', '2026-10-27', 'Chloe D.', '231', 'headset'),
      r('"', '2026-10-27', 'Will N.', '232', 'bottom bracket'),
    ],
  },
  {
    slug: 'sheet-november', month: 'November', rows: [
      r('Nov 3', '2026-11-03', 'Lucas R.', '233', 'tube came, done'),
      r('"', '2026-11-03', 'Maya T.', '234', 'chain'),
      r('"', '2026-11-03', 'Jordan P.', '235', 'full tune-up'),
      r('"', '2026-11-03', 'Maya T.', '221', 'gears again'),
      r('"', '2026-11-03', 'Ines F.', '236', 'tires'),
      r('Nov 24', '2026-11-24', 'Will N.', '237', 'rebuilt rear wheel'),
      r('"', '2026-11-24', 'Sami K.', '238', 'brakes'),
      r('"', '2026-11-24', 'Noor A.', '239', 'cables'),
      r('"', '2026-11-24', 'Devon C.', '240', 'flat'),
      r('"', '2026-11-24', 'Amina H.', '241', 'pedals + chain'),
      r('"', '2026-11-24', 'Priya S.', '242', 'gears'),
      r('Nov 28', '2026-11-28', 'Mateo G.', '243', 'front hub'),
      r('"', '2026-11-28', 'Théo B.', '244', 'brakes'),
      r('"', '2026-11-28', 'Devon C.', '238', 'brakes (me too)'),
      r('"', '2026-11-28', 'Sam K.', '245', 'flat x2'),
      r('"', '2026-11-28', 'Chloé D.', '246', 'full tune-up'),
    ],
  },
]

/** 31 bikes that left the shop, by tag. */
export const handover: { tag: string; day: string; iso: string; to: string }[] = [
  ['Sept 19', '2026-09-19', 'family', [201, 202, 203, 204, 206]],
  ['Oct 3', '2026-10-03', 'family', [205, 207, 208, 210, 212]],
  ['Oct 10', '2026-10-10', 'shelter', [209, 211, 213, 215]],
  ['Oct 24', '2026-10-24', 'family', [214, 217, 218, 219, 220]],
  ['Nov 7', '2026-11-07', 'school', [221, 222, 223, 224]],
  ['Nov 14', '2026-11-14', 'shelter', [225, 226, 228, 229]],
  ['Nov 26', '2026-11-26', 'family', [230, 231, 234, 235]],
].flatMap(([day, iso, to, tags]) => (tags as number[]).map((t, i) => ({ tag: String(t), day: i ? '"' : (day as string), iso: iso as string, to: to as string })))

export const hours: { who: string; months: [number, number, number] }[] = [
  { who: 'Gord Fenn', months: [12, 14, 9] },
  { who: 'Lise Aubry', months: [8, 8, 6] },
  { who: 'Pat Oduya', months: [6.5, 9, 4] },
  { who: 'Dana Whitlock', months: [10, 12, 9.5] },
  { who: 'Hugo Marchetti', months: [4, 4, 2] },
  { who: 'Ruth Zielke', months: [6, 5.5, 3] },
  { who: 'Kofi Barnes', months: [8, 6, 6] },
  { who: 'Jean-Marc Pilon', months: [5, 7, 4] },
  { who: 'Tess Varga', months: [3, 4.5, 2] },
  { who: 'Bilal Rahimi', months: [2, 6, 4] },
  { who: 'Nadia Cross', months: [4, 0, 5] },
  { who: 'Owen Tait', months: [2.5, 3, 2] },
]
/** The total someone wrote at the bottom. It is wrong on purpose. */
export const hoursWrittenTotal = 208

export type Receipt = { slug: string; shop: string; no: string; day: string; iso: string; items: [string, string][]; subtotal?: string; tax?: string; total: string; amount: number; category: string; copy?: boolean }
export const receipts: Receipt[] = [
  { slug: 'receipt-parts', shop: 'SPOKE & COG WHOLESALE', no: '40718', day: '2026-09-10', iso: '2026-09-10', items: [['Chains, 8-speed x20', '379.80'], ['Brake cable sets x30', '267.00'], ['Tubes 26 in. x40', '239.60'], ['Tires 26x1.75 x10', '250.20']], subtotal: '1,136.60', tax: '147.76', total: '1,284.36', amount: 1284.36, category: 'parts' },
  { slug: 'receipt-photo', shop: 'SPOKE & COG WHOLESALE', no: '40718', day: '2026-09-10', iso: '2026-09-10', items: [['Chains, 8-speed x20', '379.80'], ['Brake cable sets x30', '267.00'], ['Tubes 26 in. x40', '239.60'], ['Tires 26x1.75 x10', '250.20']], subtotal: '1,136.60', tax: '147.76', total: '1,284.36', amount: 1284.36, category: 'parts', copy: true },
  { slug: 'receipt-tools', shop: 'FERN STREET TOOLS', no: 'A-2291', day: '14/09/2026', iso: '2026-09-14', items: [['Repair stand', '329.00'], ['Truing stand', '189.29'], ['Hex key sets x5', '50.00']], subtotal: '568.29', tax: '73.88', total: '642.17', amount: 642.17, category: 'tools' },
  { slug: 'receipt-tickets', shop: 'TRANSIT TICKET OFFICE', no: '77015', day: '2026-10-05', iso: '2026-10-05', items: [['Youth fares x140', '315.00']], total: '315.00', amount: 315, category: 'travel' },
  { slug: 'receipt-snacks', shop: 'MAPLE LOOP GROCERY', no: '0093', day: 'NOV 24 2026', iso: '2026-11-24', items: [['Apples 3 lb x12', '71.88'], ['Granola bars x18', '89.82'], ['Bread + cheese', '106.74']], total: '268.44', amount: 268.44, category: 'food' },
  { slug: 'receipt-helmets', shop: 'SPOKE & COG WHOLESALE', no: '31162', day: '2025-10-14', iso: '2025-10-14', items: [['Helmets, youth x15', '441.37']], subtotal: '441.37', tax: '57.38', total: '498.75', amount: 498.75, category: 'safety' },
]
