import {$} from './dom.js';
import {T, TAU} from '../model/elements.js';
import {S} from '../model/state.js';
import {G, at} from '../model/layout.js';
import {cam, cast, dot} from '../model/visibility.js';
import {cv} from './gl.js';
import {paint, own, W, K, Hh} from './view.js';
import {pickZ} from './controls.js';
import {an, show, stop, face} from './attract.js';

// From straight above a ray slips between the walls, so take the uppermost tile whose edge is under the tap
const below = p => {
  for (const g of G)
    for (let i = 0; i < g.n; i++)
      if (g.tiles[i])
        for (let j = 0; j < 9; j++) {
          const a = at(g, (i + (j + 0.5) / 9) / g.n);
          if (Math.hypot(a[0] - p[0], a[1] - p[1]) < 0.2) return T[g.tiles[i] - 1];
        }
  return null;
};
// The tile a camera shows at a point of the canvas. In flight the camera has perspective (ip), so rays meet at its eye
const under = ({az, el, ro, o, ip, hf}, x, y) => {
  const c = cam(az, el),
    X = ((x - W / 2) * hf * 2) / Hh,
    Y = ((Hh / 2 - y) * hf * 2) / Hh,
    C = Math.cos(ro),
    Z = Math.sin(ro),
    off = [0, 1, 2].map(i => c.r[i] * (X * C - Y * Z) + c.u[i] * (X * Z + Y * C)),
    p = off.map((q, i) => q + o[i]);
  return !ip && el > 1.5
    ? below(p)
    : cast(
        p,
        c.d.map((q, i) => q - off[i] * ip),
        true,
        ip ? 0.99 / ip : undefined,
      );
};
// Tiles can be small, so a near miss counts
const near = (v, x, y) => {
  for (const r of [0, 7, 14])
    for (let a = 0; a < (r ? 8 : 1); a++) {
      const t = under(v, x + r * Math.cos((a * TAU) / 8), y + r * Math.sin((a * TAU) / 8));
      if (t) return t;
    }
};
const P = new Map();
let moved = 0,
  from,
  flew,
  passing;
// The menu opens where the right button is let go, which may be outside the canvas
const noMenu = e => e.preventDefault();
cv.oncontextmenu = noMenu;
cv.onpointerdown = e => {
  if (e.button == 2) addEventListener('contextmenu', noMenu, {once: true});
  cancelAnimationFrame(an);
  cv.setPointerCapture(e.pointerId);
  moved = P.size || e.button ? 99 : 0;
  flew = show;
  if (show) passing = near(show.v || own(), e.offsetX, e.offsetY);
  stop();
  from = P.size ? null : [S.az, S.el];
  P.set(e.pointerId, [e.offsetX, e.offsetY]);
};
// Zooms f times, so that whatever is at one point of the canvas ends up at another, or stays where it is
const zoomBy = (f, from, to = from) => {
  const was = S.zoom,
    mid = [cv.clientWidth / 2, cv.clientHeight / 2];
  S.zoom = Math.max(0.6, Math.min(8, was * f));
  [S.px, S.py] = [S.px, S.py].map((p, i) => to[i] - mid[i] - ((from[i] - mid[i] - p) * S.zoom) / was);
};
cv.onpointermove = e => {
  const o = P.get(e.pointerId);
  if (!o) return;
  const n = [e.offsetX, e.offsetY],
    dx = n[0] - o[0],
    dy = n[1] - o[1];
  moved += Math.abs(dx) + Math.abs(dy);
  if (P.size == 1 && (e.shiftKey || e.buttons & 2)) {
    S.px += dx;
    S.py += dy;
  } else if (P.size == 1) {
    S.az -= dx * 0.009;
    S.el = Math.max(-1.5, Math.min(TAU / 4, S.el + dy * 0.007));
  } else {
    const z = [...P].find(x => x[0] != e.pointerId)[1],
      f = Math.hypot(n[0] - z[0], n[1] - z[1]) / Math.max(1, Math.hypot(o[0] - z[0], o[1] - z[1])),
      between = q => [(q[0] + z[0]) / 2, (q[1] + z[1]) / 2];
    zoomBy(f, between(o), between(n));
  }
  P.set(e.pointerId, n);
  paint();
};
cv.onpointerup = e => {
  if (P.size == 1 && moved < 8) {
    // A tap in flight takes the tile that was passing, and lands where it shows
    const t = flew ? passing : near(own(), e.offsetX, e.offsetY);
    if (t || !flew) pickZ(t ? t.Z : 0);
    if (t && flew) face();
  }
  P.delete(e.pointerId);
};
// The browser has taken the swipe to scroll the page, so undo the little it turned the ribbon first
cv.onpointercancel = e => {
  P.delete(e.pointerId);
  if (from) [S.az, S.el] = from;
  paint();
};
// Two fingers are always for the ribbon
cv.addEventListener('touchmove', e => e.touches.length > 1 && e.preventDefault(), {passive: false});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    stop();
    zoomBy(Math.exp(-e.deltaY * 0.0015), [e.offsetX, e.offsetY]);
    paint();
  },
  {passive: false},
);
// The buttons zoom on the selected element, so that it stays in the window, or else on the middle
for (const [i, f] of [
  ['zin', 1.4],
  ['zout', 1 / 1.4],
])
  $(i).onclick = () => {
    stop();
    const t = T[S.sel - 1],
      {o} = own(),
      c = cam(S.az, S.el),
      q = t && at(t.g, (t.i + 0.5) / t.g.n).map((v, k) => v - o[k]);
    zoomBy(f, q ? [W / 2 + dot(q, c.r) * K, Hh / 2 - dot(q, c.u) * K] : [W / 2, Hh / 2]);
    paint();
  };
cv.onkeydown = e => {
  const k = {ArrowLeft: [0.1, 0], ArrowRight: [-0.1, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08]}[e.key];
  if (k && !(e.altKey || e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    stop();
    S.az += k[0];
    S.el = Math.max(-1.5, Math.min(TAU / 4, S.el + k[1]));
    paint();
  }
};
