import {$} from './dom.js';
import {T, TAU} from '../model/elements.js';
import {PD} from '../model/data.js';
import {pettifor, alike} from '../model/similarity.js';
import {S, SKY} from '../model/state.js';
import {G, at, hull, bw, cx0, cy0, Zt} from '../model/layout.js';
import {cam, cast} from '../model/visibility.js';
import {cv, gl, U, prog, col, nv, nc, GRIDV} from './gl.js';
import {readout} from './panels.js';
import {show} from './attract.js';

export let W = 1,
  Hh = 1,
  K = 1;
export const measure = () => {
  W = cv.clientWidth;
  Hh = cv.clientHeight;
};
export function fit() {
  measure();
  const ce = Math.cos(S.el),
    se = Math.abs(Math.sin(S.el));
  let hh = 0;
  for (const [r, z] of hull) hh = Math.max(hh, (z + S.h / 2) * ce + r * se);
  hh += 0.15;
  K = Math.min(Hh / 2 / hh, W / 2 / (bw + 0.5)) * S.zoom;
}
// One hue, recedes towards the page background at the low end
const ramp = () =>
  hexbg()[0] > 0.5
    ? [
        [0.84, 0.91, 0.98],
        [0.25, 0.54, 0.87],
        [0.03, 0.14, 0.36],
      ]
    : [
        [0.09, 0.19, 0.38],
        [0.2, 0.48, 0.84],
        [0.86, 0.93, 1],
      ];
export const css = c => `rgb(${c.map(v => Math.round(v * 255))})`,
  mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  rampRgb = v => {
    const m = ramp();
    return v < 0.5 ? mixc(m[0], m[1], v * 2) : mixc(m[1], m[2], v * 2 - 1);
  },
  rampAt = v => css(rampRgb(v)),
  // Black or white, whichever has more contrast with a colour: at least 4.5 to 1
  onTop = c => (0.2126 * c[0] ** 2.2 + 0.7152 * c[1] ** 2.2 + 0.0722 * c[2] ** 2.2 > 0.18 ? '#000' : '#fff');
// Second element of a comparison, outlined on the ribbon: the one chosen, or else the closest
export const nearest = f => {
  let z = 0,
    m = -1;
  for (let b = 1; b < 104; b++) {
    const v = b == S.sel ? null : f(S.sel, b);
    if (v != null && v > m) {
      m = v;
      z = b;
    }
  }
  return z;
};
export const partner = () =>
  !S.sel || !PD[S.sel - 1]
    ? 0
    : S.cmp && S.cmp != S.sel
      ? S.cmp
      : nearest(S.view == 'pet' ? pettifor : alike) || nearest(pettifor);
const rgb = c =>
  c
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map(x => x / 255);
// The colour behind the ribbon
export const hexbg = () => rgb(getComputedStyle($('stage')).backgroundColor);
const forced = matchMedia('(forced-colors: active)');
let q = 0;
export const paint = () => {
  q ||= requestAnimationFrame(() => {
    q = 0;
    draw();
  });
};
// The view the controls are set to
export const own = () => {
  fit();
  const c = cam(S.az, S.el);
  return {
    az: S.az,
    el: S.el,
    ro: 0,
    o: [cx0, cy0, -Zt / 2].map((q, i) => q + (c.u[i] * S.py - c.r[i] * S.px) / K),
    ip: 0,
    hf: Hh / 2 / K,
  };
};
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
export const under = ({az, el, ro, o, ip, hf}, x, y) => {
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
export function draw() {
  if (!show) render(own());
  readout();
}
// Without a size it is drawn for the page. `bare` leaves out the background's grid
export function render(v, size, bare) {
  const c = cam(v.az, v.el),
    Cr = Math.cos(v.ro),
    Sr = Math.sin(v.ro);
  if (gl) {
    const r = Math.min(devicePixelRatio || 1, 2.5),
      [w, h] = size || [Math.round(W * r), Math.round(Hh * r)],
      shape = size ? h / w : Hh / W;
    if (cv.width != w || cv.height != h) {
      cv.width = w;
      cv.height = h;
    }
    gl.viewport(0, 0, w, h);
    const bg = hexbg();
    gl.clearColor(...bg, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(
      U.r,
      c.r.map((q, i) => q * Cr + c.u[i] * Sr),
    );
    gl.uniform3fv(
      U.u,
      c.u.map((q, i) => q * Cr - c.r[i] * Sr),
    );
    gl.uniform3fv(U.d, c.d);
    gl.uniform3fv(U.o, v.o);
    gl.uniform1f(U.ip, v.ip);
    gl.uniform2f(U.k, shape / v.hf, 1 / v.hf);
    gl.uniform1f(U.h, S.h);
    gl.uniform1f(U.pm, +(S.view == 'prop'));
    gl.uniform3fv(gl.getUniformLocation(prog, 'M'), ramp().flat());
    gl.uniform3fv(U.bg, bg);
    gl.uniform3fv(gl.getUniformLocation(prog, 'C'), [...col.s, ...col.p, ...col.d, ...col.f]);
    const cw = 0.07 * Math.min(1, Math.max(0, (v.el - 1.3) / (TAU / 4 - 1.3)));
    gl.uniform1f(U.cw, cw);
    // Lines one pixel wide on the page. In a picture or video, as wide as on a page 480 pixels high
    gl.uniform1f(U.px, 2 / (size ? 480 : Hh));
    const line = rgb(getComputedStyle(cv).color);
    gl.uniform3fv(U.net, S.sky == 'page' ? mixc(bg, line, 0.6) : line);
    const from = !bare && !forced.matches && (S.sky == 'page' || SKY[S.sky][3]) ? 0 : GRIDV;
    gl.drawArrays(gl.TRIANGLES, from, (cw ? nv + nc : nv) - from);
  }
}
