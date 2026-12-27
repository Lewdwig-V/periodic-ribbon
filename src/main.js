import {T} from './model/elements.js';
import {at, G} from './model/layout.js';
import {sim} from './model/similarity.js';
import {S} from './model/state.js';
import {cam, score} from './model/visibility.js';
import {atlas, cv} from './page/gl.js';
import {paint} from './page/view.js';
import {near} from './page/panels.js';
import {SECS, all} from './page/controls.js';
import {tri} from './page/weights.js';
import {calm, play} from './page/attract.js';
import './page/film.js';
import './page/pointer.js';

// For test/page.test.mjs
self.PT = {S, T, at, cam, score, sim, track: () => G};
for (const q of SECS) q.open = S.open.includes(q.id.slice(2));
atlas();
all();
document.fonts
  ?.load('750 40px Archivo')
  .then(() => {
    atlas();
    paint();
  })
  .catch(() => {});
// Like any arcade machine it starts itself, but only if the page has been left alone since it loaded and motion is welcome
const wait = setTimeout(() => {
  if (!document.hidden && !calm.matches) play();
}, 45e3);
for (const k of ['pointerdown', 'keydown', 'wheel'])
  addEventListener(k, () => clearTimeout(wait), {once: true, capture: true, passive: true});
const ro = new ResizeObserver(() => {
  paint();
  tri();
});
ro.observe(cv);
const mo = new MutationObserver(() => {
  near();
  paint();
});
mo.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
matchMedia('(prefers-color-scheme:dark)').onchange = () => {
  near();
  paint();
};
