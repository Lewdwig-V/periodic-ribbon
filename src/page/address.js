import {E} from '../model/elements.js';
import {colouring, colourBy} from '../model/colour.js';
import {S, D, LAY} from '../model/state.js';

// The layout, element, colours and similarity mix are kept in the address, after the #, so that a link or a reload brings them back.
// Anything unknown is ignored
export const restore = () => {
  const q = new URLSearchParams(location.hash.slice(1)),
    lay = q.get('layout');
  if (Object.hasOwn(LAY, lay)) S.lay = lay;
  colourBy(q.get('colours'));
  S.sel = E.findIndex(e => e[0] == q.get('element')) + 1;
  const w = (q.get('mix') || '').split('-').map(Number),
    sum = w[0] + w[1] + w[2];
  if (w.length == 3 && sum > 0 && sum < Infinity) S.w = w.map(v => v / sum);
};
const mix = w => w.map(v => +(v * 100).toFixed(2)).join('-');
let late;
// Waits for a pause, because browsers limit how often the address may change. A frame's address isn't shown, and may not be allowed to
export const keep = () => {
  if (self !== top) return;
  clearTimeout(late);
  late = setTimeout(() => {
    const q = new URLSearchParams();
    if (S.lay != D.lay) q.set('layout', S.lay);
    if (S.sel) q.set('element', E[S.sel - 1][0]);
    if (S.view != D.view) q.set('colours', colouring());
    if (mix(S.w) != mix(D.w)) q.set('mix', mix(S.w));
    const to = location.href.split('#')[0] + (`${q}` && '#' + q);
    if (to != location.href) history.replaceState(null, '', to);
  }, 400);
};
// Someone has opened a link to this page in its own tab
addEventListener('hashchange', () => location.reload());
