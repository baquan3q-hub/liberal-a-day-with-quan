// Camera rig: a deterministic pose for every timeline time t (film + autoplay),
// plus live offsets from the laptop (orbit / zoom) and area fly-to overrides.
import * as THREE from 'three';
import { P, NOTE_FLIGHT } from './world.js';
import { sceneT } from '../data/day.js';

// p = camera position, l = look-at. follow = offset from the bus. drift = slow orbit (rad/s).
// glide = look-at slides from one map point to another (follows the announcement envelope); off = camera offset.
const KEYS = [
  { t: 0, p: [-10, 95, 120], l: [0, 0, 5], drift: 0.012 },
  { t: 7, p: [-60, 24, -6], l: [-80, 1, -29], drift: 0.02 },
  { t: 10, follow: [-16, 40, -18] },
  { t: 14, p: [-39, 27, -3], l: [-42, 0, 5.2], drift: 0.006 },
  { t: 19, follow: [-16, 44, -18] },
  { t: 28, p: [72, 26, 22], l: [56, 1, 8], drift: -0.008 },
  { t: 32.6, p: [59, 17, 10], l: [52.5, 1.5, 2], drift: 0 },          // inside the bus: walk to the back
  { t: 36.4, p: [55.6, 10, 7.4], l: [50.2, 2.2, 2], drift: 0, blend: 1.0 }, // close-up: scan the QR on the rear wall
  { t: 41, p: [48, 21, 50], l: [48, 0, 33], drift: 0.008 },
  { t: 45.5, p: [47.5, 9.5, 43], l: [45.2, 1.8, 31], drift: 0 },     // class Smart TV: emotion check-in
  { t: 52.5, p: [49, 17, 47], l: [47, 0.5, 32], drift: 0.006 },
  { t: 57, p: [96, 21, 45], l: [96, 0, 27], drift: -0.02, blend: 1.0 }, // fast-forward: canteen
  { t: 61, p: [68, 17, 55], l: [68.5, 0, 39], drift: 0.02, blend: 1.0 }, // fast-forward: health room
  { t: 65, p: [85, 15, 60], l: [85, 0.5, 43.5], drift: 0 },          // school office
  { t: 66.4, glide: { from: P.office, to: P.quanHome, ...NOTE_FLIGHT }, off: [22, 52, 46], lead: [14.4, 0, -6.9] },
  { t: 71, p: [85.6, 6.4, 50], l: [85, 2.4, 40.5], drift: 0.004, blend: 0.05 }, // dashboard close-up (cut)
  { t: 78, follow: [16, 44, -18], blend: 0.05 }, // cut: the afternoon boarding close-up covers it
  { t: 84.5, p: [-40.5, 24, -2.5], l: [-43, 0, 6.8], drift: 0.006 },
  { t: 90, p: [-45, 17, 30], l: [-44.5, 0, 13], drift: 0.008 },
  { t: 101, p: [10, 120, 95], l: [10, 0, 0], drift: 0 },
  { t: 112, p: [-10, 95, 120], l: [0, 0, 5], drift: 0, blend: 2.2 },
];
const BLEND = 2.6;

// Close-ups for the beats added on the 201 s timeline (timeline time). Each one blends over the base
// camera with a smooth in/out, so the original choreography underneath stays untouched.
const OVERLAYS = [
  {t0:176,t1:201,fin:5,fout:2.5,p:[98,330,65],l:[34,0,-40],drift:.021,t:176},
  { t0: 23.6, t1: 29.4, fin: 1.4, fout: 1.2, p: [-44.2, 6.6, 12.4], l: [-40.9, 1.5, 3.8] },   // card tap: boarding
  { t0: 34.0, t1: 43.6, fin: 2.0, fout: 1.6, follow: [-9, 24, -12] },                         // live trip: closer chase
  { t0: 52.4, t1: 56.2, fin: 1.0, fout: 1.2, p: [56.0, 2.9, 11.5], l: [58.4, 1.5, 3.6] },      // card tap: getting off
  { t0: 96.6, t1: 101.6, fin: 1.2, fout: 1.0, p: [96.2, 7.4, 21.4], l: [103, 1.35, 24.6] },    // canteen face check-in
  { t0: 109.2, t1: 118, fin: 1.0, fout: 1.4, p: [83.0, 7.8, 53.8], l: [87.4, 2.1, 41.2] },     // school office: admin + wall screen
  { t0: 140, t1: 144.2, fin: 0.05, fout: 1.0, p: [50.6, 2.9, 11.5], l: [53.0, 1.5, 3.6] },     // card tap: afternoon boarding
  { t0: 150.8, t1: 154.8, fin: 1.0, fout: 1.0, p: [-48.6, 6.6, 12.6], l: [-45.3, 1.5, 3.8] },  // card tap: getting off at home
];

export const AREA_POSES = {
  overview: { p: [-10, 110, 120], l: [0, 0, 5] },
  home: { p: [-45, 17, 30], l: [-44.5, 0, 13], roofs: ['quanHome'] },
  route: { follow: [-16, 44, -18] },
  yard: { p: [76, 40, -26], l: [74, 0, 26] },
  classroom: { p: [48, 21, 50], l: [48, 0, 33], roofs: ['classroom'] },
  canteen: { p: [96, 21, 45], l: [96, 0, 27], roofs: ['canteen'] },
  health: { p: [68, 17, 55], l: [68.5, 0, 39], roofs: ['health'] },
  office: { p: [85, 15, 60], l: [85, 0.5, 43.5], roofs: ['office'] },
};

const v = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const smooth = (k) => k*k*k*(k*(6*k-15)+10);

function resolve(key, t, bus) {
  if (key.glide) {
    const g = key.glide, k = smooth(Math.max(0, Math.min(1, (t - g.t0) / (g.t1 - g.t0))));
    const l = new THREE.Vector3(g.from[0] + (g.to[0] - g.from[0]) * k, 0, g.from[1] + (g.to[1] - g.from[1]) * k);
    const p = l.clone().add(v(key.off));
    if (key.lead) l.add(v(key.lead)); // aim past the subject so it sits left of the HUD panels
    return { p, l };
  }
  if (key.follow) {
    const l = bus.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    return { p: l.clone().add(v(key.follow)), l };
  }
  const l = v(key.l), p = v(key.p);
  const ang = (key.drift || 0) * (t - key.t);
  if (ang) {
    const d = p.clone().sub(l); d.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang); p.copy(l).add(d);
  }
  return { p, l };
}

export function timelinePose(T, bus) {
  const base = scenePose(sceneT(T), bus);
  for (const o of OVERLAYS) {
    if (T <= o.t0 || T >= o.t1) continue;
    const w = smooth(Math.min(1, (T - o.t0) / Math.max(1.2,o.fin), (o.t1 - T) / Math.max(1.2,o.fout)));
    const a = resolve(o, T, bus);
    base.p.lerp(a.p, w); base.l.lerp(a.l, w);
  }
  return base;
}

function scenePose(t, bus) {
  let i = 0;
  while (i < KEYS.length - 1 && KEYS[i + 1].t <= t) i++;
  const cur = resolve(KEYS[i], t, bus);
  const blend = KEYS[i].blend || BLEND;
  if (i > 0 && t - KEYS[i].t < blend) {
    const prev = resolve(KEYS[i - 1], t, bus);
    const k = smooth((t - KEYS[i].t) / blend);
    const distance = prev.p.distanceTo(cur.p);
    prev.p.lerp(cur.p,k);
    if(distance>40) prev.p.y += Math.sin(Math.PI*k)*distance*.25;
    return { p: prev.p, l: prev.l.lerp(cur.l, k) };
  }
  return cur;
}

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.az = 0; this.el = 0; this.zoom = 1; // live offsets
    this.area = null; this.areaBlend = 0; // 0 = timeline, 1 = area pose
    this.pose = null;
  }
  // dtReal: wall-clock seconds (for smoothing live input). In film mode pass dtReal = null.
  update(t, bus, dtReal) {
    let pose = timelinePose(t, bus);
    if (dtReal !== null) {
      const target = this.area ? 1 : 0;
      this.areaBlend += (target - this.areaBlend) * Math.min(1, dtReal * 2.2);
      if (this.area) this._lastArea = this.area;
      const ap = this._lastArea && AREA_POSES[this._lastArea];
      if (ap && this.areaBlend > 0.001) {
        const a = resolve(ap, sceneT(t), bus);
        const k = smooth(this.areaBlend);
        pose = { p: pose.p.lerp(a.p, k), l: pose.l.lerp(a.l, k) };
      }
      // live orbit / zoom around the look-at point
      const d = pose.p.clone().sub(pose.l);
      const r = d.length() * this.zoom;
      const sph = new THREE.Spherical().setFromVector3(d);
      sph.theta += this.az;
      sph.phi = THREE.MathUtils.clamp(sph.phi - this.el, 0.12, 1.45);
      sph.radius = THREE.MathUtils.clamp(r, 6, 550);
      pose.p = pose.l.clone().add(new THREE.Vector3().setFromSpherical(sph));
      // smooth the final camera a little for a game-like feel
      if (this.pose) {
        const k = Math.min(1, dtReal * 6);
        this.pose.p.lerp(pose.p, k); this.pose.l.lerp(pose.l, k);
        pose = this.pose;
      }
    }
    this.pose = { p: pose.p.clone(), l: pose.l.clone() };
    this.camera.position.copy(this.pose.p);
    this.camera.lookAt(this.pose.l);
  }
  roofsOpen() {
    return this.area && AREA_POSES[this.area] ? AREA_POSES[this.area].roofs || [] : [];
  }
  reset() { this.az = 0; this.el = 0; this.zoom = 1; this.area = null; }
}

export { P };
