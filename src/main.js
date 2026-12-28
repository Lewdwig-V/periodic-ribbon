import {T} from './model/elements.js';
import {at, G} from './model/layout.js';
import {sim} from './model/similarity.js';
import {S, D} from './model/state.js';
import {cam, score} from './model/visibility.js';
import {atlas, cv} from './page/gl.js';
import {paint} from './page/view.js';
import {near} from './page/panels.js';
import {SECS, all} from './page/controls.js';
import {calm, play, show, face, start} from './page/attract.js';
import {restore} from './page/address.js';
import './page/film.js';
import './page/pointer.js';

// For test/page.test.mjs
self.PT = {S, T, at, cam, score, sim, track: () => G, flight: () => show?.v};
for (const q of SECS) q.open = S.open.includes(q.id.slice(2));
atlas();
const ride = restore();
all();
if (S.sel && S.az == D.az && S.el == D.el) face(); // unless the link has an angle
if (ride && !calm.matches) start();
// Added here and not in the markup, where the page would wait for it, even if the font server never answers
const font = document.createElement('link');
font.rel = 'stylesheet';
font.href = 'https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;750&display=swap';
font.onload = () =>
  document.fonts
    .load('750 40px Archivo')
    .then(() => {
      atlas();
      paint();
    })
    .catch(() => {});
document.head.append(font);
// Like any arcade machine it starts itself, but only if the page has been left alone since it loaded and motion is welcome
const wait = setTimeout(() => {
  if (!document.hidden && !calm.matches) play(false);
}, 45e3);
for (const k of ['pointerdown', 'keydown', 'wheel'])
  addEventListener(k, () => clearTimeout(wait), {once: true, capture: true, passive: true});
new ResizeObserver(() => paint()).observe(cv);
for (const q of ['(prefers-color-scheme:dark)', '(forced-colors: active)'])
  matchMedia(q).onchange = () => {
    near();
    paint();
  };
