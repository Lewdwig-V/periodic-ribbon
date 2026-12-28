import {$, say} from './dom.js';
import {E} from '../model/elements.js';
import {alike, pct} from '../model/similarity.js';
import {colourBy} from '../model/colour.js';
import {LAY, SKY, S, D, even, setLoops} from '../model/state.js';
import {geom} from '../model/layout.js';
import {mesh} from './gl.js';
import {paint} from './view.js';
import {ui, info, near} from './panels.js';
import {show, stop, ride, an, face} from './attract.js';

const GROUPS = [
    ['Ours', ['pair', 'conc']],
    ['From history', ['cro', 'sch', 'nest', 'four', 'three']],
  ],
  ORDER = GROUPS.flatMap(g => g[1]);
$('lay').innerHTML = GROUPS.map(
  ([n, k]) => `<optgroup label="${n}">${k.map(x => `<option value="${x}">${LAY[x][0]}</option>`).join('')}</optgroup>`,
).join('');
$('sky').innerHTML = Object.keys(SKY)
  .map(k => `<option value="${k}">${SKY[k][0]}</option>`)
  .join('');
$('sky').onchange = e => {
  S.sky = e.target.value;
  ui();
  info();
  paint();
};
// Opens in the middle of its frame, and not from straight above, where only Concentric rings makes sense
const setLay = k => {
    cancelAnimationFrame(an); // a turn made for the last layout
    S.lay = k;
    S.px = S.py = 0;
    if (S.el > 1.25 && k != 'conc') S.el = D.el;
    all();
  },
  // The menu speaks for itself, but its arrows don't
  turn = d => {
    setLay(ORDER[(ORDER.indexOf(S.lay) + d + ORDER.length) % ORDER.length]);
    say(`Layout: ${LAY[S.lay][0]}.`);
  };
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
for (const k of ['H', 'h']) {
  const set = v => {
    S[k] = v;
    all();
  };
  let was;
  $(k).oninput = e => set(+e.target.value);
  $(k).onpointerdown = () => (was = S[k]);
  // The touch turned out to be a swipe that scrolls the page
  $(k).onpointercancel = () => set(was);
}
$('view').onchange = e => {
  colourBy(e.target.value);
  all();
};
for (const i of ['mode', 'loop'])
  $(i).onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      if (i == 'loop') setLoops(b.dataset.v);
      else S.mode = b.dataset.v;
      all();
      $(i).querySelector(`[data-v=${b.dataset.v}]`).focus();
    }
  };
$('find').onchange = e => {
  cancelAnimationFrame(an); // a turn towards an earlier choice
  pickZ(+e.target.value);
  if (S.sel) face();
};
// With nothing selected, forwards starts at hydrogen and back starts at the end
$('finder').onclick = e => {
  const s = +e.target.dataset.s;
  if (s) pickZ((((S.sel || (s < 0 ? 119 : 0)) + s + 117) % 118) + 1);
};
const setCmp = z => {
  S.cmp = z;
  S.pair = 0;
  near();
  mesh();
  paint();
  const s = alike(S.sel, z);
  say(
    `${E[S.sel - 1][1]} and ${E[z - 1][1].toLowerCase()}: ${s == null ? 'too little data for a similarity score' : 'similarity ' + pct(s)}.`,
  );
};
$('near').onclick = e => {
  const z = e.target.closest('button')?.dataset.z;
  if (!z) return;
  setCmp(+z);
  $('near').querySelector(`[data-z="${z}"]`).focus();
};
$('cmp').onchange = e => setCmp(+e.target.value);
$('goto').onclick = () => {
  S.pair = 0;
  S.cmp = S.sel;
  S.sel = +$('cmp').value;
  info();
  mesh();
  paint();
};
$('map').onclick = e => e.target.dataset.z && pickZ(+e.target.dataset.z);
export const pickZ = z => {
  S.sel = z;
  S.cmp = S.pair = 0;
  info();
  mesh();
  paint();
  if (z && show?.on) ride();
};
// Reset asks first, and says what would be lost. A changed viewing angle alone isn't worth a question
const PARTS = [
  ['layout', 'lay'],
  ['selected element', 'sel'],
  ['ribbon colours', 'view', 'prop'],
  ['background', 'sky'],
  ['similarity mix', 'w'],
  ['ribbon shape', 'H', 'h', 'mode', 'loop'],
  ['choice of links on Pettifor’s line', 'src'],
  ['viewing angle', 'az', 'el', 'zoom', 'px', 'py'],
];
const differs = k => (k == 'w' ? !even() : S[k] !== D[k]),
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
