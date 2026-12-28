import {T, TAU} from './elements.js';
import {sim, shade} from './similarity.js';
import {colv, fam} from './colour.js';
import {S} from './state.js';
import {fall, G, bend, ends, at, frame} from './layout.js';

export const cam = (az, el) => {
  const c = Math.cos(az),
    s = Math.sin(az),
    C = Math.cos(el),
    K = Math.sin(el);
  return {d: [C * c, C * s, K], r: [-s, c, 0], u: [-K * c, -K * s, C]};
};
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Ray against every ribbon wall. Blocking test, or the nearest hit when picking, up to a camera at `eye`
export function cast(p, d, pick, eye = 1e9) {
  let bt = pick ? -1e9 : 0.02,
    hit = null;
  const a = d[0] * d[0] + d[1] * d[1],
    h = S.h / 2;
  const test = (g, t, u) => {
    if (t <= bt || t > eye || u < 0 || u > 1 || Math.abs(p[2] + t * d[2] - g.z + fall(g, u)) >= h) return false;
    const e = g.tiles[Math.min(g.n - 1, Math.floor(u * g.n))];
    if (!e) return false;
    if (pick) {
      bt = t;
      hit = T[e - 1];
    }
    return true;
  };
  for (const g of G) {
    const s = g.shape;
    if (g.line) {
      const ex = s[2] - s[0],
        ey = s[3] - s[1],
        D = d[0] * ey - d[1] * ex;
      if (Math.abs(D) < 1e-9) continue;
      const wx = s[0] - p[0],
        wy = s[1] - p[1];
      if (test(g, (wx * ey - wy * ex) / D, (wx * d[1] - wy * d[0]) / D) && !pick) return true;
      continue;
    }
    // Stalled dive loop. Skip it if the ray is above or below it all the way across its bounding circle. It is convex, so distance from
    // the ray's line peaks at the two points (e) whose heading is parallel to the ray, and changes sign once between them on each side
    if (g.cv) {
      const n = g.n,
        x = p[0] - g.cv * g.path.c * n,
        y = p[1],
        b = x * d[0] + y * d[1],
        q = b * b - a * (x * x + y * y - (g.path.r * n) ** 2);
      if (q < 0) continue;
      const r = Math.sqrt(q),
        z1 = p[2] + ((-b - r) / a) * d[2],
        z2 = p[2] + ((-b + r) / a) * d[2];
      if (Math.max(z1, z2) < g.z - g.drop - h || Math.min(z1, z2) > g.z + h) continue;
      const X = p[1] / n,
        Y = (g.cv * p[0]) / n,
        dx = d[1],
        dy = g.cv * d[0],
        off = u => dx * (bend(g.path, u, 1) - Y) - dy * (bend(g.path, u, 0) - X),
        e = ends(g.path, d, g.cv),
        f1 = off(e[0]),
        f2 = off(e[1]);
      if (f1 * f2 >= 0) continue;
      for (const k of [0, 1]) {
        let lo = k ? e[1] : e[0],
          hi = k ? e[0] + 1 : e[1],
          fl = k ? f2 : f1,
          fh = k ? f1 : f2,
          u;
        for (let i = 0, was = 0; i < 30; i++) {
          u = lo + ((hi - lo) * fl) / (fl - fh);
          const f = off(u % 1);
          if (Math.abs(f) < 1e-7) break;
          if (f * fl > 0) {
            lo = u;
            fl = f;
            if (was == 1) fh /= 2;
            was = 1;
          } else {
            hi = u;
            fh = f;
            if (was == 2) fl /= 2;
            was = 2;
          }
        }
        u %= 1;
        if (test(g, ((dx * (bend(g.path, u, 0) - X) + dy * (bend(g.path, u, 1) - Y)) * n) / a, u) && !pick) return true;
      }
      continue;
    }
    const x = p[0] - s[0],
      y = p[1] - s[1],
      b = x * d[0] + y * d[1],
      q = b * b - a * (x * x + y * y - s[2] * s[2]);
    if (q < 0) continue;
    const r = Math.sqrt(q);
    for (const t of [(-b - r) / a, (-b + r) / a]) {
      if (t <= bt) continue;
      const z = p[2] + t * d[2];
      if (z > g.z + h || z < g.z - g.drop - h) continue;
      let f = (Math.atan2(y + t * d[1], x + t * d[0]) - s[3]) * Math.sign(s[4]);
      f = ((f % TAU) + TAU) % TAU;
      if (test(g, t, f / Math.abs(s[4])) && !pick) return true;
    }
  }
  return hit;
}
// Points covering a tile's lettering (c) and just its symbol (p), which sits in the lower half. Sizes match the lettering: capped by the ribbon's height, and by the tile on tight loops
const letters = t => {
  const g = t.g,
    s = g.shape,
    ang = g.line ? 0 : Math.abs(s[4]) / g.n,
    wd = (g.line ? Math.hypot(s[2] - s[0], s[3] - s[1]) : Math.abs(s[4]) * s[2]) / g.n,
    q = Math.min(S.h, ang > 1.6 && s[2] < 0.5 ? 0.62 : 0.95),
    m = (t.i + 0.5) / g.n;
  const pt = ([u, v]) => {
    const p = at(g, m + (u * q) / wd / g.n);
    p[2] += v * q;
    return p;
  };
  return {
    n: frame(g, m)[0],
    c: [
      [0, 0],
      [-0.3, -0.34],
      [0.3, -0.34],
      [-0.3, 0.25],
      [0.3, 0.25],
    ].map(pt),
    p: [-0.3, 0.3, -0.1, 0.1].flatMap(u => [-0.34, -0.02, -0.18].map(v => pt([u, v]))),
  };
};
// How squarely a tile faces the camera (EDGE to 1), or 0 if it is turned more than about 73 degrees away or over a quarter of its symbol is covered.
// Both limits were set by reading screenshots and comparing. rough: check half the points, for searching
const EDGE = 0.285;
function readable(t, d, rough) {
  const {n, p} = (t.pts ||= letters(t)),
    face = Math.abs(n[0] * d[0] + n[1] * d[1]);
  if (face < EDGE) return 0;
  let hid = 0;
  for (let i = 0, k = rough ? 2 : 1; i < 12; i += k) if (cast(p[i], d) && (hid += k) > 3) return 0;
  return face;
}
// The same for a tile in plain view, number and all. Best angle counts these twice, or it would pick crowded views for the sake of a few slivers
function clear(t, d) {
  const {n, c} = (t.pts ||= letters(t)),
    face = Math.abs(n[0] * d[0] + n[1] * d[1]);
  return face < 0.35 || c.some(q => cast(q, d)) ? 0 : face;
}
export const score = (az, el) => {
  const d = cam(az, el).d;
  let n = 0;
  for (const t of T) {
    t.vis = readable(t, d);
    n += t.vis ? 1 : 0;
  }
  return n;
};
export const ranked = () =>
  T.filter(t => t.Z != S.sel)
    .map(t => [t.Z, sim(S.sel, t.Z)])
    .filter(x => x[1] != null)
    .sort((a, b) => b[1] - a[1]);
// How many elements share the eighth place, when they don't all fit in the list. Which of them get in is then arbitrary: it goes by atomic number
export const tied = (a = ranked()) =>
  a[8] && a[7][1] - a[8][1] < 1e-9 ? a.filter(x => Math.abs(x[1] - a[7][1]) < 1e-9).length : 0;
// Brightness can't say which tiles are the closest, so they are outlined too: the same eight as in the list, less any poor matches.
// If the eighth place is tied, all that share it are outlined, or none of them if that is most of the table
export const kin = () => {
  if (!S.sel || colv()) return new Set();
  const a = ranked(),
    n = tied(a),
    e = a[7]?.[1] + (n > a.length / 2 ? 1e-9 : -1e-9);
  return new Set(a.filter((x, i) => x[1] >= 0.3 && (n ? x[1] > e : i < 8)).map(x => x[0]));
};
export const closest = () =>
  !S.sel
    ? []
    : colv()
      ? T.filter(t => t.Z != S.sel && fam(t)).map(t => t.Z)
      : ranked()
          .slice(0, 8)
          .map(x => x[0]);
// Best view. With a selection: that tile must be readable, square-on if possible, then show as many of its closest (or its column) as possible, then the rest by similarity
export function best() {
  const sel = S.sel ? T[S.sel - 1] : null,
    G = Math.PI / 180,
    top = new Set(closest()),
    w = T.map(t => (!sel ? 1 : 0.1 * (colv() ? 0.1 : shade(sim(S.sel, t.Z) ?? 0) ** 2)));
  const val = (a, e, min, rough) => {
    const d = cam(a, e).d;
    let f = 0;
    if (sel) {
      f = readable(sel, d);
      if (f < min || (min > 0.5 && !clear(sel, d))) return -1;
    }
    let n = 3 * f;
    T.forEach((t, i) => {
      const c = clear(t, d),
        v = c || readable(t, d, rough),
        k = c ? 2 : 1;
      if (v) n += k * (w[i] * (sel ? v : 1) + (top.has(t.Z) ? 1 : 0));
    });
    return n;
  };
  for (const min of sel ? [0.7, EDGE] : [0]) {
    let m = [-1];
    const go = (a, e, rough) => {
      const n = val(a, e, min, rough);
      if (n > m[0]) m = [n, a, e];
    };
    for (let e = sel ? -75 : 0; e <= 75; e += 7.5) for (let a = 0; a < 360; a += 12) go(a * G, e * G, 1);
    if (m[0] >= 0) {
      const [, a, e] = m;
      m = [val(a, e, min), a, e];
      for (let x = -8; x <= 8; x += 4)
        for (let y = -5; y <= 5; y += 2.5) go(a + x * G, Math.max(-85 * G, Math.min(85 * G, e + y * G)));
      return m;
    }
  }
  return null;
}
