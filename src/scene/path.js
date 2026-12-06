import * as THREE from 'three';

// Polyline with rounded corners, arc-length parameterised. Points are [x, z].
export class RoutePath {
  constructor(points, radius = 4, y = 0) {
    this.pts = roundCorners(points, radius).map(([x, z]) => new THREE.Vector3(x, y, z));
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.length = this.cum[this.cum.length - 1];
  }
  // position + heading (radians around y, 0 = +x) at distance s
  at(s) {
    s = Math.max(0, Math.min(this.length, s));
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    const a = this.pts[i - 1], b = this.pts[i];
    const seg = this.cum[i] - this.cum[i - 1] || 1;
    const k = (s - this.cum[i - 1]) / seg;
    const pos = new THREE.Vector3().lerpVectors(a, b, k);
    const heading = Math.atan2(-(b.z - a.z), b.x - a.x);
    return { pos, heading };
  }
  // distance along path closest to [x, z]
  project([x, z]) {
    let best = 0, bestD = Infinity;
    for (let s = 0; s <= this.length; s += 0.25) {
      const p = this.at(s).pos; const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }
}

function roundCorners(points, r) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, pz] = points[i - 1], [cx, cz] = points[i], [nx, nz] = points[i + 1];
    const d1 = Math.hypot(cx - px, cz - pz), d2 = Math.hypot(nx - cx, nz - cz);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const ax = cx + ((px - cx) / d1) * rr, az = cz + ((pz - cz) / d1) * rr;
    const bx = cx + ((nx - cx) / d2) * rr, bz = cz + ((nz - cz) / d2) * rr;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8; // quadratic bezier a -> c -> b
      const x = (1 - u) ** 2 * ax + 2 * (1 - u) * u * cx + u * u * bx;
      const z = (1 - u) ** 2 * az + 2 * (1 - u) * u * cz + u * u * bz;
      out.push([x, z]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

// Piecewise schedule: [[t0, t1, s0, s1, ease]] -> value at t
export function schedule(keys, t) {
  if (t <= keys[0][0]) return keys[0][2];
  for (const [t0, t1, s0, s1, ease] of keys) {
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / (t1 - t0 || 1);
      return s0 + (s1 - s0) * EASE[ease || 'linear'](k);
    }
  }
  return keys[keys.length - 1][3];
}

export const EASE = {
  linear: (k) => k,
  inout: (k) => k * k * (3 - 2 * k),
  in: (k) => k * k,
  out: (k) => 1 - (1 - k) * (1 - k),
};

// Track for characters: [[t, x, z, visible]] -> {x, z, visible, moving, heading}
export function track(keys, t) {
  if (t <= keys[0][0]) return pose(keys[0], keys[1] || keys[0], 0, false);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a[0] && t < b[0]) {
      const k = (t - a[0]) / (b[0] - a[0] || 1);
      return pose(a, b, k, true);
    }
  }
  const last = keys[keys.length - 1];
  return { x: last[1], z: last[2], visible: last[3] !== false, moving: false, heading: last[4] ?? null };
}
function pose(a, b, k, inside) {
  const x = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
  const moving = inside && (Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) > 0.05) && a[3] !== false;
  const heading = moving ? Math.atan2(-(b[2] - a[2]), b[1] - a[1]) : (a[4] ?? null);
  return { x, z, visible: a[3] !== false, moving, heading };
}
