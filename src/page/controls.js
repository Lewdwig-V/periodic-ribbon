import {$} from './dom.js';
import {colv} from '../model/colour.js';
import {LAY, S, D} from '../model/state.js';
import {T} from '../model/elements.js';
import {score} from '../model/visibility.js';
import {geom} from '../model/layout.js';
import {mesh} from './gl.js';
import {paint} from './view.js';
import {ui, info, near} from './panels.js';
import {show, stop, play, an} from './attract.js';

const GROUPS = [
    ['Signature elements', ['pair', 'conc']],
    ['Historical, idealised', ['cro', 'sch', 'nest', 'four', 'three']],
  ],
  ORDER = GROUPS.flatMap(g => g[1]);
$('lay').innerHTML = GROUPS.map(
  ([n, k]) => `<optgroup label="${n}">${k.map(x => `<option value="${x}">${LAY[x][0]}</option>`).join('')}</optgroup>`,
).join('');
const setLay = k => {
    S.lay = k;
    all();
  },
  turn = d => setLay(ORDER[(ORDER.indexOf(S.lay) + d + ORDER.length) % ORDER.length]);
$('lay').onchange = e => setLay(e.target.value);
$('prev').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
export const all = () => {
  geom();
  ui();
  info();
  mesh();
  paint();
};
$('H').oninput = e => {
  S.H = +e.target.value;
  all();
};
$('h').oninput = e => {
  S.h = +e.target.value;
  all();
};
for (const i of ['mode', 'loop', 'view'])
  $(i).onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      S[b.dataset.k] = b.dataset.v;
      if (i == 'view' && !colv() && !S.sel) S.sel = 3;
      all();
      $(i).querySelector(`[data-v=${b.dataset.v}]`).focus();
    }
  };
$('find').onchange = e => {
  cancelAnimationFrame(an); // a turn towards an earlier choice
  pickZ(+e.target.value);
  if (!S.sel || show) return;
  // An element looked up by name may be out of sight
  score(S.az, S.el);
  if (!T[S.sel - 1].vis) $('best').click();
};
// With nothing selected, forwards starts at hydrogen and back starts at the end
$('finder').onclick = e => {
  const s = +e.target.dataset.s;
  if (s) pickZ((((S.sel || (s < 0 ? 119 : 0)) + s + 117) % 118) + 1);
};
const setCmp = z => {
  S.cmp = z;
  near();
  mesh();
  paint();
};
$('near').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.p) {
    S.prop = b.dataset.p;
    near();
    mesh();
    paint();
    $('near').querySelector(`[data-p=${S.prop}]`).focus();
  } else {
    const z = b.dataset.z;
    $('s-compare').open = true;
    setCmp(+z);
    $('near').querySelector(`[data-z="${z}"]`)?.focus();
  }
};
$('cmp').onchange = e => setCmp(+e.target.value);
$('goto').onclick = () => {
  S.cmp = S.sel;
  S.sel = +$('cmp').value;
  info();
  mesh();
  paint();
};
$('map').onclick = e => e.target.dataset.z && pickZ(+e.target.dataset.z);
export const pickZ = z => {
  S.sel = z;
  S.cmp = 0;
  info();
  mesh();
  paint();
  if (z && show?.on) {
    stop();
    if (show) show.again = true;
    else play();
  }
};
// Reset asks first, and says what would be lost. A changed viewing angle alone isn't worth a question
const PARTS = [
  ['layout', 'lay'],
  ['selected element', 'sel'],
  ['ribbon colours', 'view', 'prop'],
  ['Similarity mix', 'w'],
  ['ribbon shape', 'H', 'h', 'mode', 'loop'],
  ['choice of links on Pettifor’s line', 'src'],
  ['viewing angle', 'az', 'el', 'zoom', 'px', 'py'],
];
const differs = k => (k == 'w' ? S.w.some((v, i) => Math.abs(v - D.w[i]) > 0.004) : S[k] !== D[k]),
  changed = () => PARTS.filter(([, ...k]) => k.some(differs)).map(p => p[0]);
const reset = () => {
  stop();
  cancelAnimationFrame(an);
  Object.assign(S, D, {open: S.open});
  all();
};
$('reset').onclick = () => {
  const c = changed();
  if (!c.length) {
    $('msg').textContent = 'Everything is already at its starting settings.';
    return;
  }
  if (c.length == 1 && c[0] == 'viewing angle') return reset();
  $('askp').textContent =
    `This puts your ${new Intl.ListFormat('en-GB').format(c)} back to the starting settings. It can’t be undone.`;
  $('ask').returnValue = '';
  $('ask').showModal();
};
$('ask').onclose = () => {
  if ($('ask').returnValue == 'yes') reset();
};
export const SECS = [...document.querySelectorAll('#secs details')];
for (const d of SECS)
  d.ontoggle = () => {
    S.open = SECS.filter(q => q.open).map(q => q.id.slice(2));
    near();
  };
