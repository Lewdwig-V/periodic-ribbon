import {T, vd, oxd} from './elements.js';
import {PD, XL} from './data.js';
import {S} from './state.js';

// Three axes. Electronegativity and ionisation energy are near-duplicates (r = 0.91), so they share one weight, as do valence and oxidation states
// Colours are light primaries: they add up to neutral, so an even balance is the white point
export const AX = [
  ['Bonding', 'outer electrons, oxidation states', [22, 160, 133]],
  ['Electron hold', 'electronegativity, ionisation energy', [224, 118, 26]],
  ['Size', 'ionic radius', [128, 103, 224]],
];
// Squared gap per property: valence, oxidation states, electronegativity, ionisation energy, radius. Null when both electronegativity and radius are missing.
// Radii are compared at every charge the pair share, and at their usual charges only if they share none. Noble gases form no simple ions, so their size
// counts as far from everyone else's; any other missing radius counts as a typical gap of 1. A missing electronegativity borrows the ionisation energy gap
// Sizes are compared by ratio: 0.1 Å matters far more to Be2+ than to I-
const ln = (p, q) => Math.abs(Math.log(p) - Math.log(q)) / 0.35;
export const shared = (a, b) =>
  Object.keys(a[6])
    .filter(k => k in b[6])
    .map(Number)
    .sort((x, y) => x - y);
// Growth from the element above: same block, same position, one period up. Mean radius ratio over the charges both share, less 1
export const above = t => T.find(u => u.b.l == t.b.l && u.b.per == t.b.per - 1 && u.q == t.q);
T.forEach(t => {
  const r = PD[t.Z - 1],
    u = above(t),
    a = u && PD[u.Z - 1];
  if (!r) return;
  const k = a ? shared(a, r) : [];
  r[10] = k.length ? k.reduce((n, q) => n + r[6][q] / a[6][q], 0) / k.length - 1 : null;
});
export function parts(x, y) {
  const a = PD[x - 1],
    b = PD[y - 1],
    sq = v => v * v;
  if (!a || !b) return null;
  const p = a[4][0] === 0,
    q = b[4][0] === 0,
    k = shared(a, b);
  for (const e of [a, b]) if (e[4][0] !== 0 && e[0] == null && e[1] == null) return null;
  const ie = sq((a[3] - b[3]) / 2.8);
  return [
    sq(vd(a[9], b[9])),
    sq(oxd(a[4], b[4]) / 1.8),
    a[0] == null || b[0] == null ? ie : sq((a[0] - b[0]) / 0.6),
    ie,
    p && q
      ? 0
      : p || q
        ? 4
        : k.length
          ? k.reduce((s, c) => s + sq(ln(a[6][c], b[6][c])), 0) / k.length
          : a[1] == null || b[1] == null
            ? 1
            : sq(ln(a[1], b[1])),
  ];
}
export const gaps = (x, y) => {
  const p = parts(x, y);
  return p && [(p[0] + p[1]) / 2, (p[2] + p[3]) / 2, p[4]];
};
// Scores are percentiles: the share of all comparable pairs that are further apart, so 0.5 is a typical pair. Null when there is too little data
const pairs = f => {
  const o = [];
  for (let a = 1; a < 103; a++)
    for (let b = a + 1; b < 104; b++) {
      const v = f(a, b);
      if (v != null) o.push(v);
    }
  return o;
};
const cut = (o, d, eq) => {
  let l = 0,
    h = o.length;
  while (l < h) {
    const m = (l + h) >> 1;
    if (o[m] < d || (eq && o[m] == d)) l = m + 1;
    else h = m;
  }
  return l;
};
const pctl = (o, d) => 1 - (cut(o, d, false) + cut(o, d, true)) / 2 / o.length;
const wsum = g => g[0] * S.w[0] + g[1] * S.w[1] + g[2] * S.w[2],
  GAPS = pairs(gaps);
let distKey = '',
  dist = [];
const dists = () => {
  const k = S.w.join();
  if (k != distKey) {
    distKey = k;
    dist = Float64Array.from(GAPS, wsum).sort();
  }
  return dist;
};
export const alike = (x, y) => {
  if (!PD[x - 1] || !PD[y - 1]) return null;
  if (x == y) return 1;
  const g = gaps(x, y);
  return g && pctl(dists(), wsum(g));
};
export const steps = (x, y) => (PD[x - 1] && PD[y - 1] ? Math.abs(PD[x - 1][5] - PD[y - 1][5]) : null),
  STEPS = Float64Array.from(pairs(steps)).sort();
export const pettifor = (x, y) => {
  const d = steps(x, y);
  return d == null ? null : d ? pctl(STEPS, d) : 1;
};
export const sim = (x, y) => (S.view == 'pet' ? pettifor(x, y) : alike(x, y));
// Which element is closest to x at each balance: convex polygons in weight space, found by clipping the triangle. Slivers under `least` of the area are
// dropped and their space goes to the neighbours. Vertices are weights [bonding, hold, size]
const polyArea = p => {
  let A = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    A += a[1] * b[2] - b[1] * a[2];
  });
  return Math.abs(A);
};
export function regions(x, least = 0.005) {
  let c = T.filter(t => t.Z != x)
      .map(t => [t.Z, gaps(x, t.Z)])
      .filter(q => q[1]),
    out;
  for (let pass = 0; pass < 2; pass++) {
    out = [];
    for (const [z, g] of c) {
      let p = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      for (const [y, h] of c) {
        if (y == z || !p.length) continue;
        const n = g.map((v, i) => v - h[i]);
        if (n.every(v => Math.abs(v) < 1e-12)) {
          if (y < z) p = [];
          continue;
        }
        const f = w => w[0] * n[0] + w[1] * n[1] + w[2] * n[2],
          q = [];
        p.forEach((a, i) => {
          const b = p[(i + 1) % p.length],
            u = f(a),
            v = f(b);
          if (u <= 0) q.push(a);
          if ((u < 0 && v > 0) || (u > 0 && v < 0)) q.push(a.map((m, k) => m + ((b[k] - m) * u) / (u - v)));
        });
        p = q;
      }
      const A = polyArea(p);
      if (A > least) out.push({z, area: A, p});
    }
    c = c.filter(q => out.some(r => r.z == q[0]));
  }
  return out;
}
// Close pairs [Z1, Z2, steps apart on Pettifor's line], for auditing it. XL: strongest same-charge substitutions in crystals
export const LONG = 25,
  link = (a, b) => (PD[a - 1][5] < PD[b - 1][5] ? [a, b, steps(a, b)] : [b, a, steps(a, b)]);
export function links(src) {
  if (src == 'xtal') return XL.pairs.map(p => link(...p));
  const o = [];
  for (let a = 1; a < 103; a++)
    for (let b = a + 1; b < 104; b++) {
      const v = alike(a, b);
      if (v >= 0.95) o.push([v, ...link(a, b)]);
    }
  return o.sort((p, q) => q[0] - p[0]).map(p => p.slice(1));
}
// Pettifor's line bent round a circle, open at the top between its two ends. A link dips inward and follows the scale, never crossing the opening,
// and dips further the more steps it spans. Path length therefore grows with every step, which straight chords can't do past halfway round
export const RR = 146,
  ringA = p => ((-70 + ((p - 1) / 102) * 320) * Math.PI) / 180,
  ringP = (p, r) => {
    const a = ringA(p);
    return [200 + r * Math.cos(a), 200 + r * Math.sin(a)];
  };
export const dip = n => 0.62 * RR * (n / 102) ** 0.6;
export function route(p, q) {
  const n = Math.abs(q - p),
    m = Math.max(14, Math.ceil(n * 1.2)),
    o = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m;
    o.push(ringP(p + (q - p) * t, RR - dip(n) * (1 - Math.abs(2 * t - 1) ** 5)));
  }
  return o;
}
// Which score rates a pair much higher, if either: 'pet', 'sim' or ''
export const split = (x, y) => {
  const a = alike(x, y),
    b = pettifor(x, y);
  return a == null || b == null || Math.abs(a - b) < 0.3 ? '' : a < b ? 'pet' : 'sim';
};
// Weighs tiles when choosing the best angle: spreads out the top of the scale, where the interesting pairs are
export const shade = v => v ** 3,
  pct = v => Math.min(99, Math.round(v * 100));
// Mean score of elements stacked directly above one another in this layout
export function stacked() {
  const c = {};
  let s = 0,
    n = 0;
  for (const t of T) {
    const p = c[t.col];
    if (p) {
      const v = alike(p, t.Z);
      if (v != null) {
        s += v;
        n++;
      }
    }
    c[t.col] = t.Z;
  }
  return s / n;
}
