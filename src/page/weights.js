import {$, say} from './dom.js';
import {E} from '../model/elements.js';
import {AX, regions, alike} from '../model/similarity.js';
import {S} from '../model/state.js';
import {nearest} from './view.js';
import {all} from './controls.js';

$('weights').innerHTML =
  `<div id="tri" tabindex="0" role="group" aria-label="Mix of properties that count as similar. Arrow keys move the balance."><canvas width="400" height="346"></canvas><svg viewBox="0 0 200 173.2" aria-hidden="true"><path d="M100 0L0 173.2H200Z" class="rim"></path><g id="zones"></g><g id="knob"><circle r="16" class="grip"></circle><circle r="12.5"></circle><text></text></g></svg></div>` +
  AX.map(
    ([n, d, c], i) =>
      `<button class="ax" data-i="${i}" title="Mostly ${n.toLowerCase()}"><b><i style="background:rgb(${c})"></i>${n}</b><small><span id="w${i}"></span> ${d}</small></button>`,
  ).join('') +
  '<button id="even">Even balance</button><p class="soft" id="trinote"></p>';
const VX = [
  [100, 0],
  [0, 173.2],
  [200, 173.2],
];
const bary = (x, y) => {
  const a = 1 - y / 173.2,
    c = (x - 100 * a) / 200;
  let w = [a, 1 - a - c, c].map(v => Math.max(0, v));
  const t = w[0] + w[1] + w[2];
  return w.map(v => v / t);
};
const setW = w => {
  S.w = w;
  all();
  const z = S.sel && nearest(alike);
  say(
    `${AX.map(([n], i) => `${n} ${$('w' + i).textContent}`).join(', ')}.` +
      (z ? ` Closest to ${E[S.sel - 1][1].toLowerCase()}: ${E[z - 1][1].toLowerCase()}.` : ''),
  );
};
// Mixing field, like an RGB gamut chart: corners are pure, the middle is white
{
  const c = $('tri').querySelector('canvas'),
    x = c.getContext('2d'),
    w = c.width,
    h = c.height,
    im = x.createImageData(w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const a = 1 - (j + 0.5) / h,
        s = (i + 0.5) / w - a / 2,
        q = [a, 1 - a - s, s];
      const full = [0, 1, 2].map(k => q.reduce((t, v, n) => t + Math.max(0, v) * AX[n][2][k], 0) / Math.max(...q)),
        top = Math.max(255, ...full),
        p = (j * w + i) * 4;
      for (let k = 0; k < 3; k++) im.data[p + k] = (full[k] / top) * 255;
      im.data[p + 3] = 255;
    }
  x.putImageData(im, 0, 0);
}
const xy = w => [0, 1].map(k => w.reduce((s, v, i) => s + v * VX[i][k], 0));
let zoneKey = -1,
  zones = [];
// Borders where the closest element changes. Regions too small to hold their symbol get it outside, on a leader line
function drawZones() {
  if (zoneKey == S.sel) return;
  zoneKey = S.sel;
  zones = (S.sel ? regions(S.sel) : []).map(r => {
    const p = r.p.map(xy);
    let A = 0,
      X = 0,
      Y = 0;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        c = a[0] * b[1] - b[0] * a[1];
      A += c;
      X += (a[0] + b[0]) * c;
      Y += (a[1] + b[1]) * c;
    });
    X /= 3 * A;
    Y /= 3 * A;
    const inr = Math.min(
      ...p.map((a, i) => {
        const b = p[(i + 1) % p.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return l < 1e-6 ? 1e9 : Math.abs((b[0] - a[0]) * (a[1] - Y) - (a[0] - X) * (b[1] - a[1])) / l;
      }),
    );
    return {...r, p, X, Y, f: Math.min(14, inr * 1.15)};
  });
  const edge = [
    [0, 1],
    [0, 2],
    [1, 2],
  ].map(([i, j]) => {
    const a = VX[i],
      b = VX[j],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    let n = [t[1], -t[0]];
    if ((a[0] - 100) * n[0] + (a[1] - 115.5) * n[1] < 0) n = n.map(v => -v);
    return {a, t, n, l, on: []};
  });
  for (const z of zones)
    if (z.f < 8) {
      const d = edge.map(e => (e.a[0] - z.X) * e.n[0] + (e.a[1] - z.Y) * e.n[1]),
        e = edge[d.indexOf(Math.min(...d))];
      z.u = (z.X - e.a[0]) * e.t[0] + (z.Y - e.a[1]) * e.t[1];
      e.on.push(z);
    }
  let out = '',
    low = false;
  for (const e of edge) {
    e.on.sort((a, b) => a.u - b.u);
    e.on.forEach((z, i) => {
      if (i) z.v = Math.max(z.u, e.on[i - 1].v + 15);
      else z.v = z.u;
    });
    const over = e.on.length ? Math.max(0, e.on[e.on.length - 1].v - e.l + 2) : 0;
    for (const z of e.on) {
      z.v -= over;
      const q = k => [0, 1].map(m => e.a[m] + e.t[m] * z.v + e.n[m] * k),
        a = q(4),
        b = q(12);
      out += `<g data-z="${z.z}"><path d="M${z.X} ${z.Y}L${a}" class="lead2"></path><text x="${b[0]}" y="${b[1]}" class="out">${E[z.z - 1][0]}</text></g>`;
      if (e.n[1] > 0.9) low = true;
    }
  }
  $('tri').style.marginBottom = low ? '34px' : '';
  $('zones').innerHTML =
    zones.map(z => `<path d="M${z.p.join('L')}Z"></path>`).join('') +
    zones
      .map(z =>
        z.f < 8 ? '' : `<text x="${z.X}" y="${z.Y}" data-z="${z.z}" style="font-size:${z.f}px">${E[z.z - 1][0]}</text>`,
      )
      .join('') +
    out;
}
export function tri() {
  const w = S.w,
    [x, y] = xy(w),
    p = w.map(v => Math.round(v * 100));
  p[p.indexOf(Math.max(...p))] += 100 - p[0] - p[1] - p[2];
  p.forEach((v, i) => ($('w' + i).textContent = v + '%'));
  $('knob').setAttribute('transform', `translate(${x} ${y})`);
  drawZones();
  const w1 = S.sel && zones.length ? nearest(alike) : 0;
  $('knob').lastChild.textContent = w1 ? E[w1 - 1][0] : '';
  if (!w1) {
    $('trinote').textContent = S.sel
      ? `There is too little data on ${E[S.sel - 1][0]}.`
      : 'Drag the dot towards what matters most. Select an element to see its closest match for each mix.';
    return;
  }
  const A = E[S.sel - 1][0],
    now = E[w1 - 1][0],
    rest = zones
      .filter(z => z.z != w1)
      .sort((a, b) => b.area - a.area)
      .map(z => E[z.z - 1][0]);
  $('knob').lastChild.textContent = now;
  for (const t of $('zones').querySelectorAll('[data-z]')) t.style.display = t.dataset.z == w1 ? 'none' : '';
  $('trinote').textContent =
    `Drag the dot towards what matters most. It shows the closest match to ${A} for that mix: ${now} here${rest.length ? `, and past the lines ${rest.join(', ')}` : ', and everywhere else too'}.`;
}
{
  const t = $('tri');
  let on = false;
  const mv = e => {
    const b = t.getBoundingClientRect();
    setW(
      bary(
        ((e.clientX - b.left) / b.width) * 200,
        Math.min(173.2, Math.max(0, ((e.clientY - b.top) / b.height) * 173.2)),
      ),
    );
  };
  // A mouse can drag from anywhere. A finger drags only the dot, because a swipe elsewhere may be meant for the page, but a tap still places it
  t.onpointerdown = e => {
    on = e.pointerType == 'mouse' || !!e.target.closest('#knob');
    if (!on) return;
    t.setPointerCapture(e.pointerId);
    mv(e);
  };
  t.onpointermove = e => on && mv(e);
  t.onpointerup = t.onpointercancel = () => (on = false);
  t.addEventListener('touchmove', e => on && e.preventDefault(), {passive: false});
  t.onclick = mv;
  t.onkeydown = e => {
    const k = {
      ArrowUp: [0.05, -0.025, -0.025],
      ArrowDown: [-0.05, 0.025, 0.025],
      ArrowLeft: [0, 0.05, -0.05],
      ArrowRight: [0, -0.05, 0.05],
    }[e.key];
    if (!k || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const w = S.w.map((v, i) => Math.max(0, v + k[i])),
      n = w[0] + w[1] + w[2];
    setW(w.map(v => v / n));
  };
  $('weights').onclick = e => {
    const b = e.target.closest('button');
    if (b) setW(b.id == 'even' ? [1 / 3, 1 / 3, 1 / 3] : [0, 1, 2].map(i => (i == b.dataset.i ? 0.9 : 0.05)));
  };
}
