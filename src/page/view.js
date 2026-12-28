import {TAU} from '../model/elements.js';
import {PD} from '../model/data.js';
import {pettifor, alike} from '../model/similarity.js';
import {colv} from '../model/colour.js';
import {S} from '../model/state.js';
import {hull, bw, cx0, cy0, Zt} from '../model/layout.js';
import {cam} from '../model/visibility.js';
import {cv, gl, U, prog, col, nv, nc} from './gl.js';
import {rel, readout} from './panels.js';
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
// Second element of a comparison: the one chosen, or else the closest. It is outlined only when chosen or when the ribbon shows closeness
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
export const cmpZ = () => (colv() ? S.cmp : rel.length ? partner() : 0);
export const hexbg = () => {
  const c = getComputedStyle(document.body)
    .backgroundColor.match(/[\d.]+/g)
    .map(Number);
  return c.slice(0, 3).map(x => x / 255);
};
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
export function draw() {
  if (!show) render(own());
  readout();
}
export function render(v, size) {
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
    gl.drawArrays(gl.TRIANGLES, 0, cw ? nv + nc : nv);
  }
}
