import {TAU, B, T} from './elements.js';
import {S, bends} from './state.js';

export let Zt,
  cx0,
  cy0,
  bw,
  hull = [],
  G = [];
// One stalled dive loop of length 1, leaving the origin along x and curling towards y: a clothoid pull-up, a straight leg, a dome with a parabola over the top,
// and the same again coming down. Its proportions follow a photograph of Hyperia, side on: a round top, legs near enough upright, and taller than it is wide.
// The real one's legs land well apart, but here both ends meet at the spine, so the base has to fit under the dome. That makes the pull-ups the tightest part.
// The parabola covers slopes up to STEEP, and its curvature there is held until the leg, easing off over EASE. PULL is the length of a pull-up, whose curvature
// climbs from 0 at the spine and lets go over the last RISE of it. The top is as tight as makes the loop close. Rows are [x, y, heading], evenly spaced along the loop
const BN = 512,
  STEEP = Math.PI / 6,
  EASE = 0.05,
  PULL = 0.21,
  RISE = 0.35,
  BEND = (() => {
    // Half a loop, outwards from the top: [x, distance below the top, heading], for curvature `top` at the very top
    const walk = top => {
      const t = Math.tan(STEEP),
        meet = top * Math.cos(STEEP) ** 3,
        a = (t / Math.cos(STEEP) + Math.asinh(t)) / 2 / top,
        b = a + (Math.PI / 2 - STEEP) / meet - EASE / 2,
        c = 0.5 - PULL,
        d = c + PULL * RISE,
        most = Math.PI / PULL,
        kap = (s, h) =>
          s < a
            ? top * Math.cos(h) ** 3
            : s < b
              ? meet
              : s < c
                ? meet * Math.max(0, 1 - (s - b) / EASE)
                : s < d
                  ? (most * (s - c)) / (d - c)
                  : (most * (0.5 - s)) / (0.5 - d),
        o = [[0, 0, 0]];
      for (let i = 0, x = 0, y = 0, h = 0; i < BN / 2; i++) {
        const m = h + kap(i / BN, h) / 2 / BN;
        h += kap((i + 0.5) / BN, m) / BN;
        x += Math.cos(m) / BN;
        y += Math.sin(m) / BN;
        o.push([x, y, h]);
      }
      return o;
    };
    let lo = 1,
      hi = 40;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (walk(m)[BN / 2][0] > 0) lo = m;
      else hi = m;
    }
    const o = walk(lo),
      e = o[BN / 2];
    // The last trace of rounding is spread along the loop, so that it closes exactly
    return Array.from({length: BN + 1}, (_, i) => {
      const k = Math.abs(i - BN / 2),
        w = Math.sign(i - BN / 2),
        [x, y, h] = o[k];
      return [-w * (x - (e[0] * k * 2) / BN), e[1] - y, Math.PI + (w * h * Math.PI) / e[2]];
    });
  })();
export const BC = Math.max(...BEND.map(b => b[1])) / 2,
  BR = Math.max(...BEND.map(b => Math.hypot(b[0], b[1] - BC)));
// Where a loop curling to side cv heads parallel to d, kept until the direction changes
let ED = [],
  EU = {};
export const ends = (d, cv) => {
  if (ED[0] != d[0] || ED[1] != d[1]) {
    ED = [d[0], d[1]];
    EU = {};
  }
  return (EU[cv] ??= (() => {
    const h = (Math.atan2(cv * d[0], d[1]) + TAU) % Math.PI;
    return [h, h + Math.PI].map(h => {
      let a = 0,
        b = 1;
      for (let i = 0; i < 22; i++) {
        const m = (a + b) / 2;
        if (bend(m, 2) < h) a = m;
        else b = m;
      }
      return a;
    });
  })());
};
export const bend = (u, j) => {
  const f = Math.min(BN - 1e-9, Math.max(0, u * BN)),
    i = Math.floor(f),
    a = BEND[i],
    b = BEND[i + 1];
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
  if (g.cv) return [g.cv * g.n * bend(u, 1), g.n * bend(u, 0), z];
  if (g.line) return [p[0] + (p[2] - p[0]) * u, p[1] + (p[3] - p[1]) * u, z];
  const f = p[3] + p[4] * u;
  return [p[0] + p[2] * Math.cos(f), p[1] + p[2] * Math.sin(f), z];
};
// Outward normal and direction of travel
export const frame = (g, u) => {
  const p = g.shape;
  if (g.cv) {
    const h = bend(u, 2),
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
