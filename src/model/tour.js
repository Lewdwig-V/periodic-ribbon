import {TAU} from './elements.js';
import {S} from './state.js';
import {Zt, cx0, cy0} from './layout.js';
import {far, ease, air, fly, RIDE, blend} from './ride.js';

// Seconds, then the view at k from 0 to 1 through the shot: orbit, plan, fall through the middle, spiral back up past the outside, barrel roll, ride.
// The plan ends in a dolly zoom: perspective grows while the frame keeps its size, so the top of the ribbon looms, the bottom drops away, and the level
// looked at stays as it was. The camera ends up twice as far from that level as from the top, so the top grows to twice its size
export const SHOTS = [
    [12, (k, az, ar) => far(az, 0.32 + 0.16 * Math.sin(TAU * k), 0, ar)],
    [
      11,
      (k, az, ar) => {
        const v = far(az, TAU / 4, 0, ar);
        const away = v.hf / 0.7; // the camera's distance at the end, for the same angle of view as in flight
        v.o[2] += Math.max(0, (Zt - away) / 2) * ease(k * 3); // can't be seen yet
        v.ip = ease(k * 2.6 - 0.9) / away;
        return v;
      },
    ],
    [
      12,
      (k, az) => {
        const [x, y, m] = air().shaft;
        return fly(
          [
            cx0 + x + 0.3 * m * Math.cos(3 * az),
            cy0 + y + 0.3 * m * Math.sin(3 * az),
            7 - ((Zt + 8.3 + S.h) / 0.8) * k,
          ],
          az,
          TAU / 4 - 2.85 * ease(k * 2 - 0.7),
          0,
        );
      },
    ],
    [
      18,
      (k, az) => {
        const a = az + TAU * k,
          t = a + TAU / 4 - 1.05,
          r = air().rim(t);
        return fly(
          [cx0 + r * Math.cos(t), cy0 + r * Math.sin(t), -Zt - 1.6 - S.h + (Zt + 2.8 + S.h) * k],
          a,
          1.2 * (k - 0.5),
          -0.3 * Math.sin(Math.PI * k),
        );
      },
    ],
    [13, (k, az, ar) => far(az, 0.32 + 0.6 * Math.sin(Math.PI * k), TAU * ease(k), ar)],
    [
      RIDE + 2 * 3,
      (k, az, ar, Z) => {
        const r = air().ride(Z || DOORS[0]),
          t = k * (RIDE + 6) - 3,
          home = (a = az) => far(a, 0.32, 0, ar);
        return !r
          ? far(az, -0.5, 0, ar)
          : t <= r.span || r.span > RIDE - CUT
            ? r(t)
            : blend(r(t), home(), (t - r.span) / CUT, [[r(r.span), home(az - SPIN * (t - r.span))]]);
      },
    ],
  ],
  CUT = 3,
  LOOP = SHOTS.reduce((a, s) => a + s[0] - CUT, 0);
// Where to board when nothing is selected. Picked by hand from the 118 for a full-length ride in every layout, with plenty of stalls and near misses,
// from starting points that look different: three run down the ribbon and three back up it
export const DOORS = [1, 6, 26, 68, 79, 92];
// The heading drifts by two whole turns per loop, so the end meets the start exactly
export const SPIN = (2 * TAU) / LOOP;
// Z is the element to board at, or a list to take in turn, one per loop
export function tour(t, az0, ar, Z) {
  if (Z?.length) Z = Z[Math.max(0, Math.floor((t - CUT) / LOOP)) % Z.length];
  let u = t % LOOP,
    i = 0;
  while (u >= SHOTS[i][0] - CUT) u -= SHOTS[i++][0] - CUT;
  const az = az0 + SPIN * t,
    shot = (j, v, z = az) => SHOTS[j][1](v / SHOTS[j][0], z, ar, Z),
    now = shot(i, u);
  if (u >= CUT) return now;
  const j = (i || SHOTS.length) - 1,
    d = SHOTS[j][0] - CUT,
    then = v => [shot(j, d + v, az - SPIN * (u - v)), shot(i, v, az - SPIN * (u - v))];
  return blend(
    shot(j, d + u),
    now,
    u / CUT,
    [0, 0.2, 0.4, 0.6, 0.8].map(q => then(q * u)),
  );
}
// Clips for saving as video: seconds long, and the view at t. Both end where they began, so they loop.
// The ride is one slow turn overall, timed so that it faces its element when it goes in
export function clip(kind, Z, ar, az0 = 0) {
  if (kind == 'show') return {len: LOOP, at: t => tour(t + CUT, az0, ar, Z)};
  const r = air().ride(Z || DOORS[0]);
  if (!r) return null;
  const A = 1,
    B = A + 2.4,
    C = B + r.span + 0.3,
    len = C + CUT + 0.8,
    w = TAU / len,
    home = t => far(r(0).az + w * (t - B), 0.32, 0, ar);
  return {
    len,
    at: t =>
      t < A
        ? home(t)
        : t < B
          ? blend(home(t), r(0), (t - A) / (B - A), [[home(A), r(0)]])
          : t < C
            ? r(t - B)
            : blend(r(r.span), home(t), Math.min(1, (t - C) / CUT), [[r(r.span), home(C)]]),
  };
}
