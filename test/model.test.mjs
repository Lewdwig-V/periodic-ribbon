// Runs the page's own script without a DOM: geometry, visibility and similarity only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {B, T, TAU, X, conf} from '../src/model/elements.js';
import {
  LONG,
  above,
  dip,
  gaps,
  links,
  parts,
  pettifor,
  regions,
  route,
  shared,
  sim,
  split,
  stacked,
} from '../src/model/similarity.js';
import {PD, XL} from '../src/model/data.js';
import {RANK, emph, tone} from '../src/model/colour.js';
import {S} from '../src/model/state.js';
import {G, PULL, at, fall, frame, geom} from '../src/model/layout.js';
import {best, cam, cast, closest, kin, score, tied} from '../src/model/visibility.js';
import {RIDE, air} from '../src/model/ride.js';
import {CUT, DOORS, LOOP, clip, tour} from '../src/model/tour.js';
import {mp4} from '../src/model/mp4.js';

const track = () => G;
const reset = o => {
  Object.assign(
    S,
    {H: 2.8, h: 0.6, lay: 'pair', mode: 'block', loop: 'arc', view: 'col', sel: 0, w: [1 / 3, 1 / 3, 1 / 3]},
    o,
  );
  geom();
};

test('118 tiles in 19 blocks, Z in ribbon order', () => {
  assert.equal(T.length, 118);
  assert.equal(B.length, 19);
  T.forEach((t, i) => assert.equal(t.Z, i + 1));
});

test('idealised and exceptional configurations', () => {
  assert.equal(conf(T[25]), '[Ar] 3d6 4s2');
  assert.equal(conf(T[117]), '[Rn] 5f14 6d10 7s2 7p6');
  assert.equal(Object.keys(X).length, 20);
});

const LAYOUTS = ['pair', 'three', 'four', 'nest', 'conc', 'sch', 'cro'];

test('every layout is one ribbon: Z in order, no breaks or kinks, always dropping', () => {
  for (const lay of LAYOUTS)
    for (const mode of ['block', 'period']) {
      reset({lay, mode});
      const g = track();
      assert.deepEqual(
        g.flatMap(x => x.tiles).filter(Boolean),
        T.map(t => t.Z),
        lay,
      );
      assert.ok(g.every(x => x.drop > 0 || (x.id === 'ring' && x.drop === 0))); // the ring runs level
      for (let i = 1; i < g.length; i++) {
        const a = at(g[i - 1], 1),
          b = at(g[i], 0),
          u = frame(g[i - 1], 1)[1],
          v = frame(g[i], 0)[1];
        assert.ok(Math.abs(a[2] - b[2]) < 1e-9, lay);
        if (lay !== 'conc') assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.001, lay);
        assert.ok(u[0] * v[0] + u[1] * v[1] > 0.999999, lay);
      }
    }
});

test('cloverleaf lobes clear each other, and Best angle reaches every tile', () => {
  for (const lay of ['three', 'four']) {
    reset({lay});
    const lobes = [
      ...new Map(
        track()
          .filter(g => g.id !== 'ring')
          .map(g => [g.id, g.shape]),
      ).values(),
    ];
    lobes.forEach((a, i) =>
      lobes.slice(i + 1).forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > a[2] + b[2] + 0.29)),
    );
    for (let z = 1; z <= 118; z += 3) {
      reset({lay, sel: z});
      const m = best();
      assert.ok(m);
      score(m[1], m[2]);
      assert.ok(T[z - 1].vis);
    }
  }
});

test('three lobes: main group loop is an octet', () => {
  reset({lay: 'three'});
  const col = z => T.filter(t => t.col === T[z - 1].col).map(t => t.Z);
  assert.deepEqual(col(2), [2, 10, 18, 36, 54, 86, 118]);
  assert.deepEqual(col(3), [3, 11, 19, 37, 55, 87]);
  assert.deepEqual(
    track()
      .filter(g => g.id === 'm')
      .map(g => g.n),
    [4, 8, 8, 8, 8, 8, 6],
  );
});

test('historical layouts keep their own families', () => {
  const col = z => T.filter(t => t.col === T[z - 1].col).map(t => t.Z);
  reset({lay: 'sch'});
  assert.deepEqual(col(2), [2, 10, 18, 36, 54, 86, 118]); // helium over neon
  assert.deepEqual(col(13), [5, 13, 21, 39, 57, 89]); // Al over Sc
  reset({lay: 'cro'});
  assert.deepEqual(col(22), [6, 22, 40, 58, 72, 90, 104]); // C, Ti, Zr, Ce...
  assert.ok([2, 10, 18, 36, 54, 86, 118].every(z => T[z - 1].col === 'axis'));
});

test('paired lobes beat the other orbital-block layouts at their best angle', () => {
  const n = {};
  for (const lay of ['pair', 'nest', 'conc']) {
    reset({lay});
    const [, a, e] = best();
    n[lay] = score(a, e);
  }
  assert.ok(n.pair > n.nest && n.pair > n.conc, JSON.stringify(n));
});

test('similarity: known pairs', () => {
  reset({view: 'sim'});
  assert.ok(sim(40, 72) > 0.95, 'Zr/Hf');
  assert.ok(sim(60, 59) > 0.95, 'Nd/Pr');
  assert.ok(sim(2, 4) < 0.05, 'He/Be');
  assert.ok(sim(9, 17) > sim(9, 18), 'F is closer to Cl than to Ar');
  assert.ok(sim(8, 16) > sim(8, 10), 'O is closer to S than to Ne');
  assert.equal(sim(3, 104), null);
  assert.equal(sim(12, 30), sim(30, 12));
});

test('similarity: every weighting is symmetric and bounded', () => {
  for (const w of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0.2, 0.5, 0.3],
  ]) {
    reset({view: 'sim', w});
    for (let a = 1; a <= 118; a += 3)
      for (let b = 1; b <= 118; b += 5) {
        const v = sim(a, b);
        assert.equal(v, sim(b, a));
        if (v !== null) assert.ok(v >= 0 && v <= 1);
      }
  }
});

test('radii are compared at a shared charge', () => {
  reset({view: 'sim'});
  assert.deepEqual(shared(PD[51], PD[83]), [4]); // Te and Po share 4+, not Te2- against Po4+
  assert.ok(gaps(52, 84)[2] < 0.05);
  assert.ok(sim(52, 84) > 0.8);
});

test('the breakdown adds up to the axes used for scoring', () => {
  for (const [a, b] of [
    [9, 17],
    [52, 84],
    [2, 4],
    [60, 59],
  ]) {
    const p = parts(a, b),
      g = gaps(a, b);
    assert.deepEqual(g, [(p[0] + p[1]) / 2, (p[2] + p[3]) / 2, p[4]]);
  }
});

test('stacked neighbours beat random pairs, orbital layouts beat Crookes', () => {
  const n = {};
  for (const lay of ['pair', 'sch', 'cro']) {
    reset({lay});
    n[lay] = stacked();
    assert.ok(n[lay] > 0.5);
  }
  assert.ok(n.pair > n.cro && n.sch > n.cro);
});

test('scores are percentiles: they average one half and follow the gaps', () => {
  for (const w of [
    [1 / 3, 1 / 3, 1 / 3],
    [0.7, 0.1, 0.2],
  ]) {
    reset({view: 'sim', w});
    const all = [];
    for (let a = 1; a < 103; a++)
      for (let b = a + 1; b <= 103; b++) {
        const g = gaps(a, b);
        if (g) all.push([g[0] * w[0] + g[1] * w[1] + g[2] * w[2], sim(a, b)]);
      }
    assert.ok(Math.abs(all.reduce((s, x) => s + x[1], 0) / all.length - 0.5) < 1e-9);
    all.sort((p, q) => p[0] - q[0]);
    for (let i = 1; i < all.length; i++) assert.ok(all[i][1] <= all[i - 1][1]);
  }
  assert.ok(pettifor(9, 17) > pettifor(3, 12));
});

test('triangle regions tile the space and name the closest element', () => {
  const inside = (p, w) => {
    let s = 0;
    return p.every((a, i) => {
      const b = p[(i + 1) % p.length];
      const c = (b[1] - a[1]) * (w[2] - a[2]) - (b[2] - a[2]) * (w[1] - a[1]);
      if (Math.abs(c) < 1e-9) return true;
      s ||= Math.sign(c);
      return Math.sign(c) === s;
    });
  };
  for (const x of [4, 9, 17, 26, 60, 79]) {
    const r = regions(x, 0);
    assert.ok(Math.abs(r.reduce((s, q) => s + q.area, 0) - 1) < 1e-9);
    assert.ok(Math.abs(regions(x).reduce((s, q) => s + q.area, 0) - 1) < 1e-9); // still tiles after dropping slivers
    for (const w of [
      [0.34, 0.33, 0.33],
      [0.7, 0.2, 0.1],
      [0.1, 0.15, 0.75],
      [0.05, 0.9, 0.05],
    ]) {
      reset({view: 'sim', sel: x, w});
      const top = sim(x, closest()[0]); // several can share the top score
      assert.ok(r.filter(q => inside(q.p, w)).some(q => sim(x, q.z) === top));
    }
  }
  assert.deepEqual(
    regions(17)
      .map(q => q.z)
      .sort((a, b) => a - b),
    [16, 35],
  ); // Cl: Br, with S in the size corner
});

test('large disagreements with Pettifor are flagged, in the right direction', () => {
  reset({view: 'sim'});
  assert.equal(split(9, 17), 'pet'); // F/Cl
  assert.equal(split(7, 15), 'pet'); // N/P
  assert.equal(split(3, 12), 'sim'); // Li/Mg
  assert.equal(split(40, 72), ''); // Zr/Hf agree
  assert.equal(split(3, 100), ''); // no Similarity score for Fm
  reset({view: 'pet'});
  assert.equal(split(9, 17), 'pet'); // same answer in either view
});

test("links audit Pettifor's line from two sources", () => {
  reset({view: 'pet'});
  const rank = z => PD[z - 1][5],
    x = links('xtal'),
    s = links('sim');
  for (const [a, b, n] of [...x, ...s]) {
    assert.ok(rank(a) < rank(b));
    assert.equal(n, rank(b) - rank(a));
  }
  assert.equal(x.length, Math.round(XL.of * 0.15));
  assert.ok(x.some(l => l[0] === 37 && l[1] === 81 && l[2] > LONG)); // Rb and Tl swap, but the line parts them
  assert.ok(Math.abs(s.length / 4851 - 0.05) < 0.002);
  assert.ok(s.every(l => sim(40, 72) && l[2] >= 1));
  assert.deepEqual(
    PD.filter(Boolean)
      .map(r => r[5])
      .sort((a, b) => a - b),
    Array.from({length: 103}, (_, i) => i + 1),
  );
});

test('ring links get longer and deeper with every step, and never cross the opening', () => {
  const len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  for (const from of [1, 20]) {
    let last = 0,
      deep = 0;
    for (let n = 1; from + n <= 103; n++) {
      const p = route(from, from + n),
        l = len(p);
      assert.ok(l > last && dip(n) > deep, `${n} steps`);
      last = l;
      deep = dip(n);
      assert.deepEqual(
        route(from + n, from)
          .map(q => q.map(Math.round))
          .reverse(),
        p.map(q => q.map(Math.round)),
      ); // A-B is B-A
      for (const [x, y] of p) {
        const up = (Math.atan2(x - 200, 200 - y) * 180) / Math.PI;
        assert.ok(Math.abs(up) > 19.9);
      }
    }
  }
});

test('radii are compared by ratio', () => {
  const r = (z, q) => PD[z - 1][6][q];
  assert.ok(Math.abs(gaps(9, 17)[2] - (Math.log(r(17, -1) / r(9, -1)) / 0.35) ** 2) < 1e-9);
});

test('property ranks run 0 to 1 and keep order', () => {
  for (const {v, r} of Object.values(RANK)) {
    const x = r.filter(q => q !== null);
    assert.ok(Math.min(...x) >= 0 && Math.max(...x) <= 1);
    v.forEach((a, i) =>
      v.forEach((b, j) => {
        if (a !== null && b !== null && a < b) assert.ok(r[i] < r[j]);
      }),
    );
  }
  for (let z = 58; z <= 71; z++) assert.ok(RANK.rad.r[z - 1] < RANK.rad.r[z - 2]); // lanthanide contraction
});

test('stacked neighbours stay alike when the block-derived axis is switched off', () => {
  const n = {};
  for (const lay of ['pair', 'sch', 'cro']) {
    reset({lay, w: [0, 0.5, 0.5]});
    n[lay] = stacked();
  }
  assert.ok(n.pair > 0.75 && n.sch > 0.75 && n.cro > 0.5 && n.cro < n.pair);
});

test('s-p gap: p block only, rising along each period', () => {
  T.forEach(t => {
    const r = PD[t.Z - 1];
    if (r) assert.equal(r[8] !== null, t.b.l === 1);
  });
  for (const b of B)
    if (b.l === 1 && b.per < 7) for (let i = 1; i < 6; i++) assert.ok(PD[b.z0 + i][8] > PD[b.z0 + i - 1][8]);
});

test('growth from above shows the lanthanide contraction', () => {
  const v = RANK.grow.v,
    row = per =>
      T.filter(t => t.b.l === 2 && t.b.per === per)
        .map(t => v[t.Z - 1])
        .filter(x => x !== null);
  const mean = a => a.reduce((x, y) => x + y) / a.length;
  assert.ok(row(5).length === 9 && row(6).length === 9);
  assert.ok(mean(row(5)) > 0.15 && Math.abs(mean(row(6))) < 0.01);
  assert.ok(Math.abs(v[71] - (0.71 / 0.72 - 1)) < 1e-9); // Hf over Zr, both 4+
  assert.equal(v[78], null); // Au(III) and Ag(I) share no common charge
  assert.ok(T.filter(t => t.Z <= 103 && !above(t)).every(t => v[t.Z - 1] === null));
});

test('concentric rings, as drawn, are evenly spaced with s innermost', () => {
  reset({lay: 'conc'});
  const R = [[], [], [], []];
  for (const g of track())
    g.tiles.forEach((z, i) => {
      if (z) {
        const p = at(g, (i + 0.5) / g.tiles.length);
        R[T[z - 1].b.l].push(Math.hypot(p[0], p[1]));
      }
    });
  assert.equal(R.flat().length, 118);
  R.forEach((a, l) => a.forEach(r => assert.ok(Math.abs(r - (2 * l + 1) / Math.PI) < 1e-9))); // so each step out is 2/pi
});

test('attract mode misses the ribbon in every layout, narrowly, and never cuts', () => {
  for (const [lay, H, h, heading, loop = 'arc'] of [
    ...LAYOUTS.flatMap(l => [
      [l, 2.8, 0.6, 0],
      [l, 2.8, 0.6, 2],
      [l, 2.8, 0.6, 4.3],
      [l, 6, 1.2, 4],
    ]),
    ['pair', 2.8, 0.6, 1, 'cloth'],
    ['nest', 2.8, 0.6, 3, 'cloth'],
  ]) {
    reset({lay, H, h, loop});
    const p = track().flatMap(g => Array.from({length: g.n * 6 + 1}, (_, i) => at(g, i / (g.n * 6))));
    let gap = 9,
      last;
    for (let t = 0; t < LOOP + 3; t += 0.1) {
      const v = tour(t, heading, 0.62),
        d = cam(v.az, v.el).d;
      if (v.ip) {
        const e = v.o.map((q, i) => q + d[i] / v.ip);
        for (const q of p)
          gap = Math.min(gap, Math.hypot(e[0] - q[0], e[1] - q[1], Math.max(0, Math.abs(e[2] - q[2]) - S.h / 2)));
      }
      if (last)
        assert.ok(
          cam(last.az, last.el).d.reduce((n, q, i) => n + q * d[i], 0) > Math.cos(0.58),
          `${lay} jumps at ${t.toFixed(1)}`,
        );
      last = v;
    }
    assert.ok(gap > 0.08 && gap < 0.8, `${lay} ${gap}`);
  }
});

test('the top view ends in a dolly zoom: the level looked at keeps its size, the top looms and the bottom drops away', () => {
  for (const lay of LAYOUTS)
    for (const shape of [16 / 9, 0.62]) {
      reset({lay});
      const z = track().flatMap(g => [at(g, 0)[2], at(g, 1)[2]]),
        flat = tour(12, 0, shape),
        v = tour(17, 0, shape),
        // How much larger the ribbon is drawn at this height than without perspective
        size = z => flat.hf / v.hf / (1 + (v.o[2] - z) * v.ip);
      assert.ok(!flat.ip && v.ip && v.el === flat.el, `${lay} doesn't look straight down`);
      assert.ok(Math.abs(size(v.o[2]) - 1) < 1e-9, `${lay} zooms`);
      const [top, bottom] = [Math.max(...z), Math.min(...z)].map(size);
      assert.ok(top > 1.2 && top < 2.01, `${lay}: top ${top}`);
      assert.ok(bottom < 3 / 4, `${lay}: bottom ${bottom}`);
    }
});

test('any element can be boarded: a clear way in, a ride of three dozen tiles, a clear way out', () => {
  for (const [lay, loop] of [...LAYOUTS.map(l => [l, 'arc']), ['pair', 'cloth']]) {
    reset({lay, loop});
    const p = track().flatMap(g => Array.from({length: g.n * 6 + 1}, (_, i) => at(g, i / (g.n * 6))));
    for (const Z of [1, 3, 9, 30, 60, 79, 86, 112, 118]) {
      const r = air().ride(Z),
        eye = k => {
          const v = r(k),
            d = cam(v.az, v.el).d;
          return [v.o.map((q, i) => q + 4 * d[i]), d];
        };
      assert.ok(r && r.tiles > 36, `${lay} ${Z} ${r?.tiles}`);
      const [e, d] = eye(0),
        t = T[Z - 1],
        c = at(t.g, (t.i + 0.5) / t.g.n),
        u = c.map((q, i) => e[i] - q);
      assert.ok(u.reduce((n, q, i) => n + q * d[i], 0) / Math.hypot(...u) > 0.999, `${lay} ${Z} not centred`);
      let gap = 9;
      for (let k = 0; k <= RIDE + 6; k += k < RIDE ? 0.1 : 0.5) {
        const [e, d] = eye(k > RIDE ? RIDE : k),
          out = Math.max(0, k - RIDE);
        for (const q of p)
          gap = Math.min(
            gap,
            Math.hypot(
              e[0] + out * d[0] - q[0],
              e[1] + out * d[1] - q[1],
              Math.max(0, Math.abs(e[2] + out * d[2] - q[2]) - S.h / 2),
            ),
          );
      }
      assert.ok(gap > 0.05, `${lay} ${Z} ${gap}`);
    }
  }
});

test('stalled dive loops: no jump in position, heading, curvature or slope, and the same columns', () => {
  const e = 1e-4;
  const kap = (g, u) => {
    const a = frame(g, Math.max(0, u - e))[1],
      b = frame(g, Math.min(1, u + e))[1];
    return Math.asin(a[0] * b[1] - a[1] * b[0]) / (Math.min(1, u + e) - Math.max(0, u - e)) / g.n;
  };
  const lean = (g, u) =>
    (fall(g, Math.min(1, u + e)) - fall(g, Math.max(0, u - e))) / (Math.min(1, u + e) - Math.max(0, u - e)) / g.n;
  for (const lay of ['pair', 'nest'])
    for (const mode of ['block', 'period']) {
      const jump = loop => {
        reset({lay, mode, loop});
        let k = 0,
          s = 0;
        const g = track();
        g.forEach((x, i) => {
          if (!i) return;
          const w = g[i - 1];
          at(w, 1).forEach((v, j) => assert.ok(Math.abs(v - at(x, 0)[j]) < 1e-6));
          frame(w, 1)[1].forEach((v, j) => assert.ok(Math.abs(v - frame(x, 0)[1][j]) < 1e-6));
          k = Math.max(k, Math.abs(kap(w, 1) - kap(x, 0)));
          s = Math.max(s, Math.abs(lean(w, 1) - lean(x, 0)));
        });
        return [k, s, T.map(t => t.col).join()];
      };
      const [k0, s0, c0] = jump('arc'),
        [k1, s1, c1] = jump('cloth');
      assert.ok(k0 > 2.5 && k1 < 0.2, `${lay} curvature ${k0} ${k1}`); // what is left is one step of the 512-step table
      assert.ok(s0 > 0.2 && s1 < 0.001, `${lay} slope ${s0} ${s1}`);
      assert.equal(c0, c1);
      for (const g of track()) for (let i = 0; i < 50; i++) assert.ok(fall(g, (i + 1) / 50) > fall(g, i / 50)); // always dropping
    }
});

test('stalled dive loops on one side: clothoid up, upright legs, parabola over the top, and convex all the way', () => {
  reset({lay: 'nest', loop: 'cloth'});
  const f = track().find(g => g.n === 14),
    M = 4000,
    e = 1e-3,
    turn = u => {
      const [a, b] = [u - e, u + e].map(v => frame(f, v)[1]);
      return Math.asin(a[0] * b[1] - a[1] * b[0]) / 2 / e / TAU; // 1 for a circle, one way round or the other
    },
    way = Math.sign(turn(0.5)),
    k = Array.from({length: 99}, (_, i) => way * turn((i + 1) / 100)),
    most = Math.max(...k);
  // Curvature is a straight line in distance on the pull-up, peaks at the base, and is next to nothing on the legs. The two halves match
  for (let i = 1; i < 13; i++)
    assert.ok(Math.abs(k[i] - k[i - 1] - (k[1] - k[0])) < 0.02, `not a clothoid at ${i + 1}%`);
  assert.ok(
    most > 2.2 && most < 2.5 && k.indexOf(most) >= 12 && k.indexOf(most) <= 15,
    `${most} at ${k.indexOf(most) + 1}%`,
  );
  assert.ok(k[21] < 0.02 && k[22] < 0.02, `legs bend: ${k.slice(18, 28)}`);
  k.forEach((v, i) => assert.ok(v > -1e-3 && Math.abs(v - k[98 - i]) < 0.02));
  // Seen from the top of the loop, the middle tenth is y = c x²
  const top = at(f, 0.5),
    c = [0.45, 0.465, 0.48, 0.52, 0.535, 0.55].map(u => {
      const p = at(f, u);
      return Math.abs(p[0] - top[0]) / (p[1] - top[1]) ** 2;
    });
  c.forEach(v => assert.ok(Math.abs(v / c[0] - 1) < 0.01, `not a parabola: ${c}`));
  // Taller than it is wide, and as wide where Hyperia is: [distance below the top, half the width] in pixels, side on, in picture 9 of rcdb.com/20652.htm
  const pts = Array.from({length: M / 2 + 1}, (_, i) => at(f, 0.5 + i / M)).map(p => [
      Math.abs(p[0] - top[0]),
      Math.abs(p[1] - top[1]),
    ]),
    tall = pts.at(-1)[0],
    wide = 2 * Math.max(...pts.map(p => p[1])),
    scale = wide / 2 / 300;
  assert.ok(tall / wide > 1.15 && tall / wide < 1.35, `${tall / wide} times as tall as wide`);
  for (const [d, w] of [
    [50, 165],
    [120, 220],
    [260, 285],
    [430, 313],
  ]) {
    const got = pts.find(p => p[0] >= d * scale)[1] / scale;
    assert.ok(Math.abs(got / w - 1) < 0.1, `${got} wide at ${d}, not ${w}`);
  }
  // As long as the circle it replaces, or its tiles would be another width
  let long = 0;
  for (let i = 0; i < M; i++) {
    const [a, b] = [at(f, i / M), at(f, (i + 1) / M)];
    long += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  assert.ok(Math.abs(long - 14) < 0.001, `${long} tiles round`);
});

test('stalled dive loops that cross the spine are the track of a train pulled towards the axis, in free fall over the top', () => {
  reset({loop: 'cloth'});
  const f = track().find(g => g.n === 14),
    e = 1e-3,
    // From the shape alone, what the riders feel, in g: speed² × curvature is what the track gives plus the part of the pull that is across it
    felt = u => {
      const [a, b] = [u - e, u + e].map(v => frame(f, v)[1]),
        p = at(f, u),
        [n, d] = frame(f, u),
        r = Math.hypot(p[0], p[1]),
        k = Math.abs(Math.asin(a[0] * b[1] - a[1] * b[0])) / 2 / e;
      assert.ok(Math.abs(n[0] * d[0] + n[1] * d[1]) < 1e-9);
      return (k * (1 - (2 * PULL * r) / 14)) / PULL - (n[0] * p[0] + n[1] * p[1]) / r;
    };
  for (const u of [0.09, 0.12, 0.15, 0.17, 0.83, 0.88])
    assert.ok(Math.abs(felt(u) - 2.2) < 0.05, `${felt(u)} g at ${u}`);
  for (let u = 0.39; u < 0.615; u += 0.02) assert.ok(Math.abs(felt(u)) < 0.05, `${felt(u)} g at ${u}`);
  let long = 0;
  for (let i = 0; i < 4000; i++) long += Math.hypot(...[0, 1].map(j => at(f, (i + 1) / 4000)[j] - at(f, i / 4000)[j]));
  assert.ok(Math.abs(long - 14) < 0.001, `${long} tiles round`);
});
test('stalled dive loops cross the spine in Paired lobes, where each block lines up from period to period, and lie along it in Nested loops', () => {
  const angle = g => Math.abs(Math.asin(frame(g, 0)[1][0])) / (Math.PI / 180); // from the spine, which lies along y
  reset({loop: 'cloth'});
  for (const x of track()) assert.ok(Math.abs(angle(x) - 35.3) < 0.1, `${x.tiles[0]} at ${angle(x)}`);
  const first = {};
  for (const x of track())
    for (let i = 0; i <= 40; i++) {
      const p = at(x, i / 40),
        f = (first[x.n] ??= track().findLast(g => g.n == x.n)),
        // The s loops before another s or a d hook round at the end, so they get a little room: the nearest point, not the same one
        off =
          x.n == 2
            ? Math.min(
                ...Array.from({length: 401}, (_, j) => at(f, j / 400)).map(q => Math.hypot(p[0] - q[0], p[1] - q[1])),
              )
            : Math.hypot(p[0] - at(f, i / 40)[0], p[1] - at(f, i / 40)[1]);
      assert.ok(off < (x.n == 2 ? 0.14 : 1e-9), `${x.tiles[0]} is ${off} tiles out of line`);
    }
  reset({lay: 'nest', loop: 'cloth'});
  for (const x of track()) assert.ok(angle(x) < 0.01);
});
test('on stalled dive loops the ride slows as it climbs, and is fastest through the spine', () => {
  for (const lay of ['pair', 'nest']) {
    reset({lay, loop: 'cloth'});
    const r = air().ride(68),
      near = [],
      far = [];
    let was;
    for (let k = 3; k < r.span - 3; k += 0.05) {
      const v = r(k),
        d = cam(v.az, v.el).d,
        e = v.o.map((q, i) => q + 4 * d[i]);
      if (was)
        (Math.hypot(e[0], e[1]) < 1 ? near : Math.hypot(e[0], e[1]) > 4.2 ? far : []).push(
          Math.hypot(...e.map((q, i) => q - was[i])) / 0.05,
        );
      was = e;
    }
    assert.ok(
      far.length > 20 && Math.max(...near) > 2.7 && Math.max(...far) < 2 && Math.min(...far) < 1.7,
      `${lay}: ${Math.max(...near)} ${Math.max(...far)} ${Math.min(...far)}`,
    );
  }
});
test('the ride hangs upside down over the top of a stalled dive loop', () => {
  for (const lay of ['pair', 'nest']) {
    const hang = loop => {
      reset({lay, loop});
      return DOORS.map(Z => {
        const r = air().ride(Z);
        let run = 0,
          most = 0;
        for (let k = 0; k < r.span; k += 0.05) {
          const v = r(k);
          run = Math.cos(v.ro) * cam(v.az, v.el).u[2] < -0.85 ? run + 0.05 : 0; // within about 30 degrees of straight down
          most = Math.max(most, run);
        }
        return most;
      });
    };
    const circle = hang('arc'),
      stall = hang('cloth');
    // Under gravity the bigger the loop, the slower its top
    stall.forEach((s, i) => assert.ok(s > 1.9, `${lay} from ${DOORS[i]}: ${s.toFixed(1)} s`));
    assert.ok(Math.max(...stall) > 4 && Math.max(...stall) > Math.max(...circle), `${lay}: ${stall} against ${circle}`);
  }
});

test('the ride rolls gently enough not to hurt anybody', () => {
  const step = 0.02;
  for (const [lay, loop] of [...LAYOUTS.map(l => [l, 'arc']), ['pair', 'cloth'], ['nest', 'cloth']]) {
    reset({lay, loop});
    for (const Z of [...DOORS, 17, 57, 100]) {
      const r = air().ride(Z),
        rate = [];
      let was;
      for (let k = 2.4; k < r.span - 2.4; k += step) {
        const v = r(k),
          c = cam(v.az, v.el),
          turn = (a, b) => a.map((q, i) => q * Math.cos(v.ro) + b[i] * Math.sin(v.ro)),
          up = turn(
            c.u,
            c.r.map(q => -q),
          );
        // Degrees a second about the line of sight
        if (was) rate.push((up.reduce((n, q, i) => n + q * was[i], 0) / step) * (180 / Math.PI));
        was = turn(c.r, c.u);
      }
      const where = `${lay} ${loop} from ${Z}`,
        most = Math.max(...rate.map(Math.abs));
      assert.ok(most < 185, `${where} rolls at ${most.toFixed(0)} degrees a second`);
      // How suddenly, over a tenth of a second
      for (let i = 5; i < rate.length; i++) {
        const jolt = Math.abs(rate[i] - rate[i - 5]) / 5 / step;
        assert.ok(jolt < 700, `${where} snaps over at ${(2.4 + i * step).toFixed(1)} s: ${jolt.toFixed(0)}`);
      }
    }
  }
});
test('stalled dive loop lines of sight agree with brute force', () => {
  let seed = 7,
    off = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    M = 300;
  reset({loop: 'cloth'});
  const poly = track().map(g => Array.from({length: M + 1}, (_, i) => at(g, i / M)));
  for (let r = 0; r < 400; r++) {
    const d = cam(rnd() * 6.28, (rnd() - 0.5) * 2.8).d,
      t = T[Math.floor(rnd() * 118)],
      p = at(t.g, (t.i + 0.2 + 0.6 * rnd()) / t.g.n);
    let hit = false;
    for (const P of poly)
      for (let i = 0; i < M && !hit; i++) {
        const [a, b] = [P[i], P[i + 1]],
          ex = b[0] - a[0],
          ey = b[1] - a[1],
          D = d[0] * ey - d[1] * ex,
          wx = a[0] - p[0],
          wy = a[1] - p[1],
          s = (wx * ey - wy * ex) / D,
          v = (wx * d[1] - wy * d[0]) / D;
        hit = v >= 0 && v <= 1 && s > 0.02 && Math.abs(p[2] + s * d[2] - a[2] - (b[2] - a[2]) * v) < S.h / 2;
      }
    off += !!cast(p, d) !== hit;
  }
  assert.ok(off <= 2, `${off} of 400 disagree`);
});

test('valence', () => {
  const v = Object.fromEntries([1, 2, 6, 7, 11, 17, 18, 21, 26, 29, 30, 60, 92].map(z => [z, PD[z - 1][9]]));
  assert.deepEqual(v, {1: 1, 2: 0, 6: 4, 7: -3, 11: 1, 17: -1, 18: 0, 21: 3, 26: 8, 29: 1, 30: 2, 60: 3, 92: 6});
});

test('best angle always shows the selected tile, and its whole column', () => {
  for (let z = 1; z <= 118; z++) {
    reset({sel: z});
    const m = best();
    assert.ok(m, `Z=${z} blocked`);
    score(m[1], m[2]);
    assert.ok(T[z - 1].vis, `Z=${z} hidden`);
    assert.ok(
      closest().every(x => T[x - 1].vis),
      `column of Z=${z}`,
    );
  }
});

test('a boarded ride never snaps round or touches the ribbon, from boarding to pulling away', () => {
  for (const [lay, loop] of [...LAYOUTS.map(l => [l, 'arc']), ['pair', 'cloth'], ['nest', 'cloth']]) {
    reset({lay, loop});
    const p = track().flatMap(g => Array.from({length: g.n * 6 + 1}, (_, i) => at(g, i / (g.n * 6))));
    for (const Z of [7, 35, 50, 60, 82, 118, ...DOORS])
      for (const heading of [1.1, 3.9]) {
        let last;
        for (let t = LOOP - RIDE; t < LOOP + 3; t += 0.1) {
          const v = tour(t, heading, 0.62, Z),
            d = cam(v.az, v.el).d;
          if (last)
            assert.ok(
              last.reduce((n, q, i) => n + q * d[i], 0) > Math.cos(0.58),
              `${lay} from ${Z} snaps at ${t.toFixed(1)}`,
            );
          last = d;
          if (v.ip) {
            const e = v.o.map((q, i) => q + d[i] / v.ip);
            for (const q of p)
              assert.ok(
                Math.hypot(e[0] - q[0], e[1] - q[1], Math.max(0, Math.abs(e[2] - q[2]) - S.h / 2)) > 0.045,
                `${lay} from ${Z} touches at ${t.toFixed(1)}`,
              );
          }
        }
      }
  }
});

test('brightness keeps the order of the scores, and shows the relatives of lonely elements without flooding crowded ones', () => {
  const lit = (Z, z) => {
    S.sel = Z;
    return emph(T[z - 1]);
  };
  reset({});
  for (const view of ['sim', 'pet']) {
    S.view = view;
    for (const {Z} of T) {
      S.sel = Z;
      assert.ok(tone() >= 1 && tone() <= 3, `${view} ${Z} ${tone()}`);
      const a = T.filter(t => sim(Z, t.Z) !== null)
        .map(t => [sim(Z, t.Z), emph(t)])
        .sort((p, q) => p[0] - q[0]);
      a.forEach((p, i) => assert.ok(p[1] >= 0 && p[1] <= 1 && (!i || p[1] >= a[i - 1][1])));
    }
  }
  S.view = 'sim';
  for (const z of [7, 17, 35]) assert.ok(lit(9, z) > 0.4, `F to ${z}: ${lit(9, z)}`); // were .19, .19 and .09
  for (const Z of [26, 60, 82]) {
    S.sel = Z;
    assert.equal(tone(), 3);
  }
  S.sel = 0;
  S.view = 'col';
});

test('the closest elements are outlined, unless they are poor matches', () => {
  reset({view: 'sim'});
  const short = T.filter(t => {
    S.sel = t.Z;
    assert.ok([...kin()].every(z => z !== t.Z && sim(t.Z, z) >= 0.3));
    return kin().size < closest().length;
  }).map(t => t.Z);
  assert.deepEqual(short, [2, 10]);
  S.sel = 9;
  assert.deepEqual(
    [...kin()].sort((a, b) => a - b),
    [1, 7, 8, 16, 17, 18, 35, 36],
  );
  S.sel = 2;
  assert.deepEqual([...kin()], [10]);
  S.w = [1, 0, 0];
  S.sel = 13; // by bonding alone, every 3+ metal is as close to aluminium as the next
  assert.equal(tied(), 23);
  assert.equal(kin().size, 23);
  assert.ok(kin().has(57) && kin().has(71));
  S.w = [0, 0, 1];
  S.sel = 1; // no radius, so by size alone nearly everything ties
  assert.equal(tied(), 92);
  assert.equal(kin().size, 0);
  for (const w of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0.5, 0.5, 0],
    [1 / 3, 1 / 3, 1 / 3],
  ])
    for (const {Z} of T) {
      // never splits a tie
      S.w = w;
      S.sel = Z;
      const k = kin(),
        out = T.filter(t => t.Z !== Z && !k.has(t.Z))
          .map(t => sim(Z, t.Z))
          .filter(v => v !== null);
      assert.ok(
        [...k].every(z => sim(Z, z) > Math.max(...out)),
        `${Z} at ${w}`,
      );
    }
  S.w = [1 / 3, 1 / 3, 1 / 3];
  S.view = 'pet';
  S.sel = 9;
  assert.equal(kin().size, 8);
  S.view = 'col';
  assert.equal(kin().size, 0);
  S.sel = 0;
  S.view = 'sim';
  assert.equal(kin().size, 0);
  S.view = 'col';
});

test('readable count matches a screenshot read by eye', () => {
  reset({}); // Paired lobes at 69 and 20 degrees: 64 symbols clearly legible, and five more that can be made out though partly covered
  score(1.2, 0.35);
  const seen = T.filter(t => t.vis).map(t => t.Z),
    clear = [
      1, 3, 5, 6, 11, 13, 14, 19, 22, 23, 24, 25, 28, 29, 31, 32, 37, 40, 41, 42, 43, 46, 47, 49, 50, 55, 57, 58, 59,
      60, 61, 62, 64, 65, 66, 67, 68, 72, 73, 74, 75, 78, 79, 81, 82, 87, 89, 90, 91, 92, 93, 94, 96, 97, 98, 99, 104,
      105, 106, 107, 110, 111, 113, 114,
    ],
    half = [27, 45, 77, 100, 109];
  assert.equal(clear.length, 64);
  // Sm and Pu are turned a third of a degree too far for the rule, though they can just be read
  assert.deepEqual(
    clear.filter(z => !seen.includes(z)),
    [62, 94],
  );
  assert.deepEqual(
    seen.filter(z => !clear.includes(z) && !half.includes(z)),
    [],
  );
});

test('video clips end exactly where they began, so they loop', () => {
  for (const lay of LAYOUTS) {
    reset({lay});
    for (const [kind, Z] of [
      ['show', 0],
      ['ride', 0],
      ['ride', 1],
      ['ride', 82],
      ['ride', 118],
    ]) {
      const c = clip(kind, Z, 16 / 9),
        a = c.at(0),
        b = c.at(c.len - 1e-9),
        eye = v => [...cam(v.az, v.el).d, Math.sin(v.ro), ...v.o, v.ip, v.hf];
      assert.ok(kind === 'show' ? c.len === 90 : c.len > 30 && c.len < 45);
      eye(a).forEach((x, i) => assert.ok(Math.abs(x - eye(b)[i]) < 1e-6, `${lay} ${kind} ${Z}`));
    }
  }
});

test('mp4: boxes nest, and the index points at the frames, in order or not', () => {
  const join = async p => new Uint8Array(await new Blob(p).arrayBuffer());
  const walk = (b, from = 0, to = b.length, path = '', out = {}) => {
    const d = new DataView(b.buffer);
    for (let i = from; i < to;) {
      const n = d.getUint32(i),
        t = String.fromCharCode(...b.subarray(i + 4, i + 8));
      assert.ok(n >= 8 && i + n <= to, `${path}${t} overruns`);
      out[t] = [i + 8, i + n];
      if (['moov', 'trak', 'edts', 'mdia', 'minf', 'dinf', 'stbl'].includes(t))
        walk(b, i + 8, i + n, path + t + '/', out);
      i += n;
    }
    return out;
  };
  return Promise.all(
    [
      [0, 1, 2, 3],
      [0, 2, 1, 3],
    ].map(async order => {
      const frames = order.map((at, i) => ({
          at,
          key: i === 0,
          data: Uint8Array.from({length: 5 + i}, () => 10 * i + 7),
        })),
        b = await join(mp4(frames, Uint8Array.of(1, 2, 3), 1280, 720, 60, [1, 1, 1, false]));
      const x = walk(b),
        d = new DataView(b.buffer),
        u = (box, k) => d.getUint32(x[box][0] + 4 * k);
      assert.ok(x.moov[0] < x.mdat[0], 'index first');
      assert.equal(u('stco', 2), x.mdat[0]);
      assert.equal(u('stsz', 2), 4);
      let p = u('stco', 2);
      frames.forEach((f, i) => {
        assert.equal(u('stsz', 3 + i), f.data.length);
        assert.equal(b[p], 10 * i + 7);
        p += f.data.length;
      });
      assert.equal(p, b.length);
      assert.equal(u('mdhd', 4) / u('mdhd', 3), 4 / 60);
      assert.equal('ctts' in x, order[1] === 2);
      if ('ctts' in x)
        order.forEach((at, i) => assert.equal(i * 256 + u('ctts', 3 + 2 * i) - d.getUint32(x.elst[0] + 12), at * 256)); // shown on time
    }),
  );
});

test('hand-picked boarding points give a full ride in every layout, and are taken in turn', () => {
  for (const [lay, loop] of [...LAYOUTS.map(l => [l, 'arc']), ['pair', 'cloth'], ['nest', 'cloth']]) {
    reset({lay, loop});
    for (const Z of DOORS) {
      const r = air().ride(Z),
        // Nobody gets off in the middle of a roll, so it may have to stop a little early. Under gravity it can also run out of track
        slow = loop === 'cloth' ? 2 : 0;
      assert.ok(
        r.span > RIDE - 4.5 - slow && r.tiles > 38,
        `${lay} ${loop} ${Z}: ${r.span.toFixed(1)} s, ${r.tiles} tiles`,
      );
    }
    assert.deepEqual(new Set(DOORS.map(Z => air().ride(Z).q)), new Set([1, -1])); // some down the ribbon, some up
  }
  reset({});
  for (const n of [0, 1, 6])
    for (const t of [LOOP - 10, LOOP + CUT - 0.01])
      // the tail of a ride fades out over the start of the next loop
      assert.deepEqual(tour(n * LOOP + t, 0, 1, DOORS), tour(n * LOOP + t, 0, 1, DOORS[n % DOORS.length]));
});
