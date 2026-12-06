// The shared 3D map. buildWorld() creates it once; updateWorld(W, t) poses everything for timeline time t.
// Layout: x = east, z = south. Main road on z = 0.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { box, mat, house, tubeHouse, tree, lamp, schoolBus, car, person, cutawayBuilding, desk, studentCard, faceKiosk, BUS_FLOOR } from './kit.js';
import { RoutePath, schedule, track } from './path.js';
import { stepAt, sceneT, sceneHold, TAPS, FACE, CHAT, CHAT_DUR, MEETING_TAG } from '../data/day.js';
import { drawTV, drawOffice, drawKiosk } from './screens.js';

export const P = {
  depot: [-104, -45],
  benHome: [-82, -28],
  quanHome: [-45, 14],
  quanStop: [-45, 2],
  schoolStop: [54, 2],
  classroom: [48, 34],
  health: [68, 40],
  canteen: [96, 28],
  office: [85, 44],
  yard: [76, 18],
};

// ---------- Bus routes ----------
const MORNING = new RoutePath([[-106, -45], [-72, -45], [-72, 2], [54, 2]], 5);
const AFTERNOON = new RoutePath([[58, 2], [-41, 2], [-122, 2]], 5);
const S_QUAN = MORNING.project(P.quanStop);
const S_SCHOOL = MORNING.length;
const S_TRAFFIC = MORNING.project([-8, 2]);
const SA_QUAN = AFTERNOON.project([-41, 2]);

const BUS_MORNING = [
  [0, 10, 0, 0],
  [10, 15.5, 0, S_QUAN, 'inout'],
  [15.5, 18, S_QUAN, S_QUAN],
  [18, 23, S_QUAN, S_TRAFFIC, 'inout'],
  [23, 25, S_TRAFFIC, S_TRAFFIC + 4],
  [25, 28.4, S_TRAFFIC + 4, S_SCHOOL, 'inout'],
];
const BUS_AFTERNOON = [
  [78, 85.5, 0, SA_QUAN, 'inout'],
  [85.5, 89, SA_QUAN, SA_QUAN],
  [89, 96, SA_QUAN, AFTERNOON.length, 'in'],
];

export function busState(t) {
  if (t >= 78 && t < 96) {
    const s = schedule(BUS_AFTERNOON, t);
    return { ...AFTERNOON.at(s), route: 'pm', s };
  }
  const s = schedule(BUS_MORNING, t >= 96 ? 0 : t);
  return { ...MORNING.at(s), route: 'am', s };
}

// ---------- Interiors (world coordinates derived from the rotated cutaways) ----------
// Cutaways are rotated by PI so their door faces north: world = centre - local.
const toWorld = ([cx, cz], [lx, lz]) => [cx - lx, cz - lz];
const DESK_LOCAL = [];
for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) DESK_LOCAL.push([-5.4 + c * 2.7, -1.6 + r * 2.8]);
const SEATS = DESK_LOCAL.map((l) => { const [x, z] = toWorld(P.classroom, l); return [x, z + 0.75]; });
const CLASS_DOOR = [54.4, 28];
const HEALTH_DOOR = [71.4, 36];
const CANTEEN_DOOR = [102.4, 22];
const HOME_DOOR = [-42.1, 10];
const BUS_EXIT = [57.7, 4.1];   // right-hand door of the bus parked at the school stop
const TV_SPOT = [43.9, 29.7];   // in front of the class Smart TV
const N = Math.PI / 2, S = -Math.PI / 2, E = 0, Wd = Math.PI; // headings (0 = facing +x / east)

// Character tracks: [t, x, z, visible?, heading?] — a segment uses the visibility of its start key.
const QS = SEATS[1];
const TRACKS = {
  quan: [
    [0, HOME_DOOR[0], 10.2, false], [13.6, HOME_DOOR[0], 10.2], [15.0, -42.6, 6.0], [15.9, -41.2, 4.4, true, N], [16.5, -41.2, 3.5, false],
    [28.6, BUS_EXIT[0], BUS_EXIT[1]], [29.8, 55.6, 6.6], [30.8, 55, 9], [33.4, CLASS_DOOR[0], 27], [34.6, CLASS_DOOR[0], 29.5], [36.4, QS[0], QS[1], true, N],
    // emotion check-in: walk up to the Smart TV and back
    [46.0, QS[0], QS[1]], [46.6, 49.35, 36.9], [47.4, 49.35, 31.0], [48.0, TV_SPOT[0], TV_SPOT[1], true, N],
    [49.4, TV_SPOT[0], TV_SPOT[1]], [50.0, 49.35, 31.0], [50.8, 49.35, 36.9], [51.2, QS[0], QS[1], true, N],
    [56.8, QS[0], QS[1], false],
    // canteen check-in by face, then the health room (fast-forward)
    [57, CANTEEN_DOOR[0], 21, true], [57.8, CANTEEN_DOOR[0], 24], [58.6, 96, 30.6, true, N], [60.9, 96, 30.6, false],
    [61, HEALTH_DOOR[0], 33.6, true], [61.6, HEALTH_DOOR[0], 37], [62.3, 69.6, 40, true, Wd], [63.7, 69.6, 40, true, Wd],
    [64.2, HEALTH_DOOR[0], 37], [64.8, HEALTH_DOOR[0], 33.6, true], [64.9, HEALTH_DOOR[0], 33.6, false],
    // afternoon hand-over, evening at home
    [85.8, -44.8, 4.1], [87.0, -43.2, 6.5, true, S], [88.2, -43.2, 6.5], [89.4, HOME_DOOR[0], 10.2], [89.6, 0, 0, false],
    [90, -44.6, 12.4, true, S], [101.4, -44.6, 12.4, false],
  ],
  parent: [
    [0, HOME_DOOR[0], 10.2, false], [14, HOME_DOOR[0], 10.2], [15.6, -43.4, 6.2, true, N], [18.2, -43.4, 6.2, true, N],
    [19.8, HOME_DOOR[0], 10.2], [19.9, 0, 0, false],
    [83.8, -41.4, 7.6, true, N], [88.2, -41.4, 7.6], [89.4, HOME_DOOR[0], 10.2], [89.6, 0, 0, false],
    [90, -42.4, 14.8, true, N + 0.7], [101.4, -42.4, 14.8, false],
  ],
  monitor: [
    [0, 0, 0, false], [15.4, -39.4, 4.6, true, Wd], [16.9, -39.4, 4.6, false], [28, 59.4, 4.4, true, Wd], [32.4, 59.4, 4.4], [33.0, 58.0, 3.9], [33.6, 57.9, 2.9], [34.0, 57.3, 2.0],
    [36.8, 50.1, 2.0, true, Wd], [42.8, 50.1, 2.0, false],
    [85.6, -43.4, 4.3, true, S], [88.8, -43.4, 4.3, false],
  ],
  teacher: [[0, 0, 0, false], [40.6, 51.4, 29.8, true, S], [57.2, 51.4, 29.8, false]],
  canteenStaff: [[0, 0, 0, false], [56.5, 96, 23, true, S], [61, 96, 23, false]],
  healthStaff: [[0, 0, 0, false], [60.6, 67.6, 38.4, true, E], [65.2, 67.6, 38.4, false]],
  admin: [[0, 0, 0, false], [64.4, 84.2, 43.1, true, N], [78.6, 84.2, 43.1, false]],
};
// the monitor is inside the parked bus during the end-of-trip check
const monitorY = (t) => (t > 33 && t < 43 ? 0.15 + (BUS_FLOOR - 0.1) * Math.min(1, (t - 33) / 0.6) : 0.15);

const MATES = [0, 2, 3, 4, 5, 6].map((seat, i) => ({ off: 28.9 + i * 0.4, seat: SEATS[seat] }));
function mateTrack({ off: o, seat }) {
  return [
    [0, 0, 0, false], [o, BUS_EXIT[0], BUS_EXIT[1]], [o + 1.2, 56, 6.6], [o + 2.2, 55.6, 9], [o + 4.8, CLASS_DOOR[0] + 0.6, 27], [o + 6, CLASS_DOOR[0], 29.5],
    [o + 7.6, seat[0], seat[1], true, N], [56.8, seat[0], seat[1], false],
  ];
}
// Emotion check-in (step 8). Quan picks his feeling at the TV; classmates check in around him.
export const EMOTIONS = [
  { who: 'Quan', e: '😊', word: 'Happy',     t: 48.4 },
  { who: 'Mai',  e: '😄', word: 'Cheerful',  t: 46.2 },
  { who: 'Linh', e: '😌', word: 'Relaxed',   t: 46.7 },
  { who: 'Minh', e: '😟', word: 'Worried',   t: 47.2 },
  { who: 'Nam',  e: '🤩', word: 'Excited',   t: 49.6 },
  { who: 'Hoa',  e: '🙂', word: 'Satisfied', t: 50.0 },
  { who: 'Tuan', e: '😊', word: 'Happy',     t: 50.4 },
];
const EMO_END = 52.5;

// ---------- New beats on the 201 s timeline (timeline time T, not scene time) ----------
// Card taps (TAPS) and the canteen face check-in (FACE) come from data/day.js, shared with the soundtrack.
// Afternoon boarding at school happens while the scene is held at its t = 78 (bus parked, door open).
const PM_BOARD = [[140, 55.6, 9.8, true, S], [141.9, 54.1, 4.35, true, N], [143.2, 54.1, 4.35, true, N], [143.6, 54.1, 3.4, false]];
// How each classmate is checked off the bus at school (scene time of their exit = MATES[i].off).
const METHODS = ['card', 'tick', 'card', 'card', 'face', 'card'];
const METHOD_TEXT = { card: 'Card tap ✓', tick: '✓ Ticked in app', face: 'Face scan · app (optional)' };
// Canteen face check-in device, and the beat timing (timeline time).
const KIOSK = [103.5, 25.2];
const QUAN_AT_KIOSK = [102.4, 24];

// Announcement (step 12): envelopes fly from the school office to homes across town.
export const NOTE_FLIGHT = { t0: 66.6, t1: 69.6 }; // Quan's envelope; the camera follows it
const NOTES = [
  { to: P.quanHome, t0: 66.6, t1: 69.6 },
  { to: [45, -11.5], t0: 66.7, t1: 68.1 },
  { to: [10, -11.5], t0: 66.8, t1: 68.9 },
  { to: [-20, 11.5], t0: 66.7, t1: 69.2 },
  { to: [-62, -11.5], t0: 67.0, t1: 70.0 },
  { to: P.benHome, t0: 66.9, t1: 70.2 },
  { to: [-104, 11.5], t0: 67.1, t1: 70.6 },
];
const smooth = (k) => k * k * (3 - 2 * k);
const ENVELOPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>';
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// ---------- Lighting keys (seamless loop: t=120 equals t=0) ----------
const LIGHT_KEYS = [
  // t, sky, sun colour, sun intensity, hemi intensity, sun azimuth (rad), sun elevation (rad)
  [0, '#F6D7B8', '#FFC890', 1.6, 0.85, -1.2, 0.35],
  [11, '#BFDDF5', '#FFF1DC', 2.6, 1.05, -0.8, 0.75],
  [50, '#AFD6F7', '#FFFFFF', 3.0, 1.15, 0.0, 1.1],
  [79, '#C5DCEF', '#FFE2B8', 2.4, 1.0, 0.8, 0.6],
  [86, '#F2B98C', '#FF9F5A', 1.6, 0.8, 1.1, 0.25],
  [91, '#2B3A67', '#8FA6FF', 0.7, 0.55, 1.3, 0.5],
  [101, '#2B3A67', '#8FA6FF', 0.7, 0.55, 1.3, 0.5],
  [108, '#E8CDB5', '#FFC890', 1.4, 0.8, -1.2, 0.35],
  [120, '#F6D7B8', '#FFC890', 1.6, 0.85, -1.2, 0.35],
];
const ca = new THREE.Color(), cb = new THREE.Color();
function lightAt(t) {
  let i = 0;
  while (i < LIGHT_KEYS.length - 2 && LIGHT_KEYS[i + 1][0] <= t) i++;
  const a = LIGHT_KEYS[i], b = LIGHT_KEYS[i + 1];
  let k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  k = k * k * (3 - 2 * k);
  const lerp = (x, y) => x + (y - x) * k;
  return {
    sky: ca.set(a[1]).clone().lerp(cb.set(b[1]), k),
    sun: ca.set(a[2]).clone().lerp(cb.set(b[2]), k),
    sunI: lerp(a[3], b[3]), hemiI: lerp(a[4], b[4]), az: lerp(a[5], b[5]), el: lerp(a[6], b[6]),
  };
}

// A screen surface backed by a canvas; redraws only when its key changes.
function canvasScreen(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  let lastKey = null;
  return {
    tex,
    update(state) {
      const key = JSON.stringify(state) + (document.fonts ? document.fonts.status : '');
      if (key === lastKey) return;
      lastKey = key; draw(c.getContext('2d'), w, h, state); tex.needsUpdate = true;
    },
  };
}

// ---------- Build ----------
export function buildWorld(scene) {
  const W = { scene, people: {}, roofs: {}, pins: {}, labels: LABELS };

  // lights
  W.hemi = new THREE.HemisphereLight('#EAF4FF', '#6B8E4E', 1); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight('#FFFFFF', 2.5);
  W.sun.castShadow = true;
  W.sun.shadow.mapSize.set(4096, 4096);
  Object.assign(W.sun.shadow.camera, { left: -150, right: 150, top: 110, bottom: -110, near: 10, far: 500 });
  W.sun.shadow.bias = -0.0004; W.sun.shadow.normalBias = 0.6;
  scene.add(W.sun); scene.add(W.sun.target);
  scene.fog = new THREE.Fog('#CFE3F5', 260, 520);
  scene.background = new THREE.Color('#CFE3F5');

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), mat('#86B85A'));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // roads
  const flat = (x, z, w, d, color, y = 0.05, h = 0.1) => {
    const r = box(w, h, d, color); r.position.set(x, y, z); r.castShadow = false; scene.add(r); return r;
  };
  flat(0, 0, 280, 9, '#4A4F55');
  for (let x = -136; x < 140; x += 6) flat(x, 0, 3, 0.25, '#F5F5F5', 0.11, 0.02);
  flat(-72, -23, 8, 46, '#4A4F55');
  flat(-97, -45, 58, 8, '#4A4F55');
  flat(0, 5.6, 280, 2.2, '#D7D2C8', 0.1, 0.2);
  flat(0, -5.6, 280, 2.2, '#D7D2C8', 0.1, 0.2);
  for (let i = 0; i < 6; i++) flat(64, -3.5 + i * 1.4, 4, 0.7, '#F5F5F5', 0.11, 0.02); // zebra crossing
  const shelter = (x, z) => {
    const g = new THREE.Group();
    const roof = box(4, 0.15, 1.6, '#1A73E8'); roof.position.y = 2.6; g.add(roof);
    for (const px of [-1.8, 1.8]) { const p = box(0.12, 2.6, 0.12, '#4A5560'); p.position.set(px, 1.3, 0.6); g.add(p); }
    const sign = box(0.6, 0.6, 0.08, '#FFA901'); sign.position.set(2.3, 2.4, 0.6); g.add(sign);
    g.position.set(x, 0.2, z); scene.add(g);
  };
  shelter(-50, 6.2);
  // depot lot
  flat(-104, -45, 28, 18, '#5A6068', 0.07, 0.12);
  for (let i = 0; i < 5; i++) flat(-116 + i * 6, -40, 0.2, 6, '#F5F5F5', 0.14, 0.02);
  const depotHut = box(6, 3, 4, '#ECEFF1'); depotHut.position.set(-90, 1.5, -51); scene.add(depotHut);
  const depotRoof = box(6.6, 0.3, 4.6, '#FFA901'); depotRoof.position.set(-90, 3.15, -51); scene.add(depotRoof);

  // campus
  flat(74, 36, 84, 58, '#E4DCCB', 0.075, 0.15);
  flat(P.yard[0], P.yard[1], 30, 16, '#C9D7E8', 0.17, 0.05);
  flat(86, 18, 12, 8, '#2E7D32', 0.2, 0.02);
  flat(55, 17, 4, 22, '#D9CFBA', 0.19, 0.02); // path gate -> classroom
  const fence = (x, z, w, d) => { const f = box(w, 1.2, d, '#0B1953'); f.position.set(x, 0.6, z); scene.add(f); };
  fence(39, 7, 14, 0.2); fence(86, 7, 52, 0.2); fence(32, 36, 0.2, 58); fence(116, 36, 0.2, 58); fence(74, 65, 84, 0.2);
  for (const x of [46, 60]) { const p = box(0.8, 3.2, 0.8, '#0B1953'); p.position.set(x, 1.6, 7); scene.add(p); }
  const gateSign = box(14.8, 1.1, 0.3, '#1A73E8'); gateSign.position.set(53, 3.6, 7); scene.add(gateSign);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 6), mat('#DDDDDD')); pole.position.set(76, 4.5, 11.5); scene.add(pole);
  const flag = box(2.2, 1.4, 0.05, '#DA251D'); flag.position.set(77.2, 8.2, 11.5); scene.add(flag);
  const star = box(0.5, 0.5, 0.06, '#FFDD00'); star.position.set(77.2, 8.2, 11.5); star.rotation.z = Math.PI / 4; scene.add(star);

  // main block (decorative)
  const main = new THREE.Group();
  const mb = box(30, 11, 10, '#F7F3EA'); mb.position.y = 5.5; main.add(mb);
  for (let f = 0; f < 3; f++) { const s = box(27, 1.2, 0.1, '#8FB8D8', { roughness: 0.2 }); s.position.set(0, 2 + f * 3.4, -5.05); main.add(s); }
  const band = box(30.4, 0.6, 10.4, '#1A73E8'); band.position.y = 11; main.add(band);
  main.position.set(62, 0, 58); scene.add(main);

  // cutaway buildings, rotated so doors face north
  const mk = (key, [x, z], spec) => {
    const b = cutawayBuilding(spec); b.position.set(x, 0, z); b.rotation.y = Math.PI; scene.add(b);
    W.roofs[key] = b.userData.roof; return b;
  };
  // classroom with the SchoolCare Smart TV
  const cls = mk('classroom', P.classroom, { w: 16, d: 12, roof: '#C0392B' });
  for (const [lx, lz] of DESK_LOCAL) { const dk = desk(); dk.position.set(lx, 0.12, lz); dk.rotation.y = Math.PI; cls.add(dk); }
  const board = box(5, 1.6, 0.1, '#2F4F3F'); board.position.set(-1.5, 2.2, 5.7); cls.add(board);
  const tv = box(4.4, 2.6, 0.12, '#111111'); tv.position.set(4.6, 2.35, 5.72); cls.add(tv);
  W.tv = canvasScreen(1024, 576, drawTV);
  W.tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.36), new THREE.MeshBasicMaterial({ map: W.tv.tex, toneMapped: false }));
  W.tvScreen.position.set(4.6, 2.35, 5.63); W.tvScreen.rotation.y = Math.PI; cls.add(W.tvScreen);
  const tvStand = box(0.3, 1.05, 0.3, '#333333'); tvStand.position.set(4.6, 0.6, 5.6); cls.add(tvStand);

  const cnt = mk('canteen', P.canteen, { w: 16, d: 12, roof: '#27AE60', trim: '#27AE60' });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const x = -4.5 + c * 4.5, z = -1.5 + r * 3.4;
    const tb = box(3.2, 0.1, 1.2, '#EDEDED'); tb.position.set(x, 0.8, z); cnt.add(tb);
    const leg = box(0.15, 0.8, 0.15, '#777777'); leg.position.set(x, 0.4, z); cnt.add(leg);
    for (const dz of [-0.85, 0.85]) { const b = box(3.2, 0.1, 0.4, '#27AE60'); b.position.set(x, 0.45, z + dz); cnt.add(b); }
  }
  // face check-in device (School IoT) just inside the canteen door
  W.kiosk = faceKiosk(); W.kiosk.position.set(KIOSK[0], 0.15, KIOSK[1]);
  W.kiosk.lookAt(QUAN_AT_KIOSK[0], 0.15, QUAN_AT_KIOSK[1]); scene.add(W.kiosk);
  W.kioskScr = canvasScreen(384, 512, drawKiosk);
  W.kiosk.userData.screenMat.map = W.kioskScr.tex; W.kiosk.userData.screenMat.needsUpdate = true;
  const counter = box(10, 1.1, 1.2, '#B0BEC5'); counter.position.set(0, 0.55, 4.2); cnt.add(counter);
  for (let i = 0; i < 4; i++) { const tray = box(1.2, 0.12, 0.8, ['#FFA901', '#27AE60', '#EB5757', '#1A73E8'][i]); tray.position.set(-3 + i * 2, 1.16, 4.2); cnt.add(tray); }

  const hl = mk('health', P.health, { w: 10, d: 8, roof: '#F4F4F4', trim: '#EB5757' });
  const bed = box(1.2, 0.5, 2.4, '#FFFFFF'); bed.position.set(-0.4, 0.45, 0); hl.add(bed);
  const pillow = box(0.9, 0.2, 0.5, '#CFE3F7'); pillow.position.set(-0.4, 0.8, -0.9); hl.add(pillow);
  const cab = box(1.6, 1.8, 0.6, '#E0E0E0'); cab.position.set(3.4, 0.9, -3.4); hl.add(cab);
  const crossH = box(1.4, 0.4, 0.12, '#EB5757'); crossH.position.set(0, 3.3, 4.18); hl.add(crossH);
  const crossV = box(0.4, 1.4, 0.12, '#EB5757'); crossV.position.set(0, 3.3, 4.18); hl.add(crossV);

  // school office: SchoolCare dashboard on the wall + the admin's desk
  const of = mk('office', P.office, { w: 12, d: 9, roof: '#0B1953', trim: '#1A73E8' });
  W.dash = canvasScreen(1024, 576, drawOffice);
  const wallTv = box(5.2, 3.0, 0.1, '#111111'); wallTv.position.set(0, 2.35, 4.27); of.add(wallTv);
  const wallScr = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.81), new THREE.MeshBasicMaterial({ map: W.dash.tex, toneMapped: false }));
  wallScr.position.set(0, 2.35, 4.2); wallScr.rotation.y = Math.PI; of.add(wallScr);
  const odesk = box(2.6, 0.08, 1.0, '#C8A27A'); odesk.position.set(0.8, 0.8, 2.3); of.add(odesk);
  for (const [x, z] of [[1.9, 1.9], [-0.3, 1.9], [1.9, 2.7], [-0.3, 2.7]]) { const l = box(0.06, 0.8, 0.06, '#5A4632'); l.position.set(x, 0.4, z); of.add(l); }
  const mon = box(1.0, 0.6, 0.05, '#222222'); mon.position.set(0.8, 1.2, 2.55); of.add(mon);
  const monScr = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.52), new THREE.MeshBasicMaterial({ map: W.dash.tex, toneMapped: false }));
  monScr.position.set(0.8, 1.2, 2.51); monScr.rotation.y = Math.PI; of.add(monScr);
  const ochair = box(0.6, 0.08, 0.6, '#1A73E8'); ochair.position.set(0.8, 0.5, 1.2); of.add(ochair);
  const shelf2 = box(0.5, 2.0, 2.6, '#8D6E63'); shelf2.position.set(-5.4, 1.1, -1.4); of.add(shelf2);
  const desk2 = box(2.2, 0.08, 1.0, '#C8A27A'); desk2.position.set(-3.2, 0.8, -2.6); of.add(desk2);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.5, 8), mat('#B5543C')); pot.position.set(5.2, 0.35, -3.6); of.add(pot);
  const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), mat('#3E8E41')); plant.position.set(5.2, 1.0, -3.6); of.add(plant);

  const home = mk('quanHome', P.quanHome, { w: 9, d: 8, h: 3.6, wall: '#FFF3E0', roof: '#B5543C', trim: '#B5543C' });
  const sofa = box(3, 0.8, 1, '#1A73E8'); sofa.position.set(0.4, 0.5, 2.6); home.add(sofa);
  const table = box(1.6, 0.6, 1, '#C8A27A'); table.position.set(0.4, 0.42, 0.6); home.add(table);
  const shelf = box(0.5, 2, 2.4, '#8D6E63'); shelf.position.set(-4, 1.1, -1.6); home.add(shelf);
  const bag = box(0.45, 0.6, 0.35, '#FFA901'); bag.position.set(1.6, 0.4, 0.6); home.add(bag);
  W.homeLight = new THREE.PointLight('#FFD08A', 0, 14, 1.5); W.homeLight.position.set(0, 3, 0); home.add(W.homeLight);

  // neighbourhood (deterministic pseudo-random)
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const keepOut = [[-45, 14, 7], [-82, -28, 7], [-104, -45, 18], [-90, -51, 6]];
  const free = (x, z) => keepOut.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r);
  for (let x = -134; x <= 26; x += 6) {
    if (free(x, -11.5) && Math.abs(x + 72) > 6) { const h = tubeHouse(Math.floor(rnd() * 100)); h.position.set(x, 0, -11.5); scene.add(h); }
    if (free(x, 11.5) && Math.abs(x + 45) > 6.5 && Math.abs(x + 50) > 4) { const h = tubeHouse(Math.floor(rnd() * 100)); h.position.set(x, 0, 11.5); h.rotation.y = Math.PI; scene.add(h); }
  }
  for (let x = 32; x <= 134; x += 6.5) { const h = tubeHouse(Math.floor(rnd() * 100)); h.position.set(x, 0, -11.5); scene.add(h); }
  const spots = [];
  for (let gx = -132; gx <= 20; gx += 12) for (const gz of [-26, -38, 26, 38, 50, 62]) spots.push([gx + rnd() * 3, gz + rnd() * 2]);
  for (let gx = 32; gx <= 132; gx += 13) for (const gz of [-26, -40, -54]) spots.push([gx, gz]);
  spots.forEach(([x, z], i) => {
    if (!free(x, z) || Math.abs(x + 72) < 8 || (z < -32 && x < -62)) return;
    const h = house(i, 6 + rnd() * 3, 6 + rnd() * 2, 1 + (i % 2)); h.position.set(x, 0, z); h.rotation.y = z < 0 ? 0 : Math.PI; scene.add(h);
  });
  const ben = house(3, 7, 7, 2); ben.position.set(P.benHome[0], 0, P.benHome[1]); ben.rotation.y = Math.PI / 2; scene.add(ben);
  for (let i = 0; i < 170; i++) {
    const x = -170 + rnd() * 340, z = -120 + rnd() * 240;
    if (Math.abs(z) < 18 || (x > 28 && x < 120 && z > 3 && z < 69) || (Math.abs(x + 72) < 7 && z < 0 && z > -52)
      || (x < -66 && z < -34 && z > -58) || !free(x, z)) continue;
    const tr = tree(i, 0.8 + rnd() * 0.6); tr.position.set(x, 0, z); scene.add(tr);
  }
  for (const [x, z] of [[66, 12], [108, 12], [108, 46], [36, 56], [95, 49], [112, 30], [60, 46]]) {
    const tr = tree(Math.round(x), 1.1); tr.position.set(x, 0, z); scene.add(tr);
  }
  for (let x = -132; x <= 132; x += 24) { const l = lamp(); l.position.set(x, 0, 6.6); l.rotation.y = Math.PI / 2; scene.add(l); }

  // vehicles
  W.bus = schoolBus({ interior: true }); scene.add(W.bus);
  W.cars = ['#D64545', '#3D7DD8', '#E0E0E0'].map((c) => { const m = car(c); scene.add(m); return m; });
  W.ambient = ['#7E57C2', '#26A69A', '#EF6C00', '#9E9E9E', '#3949AB'].map((c) => { const m = car(c); scene.add(m); return m; });
  for (const x of [-113, -101]) { const b = schoolBus(); b.position.set(x, 0, -38.6); scene.add(b); }

  // GPS trail ribbons
  W.trailAM = ribbon(MORNING); scene.add(W.trailAM.mesh);
  W.trailPM = ribbon(AFTERNOON); scene.add(W.trailPM.mesh);

  // people
  const add = (opts) => { const p = person(opts); scene.add(p); return p; };
  W.people.quan = add({ kid: true, shirt: '#FFFFFF', pants: '#0B1953', backpack: '#FFA901', hair: '#1E140E' });
  W.people.parent = add({ shirt: '#8E44AD', pants: '#37474F' });
  W.people.monitor = add({ vest: '#F57C00', pants: '#263238' });
  W.people.teacher = add({ shirt: '#1A73E8', pants: '#263238', hair: '#3B2A1E' });
  W.people.canteenStaff = add({ vest: '#27AE60', pants: '#455A64' });
  W.people.healthStaff = add({ shirt: '#FFFFFF', pants: '#ECEFF1' });
  W.people.admin = add({ shirt: '#0B1953', pants: '#37474F', hair: '#3B2A1E' });
  const packs = ['#E74C3C', '#3498DB', '#2ECC71', '#9B59B6', '#1ABC9C', '#E67E22'];
  W.mates = MATES.map((m, i) => ({ track: mateTrack(m), obj: add({ kid: true, pants: i % 2 ? '#0B1953' : '#1A3D7C', backpack: packs[i] }) }));

  // student card for the taps
  W.card = studentCard(); W.card.visible = false; scene.add(W.card);

  // labels
  W.quanTag = label('Quan', 'tag tag-quan'); W.quanTag.position.set(0, 2.5, 0); W.people.quan.add(W.quanTag);
  W.busTag = label('Bus 01', 'tag tag-bus'); W.busTag.position.set(0, 4.8, 0); W.bus.add(W.busTag);
  W.monitorTag = label('', 'tag tag-ok'); W.monitorTag.position.set(0, 2.9, 0); W.people.monitor.add(W.monitorTag);
  W.parentTag = label('✓ Meeting confirmed', 'tag tag-ok'); W.parentTag.position.set(0, 2.9, 0); W.people.parent.add(W.parentTag);
  W.chat = {
    parent: label('', 'tag tag-chat chat-parent'), quan: label('', 'tag tag-chat chat-quan'),
  };
  W.chat.parent.position.set(0, 3.0, 0); W.people.parent.add(W.chat.parent);
  W.chat.quan.position.set(0, 3.0, 0); W.people.quan.add(W.chat.quan);
  W.tapTag = label('Card tap ✓', 'tag tag-ok'); W.tapTag.position.set(0, 1.05, 0); W.bus.userData.tapBox.add(W.tapTag);
  W.kioskTag = label('Face check-in ✓', 'tag tag-ok'); W.kioskTag.position.set(0, 2.15, 0); W.kiosk.add(W.kioskTag);
  W.methodTags = W.mates.map((m, i) => {
    const o = label(METHOD_TEXT[METHODS[i]], `tag tag-method m-${METHODS[i]}`); o.position.set(0, 2.0, 0); m.obj.add(o); return o;
  });
  W.homeNote = label('✉ New announcement', 'tag tag-note'); W.homeNote.position.set(P.quanHome[0], 7.5, P.quanHome[1]); scene.add(W.homeNote);
  // emotion bubbles above each student (index 0 = Quan, then classmates in MATES order)
  const kids = [W.people.quan, ...W.mates.map((m) => m.obj)];
  W.emos = EMOTIONS.map((em, i) => {
    const o = label('', 'emo'); o.userData.el.innerHTML = `<span>${em.e}</span>`;
    o.position.set(0, i === 0 ? 1.85 : 1.8, 0); kids[i].add(o); return o;
  });
  const pins = {
    depot: [P.depot, 'Bus depot', 6], benHome: [P.benHome, "Ben's home", 10], quanHome: [P.quanHome, "Quan's home", 7],
    classroom: [P.classroom, 'Class 4A', 7], canteen: [P.canteen, 'Canteen', 7], health: [P.health, 'Health room', 7],
    office: [P.office, 'School office', 7], schoolStop: [[53, 7], 'Liberal Demo School', 6],
  };
  for (const [id, [[x, z], text, y]] of Object.entries(pins)) {
    const o = label(text, 'pin'); o.position.set(x, y, z); scene.add(o); W.pins[id] = o;
  }

  // event pulse ring + QR scan beam (inside the bus, from the monitor's phone to the plate on the rear wall)
  W.pulse = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.25, 48), new THREE.MeshBasicMaterial({ color: '#FFA901', transparent: true, depthWrite: false }));
  W.pulse.rotation.x = -Math.PI / 2; W.pulse.renderOrder = 3; scene.add(W.pulse);
  W.qrGlow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: '#3DDC84', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  W.qrGlow.rotation.z = -Math.PI / 2; W.qrGlow.renderOrder = 4; W.bus.add(W.qrGlow); // tip points +x (the phone), base on the plate
  W.qrGlow.position.set(-4.38, BUS_FLOOR + 1.25, 0);
  W.qrFrame = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.66, 4, 1, Math.PI / 4),
    new THREE.MeshBasicMaterial({ color: '#7CF2B0', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  W.qrFrame.rotation.y = Math.PI / 2; W.qrFrame.renderOrder = 5; W.qrFrame.position.set(-4.825, BUS_FLOOR + 1.25, 0); W.bus.add(W.qrFrame);

  // announcement envelopes + arrival rings
  const ringG = new THREE.RingGeometry(0.9, 1.4, 40);
  W.notes = NOTES.map((n) => {
    const env = label('', 'note'); env.userData.el.innerHTML = ENVELOPE; env.center.set(0.5, 0.5); scene.add(env);
    const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#1A73E8', transparent: true, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(n.to[0], 0.4, n.to[1]); ring.renderOrder = 3; scene.add(ring);
    return { ...n, env, ring };
  });
  return W;
}

// Every label is an outer wrapper (CSS2DObject element, faded near the HUD panels by display/main.js)
// around the styled element in userData.el.
const LABELS = [];
function label(text, cls) {
  const el = document.createElement('div'); el.className = cls; el.textContent = text;
  const wrap = document.createElement('div'); wrap.append(el);
  const o = new CSS2DObject(wrap); o.userData.el = el; o.center.set(0.5, 1); LABELS.push(o); return o;
}

function ribbon(path) {
  const pos = [], idx = [];
  const n = Math.ceil(path.length);
  for (let i = 0; i <= n; i++) {
    const a = path.at((i / n) * path.length), h = a.heading;
    const nx = Math.sin(h) * 0.5, nz = Math.cos(h) * 0.5;
    pos.push(a.pos.x - nx, 0.17, a.pos.z - nz, a.pos.x + nx, 0.17, a.pos.z + nz);
    if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#1A73E8', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = 2;
  return { mesh: m, n, path };
}

// ---------- Update ----------
const ROOF_OPEN = {
  classroom: [[40.6, 57.4]], canteen: [[56.4, 61.4]], health: [[60.4, 65.6]], office: [[64.4, 78.6]], quanHome: [[89.4, 102]],
};
const BUS_ROOF_OPEN = [32.2, 41.8];
const BUS_DOOR_OPEN = [[15.3, 17.0], [28.3, 34.2], [77.6, 78.4], [85.5, 87.4]];
const fadeWin = (t, [a, b], f = 0.8) => Math.min(1, Math.max(0, Math.min(t - a, b - t) / f));
const tmpV = new THREE.Vector3(), tmpB = new THREE.Vector3();

export function updateWorld(W, T, { openRoofs = [], pulse = true } = {}) {
  const t = sceneT(T); // scene choreography runs on the original 120 s clock
  const hold = sceneHold(T);
  // light
  const L = lightAt(t);
  W.scene.background.copy(L.sky); W.scene.fog.color.copy(L.sky);
  W.sun.color.copy(L.sun); W.sun.intensity = L.sunI; W.hemi.intensity = L.hemiI;
  W.sun.position.set(Math.sin(L.az) * Math.cos(L.el) * 200, Math.sin(L.el) * 200, -Math.cos(L.az) * Math.cos(L.el) * 120 + 40);
  W.sun.target.position.set(0, 0, 10);
  const night = t > 89 && t < 104;
  W.homeLight.intensity = night ? 40 * Math.min(1, (t - 89) / 1.5, (104 - t) / 1.5) : 0;

  // bus
  const b = busState(t);
  W.bus.position.copy(b.pos); W.bus.rotation.y = b.heading;
  W.bus.scale.z = b.route === 'pm' ? -1 : 1; // westbound: mirror so the door still opens onto the kerb
  let door = 0;
  for (const w of BUS_DOOR_OPEN) door = Math.max(door, fadeWin(t, w, 0.4));
  W.bus.userData.door.position.x = 3.85 - 1.2 * door;
  const roofOpen = openRoofs.includes('bus') ? 1 : fadeWin(t, BUS_ROOF_OPEN);
  const br = W.bus.userData.roof;
  br.material.opacity = 1 - roofOpen; br.visible = roofOpen < 0.98; br.castShadow = roofOpen < 0.3;
  const scanned = t >= 38.8;
  W.busTag.visible = (t > 10 && t < 28.6) || (t > 32.4 && t < 41.2) || (t > 78 && t < 89);
  W.busTag.userData.el.textContent = t < 32 ? (t < 16.8 ? 'Bus 01 · 10 on board' : 'Bus 01 · 11 on board')
    : t < 78 ? (scanned ? 'Bus 01 · trip ended ✓' : 'Bus 01 · end-of-trip check') : 'Bus 01 · afternoon trip';
  W.busTag.userData.el.classList.toggle('ok', t > 32 && t < 78 && scanned);

  // GPS trails
  const trail = (r, s, show) => {
    r.mesh.visible = show;
    r.mesh.geometry.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, s / r.path.length)) * r.n) * 6);
  };
  trail(W.trailAM, b.route === 'am' ? b.s : 0, t > 10 && t < 41);
  trail(W.trailPM, b.route === 'pm' ? b.s : 0, t >= 78 && t < 90);

  // traffic ahead of the bus (step 4), then ambient westbound cars
  W.cars.forEach((c, i) => {
    const base = 6 + i * 6.5;
    const x = t < 25 ? base + 1.2 * Math.max(0, t - 22) : base + 3.6 + 25 * (t - 25);
    c.visible = t > 17 && t < 34 && x < 130;
    c.position.set(x, 0.1, 2); c.rotation.y = 0;
  });
  W.ambient.forEach((c, i) => {
    const x = 135 - ((t * 9 + i * 54) % 270);
    c.position.set(x, 0.1, -2); c.rotation.y = Math.PI;
    c.visible = !(t > 26 && t < 43 && Math.abs(x - 54) < 30); // keep the parked-bus close-ups clean
  });

  // people
  const place = (obj, keys) => {
    const s = track(keys, t);
    obj.visible = s.visible; obj.position.set(s.x, 0.15, s.z);
    if (s.heading !== null) obj.rotation.y = s.heading;
    const fast = t >= 61 && t < 65 ? 2 : 1;
    const sw = s.moving && !hold ? Math.sin(T * 13 * fast) * 0.55 : 0;
    obj.userData.legs[0].rotation.z = sw; obj.userData.legs[1].rotation.z = -sw;
  };
  for (const [k, keys] of Object.entries(TRACKS)) place(W.people[k], keys);
  W.mates.forEach((m) => place(m.obj, m.track));
  W.people.monitor.position.y = monitorY(t);

  // afternoon boarding at school (the scene is held while Quan walks to the parked bus)
  const Q = W.people.quan;
  if (T >= PM_BOARD[0][0] && T < PM_BOARD[PM_BOARD.length - 1][0] + 0.2) {
    const s = track(PM_BOARD, T);
    Q.visible = s.visible; Q.position.set(s.x, 0.15, s.z);
    if (s.heading !== null) Q.rotation.y = s.heading;
    const sw = s.moving ? Math.sin(T * 13) * 0.55 : 0;
    Q.userData.legs[0].rotation.z = sw; Q.userData.legs[1].rotation.z = -sw;
  }

  // card taps on the Tap Card Mobility Box
  W.bus.updateMatrixWorld(true);
  const tapBox = W.bus.userData.tapBox, led = tapBox.userData.led;
  tapBox.getWorldPosition(tmpB);
  let ledOn = false, tapLabel = false;
  W.card.visible = false;
  for (const tp of TAPS) {
    if (T < tp.hold[0] || T > tp.hold[1]) continue;
    if (Q.visible) Q.rotation.y = Math.atan2(-(tmpB.z - Q.position.z), tmpB.x - Q.position.x); // face the reader
    const a = (T - (tp.t - 0.9)) / 0.9;
    if (a > 0 && T < tp.t + 0.6 && Q.visible) {
      const k = smooth(clamp01(a));
      tmpV.set(Q.position.x, 1.05, Q.position.z).lerp(tmpB, k * 0.92);
      W.card.position.copy(tmpV); W.card.lookAt(tmpB.x, tmpV.y, tmpB.z); W.card.visible = true;
    }
    if (T >= tp.t && T < tp.t + 2.4) ledOn = true;
    if (T >= tp.t && T < tp.t + 2.4) tapLabel = true;
  }
  led.material.color.set(ledOn ? '#2EE27A' : '#3B5BA0');
  W.tapTag.visible = tapLabel;

  // how each classmate is checked off the bus at school
  W.methodTags.forEach((o, i) => { const off = MATES[i].off; o.visible = t > off + 0.05 && t < off + 1.2 && W.mates[i].obj.visible; });

  // canteen face check-in device
  if (T >= FACE.hold[0] && T < FACE.hold[1] && Q.visible) {
    Q.rotation.y = Math.atan2(-(KIOSK[1] - Q.position.z), KIOSK[0] - Q.position.x);
  }
  const fm = T >= FACE.scan[0] && T < FACE.scan[1] ? 'scan' : T >= FACE.ok[0] && T < FACE.ok[1] ? 'ok' : 'idle';
  W.kioskScr.update({ mode: fm, k: fm === 'scan' ? Math.round(((T - FACE.scan[0]) / (FACE.scan[1] - FACE.scan[0])) * 20) / 20 : 0 });
  W.kioskTag.visible = T >= FACE.ok[0] && T < FACE.ok[0] + 2.6;

  const step = stepAt(T);
  W.quanTag.visible = W.people.quan.visible && !(t > 47.6 && t < 50.2); // at the TV only the emoji shows
  const status = step && step.status && W.people.quan.visible && T >= (step.statusFrom ?? step.t0);
  W.quanTag.userData.el.textContent = status ? `Quan · ${step.status}` : 'Quan';
  W.quanTag.userData.el.classList.toggle('status', !!status);

  // end-of-trip check: headcount, then QR scan
  const mt = t > 34.4 && t < 36.9 ? 'Headcount: all 11 off ✓' : t > 38.4 && t < 41.4 ? 'QR scanned ✓' : '';
  W.monitorTag.visible = !!mt && W.people.monitor.visible;
  W.monitorTag.userData.el.textContent = mt;
  W.qrGlow.visible = t > 37.2 && t < 38.6;
  if (W.qrGlow.visible) W.qrGlow.material.opacity = 0.45 + 0.25 * Math.sin(t * 14);
  // the plate's frame pulses while scanning, then flashes green on success
  W.qrFrame.visible = t > 37.2 && t < 40.4;
  if (W.qrFrame.visible) {
    const ok = t >= 38.4;
    W.qrFrame.material.color.set(ok ? '#27AE60' : '#7CF2B0');
    W.qrFrame.material.opacity = ok ? Math.min(1, 1.2 - 0.5 * (t - 38.4)) : 0.55 + 0.35 * Math.sin(t * 14);
    W.qrFrame.scale.setScalar(ok ? 1 + 0.25 * Math.max(0, 1 - (t - 38.4) / 0.4) : 1);
  }

  // emotion check-in bubbles + the class Smart TV
  W.emos.forEach((o, i) => {
    const em = EMOTIONS[i], k = clamp01((t - em.t) / 0.35), out = clamp01((EMO_END - t) / 0.4);
    const on = t >= em.t && t < EMO_END && o.parent.visible;
    o.visible = on;
    if (on) {
      const sp = o.userData.el.firstChild;
      const pop = k < 1 ? 0.4 + 0.6 * (1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2)) : 1;
      sp.style.transform = `scale(${pop.toFixed(3)})`; o.userData.el.style.opacity = String(out);
    }
  });
  W.tv.update(tvState(t));
  W.dash.update({ mode: t >= 65 && t < 71 ? 'announce' : 'dashboard' });

  // evening: the parent confirms the meeting
  W.parentTag.visible = T > MEETING_TAG[0] && T < MEETING_TAG[1] && W.people.parent.visible;
  // evening chat: one bubble per speaker, the current line pops in and fades out
  for (const who of ['parent', 'quan']) {
    const o = W.chat[who], line = CHAT.find((c) => c.who === who && T >= c.t && T < c.t + CHAT_DUR);
    const vis = !!line && W.people[who].visible;
    o.visible = vis;
    if (!vis) continue;
    if (o.userData.el.textContent !== line.text) o.userData.el.textContent = line.text;
    const a = T - line.t, k = Math.min(1, a / 0.25, (CHAT_DUR - a) / 0.3);
    o.userData.el.style.opacity = k.toFixed(3);
    o.userData.el.style.transform = `scale(${(0.85 + 0.15 * Math.min(1, a / 0.25)).toFixed(3)})`;
  }
  if (W.chat.quan.visible) W.quanTag.visible = false;

  // roofs
  for (const [k, roof] of Object.entries(W.roofs)) {
    let open = 0;
    for (const w of ROOF_OPEN[k] || []) if (t >= w[0] && t <= w[1]) open = Math.max(open, fadeWin(t, w));
    if (openRoofs.includes(k)) open = 1;
    roof.material.opacity = 1 - open; roof.visible = open < 0.98; roof.castShadow = open < 0.3;
  }

  // pins + event pulse
  for (const [id, o] of Object.entries(W.pins)) o.userData.el.classList.toggle('active', !!step && step.pin === id);
  let pp = null;
  if (step && pulse) pp = (step.pin === 'traffic' || step.pin === 'busBack' || step.pin === 'bus') ? [b.pos.x, b.pos.z] : P[step.pin] || null;
  W.pulse.visible = !!pp;
  if (pp) {
    const k = ((T - step.t0) % 2.0) / 2.0;
    W.pulse.position.set(pp[0], 0.35, pp[1]); W.pulse.scale.setScalar(1 + k * 7);
    W.pulse.material.opacity = 0.9 * (1 - k);
    W.pulse.material.color.set(step.product === 'isb' ? '#FFA901' : '#1A73E8');
  }

  // announcement envelopes (step 12)
  W.notes.forEach((n) => {
    const k = (t - n.t0) / (n.t1 - n.t0);
    n.env.visible = k > 0 && k < 1;
    if (n.env.visible) {
      const e = smooth(k);
      tmpV.set(P.office[0] + (n.to[0] - P.office[0]) * e, 4 + Math.sin(Math.PI * k) * 14, P.office[1] + (n.to[1] - P.office[1]) * e);
      n.env.position.copy(tmpV);
    }
    const r = (t - n.t1) / 1.4;
    n.ring.visible = r > 0 && r < 1;
    if (n.ring.visible) { n.ring.scale.setScalar(1 + r * 5); n.ring.material.opacity = 0.9 * (1 - r); }
  });
  W.homeNote.visible = t > NOTE_FLIGHT.t1 && t < 71;
  return { bus: b, step };
}

// What the class Smart TV shows at time t (fictional class data).
function tvState(t) {
  if (t >= 45.5 && t < 50.8) return { mode: 'emotion', done: EMOTIONS.map((e) => t >= e.t) };
  if (t >= 50.8 && t < 57) return { mode: ['points', 'birthday', 'honours', 'rewards'][Math.min(3, Math.floor((t - 50.8) / 1.55))] };
  return { mode: 'home' };
}
