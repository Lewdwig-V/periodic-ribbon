import {$} from './dom.js';
import {E} from '../model/elements.js';
import {S} from '../model/state.js';
import {clip} from '../model/tour.js';
import {mp4} from '../model/mp4.js';
import {cv, gl} from './gl.js';
import {render, draw, own, W, Hh} from './view.js';
import {readout} from './panels.js';
import {stop, drop, show, an, nextDoor} from './attract.js';
import {LIVE} from './address.js';

// Save a picture or video. Each frame of a video is drawn and encoded in turn, however long that takes, so none is dropped. The dialog is modal, so nothing can change meanwhile
const FW = 1280,
  FH = 720,
  FPS = 60,
  ROOM = 17e6 * 8;
const pause = () => new Promise(r => setTimeout(r)),
  NCLX = {bt709: 1, bt470bg: 5, smpte170m: 6, 'iec61966-2-1': 13, rgb: 0};
async function encode(c, job, bare) {
  if (!self.VideoEncoder) return null;
  let conf;
  for (const p of ['640028', '4d0028', '42e028', '42001f']) {
    const q = {
      codec: 'avc1.' + p,
      width: FW,
      height: FH,
      framerate: FPS,
      bitrate: Math.min(5e6, ROOM / c.len),
      avc: {format: 'avc'},
    };
    if ((await VideoEncoder.isConfigSupported(q).catch(() => 0))?.supported) {
      conf = q;
      break;
    }
  }
  if (!conf) return null;
  let desc, cs, err;
  const out = [],
    n = Math.round(c.len * FPS),
    enc = new VideoEncoder({
      error: e => (err = e),
      output: (k, m) => {
        const d = m?.decoderConfig;
        if (d?.description) {
          const b = d.description;
          desc = new Uint8Array(
            ArrayBuffer.isView(b) ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b.slice(0),
          );
          cs = d.colorSpace;
        }
        const data = new Uint8Array(k.byteLength);
        k.copyTo(data);
        out.push({data, key: k.type == 'key', at: Math.round((k.timestamp * FPS) / 1e6)});
      },
    });
  try {
    enc.configure(conf);
    let rest = performance.now();
    for (let i = 0; i < n; i++) {
      if (job.off) return 'off';
      if (err) throw err;
      render(c.at(i / FPS), [FW, FH], bare);
      const f = new VideoFrame(cv, {timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS)});
      enc.encode(f, {keyFrame: i % (FPS * 2) == 0});
      f.close();
      while (enc.encodeQueueSize > 6 && !err && !job.off) await pause();
      if (performance.now() - rest > 30) {
        job.tell(i / n);
        await pause();
        rest = performance.now();
      }
    }
    await enc.flush();
    if (err) throw err;
  } finally {
    if (enc.state != 'closed') enc.close();
  }
  const nc = cs && [cs.primaries, cs.transfer, cs.matrix].map(k => NCLX[k]);
  return new Blob(mp4(out, desc, FW, FH, FPS, nc?.every(k => k != null) ? [...nc, cs.fullRange] : null), {
    type: 'video/mp4',
  });
}
let job = null,
  url;
const say = t => ($('studiop').textContent = t),
  part = (id, on) => ($(id).hidden = !on),
  // The box that shows what is made. `shut` runs once it is closed. The browser can tell of that so late that the box is
  // open again, so opening it finishes the time before first
  box = (name, shut) => {
    $('studio').onclose?.();
    $('studioh').textContent = name;
    for (const q of ['studiob', 'studiov', 'studioi', 'studios', 'studiod']) part(q);
    say('Getting ready…');
    $('studioc').textContent = 'Close';
    $('studio').showModal();
    $('studio').onclose = () => {
      if ($('studio').open) return;
      if (url) URL.revokeObjectURL(url);
      shut();
    };
  },
  // Shows it, in an image or a video, and hands it over
  give = (blob, name, i) => {
    const {type} = blob,
      file = new File([blob], `periodic-ribbon-${name.toLowerCase().replace(/ /g, '-')}.${type.split('/')[1]}`, {type});
    url = URL.createObjectURL(file);
    $(i).src = url;
    part(i, 1);
    $('studiod').href = url;
    $('studiod').download = file.name;
    part('studiod', 1);
    if (navigator.canShare?.({files: [file]})) {
      part('studios', 1);
      $('studios').onclick = () => navigator.share({files: [file]}).catch(() => {});
    }
  };
// About 8 megapixels, in the shape of the frame. In flight it catches the moment
async function picture() {
  const v = show?.v || own(),
    k = Math.sqrt(8e6 / W / Hh),
    size = [W, Hh].map(q => Math.round(q * k));
  render(v, size);
  const copy = new Promise(r => cv.toBlob(r)); // now, because the browser clears the drawing after this turn
  render(v);
  let off;
  box('Picture', () => {
    off = true;
    $('studioi').removeAttribute('src');
    draw(); // brings the map back
  });
  const b = await copy;
  if (off) return;
  if (!b) return say('That didn’t work. The browser may be short of memory.');
  give(b, 'Picture', 'studioi');
  say(`Your picture is ready: ${(b.size / 1e6).toFixed(1)} MB, ${size.join(' by ')}.`);
}
async function film(kind) {
  stop();
  drop();
  cancelAnimationFrame(an);
  const from = S.sel || nextDoor(),
    name = kind == 'show' ? 'Whole show' : 'Ride from ' + E[from - 1][0];
  box(name, () => {
    me.off = true;
    $('studiov').removeAttribute('src');
    $('studiov').load();
    if (job == me) {
      job = null;
      cv.style.objectFit = '';
      draw();
    }
  });
  $('studioc').textContent = 'Cancel';
  part('studiob', 1);
  $('studiob').value = 0;
  cv.style.objectFit = 'contain';
  readout(); // hides the map, which would show the view from before
  const me = (job = {
    tell: k => {
      $('studiob').value = k;
      // In quarters, because screen readers read out every change. The bar shows the rest
      const t = `Filming, ${Math.floor(k * 4) * 25}%. Keep this page in view.`;
      if (t != $('studiop').textContent) say(t);
    },
  });
  await pause();
  let b,
    why = '';
  try {
    const c = clip(kind, from, FW / FH, S.az);
    // The whole show has half as many bits a second as the ride. Thin moving lines would take so many that the ribbon blurs
    b = c ? await encode(c, me, kind == 'show') : 0;
  } catch (e) {
    why = e?.message || String(e);
    b = undefined;
  }
  if (me.off || b == 'off') return;
  cv.style.objectFit = '';
  draw();
  part('studiob');
  $('studioc').textContent = 'Close';
  if (!b)
    return say(
      b === null
        ? 'This browser can’t make an MP4. Chrome, Edge and Safari 16.4 or later can.'
        : b === 0
          ? 'The ribbon is packed too tightly to ride. Raise H or lower the height under For chemists, Ribbon shape.'
          : 'That didn’t work. ' + why,
    );
  give(b, name, 'studiov');
  $('studiov')
    .play()
    .catch(() => {});
  say(`Your video is ready: ${(b.size / 1e6).toFixed(1)} MB, 720p, 60 frames a second.`);
}
$('studioc').onclick = () => $('studio').close();
$('films').onclick = e => {
  const k = e.target.closest('button')?.dataset.film;
  if (k && gl) k == 'picture' ? picture() : film(k);
};
// A page that embeds this one in a frame may block downloads and sharing
if (self !== top) {
  $('filmnote').innerHTML =
    `Pictures and videos can't be saved while this page is embedded in another. <a href="${LIVE}" target="_blank" rel="noopener">Open the live page</a> to make one.`;
  $('films').style.display = 'none';
}
