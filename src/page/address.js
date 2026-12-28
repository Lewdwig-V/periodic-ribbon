import {E} from '../model/elements.js';
import {PROPS} from '../model/colour.js';
import {S, D, LAY, VIEW} from '../model/state.js';

// The layout, element and colours are kept in the address, after the #, so that a link or a reload brings them back.
// Property colours go by the property's own name. Anything unknown is ignored
export const restore = () => {
  const q = new URLSearchParams(location.hash.slice(1)),
    lay = q.get('layout'),
    c = q.get('colours');
  if (Object.hasOwn(LAY, lay)) S.lay = lay;
  if (Object.hasOwn(VIEW, c)) S.view = c;
  if (Object.hasOwn(PROPS, c)) {
    S.view = 'prop';
    S.prop = c;
  }
  S.sel = E.findIndex(e => e[0] == q.get('element')) + 1;
};
let late;
// Waits for a pause, because browsers limit how often the address may change. A frame's address isn't shown, and may not be allowed to
export const keep = () => {
  if (self !== top) return;
  clearTimeout(late);
  late = setTimeout(() => {
    const q = new URLSearchParams();
    if (S.lay != D.lay) q.set('layout', S.lay);
    if (S.sel) q.set('element', E[S.sel - 1][0]);
    if (S.view != D.view) q.set('colours', S.view == 'prop' ? S.prop : S.view);
    const to = location.href.split('#')[0] + (`${q}` && '#' + q);
    if (to != location.href) history.replaceState(null, '', to);
  }, 400);
};
// Someone has opened a link to this page in its own tab
addEventListener('hashchange', () => location.reload());
