import {TAU, B, T} from './elements.js';
import {S, bends} from './state.js';

export let Zt,
  cx0,
  cy0,
  bw,
  hull = [],
  G = [];
// Stalled dive loops, all of length 1. A track is a list of [along the spine, out from it, heading] at even steps, BN of them to a loop. Where one meets another
// they head the same way and curve the same, so nothing jumps
export const BN = 512;
// Follows a track of curvature k(distance, x, y, heading) for n steps, starting at the origin with heading h
const trace = (h, n, k) => {
    const o = [[0, 0, h]],
      d = 1 / BN;
    for (let i = 0, x = 0, y = 0; i < n; i++) {
      const m = h + (k(i * d, x, y, h) * d) / 2;
      h += k((i + 0.5) * d, x + (Math.cos(h) * d) / 2, y + (Math.sin(h) * d) / 2, m) * d;
      x += Math.cos(m) * d;
      y += Math.sin(m) * d;
      o.push([x, y, h]);
    }
    return o;
  },
  // Spreads the last trace of rounding along a track, so that it ends exactly over its start, with heading h, and at height y if that is given
  close = (o, h, y) => {
    const n = o.length - 1,
      e = o[n],
      off = [e[0], y == null ? 0 : e[1] - y, e[2] - h];
    return o.map((p, i) => p.map((v, j) => v - (off[j] * i) / n));
  },
  // The two numbers for which miss() is [0, 0], by Newton's method
  solve = (v, miss) => {
    for (let i = 0; i < 10; i++) {
      const e = 1e-5,
        [p, q] = miss(...v),
        [a, b] = miss(v[0] + e, v[1]).map((m, i) => (m - [p, q][i]) / e),
        [c, d] = miss(v[0], v[1] + e).map((m, i) => (m - [p, q][i]) / e),
        z = a * d - b * c;
      v = [v[0] - (p * d - q * c) / z, v[1] - (q * a - p * b) / z];
    }
    return v;
  },
  HALF = BN / 2,
  // A whole loop from its first half, by reflection
  mirror = half =>
    Array.from({length: BN + 1}, (_, i) => {
      if (i <= HALF) return half[i];
      const [x, y, h] = half[BN - i];
      return [-x, y, TAU - h];
    });
// The teardrop, for a loop with its neighbours on the other side: the ribbon crosses the spine from one to the next. It is the track a train would need if everything
// were pulled towards the axis, with the same pull at any distance, and it left the spine at speed 1. What the riders feel, in g, climbs from nothing over the
// first RAMP of the loop to FELT, and lets go again between HOLD and FLOAT. From there over the top they feel nothing at all, so the track is the curve of free fall.
// LEAVE, the angle to the spine it leaves at, and PULL, the strength of the pull, are whatever makes it reach the top heading straight back and right over its start
const RAMP = 0.08,
  FELT = 2.2,
  HOLD = 0.18,
  FLOAT = 0.38,
  [TEAR, LEAVE, PULL] = (() => {
    const run = (leave, pull) =>
        trace(leave, HALF, (s, x, y, h) => {
          const r = Math.hypot(x, y),
            k = Math.min(1, Math.max(0, (s - HOLD) / (FLOAT - HOLD))),
            felt = FELT * Math.min(1, s / RAMP) * (1 - k * k * (3 - 2 * k)),
            across = r && (y * Math.cos(h) - x * Math.sin(h)) / r; // the part of the pull that is across the track
          return (pull * (felt - across)) / (1 - 2 * pull * r);
        }),
      v = solve([0.6, 1.2], (a, b) => {
        const e = run(a, b)[HALF];
        return [e[0], e[2] - Math.PI];
      });
    return [mirror(close(run(...v), Math.PI)), ...v];
  })();
export {LEAVE, PULL};
// The same teardrop for n tiles, but with the next loop on the same side. There is nothing to cross over to, so it rounds the corner at the spine: it leaves the teardrop
// for the last stretch and ends INSIDE tiles short of the spine, heading along it, half way round a bend of curvature BEND (in tiles). The next loop takes the bend
// from there, by reflection. How long the stretch is, and how much bigger the teardrop, are whatever makes the two ends meet
const INSIDE = 0.05,
  BEND = 4.5,
  corner = n => {
    const at = (u, j) => {
        const i = Math.min(BN - 1, Math.max(0, Math.floor(u * BN)));
        return TEAR[i][j] + (TEAR[i + 1][j] - TEAR[i][j]) * Math.min(1, Math.max(0, u * BN - i));
      },
      curve = u => ((at(u + 1 / BN, 2) - at(u - 1 / BN, 2)) * BN) / 2,
      run = (size, reach) => {
        const from = 1 - reach / n,
          a = curve(from / size) / size,
          b = BEND * n,
          // Whatever turning is left to do, spread over the stretch on top of a steady change from a to b
          more = 6 * (((TAU - at(from / size, 2)) * n) / reach - (a + b) / 2);
        return trace(LEAVE, BN, s => {
          const k = (s - from) / (1 - from);
          return k < 0 ? curve(s / size) / size : a + (b - a) * k + more * k * (1 - k);
        });
      };
    return close(
      run(
        ...solve([1 + 0.02 / n, 0.18], (size, reach) => {
          const e = run(size, reach)[BN];
          return [e[0], e[1] - INSIDE / n];
        }),
      ),
      TAU,
      INSIDE / n,
    );
  },
  back = rows => rows.map(([x, y, h]) => [-x, y, TAU - h]).reverse();
// The arch, for Nested loops, where they are all on the same side and have to lie along the spine: a round top, legs near enough upright, and a little taller than it
// is wide. Both ends meet, so the base has to fit under the dome, which makes the pull-up the tightest part. The parabola over the top covers slopes up to STEEP,
// and its curvature there is held until the leg, easing off over EASE. FOOT is the length of the pull-up, a clothoid whose curvature climbs from 0 at the spine
// and lets go over the last RISE of it. The top is as tight as makes the loop close
const STEEP = Math.PI / 6,
  EASE = 0.05,
  FOOT = 0.21,
  RISE = 0.35,
  ARCH = (() => {
    const run = top => {
      const t = Math.tan(STEEP),
        meet = top * Math.cos(STEEP) ** 3,
        a = (t / Math.cos(STEEP) + Math.asinh(t)) / 2 / top,
        b = a + (Math.PI / 2 - STEEP) / meet - EASE / 2,
        c = 0.5 - FOOT,
        d = c + FOOT * RISE,
        most = Math.PI / FOOT;
      // From the top outwards
      return trace(0, HALF, (s, x, y, h) =>
        s < a
          ? top * Math.cos(h) ** 3
          : s < b
            ? meet
            : s < c
              ? meet * Math.max(0, 1 - (s - b) / EASE)
              : s < d
                ? (most * (s - c)) / (d - c)
                : (most * (0.5 - s)) / (0.5 - d),
      );
    };
    let lo = 1,
      hi = 40;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (run(m)[HALF][0] > 0) lo = m;
      else hi = m;
    }
    const o = close(run(lo), Math.PI),
      deep = o[HALF][1];
    return mirror(o.map(([x, y, h]) => [x, deep - y, Math.PI - h]).reverse());
  })();
// With the centre (on the y axis) and radius of a circle round each
const path = rows => {
  const c = Math.max(...rows.map(p => p[1])) / 2;
  return {rows, c, r: Math.max(...rows.map(p => Math.hypot(p[0], p[1] - c)))};
};
const S2 = corner(2);
export const PATHS = {
  tear: path(TEAR),
  arch: path(ARCH),
  // Before another loop on the same side, and after one, by number of tiles. Only s loops come before one
  before: {2: path(S2)},
  after: {2: path(back(S2)), 10: path(back(corner(10)))},
};
// How far each row of a loop curling to side cv lies to one side of a line along d, and which rows lie least and most. The loop is convex, so between those two
// the distance only rises or only falls. Every ray in a view points the same way, so this is kept until the direction changes
let ED = [],
  EU = new Map();
export const aside = (path, d, cv) => {
  if (ED[0] != d[0] || ED[1] != d[1]) {
    ED = [d[0], d[1]];
    EU = new Map();
  }
  if (!EU.has(path)) EU.set(path, {});
  return (EU.get(path)[cv] ??= (() => {
    const w = new Float64Array(BN + 1);
    let least = 0,
      most = 0;
    for (let i = 0; i <= BN; i++) {
      w[i] = d[1] * path.rows[i][1] - cv * d[0] * path.rows[i][0];
      if (w[i] < w[least]) least = i;
      if (w[i] > w[most]) most = i;
    }
    return {w, least, most};
  })());
};
export const bend = (path, u, j) => {
  const f = Math.min(BN - 1e-9, Math.max(0, u * BN)),
    i = Math.floor(f),
    a = path.rows[i],
    b = path.rows[i + 1];
  return a[j] + (b[j] - a[j]) * (f - i);
};
// The ribbon is a list of segments: arcs [cx,cy,R,start,sweep] or lines [x0,y0,x1,y1], each holding equal slots of elements (0 = blank)
const loop = (n, cx, a0, sw = -TAU) => [cx, 0, n / TAU, a0, sw];
// Cloverleaf: every lobe touches a small central ring from outside, so the ribbon can run round the ring to any lobe without a kink.
// n is tiles per lobe, w their width. Lobes go clockwise in the order given, packed as tightly as the gap allows, which fixes the ring's radius
function clover(defs, turn, gap = 0.3) {
  const R = defs.map(d => (d.n * d.w) / TAU),
    need = r =>
      R.map((a, i) => {
        const b = R[(i + 1) % R.length],
          p = r + a,
          q = r + b;
        return Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - (a + b + gap) ** 2) / (2 * p * q))));
      });
  let lo = 0.05,
    hi = 5;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (need(m).reduce((x, y) => x + y) > TAU) lo = m;
    else hi = m;
  }
  const g = need(hi);
  let a = turn;
  return {
    r: hi,
    lobes: defs.map((d, i) => {
      const o = {...d, R: R[i], a};
      a -= g[i];
      return o;
    }),
  };
}
const FOUR = clover(
    [
      {id: 's', n: 2, w: 2},
      {id: 'f', n: 14, w: 1},
      {id: 'd', n: 10, w: 1},
      {id: 'p', n: 6, w: 1},
    ],
    0.4,
  ),
  THREE = clover(
    [
      {id: 'm', n: 8, w: 1},
      {id: 'f', n: 14, w: 1},
      {id: 'd', n: 10, w: 1},
    ],
    0.61,
  );
function track() {
  const g = [],
    put = (shape, tiles, drop, id, first = 0) =>
      g.push({shape, line: shape.length == 4, tiles, n: tiles.length, drop, id, first});
  const run = (z, n) => Array.from({length: n}, (_, i) => z + i);
  if (S.lay == 'sch') {
    // a: H He, groups 17-18. b: groups 1-3 and 14-16. c: ten from group 4 to 13. d: fourteen from Ce or Th. b, c, d touch at the origin, a and b on the far side
    const b = 6 / TAU,
      a = loop(2, 2 * b - 2 / TAU, 0),
      out = loop(6, b, 0, -Math.PI),
      back = loop(6, b, Math.PI, -Math.PI),
      c = loop(10, 10 / TAU, Math.PI),
      d = loop(14, 14 / TAU, Math.PI);
    let z = 1;
    [[], [], [], [c], [c], [d, c], [d, c]].forEach((mid, p) => {
      const q = S.mode == 'block' ? S.H / 4 : S.H / (1 + (p > 0) + mid.length),
        add = (sh, n, k, id) => {
          put(sh, run(z, n), q * k, id);
          z += n;
        };
      if (p) add(out, 3, 0.5, 'b1');
      for (const m of mid) add(m, m == c ? 10 : 14, 1, m == c ? 'c' : 'd');
      if (p) add(back, 3, 0.5, 'b2');
      add(a, 2, 1, 'a');
    });
    return g;
  }
  if (S.lay == 'cro') {
    // lobes of 7, joined by straight crossings of 3; al solves 1.5 tan(al) (pi + 2 al) = 7
    const al = 0.7812,
      r = 1.5 * Math.tan(al),
      c = 1.5 / Math.cos(al),
      sw = Math.PI + 2 * al,
      u = 1.5 * Math.cos(al),
      v = 1.5 * Math.sin(al),
      q = S.H / 40;
    const right = [c, 0, r, Math.PI / 2 + al, -sw],
      left = [-c, 0, r, Math.PI / 2 - al, sw],
      LR = [-u, -v, u, v],
      RL = [u, -v, -u, v];
    const lobe = (rt, t) => put(rt ? right : left, t, 7 * q, rt ? 'R' : 'L'),
      cross = (rt, t) => put(rt ? LR : RL, t, 3 * q, 'x');
    put([-c, 0, r, Math.PI / 2 - al + (sw * 6) / 7, sw / 7], [1], q, 'L', 6);
    cross(1, [0, 2, 0]);
    lobe(1, run(3, 7));
    cross(0, [0, 10, 0]);
    lobe(0, run(11, 7));
    cross(1, [0, 18, 0]);
    for (const z of [19, 37]) {
      lobe(1, run(z, 7));
      cross(0, run(z + 7, 3));
      lobe(0, run(z + 10, 7));
      cross(1, [0, z + 17, 0]);
    }
    for (const z of [55, 87]) {
      lobe(1, run(z, 7));
      cross(0, run(z + 7, 3));
      lobe(0, run(z + 10, 7));
      cross(1, [0, 0, 0]);
      lobe(1, [0, 0, 0, ...run(z + 17, 4)]);
      cross(0, run(z + 21, 3));
      lobe(0, run(z + 24, 7));
      if (z == 55) cross(1, [0, 86, 0]);
      else cross(1, [0, 118]);
    }
    const e = g[g.length - 1];
    e.shape = [-u, -v, -u + (2 * u * 2) / 3, -v + (2 * v * 2) / 3];
    e.drop = 2 * q;
    return g;
  }
  if (S.lay == 'four' || S.lay == 'three') {
    const c = S.lay == 'four' ? FOUR : THREE;
    let was = null;
    const lobe = (id, t, q, first = 0) => {
      const l = c.lobes.find(o => o.id == id);
      if (was != null && was != l.a) {
        const d = (((was - l.a) % TAU) + TAU) % TAU;
        put([0, 0, c.r, was, -d], Array(Math.max(1, Math.round(d * c.r))).fill(0), 0, 'ring');
      }
      was = l.a;
      put(
        [
          (c.r + l.R) * Math.cos(l.a),
          (c.r + l.R) * Math.sin(l.a),
          l.R,
          l.a + Math.PI + (TAU * first) / l.n,
          (TAU * t.length) / l.n,
        ],
        t,
        (q * t.length) / l.n,
        id,
        first,
      );
    };
    if (S.lay == 'four')
      for (const b of B) lobe('spdf'[b.l], run(b.z0 + 1, b.n), S.mode == 'block' ? S.H / 4 : S.H / b.k);
    else {
      const q = S.H / 4;
      lobe('m', run(1, 4), q, 4);
      for (const [z, n] of [
        [5, 0],
        [13, 0],
        [21, 10],
        [31, 0],
        [39, 10],
        [49, 0],
        [57, 14],
        [71, 10],
        [81, 0],
        [89, 14],
        [103, 10],
      ])
        lobe(n == 14 ? 'f' : n ? 'd' : 'm', run(z, n || 8), q);
      lobe('m', run(113, 6), q);
    }
    return g;
  }
  for (const b of B) {
    const L_ = S.lay == 'pair' && b.l % 2,
      rr = b.n / TAU;
    put(
      loop(b.n, S.lay == 'conc' ? 0 : L_ ? -rr : rr, L_ ? 0 : Math.PI, L_ ? TAU : -TAU),
      run(b.z0 + 1, b.n),
      S.mode == 'block' ? S.H / 4 : S.H / b.k,
      'spdf'[b.l],
    );
    if (bends()) g[g.length - 1].cv = L_ ? -1 : 1;
  }
  return g;
}
// Height lost by u. On stalled dive loops this is a quintic: slopes d0 and d1 at the ends are shared with the neighbours, and the vertical curvature there is 0
export const fall = (g, u) => {
  if (!g.cv) return g.drop * u;
  const a = u * u * u,
    b = a * u,
    c = b * u;
  return g.d0 * (u - 6 * a + 8 * b - 3 * c) + g.d1 * (7 * b - 4 * a - 3 * c) + g.drop * (10 * a - 15 * b + 6 * c);
};
export const at = (g, u) => {
  const p = g.shape,
    z = g.z - fall(g, u);
  if (g.cv) return [g.cv * g.n * bend(g.path, u, 1), g.n * bend(g.path, u, 0), z];
  if (g.line) return [p[0] + (p[2] - p[0]) * u, p[1] + (p[3] - p[1]) * u, z];
  const f = p[3] + p[4] * u;
  return [p[0] + p[2] * Math.cos(f), p[1] + p[2] * Math.sin(f), z];
};
// Outward normal and direction of travel
export const frame = (g, u) => {
  const p = g.shape;
  if (g.cv) {
    const h = bend(g.path, u, 2),
      c = Math.cos(h),
      s = Math.sin(h);
    return [
      [-g.cv * c, s],
      [g.cv * s, c],
    ];
  }
  if (g.line) {
    const x = p[2] - p[0],
      y = p[3] - p[1],
      l = Math.hypot(x, y);
    return [
      [y / l, -x / l],
      [x / l, y / l],
    ];
  }
  const f = p[3] + p[4] * u,
    c = Math.cos(f),
    s = Math.sin(f),
    k = Math.sign(p[4]);
  return [
    [c, s],
    [-s * k, c * k],
  ];
};
export function geom() {
  G = track();
  let z = 0;
  const x = [],
    y = [],
    zs = [];
  // Slope at a join is the harmonic mean of its neighbours', which keeps every block falling all the way down
  const lean = g => g.drop / g.n;
  G.forEach((g, i) => {
    if (g.cv) {
      const j = o => {
        const a = lean(g),
          b = o ? lean(o) : a;
        return ((2 * a * b) / (a + b)) * g.n;
      };
      g.d0 = j(G[i - 1]);
      g.d1 = j(G[i + 1]);
      // In Nested loops everything is on one side. In Paired lobes most joins change sides, and where one doesn't, the corner is rounded. Either way every loop
      // of a block is as good as the same shape as the others above and below it
      const same = o => o?.cv == g.cv;
      g.path =
        S.lay == 'nest'
          ? PATHS.arch
          : same(G[i + 1])
            ? PATHS.before[g.n]
            : same(G[i - 1])
              ? PATHS.after[g.n]
              : PATHS.tear;
    }
  });
  for (const g of G) {
    g.z = z;
    z -= g.drop;
    for (let i = 0; i <= 24; i++) {
      const p = at(g, i / 24);
      x.push(p[0]);
      y.push(p[1]);
      zs.push(p[2]);
    }
    g.tiles.forEach((e, i) => {
      if (e) {
        const t = T[e - 1];
        t.g = g;
        t.i = i;
        t.pts = null;
        t.col =
          g.id == 'x' && (g.n == 3 || e == 118) && i == 1
            ? 'axis'
            : g.id + (g.line ? g.shape[0] > 0 : '') + (i + g.first);
      }
    });
  }
  Zt = -z;
  const m = (v, f) => f(...v),
    a = m(x, Math.min),
    b = m(x, Math.max),
    c = m(y, Math.min),
    d = m(y, Math.max);
  cx0 = (a + b) / 2;
  cy0 = (c + d) / 2;
  hull = x.map((v, i) => [Math.hypot(v - cx0, y[i] - cy0), Math.abs(zs[i] + Zt / 2)]);
  bw = Math.max(...hull.map(q => q[0]));
}
geom();
