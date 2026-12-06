// "A Day with Quan" — single source of truth for the 201 s film AND the interactive simulation.
// Everything on screen is a pure function of the timeline time t (0..DURATION seconds).
// Sample data only: fictional students, fictional school. Items flagged `confirm` are waiting
// for the product team (see 01_Brief/Can_xac_nhan_doi_san_pham.md).

export const DISSOLVES = [130.5,139.5];
export const DURATION = 201;
export const DAY_T0 = 9;        // intro ends, the school day starts
export const SUMMARY_T0 = 175;  // the day ends, summary cards
export const END_T0 = 189;      // end card (Liberal Technology)

export const ROLES = {
  parent:     { label: 'Parent',            short: 'Parent',     color: '#FFA901', icon: 'parent' },
  monitor:    { label: 'Bus monitor',       short: 'Monitor',    color: '#F57C00', icon: 'bus' },
  office:     { label: 'School office',     short: 'Office',     color: '#0B1953', icon: 'office' },
  teacher:    { label: 'Homeroom teacher',  short: 'Teacher',    color: '#1A73E8', icon: 'teacher' },
  student:    { label: 'Students',          short: 'Students',   color: '#00A3A3', icon: 'student' },
  counsellor: { label: 'School counsellor', short: 'Counsellor', color: '#8E44AD', icon: 'counsellor' },
  canteen:    { label: 'Canteen',           short: 'Canteen',    color: '#27AE60', icon: 'canteen' },
  health:     { label: 'Health staff',      short: 'Health',     color: '#EB5757', icon: 'health' },
};
// Order of the nodes in the "Information flow" strip.
export const ROLE_ORDER = ['parent', 'monitor', 'office', 'teacher', 'student', 'counsellor', 'canteen', 'health'];

export const PRODUCTS = {
  isb: { name: 'iSchoolBus', color: '#FFA901', logo: 'logos/iSchoolBus_logo_color_1024.png' },
  sc:  { name: 'SchoolCare', color: '#1A73E8', logo: 'logos/logo_schoolcare_icon.png' },
};

export const CHAPTERS = [
  { id: 'pickup',  label: 'Pick-up',          t0: 9,    t1: 32.5 },
  { id: 'ride',    label: 'Ride',             t0: 32.5, t1: 52 },
  { id: 'arrive',  label: 'Arrive',           t0: 52,   t1: 71 },
  { id: 'class',   label: 'Class',            t0: 71,   t1: 96 },
  { id: 'canteen', label: 'Canteen & health', t0: 96,   t1: 109 },
  { id: 'office',  label: 'School office',    t0: 109,  t1: 140 },
  { id: 'home',    label: 'Ride home',        t0: 140,  t1: 158 },
  { id: 'evening', label: 'Evening',          t0: 158,  t1: 175 },
];

// 17 simulation steps. t0/t1 = window on the shared 201 s timeline.
// gather: data flows INTO `by` from these roles (the card reads "Data from" / "Seen by").
// extra / extraHead: a short chip row on the card; chips ending in "(optional)" render muted.
// fast: the clock shows the fast-forward badge.
// screen: one phone/web screenshot, or [sender app, parent app] shown as two phones side by side
//   (under the card, or left of it when the card is tall; screenPos: 'under' forces under).
// statusFrom: when the 3D status tag starts (defaults to t0).
// fly: icons that fly Office -> Parent on the flow strip (glyphs in ui/hud.js).
// feed: an illustrated notice board shown instead of a real screen.
export const STEPS = [
  {
    id: 1, chapter: 'pickup', t0: 9, t1: 15.5, clock: '06:30', product: 'isb', pin: 'benHome',
    title: 'Ben is not riding today',
    happened: "Ben's parent reports the absence in the app before the trip.",
    by: 'parent', to: ['monitor', 'office'],
    next: "The monitor skips Ben's stop.",
    screen: null,
  },
  {
    id: 2, chapter: 'pickup', t0: 15.5, t1: 21.5, clock: '06:45', product: 'isb', pin: 'depot',
    title: 'Bus departs',
    happened: 'The bus monitor starts the morning trip.',
    by: 'monitor', to: ['office'],
    next: 'The trip appears live on the school map.',
    screen: 'screens/isb_monitor_map.jpg',
  },
  {
    id: 3, chapter: 'pickup', t0: 21.5, t1: 32.5, clock: '06:55', product: 'isb', pin: 'quanStop', status: 'On bus',
    title: 'Quan taps his card to board',
    happened: 'Quan taps his student card on the Tap Card Mobility Box at the bus door.',
    by: 'monitor', to: ['parent', 'office'],
    extraHead: 'Ways to check in',
    extra: ['Tick in the monitor app', 'Face scan in the app (optional)', 'Tap Card Mobility Box'],
    next: 'Parents and the school office see it at the same time.',
    screen: ['screens/isb_monitor_map.jpg', 'screens/isb_parent_trip.jpg'], screenPos: 'under', // keep the door close-up clear
    confirm: 'Exact English status label in the app',
  },
  {
    id: 4, chapter: 'ride', t0: 32.5, t1: 45, clock: '07:00', product: 'isb', pin: 'bus',
    title: 'Live trip on the map',
    happened: 'GPS shows Bus 01 moving in real time, with every student on board.',
    by: 'monitor', to: ['parent', 'office'],
    next: 'Parents follow the trip in the app; the school office follows every bus on one map.',
    screen: 'screens/isb_admin_dashboard.jpg',
  },
  {
    id: 5, chapter: 'ride', t0: 45, t1: 52, clock: '07:12', product: 'isb', pin: 'traffic',
    title: 'Short traffic delay',
    happened: 'The monitor reports a short traffic delay from the bus.',
    by: 'monitor', to: ['office'],
    next: 'The school office sees who is on board: 11 on bus, 1 not riding today.',
    screen: 'screens/isb_monitor_map.jpg',
    confirm: 'Do parents also receive incident reports?',
  },
  {
    id: 6, chapter: 'arrive', t0: 52, t1: 60, clock: '07:25', product: 'isb', pin: 'schoolStop', status: 'Got off at school',
    title: 'Quan taps his card to get off',
    happened: 'At school, Quan taps his card again as he gets off. Each student is checked off the bus.',
    by: 'monitor', to: ['parent', 'office'],
    next: 'Parents and the school office know Quan has arrived at school.',
    screen: ['screens/isb_monitor_map.jpg', 'screens/isb_parent_trip.jpg'],
    confirm: 'Exact English status label in the app',
  },
  {
    id: 7, chapter: 'arrive', t0: 60, t1: 71, clock: '07:27', product: 'isb', pin: 'busBack',
    title: 'End-of-trip check',
    happened: 'With everyone off, the monitor walks the aisle to the back of the bus, enters the headcount and scans the QR code on the rear wall.',
    by: 'monitor', to: ['office'],
    next: 'Trip ended — every seat checked.',
    screen: null,
  },
  {
    id: 8, chapter: 'class', t0: 71, t1: 78, clock: '07:45', product: 'sc', pin: 'classroom',
    title: 'Class attendance',
    happened: 'The homeroom teacher takes attendance. Bus riders are marked with a bus icon.',
    by: 'teacher', to: ['parent', 'office'],
    next: 'Getting off the bus and class attendance stay two separate records.',
    screen: ['screens/sc_teacher_attendance.jpg', 'screens/sc_parent_home.jpg'],
    confirm: 'Bus icon wording on the attendance screen',
  },
  {
    id: 9, chapter: 'class', t0: 78, t1: 89, clock: '07:50', product: 'sc', pin: 'classroom',
    title: 'Emotion check-in on Smart TV',
    happened: 'Students check in how they feel on the class Smart TV.',
    by: 'student', to: ['teacher', 'counsellor', 'office'],
    next: 'Teachers, the school counsellor and the school follow along and reach out in time.',
    extraHead: 'Also on Smart TV',
    extra: ['Class points', 'Birthdays', 'Student honours', 'Rewards'],
    screen: 'screens/sc_tv_emotion.jpg',
    confirm: 'Who can view the emotion history (teacher, counsellor, school office)',
    talk: 'Each student taps how they feel on the class Smart TV. The homeroom teacher, the school counsellor and the school see it and can reach out in time. Parents do not see emotion data.',
  },
  {
    id: 10, chapter: 'class', t0: 89, t1: 96, clock: '09:30', product: 'sc', pin: 'classroom',
    title: 'Comments & points',
    happened: 'The teacher adds a comment and class points for Quan.',
    by: 'teacher', to: ['parent'],
    next: 'Class points also show on the class Smart TV.',
    screen: ['screens/sc_teacher_comment.jpg', 'screens/sc_parent_home.jpg'],
  },
  {
    id: 11, chapter: 'canteen', t0: 96, t1: 104, clock: '11:30', product: 'sc', pin: 'canteen',
    title: 'Canteen check-in by face',
    happened: 'At the canteen door, Quan looks at the face check-in device. This School IoT device sends the check-in to SchoolCare.',
    by: 'canteen', to: ['parent', 'office'],
    next: 'Parents and the school see the canteen check-in.',
    screen: ['screens/sc_canteen_web.jpg', 'screens/sc_canteen_menu.jpg'],
    confirm: 'Parent-facing status name for a canteen check-in',
  },
  {
    id: 12, chapter: 'canteen', t0: 104, t1: 109, clock: '13:30', product: 'sc', pin: 'health', fast: true,
    title: 'Health room visit recorded',
    happened: 'Health staff log when Quan comes in and goes back to class.',
    by: 'health', to: ['teacher'],
    next: 'The visit is on record for follow-up.',
    screen: 'screens/sc_health.jpg',
    confirm: 'Who is notified (teacher? parent?) and is it a push notification?',
  },
  {
    id: 13, chapter: 'office', t0: 109, t1: 121, clock: '14:30', product: 'sc', pin: 'office',
    title: 'Announcements with photos, files and links',
    happened: 'The school office sends "Parent meeting on Saturday — please confirm" to Class 4A parents, with photos, the agenda as a file and a link. Posts on the school fanpage also show in the parent app.',
    by: 'office', to: ['parent'],
    extraHead: 'Attach',
    extra: ['Photos', 'Files: PDF, Word, Excel', 'Links', 'School fanpage posts'],
    fly: ['photo', 'file', 'link', 'fanpage'],
    next: 'The office follows who has read and replied, in one place.',
    screen: ['screens/sc_parent_home.jpg', 'screens/sc_parent_announce.jpg'],
    confirm: 'How school fanpage posts reach the app (automatic sync or re-posted)',
    talk: 'One announcement can carry photos, files and links, and can go to the whole school, a grade, a class, a group or one family. Posts on the school fanpage also show in the parent app.',
  },
  {
    id: 14, chapter: 'office', t0: 121, t1: 131, clock: '14:45', product: 'sc', pin: 'office',
    title: 'Every department, the right families',
    happened: 'Each department sends its own notices to the families they concern.',
    by: 'office', to: ['parent'],
    extraHead: 'Sent by',
    extra: ['Academic office', 'Accounting', 'Admin office', 'Clubs & activities', 'Canteen'],
    fly: ['survey', 'fee', 'uniform', 'club', 'menu'],
    feed: [
      { kind: 'survey',  title: 'Parent survey: after-school activities', from: 'Academic office',    to: 'Class 4A parents' },
      { kind: 'fee',     title: 'Term 2 fee notice',                      from: 'Accounting',         to: "Quan's family", chips: ['QR to pay', 'Parent confirms'] },
      { kind: 'uniform', title: 'Uniform size registration',              from: 'Admin office',       to: 'Grade 4' },
      { kind: 'club',    title: 'New club classes: sign up',              from: 'Clubs & activities', to: 'Whole school' },
      { kind: 'menu',    title: "Next week's canteen menu",               from: 'Canteen',            to: 'Whole school', photo: true },
    ],
    next: 'Every family gets only what concerns them, and replies in the app.',
    screen: 'screens/sc_parent_announce.jpg',
    confirm: 'Fee notice status label; uniform registration status (pack lists it both as running and as roadmap)',
    talk: "The academic office, accounting, the admin office, clubs and the canteen each send their own notices to the right families: a survey, a fee notice with a QR code, a uniform form, club sign-ups, next week's menu.",
  },
  {
    id: 15, chapter: 'office', t0: 131, t1: 140, clock: '15:00', product: 'sc', pin: 'office',
    title: 'One dashboard for the whole day',
    happened: 'The school office sees attendance, bus trips, canteen check-ins and health-room visits on one SchoolCare dashboard.',
    by: 'office', gather: ['monitor', 'teacher', 'canteen', 'health'], to: [],
    next: 'iSchoolBus and SchoolCare data meet in one place.',
    screen: 'screens/sc_admin_overview.jpg',
    confirm: 'Permission to show the admin dashboard screenshot',
    talk: 'Bus data from iSchoolBus and attendance, canteen and health records from SchoolCare land on one dashboard for the school office.',
  },
  {
    id: 16, chapter: 'home', t0: 140, t1: 158, clock: '16:30', product: 'isb', pin: 'quanStop', status: 'Handed over', statusFrom: 153.6,
    title: 'Card tap on, card tap off, handed over',
    happened: 'Quan taps his card to board the afternoon bus. At his stop he taps again and the monitor hands him over to his parent.',
    by: 'monitor', to: ['parent', 'office'],
    next: 'Afternoon trip complete.',
    screen: ['screens/isb_monitor_map.jpg', 'screens/isb_parent_trip.jpg'],
    confirm: 'Exact English status label in the app',
  },
  {
    id: 17, chapter: 'evening', t0: 158, t1: 175, clock: '19:00', product: 'sc', pin: 'quanHome',
    title: 'Notes for tomorrow',
    happened: "The teacher's notes, today's comments and the school's announcement reach the family.",
    by: 'teacher', to: ['parent'],
    next: "Quan's parent confirms the meeting; the school office sees the reply.",
    screen: 'screens/sc_parent_notes.jpg',
    confirm: 'Parents see notes from 16:00 to 09:00 — confirm window',
  },
];

// Evening chat at Quan's home (step 17): speech bubbles over the parent and Quan, one line at a time.
// Each line shows for CHAT_DUR s. The parent's "Meeting confirmed" tag follows the last line.
export const CHAT_DUR = 2.1;
export const CHAT = [
  { t: 158.8, who: 'parent', text: 'How was school today, Quan?' },
  { t: 161.0, who: 'quan',   text: 'Fun! Our class got a point on the TV.' },
  { t: 163.2, who: 'parent', text: 'I saw the canteen photos. Fish today?' },
  { t: 165.4, who: 'quan',   text: 'Yes, and watermelon!' },
  { t: 167.6, who: 'parent', text: 'Your teacher says: bring your PE kit tomorrow.' },
  { t: 169.8, who: 'quan',   text: "OK, I'll pack it now." },
];
export const MEETING_TAG = [172.0, 175.6];

// Milestones on "Quan's day" strip — each one is a separate record.
export const MILESTONES = [
  { t: 26.4,  label: 'On bus',        product: 'isb' },
  { t: 54.2,  label: 'Off at school', product: 'isb' },
  { t: 71.6,  label: 'In class',      product: 'sc' },
  { t: 82.6,  label: 'Feeling',       product: 'sc' },
  { t: 99.4,  label: 'Canteen',       product: 'sc' },
  { t: 105.8, label: 'Health room',   product: 'sc' },
  { t: 153,   label: 'Handed over',   product: 'isb' },
  { t: 163,   label: 'Notes',         product: 'sc' },
];

export const SUMMARY = [
  { role: 'office',  head: 'School',   text: 'Bus trips, attendance and notices from every department in one place.' },
  { role: 'teacher', head: 'Teachers', text: 'Record once — families stay informed.' },
  { role: 'parent',  head: 'Parents',  text: 'Follow each step of the school day.' },
  { role: 'student', head: 'Students', text: 'A connected team around every day.' },
];

// Claim Registry v2026.11.15 — S-01, S-05, S-02, P-05, P-01 (✅). Do not edit without re-checking.
export const CLAIMS = [
  'iSchoolBus: 25+ schools in 9 provinces and cities',
  'SchoolCare: 10+ partner schools, mostly in Hanoi',
  '600+ school buses monitored every month',
  'Top 10 Tuổi Trẻ Startup Award 2026 — Infrastructure, Transport & Logistics',
  'Top 5, Enterprise category — Sáng kiến Khoa học 2026 (MOST & VnExpress)',
];

// Day clock (shown bottom-left). [t, minutes since midnight]
// The clock runs slowly inside a step and skips quickly between steps; it runs fast in a "fast" step.
const CLOCK_KEYS = [
  [0, 385], [9, 390], [15, 392], [15.5, 405], [21, 407], [21.5, 415], [32, 418], [32.5, 420], [44.5, 431],
  [45, 432], [51.5, 437], [52, 445], [59.5, 446], [60, 447], [70.5, 450], [71, 465], [77.5, 468], [78, 470],
  [88.5, 478], [89, 570], [95.5, 576], [96, 690], [103.5, 694], [104, 810], [108.5, 845], [109, 870],
  [120.5, 878], [121, 885], [130.5, 895], [131, 900], [139.5, 910], [140, 990], [157.5, 1001], [158, 1140],
  [175, 1150], [201, 1150],
];
export function clockAt(t) {
  for (let i = 0; i < CLOCK_KEYS.length - 1; i++) {
    const [ta, ma] = CLOCK_KEYS[i], [tb, mb] = CLOCK_KEYS[i + 1];
    if (t >= ta && t <= tb) {
      const m = Math.floor(ma + (mb - ma) * ((t - ta) / (tb - ta || 1)));
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    }
  }
  return '06:25';
}

export function stepAt(t) {
  return STEPS.find((s) => t >= s.t0 && t < s.t1) || null;
}
export function chapterAt(t) {
  return CHAPTERS.find((c) => t >= c.t0 && t < c.t1) || null;
}

// The 3D scene was choreographed on a 120 s timeline. sceneT(t) maps the 201 s timeline onto it:
// piecewise linear; flat segments ("holds") freeze the old choreography while a new beat plays
// in timeline time (card taps at the bus door, the canteen face check-in).
const TIME_MAP = [ // [timeline t, scene t]
  [0, 0], [9, 7], [15.5, 10], [21.5, 13],
  [25.5, 15.9], [28.5, 15.9],      // hold: Quan taps his card at the bus door
  [29.3, 16.5], [32.5, 19], [44, 23], [48.5, 25], [52, 28],
  [53.2, 28.6], [55.6, 28.6],      // hold: Quan taps his card to get off
  [60, 32], [71, 41], [78, 45.5], [89, 52.5], [96, 57],
  [97.6, 57.8], [100.8, 57.8],     // hold: face check-in at the canteen
  [101.8, 58.6], [104, 61], [109, 65], [117, 66.6], [127, 69.6], [131, 71], [140, 78], // office: compose 109-117, envelope flies 117-127, lands 127-131
  [143.8, 78],                     // hold: afternoon card tap at the school stop
  [152, 85.8], [154.2, 85.8],      // hold: card tap off at Quan's stop
  [158, 90], [175, 101], [189, 112], [201, 120],
];
export function sceneT(t) {
  if (t <= 0) return 0;
  for (let i = 0; i < TIME_MAP.length - 1; i++) {
    const [ta, sa] = TIME_MAP[i], [tb, sb] = TIME_MAP[i + 1];
    if (t <= tb) return sa + (sb - sa) * ((t - ta) / (tb - ta));
  }
  return TIME_MAP[TIME_MAP.length - 1][1];
}
// true while the old choreography is frozen (nobody should walk in place)
export function sceneHold(t) {
  return sceneT(t + 0.02) - sceneT(t) < 0.0005;
}

// Areas the booth team can fly to (keys 1–8 on the laptop).
export const AREAS = [
  { id: 'overview',  label: 'Overview' },
  { id: 'home',      label: "Quan's home" },
  { id: 'route',     label: 'Bus route' },
  { id: 'yard',      label: 'School yard' },
  { id: 'classroom', label: 'Classroom' },
  { id: 'canteen',   label: 'Canteen' },
  { id: 'health',    label: 'Health room' },
  { id: 'office',    label: 'School office' },
];

// New beats that play in timeline time (used by scene/world.js and scripts/audio.mjs).
// t = the moment the card touches the reader; hold = the frozen window in TIME_MAP.
export const TAPS = [
  { t: 26.4,  hold: [25.5, 28.5] },   // boarding at Quan's stop
  { t: 54.2,  hold: [53.2, 55.6] },   // getting off at school
  { t: 142.6, hold: [140, 143.8] },   // boarding the afternoon bus at school
  { t: 153.0, hold: [152, 154.2] },   // getting off at Quan's stop
];
export const FACE = { hold: [97.6, 100.8], scan: [98.1, 99.3], ok: [99.3, 103.2] };

// Flying icons (Office -> Parent). Each icon flies for FLY_DUR s; icons leave FLY_GAP s apart;
// the set repeats every FLY_CYCLE s while the step lasts. Shared by the HUD and the soundtrack.
export const FLY_GAP = 0.45, FLY_DUR = 2.0, FLY_LEAD = 0.9;
export function flyCycle(step) { return step.fly.length * FLY_GAP + FLY_DUR + 0.6; }
export function flyLaunches(step) {
  const out = [];
  if (!step.fly) return out;
  const cyc = flyCycle(step);
  for (let c = step.t0 + FLY_LEAD; c + (step.fly.length - 1) * FLY_GAP + FLY_DUR <= step.t1 - 0.2; c += cyc) {
    step.fly.forEach((k, i) => out.push({ kind: k, i, t: c + i * FLY_GAP }));
  }
  return out;
}
