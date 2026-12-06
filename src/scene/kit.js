// Procedural low-poly "city builder" kit. Swappable later with CC0 GLB models (assets/models).
import * as THREE from 'three';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.0, flatShading: false, ...opts }));
  }
  return matCache.get(key);
}

export function box(w, h, d, color, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function shadowAll(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

// ---------- Houses ----------
export const WALLS = ['#F3E9DC', '#E8D5C4', '#F6F1E7', '#DDE7EE', '#F2E2C9', '#E9EEF2'];
export const ROOFS = ['#B5543C', '#8C4A3A', '#4F5D75', '#A0522D', '#6B7A8F'];
export function house(seed = 0, w = 7, d = 7, floors = 1) {
  const g = new THREE.Group();
  const wall = WALLS[seed % WALLS.length], roof = ROOFS[(seed * 3 + 1) % ROOFS.length];
  const h = 3.2 * floors;
  const body = box(w, h, d, wall); body.position.y = h / 2; g.add(body);
  // pitched roof (prism)
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.4, 0); shape.lineTo(0, 2.4); shape.lineTo(w / 2 + 0.4, 0); shape.lineTo(-w / 2 - 0.4, 0);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 0.8, bevelEnabled: false });
  rg.translate(0, 0, -(d + 0.8) / 2);
  const r = new THREE.Mesh(rg, mat(roof)); r.position.y = h; r.castShadow = true; g.add(r);
  // door + windows on front (+z)
  const door = box(1.2, 2.1, 0.15, '#6B4F3A'); door.position.set(-w * 0.2, 1.05, d / 2 + 0.05); g.add(door);
  for (let f = 0; f < floors; f++) {
    const win = box(1.4, 1.1, 0.12, '#9CC7E6', { roughness: 0.2, metalness: 0.1 });
    win.position.set(w * 0.22, 1.7 + f * 3.2, d / 2 + 0.05); g.add(win);
  }
  return g;
}

export const TUBE_COLORS = ['#F4D35E', '#EE964B', '#F7F4EA', '#B8D8D8', '#F0B8B8', '#C9E4CA'];
// Vietnamese-style narrow tube house (nhà ống) for street variety
export function tubeHouse(seed = 0) {
  const g = new THREE.Group();
  const floors = 2 + (seed % 3);
  const w = 4.5, d = 9, h = 3.1 * floors;
  const colors = TUBE_COLORS;
  const body = box(w, h, d, colors[seed % colors.length]); body.position.y = h / 2; g.add(body);
  for (let f = 1; f < floors; f++) {
    const bal = box(w * 0.9, 0.15, 1.0, '#FFFFFF'); bal.position.set(0, f * 3.1, d / 2 + 0.5); g.add(bal);
    const rail = box(w * 0.9, 0.7, 0.08, '#5A6470'); rail.position.set(0, f * 3.1 + 0.4, d / 2 + 1.0); g.add(rail);
    const win = box(w * 0.6, 1.6, 0.1, '#8FB8D8', { roughness: 0.2 }); win.position.set(0, f * 3.1 + 1.3, d / 2 + 0.03); g.add(win);
  }
  const shop = box(w * 0.8, 2.2, 0.1, '#3D4B5C'); shop.position.set(0, 1.1, d / 2 + 0.03); g.add(shop);
  const top = box(w + 0.2, 0.4, d + 0.2, '#DADADA'); top.position.y = h + 0.2; g.add(top);
  return g;
}

// ---------- Nature ----------
export const GREENS = ['#4C9A2A', '#5DAA3A', '#3E8E41', '#6DB33F'];
export function tree(seed = 0, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 1.6 * s, 6), mat('#7A5A3A'));
  trunk.position.y = 0.8 * s; g.add(trunk);
  const greens = GREENS;
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 * s, 0), mat(greens[seed % greens.length]));
  crown.position.y = 2.4 * s; crown.rotation.y = seed; g.add(crown);
  if (seed % 2) {
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 0), mat(greens[(seed + 1) % greens.length]));
    c2.position.set(0.6 * s, 3.1 * s, 0.2 * s); g.add(c2);
  }
  return shadowAll(g);
}

export function lamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.5, 6), mat('#4A5560'));
  pole.position.y = 2.25; g.add(pole);
  const head = box(0.9, 0.18, 0.35, '#4A5560'); head.position.set(0.35, 4.5, 0); g.add(head);
  return shadowAll(g);
}

// ---------- Vehicles ----------
// interior = true: hollow body (floor, walls, seats, aisle, QR plate on the inside of the rear wall)
// with a separate roof whose material can fade (g.userData.roof). Floor top is at BUS_FLOOR.
export const BUS_FLOOR = 1.1;
export function schoolBus({ interior = false } = {}) {
  const g = new THREE.Group(); // faces +x, right-hand door side = +z
  const Y = '#FFB400', yo = { roughness: 0.5 };
  const wheelG = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12); wheelG.rotateX(Math.PI / 2);
  for (const [x, z] of [[3.3, 1.3], [3.3, -1.3], [-3.1, 1.3], [-3.1, -1.3]]) {
    const w = new THREE.Mesh(wheelG, mat('#222222')); w.position.set(x, 0.55, z); g.add(w);
  }
  const light = box(0.1, 0.3, 0.5, '#FFF6C8', { emissive: '#FFF0A0', emissiveIntensity: 0.6 }); light.position.set(5.05, 1.2, 0.9); g.add(light);
  const light2 = light.clone(); light2.position.z = -0.9; g.add(light2);
  if (!interior) {
    const body = box(10, 2.6, 2.7, Y, yo); body.position.y = 1.9; g.add(body);
    const roof = box(9.6, 0.25, 2.5, '#F5F5F5'); roof.position.y = 3.3; g.add(roof);
    const stripe = box(10.05, 0.25, 2.75, '#0B1953'); stripe.position.y = 1.35; g.add(stripe);
    const glass = mat('#2B3A4A', { roughness: 0.15, metalness: 0.3 });
    const winL = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.9, 2.76), glass); winL.position.set(-0.6, 2.5, 0); g.add(winL);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 2.3), glass); wind.position.set(5.02, 2.4, 0); g.add(wind);
    return shadowAll(g);
  }
  const T = 0.12, F = BUS_FLOOR, TOP = 3.2, H = TOP - F;
  const chassis = box(10, F - 0.6, 2.7, Y, yo); chassis.position.y = (F + 0.6) / 2; g.add(chassis);
  const floor = box(9.76, 0.06, 2.46, '#5A6270'); floor.position.y = F + 0.03; floor.castShadow = false; g.add(floor);
  const aisle = box(8.4, 0.02, 0.55, '#8A93A3'); aisle.position.set(-0.4, F + 0.07, 0); aisle.castShadow = false; g.add(aisle);
  const glass = mat('#2B3A4A', { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.72 });
  // side wall = lower panel + window band + top rail, split by [x0, x1] segments (door gap on the right side)
  const side = (z, segs) => {
    for (const [x0, x1] of segs) {
      const w = x1 - x0, cx = (x0 + x1) / 2;
      const low = box(w, 0.95, T, Y, yo); low.position.set(cx, F + 0.475, z); g.add(low);
      const stripe = box(w, 0.22, T + 0.04, '#0B1953'); stripe.position.set(cx, F + 0.28, z); g.add(stripe);
      const win = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, T * 0.6), glass); win.position.set(cx, F + 1.4, z); g.add(win);
      const top = box(w, H - 1.85, T, Y, yo); top.position.set(cx, TOP - (H - 1.85) / 2, z); g.add(top);
    }
  };
  side(-1.29, [[-5, 5]]);
  side(1.29, [[-5, 3.2], [4.5, 5]]);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, H, 0.05), glass); door.position.set(3.85, F + H / 2, 1.39); g.add(door);
  g.userData.door = door; // slides towards -x when open (see updateWorld)
  const front = box(T, 0.95, 2.7, Y, yo); front.position.set(4.94, F + 0.475, 0); g.add(front);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(T * 0.6, 1.15, 2.4), glass); wind.position.set(4.94, F + 1.5, 0); g.add(wind);
  const rear = box(T, H, 2.7, Y, yo); rear.position.set(-4.94, F + H / 2, 0); g.add(rear);
  // QR plate on the INSIDE of the rear wall, facing the aisle (+x)
  const qr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: qrTexture() }));
  qr.position.set(-4.835, F + 1.25, 0); qr.rotation.y = Math.PI / 2; qr.name = 'qr'; g.add(qr);
  const qrFrame = box(0.03, 0.78, 0.78, '#0B1953'); qrFrame.position.set(-4.865, F + 1.25, 0); g.add(qrFrame);
  // seats: two rows each side of the aisle, all facing forward (+x)
  for (let x = 3.0; x >= -4.1; x -= 1.0) {
    for (const z of [-0.78, 0.78]) {
      if (x > 2.5 && z > 0) continue; // space by the door
      const seat = box(0.55, 0.12, 0.9, '#1A73E8'); seat.position.set(x, F + 0.45, z); g.add(seat);
      const back = box(0.1, 0.62, 0.9, '#1554B0'); back.position.set(x - 0.3, F + 0.75, z); g.add(back);
      const leg = box(0.08, 0.4, 0.08, '#4A5560'); leg.position.set(x, F + 0.2, z); g.add(leg);
    }
  }
  // Tap Card Mobility Box beside the door (outside, facing the kerb). LED material is per-bus so it can flash.
  const tap = new THREE.Group(); tap.position.set(4.72, F + 0.95, 1.4);
  const tb = box(0.28, 0.48, 0.08, '#0B1953'); tb.position.y = 0.04; tap.add(tb);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: '#3B5BA0', toneMapped: false }));
  led.position.set(0, 0.21, 0.045); tap.add(led);
  const pad = box(0.17, 0.11, 0.015, '#E8EEF8'); pad.position.set(0, -0.03, 0.045); tap.add(pad);
  const padMark = box(0.09, 0.02, 0.01, '#1A73E8'); padMark.position.set(0, -0.03, 0.055); tap.add(padMark);
  g.add(tap); g.userData.tapBox = tap; tap.userData.led = led;
  const dash = box(0.5, 0.75, 2.4, '#3D4B5C'); dash.position.set(4.6, F + 0.4, 0); g.add(dash);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 14), mat('#222222')); wheel.position.set(4.2, F + 1.0, -0.6); wheel.rotation.y = Math.PI / 2; g.add(wheel);
  shadowAll(g);
  const roofM = new THREE.MeshStandardMaterial({ color: '#F5F5F5', roughness: 0.8, transparent: true, opacity: 1 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10, 0.22, 2.7), roofM); roof.position.y = TOP + 0.11; roof.castShadow = true; g.add(roof);
  g.userData.roof = roof;
  return g;
}

// Deterministic QR-like pattern (decorative, not a real code).
function qrTexture() {
  const n = 25, px = 8, c = document.createElement('canvas'); c.width = c.height = n * px;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  let s = 11; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  x.fillStyle = '#0B1953';
  for (let i = 1; i < n - 1; i++) for (let j = 1; j < n - 1; j++) if (rnd() > 0.52) x.fillRect(i * px, j * px, px, px);
  for (const [i, j] of [[1, 1], [n - 8, 1], [1, n - 8]]) {
    x.fillStyle = '#fff'; x.fillRect((i - 1) * px, (j - 1) * px, 9 * px, 9 * px);
    x.fillStyle = '#0B1953'; x.fillRect(i * px, j * px, 7 * px, 7 * px);
    x.fillStyle = '#fff'; x.fillRect((i + 1) * px, (j + 1) * px, 5 * px, 5 * px);
    x.fillStyle = '#0B1953'; x.fillRect((i + 2) * px, (j + 2) * px, 3 * px, 3 * px);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  return t;
}

export function car(color = '#D64545') {
  const g = new THREE.Group();
  const b = box(4, 1, 1.9, color, { roughness: 0.4 }); b.position.y = 0.8; g.add(b);
  const c = box(2.2, 0.8, 1.7, '#2B3A4A', { roughness: 0.2 }); c.position.set(-0.2, 1.6, 0); g.add(c);
  const wheelG = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10); wheelG.rotateX(Math.PI / 2);
  for (const [x, z] of [[1.3, 0.95], [1.3, -0.95], [-1.3, 0.95], [-1.3, -0.95]]) {
    const w = new THREE.Mesh(wheelG, mat('#1E1E1E')); w.position.set(x, 0.38, z); g.add(w);
  }
  return shadowAll(g);
}

// ---------- People ----------
// kid: scale ~0.75. Returns group with .userData.legs for walk animation.
export function person({ shirt = '#FFFFFF', pants = '#0B1953', skin = '#F1C27D', hair = '#2B1D14', kid = false, backpack = null, vest = null } = {}) {
  const s = kid ? 0.72 : 1;
  const g = new THREE.Group();
  const legs = [];
  for (const z of [-0.14, 0.14]) {
    const pivot = new THREE.Group(); pivot.position.set(0, 0.95 * s, z * s);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11 * s, 0.6 * s, 3, 6), mat(pants));
    leg.position.y = -0.45 * s; pivot.add(leg); g.add(pivot); legs.push(pivot);
  }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28 * s, 0.55 * s, 4, 8), mat(vest || shirt));
  torso.position.y = 1.45 * s; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26 * s, 12, 10), mat(skin));
  head.position.y = 2.08 * s; g.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.275 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(hair));
  hairM.position.y = 2.1 * s; g.add(hairM);
  if (backpack) {
    const bp = box(0.3 * s, 0.5 * s, 0.45 * s, backpack); bp.position.set(-0.3 * s, 1.5 * s, 0); g.add(bp);
  }
  shadowAll(g);
  g.userData.legs = legs;
  return g;
}

// Student card (held in the hand during a tap).
export function studentCard() {
  const g = new THREE.Group();
  const c = box(0.24, 0.15, 0.02, '#FFFFFF'); g.add(c);
  const s = box(0.24, 0.04, 0.025, '#FFA901'); s.position.y = 0.05; g.add(s);
  return g;
}

// Face check-in device (School IoT) on a stand. The screen is on the +z face; screenMat gets a canvas map.
export function faceKiosk() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 16), mat('#4A5560')); base.position.y = 0.03; g.add(base);
  const pole = box(0.08, 1.05, 0.08, '#8A93A3'); pole.position.y = 0.58; g.add(pole);
  const body = box(0.56, 0.8, 0.08, '#0B1953'); body.position.y = 1.42; g.add(body);
  const cam = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat('#111111')); cam.position.set(0, 1.77, 0.045); g.add(cam);
  const screenMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.64), screenMat); scr.position.set(0, 1.4, 0.042); g.add(scr);
  shadowAll(g); scr.castShadow = false;
  g.userData.screenMat = screenMat;
  return g;
}

// ---------- Buildings with removable roof (cutaway interiors) ----------
export function cutawayBuilding({ w, d, h = 4.2, wall = '#F7F3EA', roof = '#C0392B', trim = '#0B1953' }) {
  const g = new THREE.Group();
  const t = 0.3;
  const walls = new THREE.Group();
  const front = box(w, h, t, wall); front.position.set(0, h / 2, d / 2); walls.add(front);
  const back = box(w, h, t, wall); back.position.set(0, h / 2, -d / 2); walls.add(back);
  const left = box(t, h, d, wall); left.position.set(-w / 2, h / 2, 0); walls.add(left);
  const right = box(t, h, d, wall); right.position.set(w / 2, h / 2, 0); walls.add(right);
  // window strip on front + door gap look
  const win = box(w * 0.7, 1.1, t + 0.04, '#9CC7E6', { roughness: 0.2 }); win.position.set(w * 0.05, h * 0.6, d / 2); walls.add(win);
  const door = box(1.4, 2.3, t + 0.05, '#5B6B7A'); door.position.set(-w / 2 + 1.6, 1.15, d / 2); walls.add(door);
  // trim ring along the top of the walls (open in the middle so the interior shows when the roof fades)
  for (const [bw, bd, x, z] of [[w + 0.1, t + 0.1, 0, d / 2], [w + 0.1, t + 0.1, 0, -d / 2], [t + 0.1, d + 0.1, w / 2, 0], [t + 0.1, d + 0.1, -w / 2, 0]]) {
    const band = box(bw, 0.35, bd, trim); band.position.set(x, h - 0.18, z); walls.add(band);
  }
  g.add(walls);
  const floor = box(w - 0.2, 0.12, d - 0.2, '#E9E2D0'); floor.position.y = 0.06; floor.castShadow = false; g.add(floor);
  const roofM = new THREE.MeshStandardMaterial({ color: roof, roughness: 0.8, transparent: true, opacity: 1 });
  const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8), roofM);
  roofMesh.position.y = h + 0.25; roofMesh.castShadow = true; g.add(roofMesh);
  g.userData.roof = roofMesh;
  g.userData.walls = walls;
  shadowAll(walls);
  return g;
}

export function desk() {
  const g = new THREE.Group();
  const top = box(1.2, 0.08, 0.7, '#C8A27A'); top.position.y = 0.75; g.add(top);
  for (const [x, z] of [[0.5, 0.28], [-0.5, 0.28], [0.5, -0.28], [-0.5, -0.28]]) {
    const l = box(0.06, 0.75, 0.06, '#5A4632'); l.position.set(x, 0.375, z); g.add(l);
  }
  const chair = box(0.5, 0.06, 0.5, '#1A73E8'); chair.position.set(0, 0.45, 0.6); g.add(chair);
  const back = box(0.5, 0.5, 0.06, '#1A73E8'); back.position.set(0, 0.7, 0.85); g.add(back);
  return g;
}
