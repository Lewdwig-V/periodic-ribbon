import {TAU, T} from './elements.js';
import {S} from './state.js';
import {G, PULL, cx0, cy0, at, bw, hull, Zt} from './layout.js';
import {cam, dot, cast} from './visibility.js';

// The ride. A view is a direction (az, el, ro), the point looked at (o), 1/distance to the eye (ip, 0 = no perspective)
// and half the height in frame at that point (hf). Everything below is a function of time alone
export const ease = k => {
    k = Math.min(1, Math.max(0, k));
    return k * k * (3 - 2 * k);
  },
  // The same with a gentler start and finish
  soft = k => {
    k = Math.min(1, Math.max(0, k));
    return k * k * k * (k * (6 * k - 15) + 10);
  },
  turn = q => q - TAU * Math.round(q / TAU);
// Closing in from a view without perspective, it lines up first and then comes straight in. Leaving, it backs straight out before turning. t runs 0 to 1
// Both ends may be turning, so it takes the shorter way round as they stood at the start and follows the angle from there. since: earlier [a, b] pairs
export const blend = (a, b, t, since = []) => {
  const way = q => [...since, [a, b]].reduce((w, [m, n]) => w + turn(n[q] - m[q] - w), 0);
  const go = !a.ip && b.ip,
    come = a.ip && !b.ip,
    k = ease(go ? t / 0.75 : come ? (t - 0.25) / 0.75 : t),
    n = ease(go ? (t - 0.35) / 0.65 : come ? t / 0.65 : t),
    l = (x, y) => x + (y - x) * k;
  return {
    az: a.az + way('az') * k,
    el: l(a.el, b.el),
    ro: a.ro + way('ro') * k,
    o: a.o.map((q, i) => l(q, b.o[i])),
    ip: a.ip + (b.ip - a.ip) * n,
    hf: l(a.hf, b.hf),
  };
};
const MISS = 0.5;
let AIR;
// Where it is safe to fly: a smooth loop round the outside that never comes within MISS of the ribbon, and a shaft down the inside: roomy, with plenty of ribbon round it
export function air() {
  if (AIR?.G === G) return AIR;
  const p = [],
    N = 72,
    put = q => p.push([q[0] - cx0, q[1] - cy0]);
  G.forEach((g, k) => {
    const m = Math.max(4, g.n * 4);
    for (let i = 0; i <= m; i++) put(at(g, i / m));
    if (k) {
      const a = at(G[k - 1], 1),
        b = at(g, 0);
      for (let i = 1; i < 8; i++) put(a.map((q, j) => q + ((b[j] - q) * i) / 8));
    }
  });
  const raw = Array.from({length: N}, (_, i) => {
    const c = Math.cos((i / N) * TAU),
      s = Math.sin((i / N) * TAU);
    let m = 0;
    for (const [x, y] of p) {
      const d = Math.abs(y * c - x * s);
      if (d < MISS) m = Math.max(m, x * c + y * s + Math.sqrt(MISS * MISS - d * d));
    }
    return m;
  });
  const near = (a, i, f) => f(Array.from({length: 13}, (_, j) => a[(i + j - 6 + N) % N])),
    top = raw.map((_, i) => near(raw, i, q => Math.max(...q))),
    rim = top.map((_, i) => near(top, i, q => q.reduce((a, b) => a + b) / 13));
  let shaft = [0, 0, 0],
    fit1 = 0;
  for (let x = -bw; x < bw; x += 0.12)
    for (let y = -bw; y < bw; y += 0.12) {
      let m = 9,
        n = 0;
      for (const q of p) {
        const d = Math.hypot(q[0] - x, q[1] - y);
        m = Math.min(m, d);
        n += d < 2.4;
        if (m + 0.8 <= fit1) break;
      }
      const v = Math.min(m, 1.2) + (0.8 * n) / p.length;
      if (
        v > fit1 &&
        new Set(p.map(q => Math.floor((Math.atan2(q[1] - y, q[0] - x) / TAU + 0.5) * 11.99))).size == 12
      ) {
        fit1 = v;
        shaft = [x, y, m];
      }
    }
  const rides = {};
  return (AIR = {
    G,
    shaft,
    ride: Z => {
      if (!(Z in rides)) {
        let r = course(Z);
        if (!(r?.tiles > 35)) {
          const o = course(Z, true);
          if ((o?.tiles ?? -1) > (r?.tiles ?? -1)) r = o;
        }
        rides[Z] = r;
      }
      return rides[Z];
    },
    rim: a => {
      const f = ((((a / TAU) % 1) + 1) % 1) * N,
        i = Math.floor(f);
      return rim[i % N] + (rim[(i + 1) % N] - rim[i % N]) * (f - i);
    },
  });
}
// The on-ribbon ride, boarding at tile Z0. It flies in along a clear line of sight to that tile, swings onto the ribbon and follows it for RIDE seconds,
// with the ribbon's face as the track bed, then leaves along another clear line. Loops too small to ride inside are taken on the outside.
// At the far side of a big loop, where there is room, it rolls under the bottom edge to the other face and hangs there upside down:
// a zero-g stall, in looks at least. On a stalled dive loop it snaps over, hangs there around the top, where the train is slowest, and snaps back. There is no such room at the joins, where walls are stacked almost touching. Returns null if nothing fits
export const RIDE = 36,
  FAST = 3, // tiles a second at the spine, under gravity
  BRAKE = 4, // tiles a second, each second
  ROLL = 1.5, // seconds for a quarter of a roll
  SEAT = 0.35,
  SQUEEZE = 0.1,
  unit = v => {
    const l = Math.hypot(...v);
    return v.map(q => q / l);
  },
  mix = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const seen = ({e, f, up}) => {
  const d = unit(f.map(q => -q)),
    az = Math.atan2(d[1], d[0]),
    el = Math.asin(d[2]),
    c = cam(az, el);
  return {az, el, ro: Math.atan2(-dot(up, c.r), dot(up, c.u)), o: e.map((q, i) => q - 4 * d[i]), ip: 0.25, hf: 3.2};
};
function course(Z0, other) {
  const pos = [];
  let end = 0;
  G.forEach(g => {
    pos.push(end);
    end += g.n;
  });
  const place = Z => pos[G.indexOf(T[Z - 1].g)] + T[Z - 1].i + 0.5;
  // Everybody off by lawrencium: beyond it there is nothing to see but hatching. The train runs whichever way has more track, unless asked to try the other
  const x0 = place(Z0),
    last = place(103) + 0.5,
    q = last - x0 < x0 == !other ? -1 : 1,
    h = S.h / 2;
  // Where rings don't join (Concentric), the track slides across over a tile or so
  const hop = G.map((g, i) => {
    if (!i) return null;
    const a = at(G[i - 1], 1),
      b = at(g, 0),
      v = b.map((q, j) => q - a[j]),
      l = Math.hypot(...v);
    return l > 0.01 ? {x: pos[i], v, w: Math.min(0.5 + 0.3 * l, 0.95 * Math.abs(pos[i] - x0))} : null;
  }).filter(Boolean);
  const spot = x => {
    x = Math.min(end - 1e-6, Math.max(0, x));
    let i = 0;
    while (i < G.length - 1 && x >= pos[i] + G[i].n) i++;
    const p = at(G[i], (x - pos[i]) / G[i].n);
    for (const o of hop) {
      const y = (x - o.x) / o.w;
      if (Math.abs(y) < 1) {
        const k = ease((y + 1) / 2) - (y >= 0);
        p[0] += o.v[0] * k;
        p[1] += o.v[1] * k;
        p[2] += o.v[2] * k;
      }
    }
    return p;
  };
  const way = x => {
    const a = spot(x - 0.35),
      b = spot(x + 0.35);
    return unit(b.map((v, i) => v - a[i]));
  };
  const long = g =>
      g.line ? Math.hypot(g.shape[2] - g.shape[0], g.shape[3] - g.shape[1]) : Math.abs(g.shape[4]) * g.shape[2],
    wall = G.flatMap(g => {
      const m = Math.ceil(long(g) * 7);
      return Array.from({length: m + 1}, (_, i) => at(g, i / m));
    }),
    shelf = {},
    room = e => {
      let m = 1;
      for (let k = Math.floor(e[2] - h - 1); k <= e[2] + h + 1; k++)
        for (const p of shelf[k] || []) {
          const z = Math.max(0, Math.abs(e[2] - p[2]) - h);
          if (z < m) m = Math.min(m, Math.hypot(e[0] - p[0], e[1] - p[1], z));
        }
      return m;
    };
  for (const p of wall) (shelf[Math.floor(p[2])] ??= []).push(p); // room: distance from e to the nearest wall, or 1 if that is further
  const arcs = G.map((g, i) => ({
    g,
    x: pos[i] + g.n / 2,
    a: pos[i],
    b: pos[i] + g.n,
    curl: g.line ? 0 : Math.sign(g.shape[4]),
    tight: !g.line && g.shape[2] < 0.5,
    big: !g.line && g.id != 'ring' && g.n > 5 && Math.abs(g.shape[4]) > 3.2,
    stall: !!g.cv,
  }));
  // Everything on stalled dive loops is pulled towards the axis, just as hard at any distance, so the train slows as it climbs a loop and dives back faster.
  // The pull is the one the teardrop was worked out for, at the size of an f loop
  const heavy = arcs.some(a => a.stall),
    pace = x => {
      if (!heavy) return 2;
      const p = spot(x);
      return FAST * Math.sqrt(Math.max(0.05, 1 - (2 * PULL * Math.hypot(p[0], p[1])) / 14));
    };
  // The rider at x: side is 1 for the ribbon's left face, -1 for its right, flips the crossings made so far
  const rider = (x, side, flips) => {
    const p = spot(x),
      t = way(x),
      l = Math.hypot(t[0], t[1]),
      n = [-t[1] / l, t[0] / l, 0],
      // y is tiles past the middle. A quarter of a turn on the way in, a slow lean while it hangs there, and another quarter on the way out
      turned = (c, y) =>
        Math.PI *
        (c.gap
          ? soft((y + c.a) / (c.a + c.b))
          : 0.47 * soft((y + c.a) / c.quarter) +
            0.06 * soft((y + c.a) / (c.a + c.b)) +
            0.47 * soft((y - c.b) / c.quarter + 1));
    // Across a gap there is no edge to go under, so it rolls upright and stays level
    let th = 0,
      over = false;
    for (const c of flips) {
      const y = q * (x - c.x);
      th += turned(c, y);
      if (c.gap && Math.abs(y) < c.a) over = true;
    }
    const m = side * Math.cos(th),
      v = Math.abs(Math.sin(th)) * (over ? 1 : -1),
      up = [n[0] * m, n[1] * m, v];
    return {
      e: p.map((c, i) => c + n[i] * m * SEAT + (i == 2 && !over) * v * (h + SEAT)),
      f: unit(t.map((c, i) => q * c - 0.3 * up[i])),
      up,
      m,
      over,
    };
  };
  // Clear lines of sight to the ribbon at x, on the face given, squarest first. The eye is brought to dist from it
  const lines = (x, side, dist, most) => {
    const p = spot(x),
      t = way(x),
      l = Math.hypot(t[0], t[1]),
      n = [(-t[1] / l) * side, (t[0] / l) * side],
      o = [];
    for (let a = -1; a <= 1; a += 0.25)
      for (const el of [0.15, 0.35, 0, 0.6, -0.25, 0.9]) {
        const c = Math.cos(a),
          s = Math.sin(a),
          d = [(n[0] * c - n[1] * s) * Math.cos(el), (n[0] * s + n[1] * c) * Math.cos(el), Math.sin(el)];
        o.push([Math.cos(a) - 0.4 * Math.abs(el - 0.15) - 0.35 * q * dot(d, t), d]);
      }
    const out = [];
    for (const [, d] of o.sort((a, b) => b[0] - a[0])) {
      if (
        cast(
          p.map((c, i) => c + 0.05 * (n[i] || 0)),
          d,
        )
      )
        continue;
      const e = p.map((c, i) => c + dist * d[i]);
      let r = 0;
      while (r < 9 && room(e.map((c, i) => c + r * d[i])) >= 0.16) r += r < 2 ? 0.2 : 0.5;
      if (r >= 9 && out.push({d, e}) == most) break;
    }
    return out;
  };
  const face = v => v && {e: v.e, f: v.d.map(c => -c), up: [0, 0, 1]};
  // Choose where to change faces, stretch by stretch, preferring to: under the ribbon at the far side of a big loop, or across a gap. A dead end depends
  // only on where it starts and which face it is on, so each is tried once. If nothing gets all the way, keep whatever got furthest
  const reach = q > 0 ? Math.min(last, x0 + 80) : Math.max(0.4, x0 - 80),
    turns = [
      // On a loop it rolls from a tiles before the far side to b tiles after it. A quarter of a turn takes about ROLL seconds and starts as early as that needs. With too
      // little room to hang there in between, it is all one roll. It takes a shorter stretch where walls are in the way, but never so short that it would snap
      ...arcs
        .filter(a => a.big)
        .map(({x, g}) => {
          const quarter = ROLL * pace(x - q * 0.3 * g.n),
            most = Math.min(0.48 * g.n, 0.17 * g.n + quarter);
          return {
            x,
            ways: [1, 0.85, 0.7]
              .map(k => ({x, a: Math.min(k * most, q * (x - x0) - 0.6), b: Math.min(k * most, q * (reach - x))}))
              .filter(c => Math.min(c.a, c.b) > 0.3 * quarter && c.a + c.b > 1.15 * quarter)
              .map(c => ({...c, quarter: c.a + c.b < 2 * quarter ? c.a + c.b : quarter})),
          };
        })
        .filter(c => c.ways.length),
      ...hop
        .filter(o => q * (o.x - x0) > 0 && q * (reach - o.x) > o.w)
        .map(o => ({x: o.x, gap: o.w, ways: [{x: o.x, a: o.w, b: o.w, gap: true}]})),
    ].sort((a, b) => q * (a.x - b.x));
  const tight = arcs.filter(a => a.tight),
    plan = start => {
      let best = {far: 0};
      const dead = new Set();
      // Rides from a to b. Returns false at the first squeeze, or on the inside of a loop too small for it. Walls slip past quickly at a gap, so there it looks closer
      const run = (a, b, side, flips, now, step = 0.1) => {
        for (let x = a; q * (b - x) >= 0; x += q * step) {
          const t = now && tight.find(o => x > o.a + 0.2 && x < o.b - 0.2);
          if (room(rider(x, side, flips).e) < SQUEEZE || (t && now != -t.curl)) return false;
          if (q * (x - x0) > best.far) best = {far: q * (x - x0), side, flips};
        }
        return true;
      };
      const go = (i, now, flips, from) => {
        const c = turns[i],
          here = [i, now, from.toFixed(1)].join();
        if (dead.has(here)) return false;
        if (!c) return run(from, reach, start, flips, now);
        for (const o of c.ways) {
          const [a, b] = [c.x - q * o.a, c.x + q * o.b];
          if (
            q * (a - from) >= 0 &&
            run(from, a, start, flips, now) &&
            run(a, b, start, [...flips, o], 0, o.gap ? 0.03 : 0.1) &&
            go(i + 1, -now, [...flips, o], b)
          )
            return true;
        }
        // Or stay on this face
        const [a, b] = [-1, 1].map(s => c.x + s * q * (c.gap || 0));
        if (run(from, a, start, flips, now) && run(a, b, start, flips, now, 0.03) && go(i + 1, now, flips, b))
          return true;
        dead.add(here);
        return false;
      };
      go(0, start, [], x0);
      return best;
    };
  const board = {1: lines(x0, 1, 1.5, 8), [-1]: lines(x0, -1, 1.5, 8)};
  const plans = [1, -1]
    .filter(s => board[s].length)
    .map(plan)
    .sort((a, b) => b.far - a.far + (b.flips?.length - a.flips?.length || 0) * 0.5);
  // Settle for a tighter squeeze only if there is no roomier way
  for (const tight of [0.8, 0.5])
    for (const {side, flips, far} of plans) {
      if (!far) continue;
      // Time along the track, in steps of a tenth of a tile: a steady speed, or on stalled dive loops the speed gravity gives it, but braking where it would
      // turn or roll too fast
      const xs = [x0],
        ts = [0],
        dt = [],
        swing = (a, b) => Math.acos(Math.min(1, dot(a, b)));
      let r = rider(x0, side, flips);
      while (q * (xs.at(-1) - x0) < far - 0.2) {
        const x = xs.at(-1) + q * 0.1,
          n = rider(x, side, flips);
        dt.push(
          Math.max(
            Math.hypot(...n.e.map((c, i) => c - r.e[i])) / pace(x),
            Math.hypot(
              swing(r.f, n.f) / (heavy ? 3.4 : 2.6),
              Math.asin(Math.min(1, Math.abs(dot(n.up, cross(r.f, r.up))))) / (n.over ? 1.7 : 2.4),
            ),
          ),
        );
        xs.push(x);
        r = n;
      }
      {
        // It takes a while to brake for a bend, and to get going again after it
        const calm = (i, j) => (dt[i] = Math.max(dt[i], 0.1 / Math.sqrt((0.1 / dt[j]) ** 2 + 0.2 * BRAKE)));
        for (let i = dt.length - 2; i >= 0; i--) calm(i, i + 1);
        for (let i = 1; i < dt.length; i++) calm(i, i - 1);
      }
      for (const d of dt) if (ts.at(-1) < RIDE - 2.2) ts.push(ts.at(-1) + d);
      xs.length = ts.length;
      // Leave as late as there is a clear way off, looking further back each time
      for (let i = xs.length - 1, left = 10, back = 4; i > 12 && left; i -= back) {
        const r = rider(xs[i], side, flips),
          v = Math.abs(r.m) > 0.97 && lines(xs[i], Math.sign(r.m), 2, 1)[0];
        if (!v) continue;
        left--;
        back += 3;
        const off = {i, v};
        const total = ts[off.i],
          B = face(off.v);
        // It pulls away over 2 seconds, or 4 where the ribbon turns away too sharply for that, as it can from an s loop
        for (const [on, away] of [2, 4].flatMap(s => board[side].map(on => [on, s]))) {
          const A = face(on);
          const when = t => {
            let a = 0,
              b = off.i;
            while (b - a > 1) {
              const m = (a + b) >> 1;
              if (ts[m] < t) a = m;
              else b = m;
            }
            return xs[a] + (xs[b] - xs[a]) * Math.min(1, Math.max(0, (t - ts[a]) / (ts[b] - ts[a])));
          };
          // k is seconds since boarding. Eases away, holds speed, eases to a stop over 2 seconds
          const span = Math.min(RIDE, Math.max(6, total + 1 + away / 2)),
            pose = k => {
              const c = Math.min(1, Math.max(0, k / span)),
                y = away / span,
                z = 2 / span,
                all = 1 - (y + z) / 2,
                f = c < y ? (c * c) / 2 / y : c > 1 - z ? all - (1 - c) ** 2 / 2 / z : c - y / 2,
                r = rider(when((total * f) / all), side, flips);
              const a = ease(k / 2.2),
                b = ease((k - span + 2.2) / 2.2),
                to = (P, Q, k) => ({e: mix(P.e, Q.e, k), f: mix(P.f, Q.f, k), up: unit(mix(P.up, Q.up, k))});
              return seen(to(to(A, r, a), B, b));
            };
          let clear = true,
            late = 0;
          for (let k = 0, gap; k <= span && clear; k += Math.min(0.1, Math.max(0.01, gap / 8))) {
            late = k < 2.3;
            const v = pose(k),
              d = cam(v.az, v.el).d;
            gap = room(v.o.map((c, i) => c + 4 * d[i])) - SQUEEZE * tight;
            clear = gap > 0;
          }
          if (clear)
            return Object.assign(pose, {
              span,
              tiles: Math.abs(xs[off.i] - x0),
              flips: flips.filter(c => !c.gap && q * (xs[off.i] - c.x) > 0).length,
              q,
            });
          if (clear === false && !late) break;
        }
      }
    }
  // Nowhere to go from here, but it can still pay a visit
  const v = face(board[1][0] || board[-1][0]);
  return v ? Object.assign(() => seen(v), {span: 3, tiles: 0, flips: 0, q}) : null;
}
export const far = (az, el, ro, ar) => {
  let hh = 0;
  for (const [r, z] of hull) hh = Math.max(hh, (z + S.h / 2) * Math.cos(el) + r * Math.abs(Math.sin(el)));
  hh += 0.15;
  const c = Math.cos(ro),
    s = Math.sin(ro),
    x = bw + 0.5;
  return {
    az,
    el,
    ro,
    o: [cx0, cy0, -Zt / 2],
    ip: 0,
    hf: Math.max(Math.hypot(hh * c, x * s), Math.hypot(x * c, hh * s) / ar),
  };
};
export const fly = (e, az, el, ro) => ({az, el, ro, o: cam(az, el).d.map((q, i) => e[i] - q * 4), ip: 0.25, hf: 2.8});
