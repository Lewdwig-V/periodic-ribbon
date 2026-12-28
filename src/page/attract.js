import {$, say} from './dom.js';
import {E, T, TAU} from '../model/elements.js';
import {S} from '../model/state.js';
import {best, score} from '../model/visibility.js';
import {blend, air} from '../model/ride.js';
import {tour, LOOP, SHOTS, CUT, DOORS, SPIN} from '../model/tour.js';
import {cv, gl} from './gl.js';
import {measure, W, Hh, own, draw, render} from './view.js';

// Asked for, it goes straight to the ride, boarding at the selected element if there is one. By itself it starts with the rest of the show.
// Selecting an element on the way changes trains.
// The ride: runs until stopped, then eases back to a view you can use. Layouts, colours and selection can be changed while it flies
export const calm = matchMedia('(prefers-reduced-motion:reduce)'),
  lbl = () => {
    $('demo').textContent = $('fly').textContent = show?.on
      ? 'Stop'
      : S.sel
        ? 'Ride from ' + E[S.sel - 1][0]
        : 'Take a ride';
    $('seen').style.visibility = show ? 'hidden' : '';
    if (show) {
      $('lost').textContent = '';
      $('mini').className = 'away';
    }
    $('who').textContent = S.sel && !show ? E[S.sel - 1][1] : '';
  };
export let show = null;
function roll(n) {
  if (!show) return;
  const dt = Math.min(0.1, Math.max(0, (n - (show.n ?? n)) / 1e3));
  show.n = n;
  measure();
  show.t += dt;
  if (show.on)
    show.v = blend(
      show.from,
      tour(
        show.board ? LOOP - SHOTS[5][0] + 2 * CUT + Math.max(0, show.t - 2) : show.t + CUT,
        show.az,
        W / Hh,
        show.at,
      ),
      Math.min(1, show.t / (show.board ? 2 : 1.6)),
    );
  else if (show.t < 0.7) show.v = blend(show.from, own(), show.t / 0.7);
  else {
    const again = show.again;
    show = null;
    lbl();
    draw();
    if (again) play();
    return;
  }
  if (cv.getBoundingClientRect().bottom > 0) render(show.v);
  show.f = requestAnimationFrame(roll);
}
// Boarding points are shuffled once per visit, then taken in turn, so none comes round again before the rest
let queue = DOORS.map(z => [Math.random(), z])
  .sort((a, b) => a[0] - b[0])
  .map(q => q[1]);
export const nextDoor = () => {
  queue = [...queue.slice(1), queue[0]];
  return queue[0];
};
export function play(board = true) {
  if (!gl || show?.on) return;
  cancelAnimationFrame(an);
  const from = show?.v || own();
  cancelAnimationFrame(show?.f);
  S.zoom = 1;
  S.px = S.py = 0;
  $('msg').textContent = '';
  show = {on: true, t: 0, from, az: from.az - SPIN * CUT, board, at: S.sel || (nextDoor(), queue)};
  air().ride(S.sel || queue[0]); // plan the first ride now, not in mid-flight
  lbl();
  show.f = requestAnimationFrame(roll);
}
export function stop() {
  if (!show?.on) return false;
  S.az = show.v?.az ?? S.az;
  S.el = Math.max(-1.1, Math.min(TAU / 4, show.v?.el ?? S.el));
  if (calm.matches) {
    cancelAnimationFrame(show.f);
    show = null;
  } else show = {...show, on: false, t: 0, from: show.v || own()};
  lbl();
  say('');
  if (!show) draw();
  return true;
}
// Ends the flight at once, without easing back
export function drop() {
  if (!show) return;
  cancelAnimationFrame(show.f);
  show = null;
  lbl();
}
// Boards, landing first if already in the air
export const ride = () => {
  if (stop() && show) show.again = true;
  else play();
};
export const start = () => {
  ride();
  if (!show) return;
  if (isFull()) return say('The ride has started.'); // the Stop button is right there, and Escape may leave full screen first
  say('The ride has started. Press Escape to stop.');
  // On a phone, or zoomed in, the ride or its Stop button can be below the window
  if ($('acts').getBoundingClientRect().bottom > innerHeight)
    $('stage').scrollIntoView({behavior: calm.matches ? 'auto' : 'smooth'});
};
const halt = () => {
  const flying = stop();
  if (flying) say('The ride has stopped.');
  return flying;
};
$('board').onclick = start;
$('demo').onclick = $('fly').onclick = () => halt() || start();
// Full screen shows the frame alone, so the ride has a button of its own there.
// iPhones allow it only for video, so there, and wherever else the browser refuses, the frame fills the window instead (style.css)
const isFull = () => $('stage').classList.contains('full');
const setFull = on => {
  $('stage').classList.toggle('full', on);
  $('full').title = on ? 'Leave full screen' : 'Full screen';
  // Or the keyboard would reach the controls behind it
  for (const e of document.querySelectorAll('header, .side, footer, #main > :not(#stage)')) e.inert = on;
};
$('stage').onfullscreenchange = () => setFull(!!document.fullscreenElement);
$('full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (isFull()) setFull(false);
  else if (document.fullscreenEnabled)
    $('stage')
      .requestFullscreen()
      .catch(() => setFull(true));
  else setFull(true);
};
document.addEventListener('keydown', e => {
  // In a dialog, Escape is for closing that
  if (
    e.key == 'Escape' &&
    !document.querySelector('dialog[open]') &&
    !halt() &&
    !document.fullscreenElement &&
    isFull()
  )
    setFull(false);
});
export let an = 0;
function go(az, el) {
  stop();
  cancelAnimationFrame(an);
  S.zoom = 1;
  S.px = S.py = 0;
  const a = S.az,
    b = S.el;
  let da = ((((az - a) % TAU) + TAU * 1.5) % TAU) - Math.PI;
  const t0 = performance.now(),
    D = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 600;
  const st = n => {
    const k = Math.min(1, Math.max(0, (n - t0) / D)),
      s = k * k * (3 - 2 * k);
    S.az = a + da * s;
    S.el = b + (el - b) * s;
    draw();
    if (k < 1) an = requestAnimationFrame(st);
  };
  an = requestAnimationFrame(st);
}
$('best').onclick = () => {
  stop();
  const m = best();
  $('msg').textContent = m
    ? ''
    : `${E[S.sel - 1][0]} is blocked from every angle at these settings. Raise H or lower the height under For chemists, Ribbon shape, or switch layout.`;
  if (m) go(m[1], m[2]);
};
// Turns to the selected element if it is out of sight, or lands facing it
export const face = () => {
  score(S.az, S.el);
  if (T[S.sel - 1].vis) return;
  if (!show) return $('best').click();
  const m = best();
  if (m) [, S.az, S.el] = m;
};
// Shown only for Concentric rings: from above, no other layout can be read
$('top').onclick = () => go(-Math.PI / 2, TAU / 4);
