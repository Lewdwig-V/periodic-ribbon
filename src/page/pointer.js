import {T, TAU} from '../model/elements.js';
import {S} from '../model/state.js';
import {G, at, cx0, cy0, Zt} from '../model/layout.js';
import {cam, cast} from '../model/visibility.js';
import {cv} from './gl.js';
import {paint, fit, W, K, Hh} from './view.js';
import {pickZ} from './controls.js';
import {an, show, stop} from './attract.js';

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
const P = new Map();
let moved = 0,
  from;
// The menu opens where the right button is let go, which may be outside the canvas
const noMenu = e => e.preventDefault();
cv.oncontextmenu = noMenu;
cv.onpointerdown = e => {
  if (e.button == 2) addEventListener('contextmenu', noMenu, {once: true});
  cancelAnimationFrame(an);
  cv.setPointerCapture(e.pointerId);
  moved = P.size || show || e.button ? 99 : 0;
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
    fit();
    const c = cam(S.az, S.el),
      x = (e.offsetX - W / 2 - S.px) / K,
      y = -(e.offsetY - Hh / 2 - S.py) / K,
      p = [0, 1, 2].map(i => [cx0, cy0, -Zt / 2][i] + c.r[i] * x + c.u[i] * y),
      t = S.el > 1.5 ? below(p) : cast(p, c.d, true);
    pickZ(t ? t.Z : 0);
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
