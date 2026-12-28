import {$} from './dom.js';
import {E, TAU} from '../model/elements.js';
import {colouring, colourBy} from '../model/colour.js';
import {S, D, LAY, SKY, chosen, setLoops} from '../model/state.js';
import {show} from './attract.js';

export const LIVE = 'https://lewdwig-v.github.io/periodic-ribbon/';

// The layout, element, colours, background, similarity mix and shape of the loops are kept in the address, after the #, so that a link or a reload brings them back.
// Anything unknown is ignored. A link from the Share button can also have an angle, or ask for a ride: then this returns true
export const restore = () => {
  const q = new URLSearchParams(location.hash.slice(1)),
    lay = q.get('layout'),
    sky = q.get('background');
  if (Object.hasOwn(LAY, lay)) S.lay = lay;
  if (Object.hasOwn(SKY, sky)) S.sky = sky;
  const loops = {stalled: 'cloth', circles: 'arc'}[q.get('loops')];
  if (loops) setLoops(loops);
  colourBy(q.get('colours'));
  S.sel = E.findIndex(e => e[0] == q.get('element')) + 1;
  const w = (q.get('mix') || '').split('-').map(Number),
    sum = w[0] + w[1] + w[2];
  if (w.length == 3 && sum > 0 && sum < Infinity) S.w = w.map(v => v / sum);
  const [turn, tilt] = ['turn', 'tilt'].map(k => parseInt(q.get(k)) % 360);
  if (!isNaN(turn + tilt)) {
    S.az = (turn * TAU) / 360;
    S.el = Math.max(-1.5, Math.min(TAU / 4, (tilt * TAU) / 360));
  }
  return q.get('ride') == '1';
};
const mix = w => w.map(v => +(v * 100).toFixed(2)).join('-');
const hash = more => {
  const q = new URLSearchParams();
  if (S.lay != D.lay) q.set('layout', S.lay);
  if (chosen()) q.set('loops', chosen() == 'cloth' ? 'stalled' : 'circles');
  if (S.sel) q.set('element', E[S.sel - 1][0]);
  if (S.view != D.view) q.set('colours', colouring());
  if (S.sky != D.sky) q.set('background', S.sky);
  if (mix(S.w) != mix(D.w)) q.set('mix', mix(S.w));
  for (const k in more) q.set(k, more[k]);
  return `${q}` && '#' + q;
};
let late;
// Waits for a pause, because browsers limit how often the address may change. A frame's address isn't shown, and may not be allowed to
export const keep = () => {
  if (self !== top) return;
  clearTimeout(late);
  late = setTimeout(() => {
    const to = location.href.split('#')[0] + hash();
    if (to != location.href) history.replaceState(null, '', to);
  }, 400);
};
const degrees = v => Math.round((v * 360) / TAU) % 360;
let gone;
// Beside the button, because a message under the ribbon went unnoticed
const tell = (t, seconds) => {
  $('copied').textContent = t;
  gone = setTimeout(() => ($('copied').textContent = ''), seconds * 1000);
};
$('share').onclick = async () => {
  clearTimeout(gone);
  $('copied').textContent = '';
  const ride = show?.on,
    turned = S.az != D.az || S.el != D.el,
    // A downloaded or embedded copy has no address that others could open
    url =
      (self === top && /^http/.test(location.protocol) ? location.href.split('#')[0] : LIVE) +
      hash(ride ? {ride: 1} : turned ? {turn: (degrees(S.az) + 360) % 360, tilt: degrees(S.el)} : {});
  if (navigator.share && matchMedia('(pointer: coarse)').matches)
    try {
      return await navigator.share({title: document.title, url});
    } catch (e) {
      if (e.name == 'AbortError') return; // changed their mind
    }
  try {
    await navigator.clipboard.writeText(url);
    tell(ride ? 'Link copied. It starts with a ride.' : 'Link copied. It opens the ribbon as you see it now.', 6);
  } catch {
    // Refused, or not there at all: only https pages have a clipboard
    tell('Copy this link: ' + url, 60);
  }
};
// Someone has opened a link to this page in its own tab
addEventListener('hashchange', () => {
  clearTimeout(late); // or it could put the old address back before the page has gone
  location.reload();
});
