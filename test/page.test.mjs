// Drives the page in a real browser: layout, panels, dragging, the ride. Needs Chrome or Edge (or CHROME=path), and no network.
import {describe, test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const PAGE = new URL('../index.html', import.meta.url);
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find(p => p && existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));

let chrome,
  dir,
  socket,
  id = 0;
const waiting = new Map(),
  errors = new Map();
const send = (method, params = {}, sessionId) =>
  new Promise((ok, no) => {
    waiting.set(++id, [ok, no]);
    socket.send(JSON.stringify({id, method, params, sessionId}));
  });

before(async () => {
  if (!CHROME) return;
  dir = mkdtempSync(join(tmpdir(), 'ribbon-'));
  // Software WebGL, so results don't depend on the graphics card, and no name lookups, so nothing is fetched
  chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${dir}`,
      '--no-first-run',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--host-resolver-rules=MAP * ~NOTFOUND',
      'about:blank',
    ],
    {stdio: ['ignore', 'ignore', 'pipe']},
  );
  const url = await new Promise((ok, no) => {
    let log = '';
    const late = setTimeout(() => no(Error('the browser did not start: ' + log)), 20000);
    chrome.stderr.on('data', d => {
      log += d;
      const m = log.match(/ws:\/\/\S+/);
      if (m) {
        clearTimeout(late);
        ok(m[0]);
      }
    });
  });
  socket = new WebSocket(url);
  await new Promise(r => (socket.onopen = r));
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const [ok, no] = waiting.get(m.id);
      waiting.delete(m.id);
      m.error ? no(Error(m.error.message)) : ok(m.result);
    } else if (m.method === 'Runtime.exceptionThrown')
      errors.get(m.sessionId)?.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  };
});

after(async () => {
  if (!chrome) return;
  const gone = new Promise(r => chrome.once('exit', r));
  await send('Browser.close').catch(() => chrome.kill());
  await gone;
  socket.close();
  rmSync(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 100});
});

// Opens the page in its own window. Reduced motion makes "Best angle" and the like jump straight there. Requests that match `stall` are never answered. `first` is a script to run before the page's own
async function open(width, height, {motion = false, contrast = false, url = PAGE.href, stall, first} = {}) {
  const {targetId} = await send('Target.createTarget', {url: 'about:blank', newWindow: true});
  const {sessionId: s} = await send('Target.attachToTarget', {targetId, flatten: true});
  errors.set(s, []);
  await Promise.all([
    send('Runtime.enable', {}, s),
    send('Page.enable', {}, s),
    send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false}, s),
    send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 2}, s),
    send(
      'Emulation.setEmulatedMedia',
      {
        features: [
          {name: 'prefers-reduced-motion', value: motion ? 'no-preference' : 'reduce'},
          {name: 'forced-colors', value: contrast ? 'active' : 'none'},
        ],
      },
      s,
    ),
    stall && send('Fetch.enable', {patterns: [{urlPattern: stall}]}, s),
    first && send('Page.addScriptToEvaluateOnNewDocument', {source: first}, s),
  ]);
  const run = async (f, ...args) => {
    const r = await send(
      'Runtime.evaluate',
      {expression: `(${f})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true},
      s,
    );
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (what, f, ...args) => {
    for (let i = 0; i < 200; i++) {
      if (await run(f, ...args)) return;
      await sleep(25);
    }
    assert.fail('timed out waiting for ' + what);
  };
  await send('Page.navigate', {url}, s);
  await until(
    'the page to draw',
    () =>
      document.readyState !== 'loading' &&
      (document.querySelector('#count')?.textContent || document.querySelector('iframe')),
  );
  const mouse = (type, x, y, o) => send('Input.dispatchMouseEvent', {type, x, y, ...o}, s),
    touch = (type, points) =>
      send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))}, s);
  return {
    run,
    until,
    mouse,
    resize: (width, height) =>
      send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false}, s),
    state: () =>
      run(() => {
        const {az, el, zoom, px, py, sel, cmp, view, lay, w, prop, src} = PT.S;
        return {az, el, zoom, px, py, sel, cmp, view, lay, w, prop, src};
      }),
    set: o =>
      run(o => {
        Object.assign(PT.S, o);
      }, o),
    text: q => run(q => document.querySelector(q).textContent, q),
    click: q =>
      run(q => {
        const e = document.querySelector(q);
        if (!e) throw Error('nothing matches ' + q);
        e.click();
      }, q),
    choose: (q, v) =>
      run(
        (q, v) => {
          const e = document.querySelector(q);
          e.value = v;
          e.dispatchEvent(new Event('change', {bubbles: true}));
        },
        q,
        v,
      ),
    key: (q, key) =>
      run(
        (q, key) => {
          document.querySelector(q).dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
        },
        q,
        key,
      ),
    async drag([x, y], [X, Y], button = 'left', modifiers = 0) {
      const o = {button, modifiers, clickCount: 1},
        buttons = {left: 1, right: 2, middle: 4}[button];
      await mouse('mousePressed', x, y, {...o, buttons});
      for (let i = 1; i <= 4; i++)
        await mouse('mouseMoved', x + ((X - x) * i) / 4, y + ((Y - y) * i) / 4, {...o, buttons});
      await mouse('mouseReleased', X, Y, {...o, buttons: 0});
    },
    async fingers(from, to) {
      await touch('touchStart', from);
      for (let i = 1; i <= 4; i++)
        await touch(
          'touchMove',
          from.map((p, k) => p.map((v, j) => v + ((to[k][j] - v) * i) / 4)),
        );
      await sleep(120); // held still, or the page would glide on, even after scrollTo
      await touch('touchEnd', []);
    },
    // Opens a section, and the one around it
    unfold: q =>
      run(q => {
        for (let d = document.querySelector(q); d; d = d.parentElement.closest('details')) d.open = true;
      }, q),
    async type(text) {
      for (const key of text) {
        await send('Input.dispatchKeyEvent', {type: 'keyDown', key, text: key}, s);
        await send('Input.dispatchKeyEvent', {type: 'keyUp', key}, s);
      }
    },
    async close() {
      const e = errors.get(s);
      await send('Target.closeTarget', {targetId});
      assert.deepEqual(e, [], 'script errors');
    },
  };
}

// Where a tile's centre is on screen, worked out from the view rather than taken from the page's own drawing code
const spot = (p, Z, up = 0) =>
  p.run(
    (Z, up) => {
      const {S, T, at, cam, track} = PT,
        box = document.querySelector('#c').getBoundingClientRect(),
        t = T[Z - 1],
        v = cam(S.az, S.el);
      const all = track().flatMap(g => Array.from({length: 25}, (_, i) => at(g, i / 24))),
        mid = k => (Math.min(...all.map(q => q[k])) + Math.max(...all.map(q => q[k]))) / 2;
      const o = [mid(0), mid(1), Math.min(...all.map(q => q[2])) / 2],
        out = all.map(q => [Math.hypot(q[0] - o[0], q[1] - o[1]), Math.abs(q[2] - o[2])]);
      const tall =
          Math.max(...out.map(([r, h]) => (h + S.h / 2) * Math.cos(S.el) + r * Math.abs(Math.sin(S.el)))) + 0.15,
        wide = Math.max(...out.map(q => q[0])) + 0.5;
      const k = Math.min(box.height / 2 / tall, box.width / 2 / wide) * S.zoom,
        q = at(t.g, (t.i + 0.5) / t.g.n).map((c, i) => c - o[i] + (i == 2 && (up * S.h) / 2)),
        dot = a => a[0] * q[0] + a[1] * q[1] + a[2] * q[2];
      return [box.left + box.width / 2 + S.px + dot(v.r) * k, box.top + box.height / 2 + S.py - dot(v.u) * k];
    },
    Z,
    up,
  );
// Waits for the redraw that a change asks for
const drawn = p => p.run(() => new Promise(r => requestAnimationFrame(() => setTimeout(r))));
// How many pixels show each block's colour
const colours = p =>
  p.run(async () => {
    const c = document.querySelector('#c');
    c.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft'})); // asks for a redraw; the next callback runs straight after it, before the buffer is cleared
    await new Promise(requestAnimationFrame);
    const x = Object.assign(document.createElement('canvas'), {width: c.width, height: c.height}).getContext('2d');
    x.drawImage(c, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data,
      n = {s: 0, p: 0, d: 0, f: 0},
      col = {s: [217, 58, 38], p: [29, 95, 209], d: [245, 184, 28], f: [168, 42, 120]};
    for (let i = 0; i < d.length; i += 4)
      for (const k in col) if (col[k].every((v, j) => Math.abs(v - d[i + j]) < 32)) n[k]++;
    return n;
  });
const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

describe('page', {concurrency: 4, skip: CHROME ? false : 'no Chrome or Edge found: set CHROME to its path'}, () => {
  test('draws the ribbon in all four block colours, and counts the readable tiles', async () => {
    const p = await open(1366, 800);
    const seen = await colours(p);
    for (const k of 'spdf') assert.ok(seen[k] > 800, `${k} block: ${seen[k]} pixels`);
    const {az, el} = await p.state();
    assert.equal(+(await p.text('#count')), await p.run((az, el) => PT.score(az, el), az, el));
    await p.close();
  });

  test('starts without waiting for a font server that never answers', async () => {
    const p = await open(1366, 800, {stall: 'https://fonts.googleapis.com/*'});
    assert.equal(await p.run(() => document.readyState), 'interactive'); // still waiting for the font
    await p.close();
  });

  test('the ribbon comes back, lettering and all, after the browser has taken its graphics away', async () => {
    const p = await open(1366, 800),
      {az} = await p.state(),
      before = await colours(p);
    await p.run(() => {
      const c = document.querySelector('#c'),
        x = c.getContext('webgl').getExtension('WEBGL_lose_context');
      c.addEventListener('webglcontextlost', () => setTimeout(() => x.restoreContext()));
      x.loseContext();
    });
    await p.until('the graphics', () => !document.querySelector('#c').getContext('webgl').isContextLost());
    await p.set({az});
    assert.deepEqual(await colours(p), before);
    await p.close();
  });

  test('fits the window at every size: one column, two, then panes side by side', async () => {
    const look = async (w, h) => {
      const p = await open(w, h),
        r = await p.run(() => {
          const box = q => {
            const b = document.querySelector(q).getBoundingClientRect();
            return {left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height};
          };
          return {
            stage: box('#stage'),
            main: box('#main'),
            side: box('.side'),
            info: box('#info'),
            panes: [...document.querySelectorAll('#secs > div > details')].map(d => d.getBoundingClientRect().left),
            wide: document.documentElement.scrollWidth,
            view: document.documentElement.clientWidth,
            key: box('#hues').height > 0,
            // The frame's buttons stay inside it, and off the name and the map
            zoom: (b => b.bottom <= box('#stage').bottom && b.left > box('#mini').right && b.left > box('#who').right)(
              box('#zoom'),
            ),
            // The label may not slide under the arrows
            label:
              document.querySelector('#pick label').scrollWidth <= document.querySelector('#pick label').clientWidth,
            // Room left beside the longest name in the menu of layouts, less its arrow
            spare: (() => {
              const l = document.querySelector('#lay'),
                s = getComputedStyle(l),
                x = document.createElement('canvas').getContext('2d');
              x.font = s.font;
              return (
                innerWidth - // a phone's scrollbar takes no room, but this one's does
                document.documentElement.clientWidth +
                l.clientWidth -
                parseFloat(s.paddingLeft) -
                parseFloat(s.paddingRight) -
                20 -
                Math.max(...[...l.options].map(o => x.measureText(o.text).width))
              );
            })(),
          };
        });
      await p.close();
      assert.equal(r.panes.length, 5);
      assert.ok(r.wide <= r.view, `${w}: scrolls sideways`);
      return {...r, columns: new Set(r.panes).size};
    };
    const [narrow, phone, enlarged, tablet, laptop, desk, ultra] = await Promise.all(
      [
        [320, 600], // the narrowest, and a laptop at 400%
        [390, 844],
        [720, 390], // a 1440 by 780 window with the browser at 200%
        [820, 1180],
        [1366, 650],
        [1920, 950],
        [3440, 1300],
      ].map(q => look(...q)),
    );
    for (const r of [phone, enlarged, tablet]) assert.ok(r.side.top > r.main.bottom && r.columns === 1);
    for (const r of [narrow, phone, enlarged, laptop]) assert.ok(r.zoom, `${r.view}: the frame's buttons`);
    for (const r of [narrow, phone, laptop]) assert.ok(r.label);
    for (const r of [phone, tablet, laptop])
      assert.ok(r.spare > 0, `${r.view}: a layout's name is cut off by ${-r.spare}`);
    assert.deepEqual([phone.key, laptop.key], [true, false]);
    near(phone.stage.height, 0.6 * 844, 1);
    near(enlarged.stage.height, 0.9 * 390, 1);
    near(tablet.stage.height, 620, 1);
    assert.ok(laptop.side.left > laptop.main.right && laptop.columns === 1);
    for (const r of [desk, ultra]) {
      assert.ok(r.side.left > r.main.right && r.columns === 2);
      assert.ok(r.panes[0] < r.panes[2]);
      assert.equal(r.info.left, r.panes[0]);
    }
    assert.ok(desk.main.bottom <= 950 && ultra.main.bottom <= 1300, 'controls stay in the window');
    assert.ok(ultra.stage.height > 900 && ultra.stage.width > 1800);
    assert.ok(ultra.stage.left > 150);
    near(ultra.stage.left, ultra.view - ultra.side.right, 1); // equal margins
  });

  test('mouse: left drag rotates, right drag or Shift moves, the wheel zooms', async () => {
    const p = await open(1366, 800),
      a = await p.state(),
      from = [400, 400],
      to = [460, 370];
    await p.drag(from, to);
    let b = await p.state();
    near(b.az, a.az - 60 * 0.009);
    near(b.el, a.el - 30 * 0.007);
    assert.deepEqual([b.px, b.py], [0, 0]);
    // The middle button turns it too, without the browser's own scrolling, which starts at the press
    await p.run(() => {
      self.presses = [];
      addEventListener('mousedown', e => presses.push(e.defaultPrevented));
    });
    await p.drag(from, to, 'middle');
    near((await p.state()).az, b.az - 60 * 0.009);
    await p.drag(to, from);
    assert.deepEqual(await p.run(() => self.presses), [true, false]);
    b = await p.state();
    for (const [button, shift] of [
      ['right', 0],
      ['left', 8],
    ]) {
      await p.set({px: 0, py: 0});
      await p.drag(from, to, button, shift);
      const c = await p.state();
      assert.deepEqual([c.px, c.py], [60, -30]);
      assert.deepEqual([c.az, c.el, c.sel], [b.az, b.el, 0]);
    }
    await p.mouse('mouseMoved', 500, 420, {});
    b = await p.state();
    assert.deepEqual([b.px, b.py], [60, -30]); // nothing held, nothing moves
    await p.mouse('mouseWheel', 400, 400, {deltaX: 0, deltaY: -300});
    await p.until('zoom', () => PT.S.zoom > 1);
    near((await p.state()).zoom, Math.exp(300 * 0.0015));
    for (let i = 0; i < 8; i++) await p.mouse('mouseWheel', 400, 400, {deltaX: 0, deltaY: -900});
    await p.until('the limit', () => PT.S.zoom === 8);
    await p.click('#best');
    await p.until('re-centring', () => PT.S.zoom === 1 && !PT.S.px && !PT.S.py);
    await p.choose('#lay', 'conc');
    await p.click('#top');
    await p.until('looking straight down', () => Math.abs(PT.S.el - Math.PI / 2) < 1e-6);
    await p.close();
  });

  test('the wheel zooms towards the cursor: the tile under it stays put, in and out', async () => {
    const p = await open(1366, 800);
    const wheel = async ([x, y], deltaY) => {
      const {zoom} = await p.state();
      await p.mouse('mouseWheel', x, y, {deltaX: 0, deltaY});
      await p.until('zoom', was => PT.S.zoom !== was, zoom);
    };
    for (const Z of [60, 17, 111]) {
      await p.set({sel: 0, zoom: 1, px: 0, py: 0});
      const from = await spot(p, Z);
      for (const deltaY of [-300, -500, 250]) {
        await wheel(from, deltaY);
        // The mouse reports whole pixels, and the half pixel that can cost grows up to 2.3 times by the deepest zoom
        (await spot(p, Z)).forEach((v, i) => near(v, from[i], 1.2));
      }
      await p.drag(from, from);
      assert.equal((await p.state()).sel, Z);
      // At the limit, more scrolling must not slide the view along
      await p.set({zoom: 8});
      const {px, py} = await p.state();
      await p.mouse('mouseWheel', from[0], from[1], {deltaX: 0, deltaY: -300});
      await p.run(() => new Promise(requestAnimationFrame));
      const b = await p.state();
      assert.deepEqual([b.zoom, b.px, b.py], [8, px, py]);
    }
    await p.close();
  });

  test('the right-click menu stays shut for drags on the canvas, and only for those', async () => {
    const p = await open(1920, 950);
    await p.run(() => {
      window.menus = [];
      addEventListener('contextmenu', e => setTimeout(() => menus.push(!e.defaultPrevented)));
    });
    await p.drag([400, 400], [450, 400], 'right');
    await p.drag([400, 400], [1200, 700], 'right');
    await p.drag([1200, 700], [1200, 700], 'right');
    // Windows opens the menu on release, over the panes in the second case. Elsewhere it opens on the press, on the canvas
    await p.until('three menu events', () => menus.length === 3);
    assert.deepEqual(await p.run(() => menus), [false, false, true]);
    await p.close();
  });

  test('touch: one finger rotates, two fingers move and zoom the spot between them', async () => {
    const p = await open(390, 844);
    const a = await p.state();
    await p.fingers([[150, 400]], [[190, 430]]);
    const b = await p.state();
    near(b.az, a.az - 40 * 0.009);
    near(b.el, a.el + 30 * 0.007);
    assert.equal(b.zoom, 1);
    const pinch = ([x, y], from, [X, Y], to) =>
      p.fingers(
        [
          [x - from, y],
          [x + from, y],
        ],
        [
          [X - to, Y],
          [X + to, Y],
        ],
      );
    for (const Z of [17, 60, 111]) {
      await p.set({zoom: 1, px: 0, py: 0});
      const [x, y] = await spot(p, Z);
      await pinch([x, y], 40, [x + 20, y - 30], 72);
      (await spot(p, Z)).forEach((v, i) => near(v, [x + 20, y - 30][i], 1.5));
      const c = await p.state();
      assert.deepEqual([c.az, c.el], [b.az, b.el]);
      near(c.zoom, 1.8, 0.02);
      await pinch([x + 20, y - 30], 72, [x, y], 40); // and back
      const d = await p.state();
      near(d.zoom, 1, 0.02);
      near(d.px, 0, 2);
      near(d.py, 0, 2);
      // At the limit it still moves with the fingers, but spreading them does nothing more
      await p.set({zoom: 8, px: 0, py: 0});
      await pinch([x, y], 40, [x + 20, y - 30], 72);
      const e = await p.state();
      assert.equal(e.zoom, 8);
      near(e.px, 20, 1);
      near(e.py, -30, 1);
    }
    // One finger taps. Two that land and lift again don't
    await p.set({sel: 0, zoom: 1, px: 0, py: 0});
    const tile = await spot(p, 17),
      two = [[tile[0] + 60, tile[1]], tile];
    await p.fingers(two, two);
    assert.equal((await p.state()).sel, 0);
    await p.fingers([tile], [tile]);
    assert.equal((await p.state()).sel, 17);
    await p.close();
  });

  test('touch: on an upright phone, dragging up or down tilts the ribbon, and there is room beside it to scroll the page', async () => {
    for (const [w, h] of [
      [390, 844],
      [390, 664],
      [375, 553],
      [360, 640],
    ]) {
      const p = await open(w, h),
        a = await p.state(),
        box = await p.run(() => {
          const {top, bottom} = document.getElementById('c').getBoundingClientRect();
          return [top, bottom];
        }),
        y = box[0] + 60;
      await p.fingers([[150, y]], [[150, y + 100]]);
      const b = await p.state();
      near(b.el, a.el + 100 * 0.007);
      near(b.az, a.az);
      assert.equal(await p.run(() => scrollY), 0, `${w}x${h}: the page scrolled`);
      assert.ok((box[1] - box[0]) / h < 0.76, `${w}x${h}: the ribbon leaves too little to scroll from`);
      // From outside the frame, a swipe still scrolls
      await p.fingers([[150, box[0] - 12]], [[150, 20]]);
      await p.until('the page to scroll', () => scrollY > 50);
      assert.deepEqual(await p.state(), b);
      await p.close();
    }
  });

  test('touch: on a phone held sideways, swiping up or down on the ribbon scrolls the page, and leaves the ribbon as it was', async () => {
    const p = await open(844, 390),
      a = await p.state(),
      scrolled = () => p.run(() => scrollY);
    await p.fingers([[230, 370]], [[230, 200]]);
    await p.until('the page to scroll', () => scrollY > 100);
    assert.deepEqual(await p.state(), a);
    // A drag that starts sideways stays with the ribbon. First let the page come to rest
    await p.run(async () => {
      for (let y; y !== scrollY;) {
        y = scrollY;
        await new Promise(r => setTimeout(r, 150));
      }
      scrollTo(0, 0);
    });
    await p.fingers([[150, 300]], [[250, 320]]);
    assert.equal(await scrolled(), 0);
    near((await p.state()).az, a.az - 100 * 0.009);
    await p.close();
  });

  test('touch: a swipe across the mix or a slider scrolls the page and changes nothing', async () => {
    const p = await open(390, 664),
      rest = () =>
        p.run(async () => {
          for (let y; y !== scrollY;) {
            y = scrollY;
            await new Promise(r => setTimeout(r, 150));
          }
        }),
      // Opens a section, puts something in it 400 pixels down the window, and gives its middle
      show = (sec, q) =>
        p.run(
          (sec, q) => {
            for (let d = document.querySelector(sec); d; d = d.parentElement.closest('details')) d.open = true;
            const e = document.querySelector(q);
            scrollTo(0, 0);
            scrollTo(0, e.getBoundingClientRect().top - 400);
            const b = e.getBoundingClientRect();
            return [b.left + b.width / 2, b.top + b.height / 2, scrollY];
          },
          sec,
          q,
        ),
      shape = () => p.run(() => [PT.S.H, PT.S.h, ...PT.S.w]);
    await p.click('#map [data-z="79"]');
    await p.choose('#view', 'sim');
    const was = await shape();
    for (const [sec, q, dx] of [
      ['#s-view', '#tri', -50],
      ['#s-shape', '#H', 90],
      ['#s-shape', '#h', -90],
    ]) {
      const [x, y, from] = await show(sec, q);
      await p.fingers([[x + dx, y + 20]], [[x + dx, y - 200]]);
      await p.until(q + ' to scroll by', from => Math.abs(scrollY - from) > 50, from);
      await rest();
      assert.deepEqual(await shape(), was, q);
    }
    // A tap still places the dot, and the dot can still be dragged, up and down too
    let [x, y] = await show('#s-view', '#tri');
    await p.fingers([[x, y - 80]], [[x, y - 80]]);
    await p.until('the dot to move', w => PT.S.w[0] > w + 0.1, was[2]);
    const dot = await p.run(() => {
      const b = document.querySelector('#knob').getBoundingClientRect();
      return [b.left + b.width / 2, b.top + b.height / 2];
    });
    const top = await p.run(() => scrollY);
    await p.fingers([dot], [[dot[0], dot[1] + 120]]);
    const share = (await shape())[2];
    assert.ok(share > 0.25 && share < 0.45, 'bonding ' + share); // from about 80%
    assert.equal(await p.run(() => scrollY), top);
    // So can a slider
    [x, y] = await show('#s-shape', '#H');
    await p.fingers([[x, y]], [[x + 100, y]]);
    assert.ok((await shape())[0] > was[0]);
    await p.close();
  });

  test('zoom buttons keep the selected tile where it is, and the name tells when it is out of sight', async () => {
    const p = await open(1366, 800);
    await p.click('#map [data-z="79"]');
    const from = await spot(p, 79);
    for (const q of ['#zin', '#zin', '#zin', '#zout']) {
      await p.click(q);
      (await spot(p, 79)).forEach((v, i) => near(v, from[i], 1));
    }
    near((await p.state()).zoom, 1.4 ** 2);
    assert.equal(await p.text('#lost'), '');
    await p.run(() => {
      while ((PT.score(PT.S.az, PT.S.el), PT.T[78].vis)) PT.S.az += 0.1;
    });
    await p.click('#zout');
    await p.until('the note', () => document.querySelector('#lost').textContent === 'Gold is out of sight from here.');
    await p.close();
  });

  test('the small map on the ribbon shows which tiles are in sight', async () => {
    const p = await open(1366, 800),
      lit = async () => {
        await drawn(p);
        return p.run(() =>
          [...document.querySelectorAll('#mini i')].flatMap((e, i) => (e.classList.contains('on') ? i + 1 : [])),
        );
      },
      facing = () => p.run(() => (PT.score(PT.S.az, PT.S.el), PT.T.filter(t => t.vis).map(t => t.Z)));
    const all = await lit();
    assert.deepEqual(all, await facing());
    assert.ok(all.length > 50 && all.length < 118);
    // Turned
    await p.key('#c', 'ArrowLeft');
    await p.key('#c', 'ArrowLeft');
    assert.notDeepEqual(await lit(), all);
    assert.deepEqual(await lit(), await facing());
    // Zoomed in, tiles go off the edge, and it agrees with where they are on the screen
    for (let i = 0; i < 3; i++) await p.click('#zin');
    const close = await lit(),
      box = await p.run(() => {
        const {left, top, right, bottom} = document.querySelector('#c').getBoundingClientRect();
        return {left, top, right, bottom};
      }),
      within = [];
    for (const Z of await facing()) {
      const [x, y] = await spot(p, Z);
      if (x > box.left && x < box.right && y > box.top && y < box.bottom) within.push(Z);
    }
    assert.ok(close.length > 0 && close.length < all.length);
    assert.deepEqual(close, within);
    // It fades away while the ribbon is behind it, and on the ride
    const shown = async () => {
      await drawn(p);
      return +(await p.run(() => getComputedStyle(document.querySelector('#mini')).opacity));
    };
    await p.set({zoom: 1, px: 0, py: 0});
    await p.key('#c', 'ArrowLeft');
    assert.equal(await shown(), 1);
    const [x, y] = await spot(p, 2), // helium is near the top, and faces this way
      mini = await p.run(() => {
        const b = document.querySelector('#mini').getBoundingClientRect();
        return [b.left + b.width / 2, b.top + b.height / 2];
      });
    await p.drag([x, y], mini, 'right');
    assert.equal(await shown(), 0);
    await p.drag(mini, [x, y], 'right');
    assert.equal(await shown(), 1);
    // It marks the selected element, and a tap on it isn't one on empty space, which would clear that
    await p.click('#map [data-z="2"]');
    await p.drag(mini, mini);
    assert.equal((await p.state()).sel, 2);
    const marked = () => p.run(() => [...document.querySelectorAll('#mini .sel')].map(e => e.classList.contains('on')));
    assert.deepEqual(await marked(), [true]);
    assert.match(await p.text('#rel'), /^He is in sight/);
    await p.drag([x, y], [x, y - 200], 'right');
    await drawn(p);
    assert.deepEqual(await marked(), [false]);
    assert.match(await p.text('#rel'), /^He is out of sight/);
    await p.set({px: 0, py: 0});
    await p.click('#demo');
    assert.equal(await shown(), 0);
    await p.key('body', 'Escape');
    assert.equal(await shown(), 1);
    await p.close();
  });

  test('a tap just off the ribbon takes the tile beside it, and one well off clears the selection', async () => {
    const p = await open(1366, 800),
      [x, y] = await spot(p, 1, 1); // the top edge of hydrogen, which is the top of the ribbon
    await p.drag([x, y - 8], [x, y - 8]);
    assert.equal((await p.state()).sel, 1);
    await p.drag([x + 100, y], [x + 100, y]);
    assert.equal((await p.state()).sel, 0);
    await p.close();
  });

  test('the flat table is the school table, with its symbols', async () => {
    const p = await open(1366, 800);
    await p.unfold('#s-flat');
    const at = await p.run(() => {
      const box = z => document.querySelector(`#map [data-z="${z}"]`).getBoundingClientRect(),
        w = box(1).width + 1;
      return Object.fromEntries(
        [1, 2, 4, 5, 10, 21, 30, 57, 70, 71, 118].map(z => [z, Math.round((box(z).left - box(1).left) / w) + 1]),
      );
    });
    assert.deepEqual(at, {1: 1, 2: 18, 4: 2, 5: 13, 10: 18, 21: 3, 30: 12, 57: 3, 70: 16, 71: 3, 118: 18});
    assert.equal(await p.text('#map [data-z="79"]'), 'Au');
    await p.close();
  });

  test('an element can be found by typing its name, and turns into view', async () => {
    const p = await open(1366, 800),
      focused = () => p.run(() => document.activeElement.id);
    for (const [name, Z] of [
      ['tin', 50],
      ['gold', 79],
      ['nobel', 102],
    ]) {
      await p.set({az: 4.45, el: 0.3});
      await p.run(() => document.querySelector('#find').blur()); // so that the letters start a new search
      await p.run(() => document.querySelector('#find').focus());
      await p.type(name);
      assert.equal((await p.state()).sel, Z);
      await p.until(name + ' to show', Z => PT.T[Z - 1].vis, Z);
      await sleep(1100); // a list forgets what was typed after a second
    }
    // The comparison's list keeps its place while it is typed in, and its button keeps the focus
    await p.run(() => document.querySelector('#cmp').focus());
    await p.type('gold');
    assert.equal((await p.state()).cmp, 79);
    await p.run(() => document.querySelector('#goto').focus());
    await p.click('#goto');
    assert.equal((await p.state()).sel, 79);
    assert.equal(await focused(), 'goto');
    // From nothing, the arrows start at either end
    for (const [s, Z] of [
      [1, 1],
      [-1, 118],
    ]) {
      await p.choose('#find', '0');
      assert.equal((await p.state()).sel, 0);
      await p.click(`#finder [data-s="${s}"]`);
      assert.equal((await p.state()).sel, Z);
    }
    await p.close();
  });

  test('typing a name quickly stops the turn towards an earlier match', async () => {
    const p = await open(1366, 800, {motion: true});
    await p.set({az: 0, el: 0.3});
    await p.run(() => document.querySelector('#find').focus());
    await p.type('no'); // "n" is neodymium, out of sight. "no" is nobelium, in view already
    await sleep(900); // longer than a turn takes
    assert.deepEqual(await p.run(() => [PT.S.sel, !!PT.T[101].vis]), [102, true]);
    await p.close();
  });

  test('lettering stays dark on tiles that fade', async () => {
    const p = await open(1366, 800);
    await p.run(() => {
      document.documentElement.style.colorScheme = 'light';
    });
    await p.click('#map [data-z="79"]');
    await p.choose('#view', 'sim');
    const dark = await p.run(async () => {
      const c = document.querySelector('#c');
      c.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft'}));
      await new Promise(requestAnimationFrame);
      const x = Object.assign(document.createElement('canvas'), {width: c.width, height: c.height}).getContext('2d');
      x.drawImage(c, 0, 0);
      return x
        .getImageData(0, 0, c.width, c.height)
        .data.reduce((n, v, i, d) => n + (i % 4 == 0 && v + d[i + 1] + d[i + 2] < 200), 0);
    });
    assert.ok(dark > 1300, `${dark} dark pixels`);
    await p.close();
  });

  test('arrow keys turn the ribbon and move the mix, but with Alt, Ctrl or Cmd they are left to the browser', async () => {
    const p = await open(1366, 800);
    await p.click('#map [data-z="79"]');
    await p.choose('#view', 'sim');
    for (const q of ['#c', '#tri'])
      for (const held of ['no key', 'altKey', 'ctrlKey', 'metaKey']) {
        const did = await p.run(
          (q, held) => {
            const now = () => PT.S.az + PT.S.w.join(),
              was = now(),
              e = new KeyboardEvent('keydown', {key: 'ArrowLeft', [held]: true, bubbles: true, cancelable: true});
            document.querySelector(q).dispatchEvent(e);
            return [e.defaultPrevented, now() !== was];
          },
          q,
          held,
        );
        assert.deepEqual(did, Array(2).fill(held === 'no key'), `${q}, ${held}`);
      }
    // With Shift they move it instead, the way they point
    const {az, el, px, py} = await p.state();
    await p.run(() => {
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowUp'])
        document.querySelector('#c').dispatchEvent(new KeyboardEvent('keydown', {key, shiftKey: true}));
    });
    const b = await p.state();
    assert.deepEqual([b.az, b.el], [az, el]);
    near(b.px, px + 80);
    near(b.py, py - 40);
    await p.close();
  });

  test('tapping a tile selects that tile, wherever the view has got to', async () => {
    const p = await open(1366, 800);
    for (const [view, tiles] of [
      [{}, [6, 17, 29, 60, 67, 97, 111]],
      [{zoom: 1.6, px: 70, py: -40}, [29, 48, 66]],
    ])
      for (const Z of tiles) {
        await p.set({sel: 0, ...view});
        const at = await spot(p, Z);
        await p.drag(at, at, 'right');
        assert.equal((await p.state()).sel, 0, 'right click selects nothing');
        await p.drag(at, at);
        assert.equal((await p.state()).sel, Z);
        assert.match(await p.text('#info h2'), new RegExp(`^${Z} `));
      }
    const {left, top} = await p.run(() => {
      const b = document.querySelector('#c').getBoundingClientRect();
      return {left: b.left, top: b.top};
    });
    await p.drag([left + 4, top + 4], [left + 4, top + 4]);
    assert.equal((await p.state()).sel, 0, 'tapping the background clears it');
    assert.match(await p.text('#info'), /No element selected/);
    await p.close();
  });

  test('hatched tiles keep their letters, in light and dark', async () => {
    const p = await open(1366, 800);
    await p.click('#map [data-z="104"]'); // no scores, so every other tile is hatched
    await p.choose('#view', 'sim');
    for (const [scheme, ink] of [
      ['light', v => v < 110],
      ['dark', v => v > 170],
    ]) {
      await p.run(s => {
        document.documentElement.style.colorScheme = s;
      }, scheme);
      const levels = await p.run(async () => {
        const c = document.querySelector('#c');
        c.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft'}));
        await new Promise(requestAnimationFrame);
        const x = Object.assign(document.createElement('canvas'), {width: c.width, height: c.height}).getContext('2d');
        x.drawImage(c, 0, 0);
        const n = Array(256).fill(0),
          d = x.getImageData(0, 0, c.width, c.height).data;
        // Greys only, and opaque: not the selected tile, nor the empty canvas
        for (let i = 0; i < d.length; i += 4)
          if (d[i + 3] == 255 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 24)
            n[d[i]]++;
        return n;
      });
      const letters = levels.reduce((n, k, v) => n + (ink(v) ? k : 0), 0);
      assert.ok(letters > 700, `${scheme}: ${letters} pixels of lettering`);
    }
    await p.close();
  });

  test('panels follow the selection and each other', async () => {
    const p = await open(1920, 950);
    await p.click('#map [data-z="17"]');
    assert.match(
      await p.text('#info'),
      /17 Cl, chlorine.*In line with fluorine, bromine, iodine, astatine and tennessine.*Period 3, p block, group 17/s,
    );
    await p.click('#finder [data-s="1"]');
    assert.equal((await p.state()).sel, 18);
    await p.click('#finder [data-s="-1"]');
    await p.choose('#view', 'sim');
    assert.equal(await p.run(() => document.querySelectorAll('#near .chip').length), 8);
    assert.match(await p.text('#near .lead'), /Closest to chlorine/);
    await p.click('#near .chip:nth-child(3)');
    const c = (await p.state()).cmp;
    assert.ok(c);
    assert.equal(+(await p.run(() => document.querySelector('#cmp').value)), c);
    assert.equal(await p.run(() => document.querySelectorAll('#why tbody tr').length), 6);
    await p.choose('#cmp', '9');
    assert.equal((await p.state()).cmp, 9);
    const score = await p.text('#why .both b');
    assert.equal(+score, await p.run(() => Math.round(PT.sim(17, 9) * 100)));
    await p.click('#goto');
    assert.deepEqual((({sel, cmp}) => [sel, cmp])(await p.state()), [9, 17]);
    // Gaps that stand in for a missing value say so, and claim nothing
    const guesses = () => p.run(() => document.querySelectorAll('#why .guess').length);
    assert.equal(await guesses(), 0);
    assert.match(await p.text('#vals'), /makes up \d+% of the gap/);
    await p.click('#map [data-z="1"]');
    await p.choose('#cmp', '80');
    assert.equal(await guesses(), 1);
    assert.match(await p.text('#vals'), /Hydrogen has no ionic radius, so a typical gap stands in/);
    assert.doesNotMatch(await p.text('#vals'), /makes up/);
    await p.click('#map [data-z="10"]');
    await p.choose('#cmp', '63');
    assert.equal(await guesses(), 2);
    assert.match(
      await p.text('#vals'),
      /Neon and europium have no electronegativity value.*Noble gases form no simple ions/,
    );
    await p.click('#map [data-z="83"]');
    await p.choose('#cmp', '28');
    assert.match(await p.text('#vals tbody tr'), /^Outer electrons3 short of full10$/);
    // The accepted electrons come first, then what the rule predicts
    await p.click('#map [data-z="79"]');
    assert.match(
      await p.text('#info'),
      /Electrons: \[Xe\] 4f14 5d10 6s1\. The simple filling rule predicts 4f14 5d9 6s2\./,
    );
    await p.click('#map [data-z="103"]');
    assert.match(await p.text('#info'), /Electrons: \[Rn\] 5f14 7s2 7p1\. That is calculated, not measured\./);
    await p.click('#map [data-z="9"]');
    await p.choose('#cmp', '17');
    // Mix: the keyboard moves the balance, and every score that depends on it
    const before = await p.text('#chem');
    for (let i = 0; i < 9; i++) await p.key('#tri', 'ArrowDown');
    const {w} = await p.state();
    near(w[0] + w[1] + w[2], 1, 1e-9);
    assert.ok(w[0] < 0.01);
    assert.equal(await p.text('#w0'), '0%');
    assert.notEqual(await p.text('#chem'), before);
    // 0, 92.5 and 7.5 round to 101 in all, and the first can't give one back
    await p.click('.ax[data-i="1"]');
    await p.key('#tri', 'ArrowDown');
    assert.deepEqual(await Promise.all([0, 1, 2].map(i => p.text('#w' + i))), ['0%', '92%', '8%']);
    await p.click('#even');
    near((await p.state()).w[0], 1 / 3, 1e-9);
    assert.equal(await p.text('#chem'), before);
    // Property colours, and an element with no value
    await p.choose('#view', 'sp');
    assert.match(await p.text('#props'), /F: 18\.4 eV\./);
    await p.click('#map [data-z="26"]');
    assert.match(await p.text('#props'), /No value for Fe\./);
    await p.close();
  });

  test('controls change only what they say', async () => {
    const p = await open(1366, 800),
      colouring = () => p.run(() => [PT.S.view, PT.S.prop].join()),
      menu = () => p.run(() => [...document.querySelectorAll('#view option')].map(o => o.textContent)),
      // The parts of the Colours section on show
      shown = () => p.run(() => ['key', 'props', 'mix'].filter(q => document.getElementById(q).checkVisibility())),
      cells = () => p.run(() => [...document.querySelectorAll('#map i')].map(e => e.style.background)),
      dotted = () =>
        p.run(() =>
          [...document.querySelectorAll('#map i')].filter(e => /dotted/.test(e.style.outline)).map(e => e.textContent),
        );
    // One menu holds all ten colourings. The three that are about an element name it, or ask for one
    const [col, sim, pet, ...props] = await menu();
    assert.deepEqual([col, sim, pet], ['Column', 'Similarity (pick an element)', "Pettifor's line (pick an element)"]);
    assert.equal(props.length, 7);
    await p.choose('#view', 'sim');
    assert.equal((await p.state()).sel, 0); // it doesn't pick one itself
    assert.deepEqual(await shown(), ['key']);
    assert.match(await p.text('#viewnote'), /^Pick an element/);
    await p.click('#map [data-z="79"]');
    assert.deepEqual(await menu(), ['Column of gold', 'Similarity to gold', 'Closeness to gold (Pettifor)', ...props]);
    // The section explains the colouring that is on, and has the mix only while that changes the colours
    for (const [k, name, note, parts, closest = 'Cu'] of [
      ['pet', 'Closeness to gold (Pettifor)', /^Stronger colour means closer to gold/, ['key'], 'Pd'],
      ['ie', 'Ionisation energy', /^Shaded by rank/, ['props']],
      ['col', 'Column of gold', /^The column of gold keeps/, ['key']],
      ['sim', 'Similarity to gold', /^Stronger colour means more like gold/, ['key', 'mix']],
    ]) {
      await p.choose('#view', k);
      assert.equal(await p.text('#s-view small'), name);
      assert.match(await p.text('#viewnote'), note);
      assert.deepEqual(await shown(), parts);
      // The element compared with is outlined in every colouring, chosen or not
      await drawn(p);
      assert.deepEqual(await dotted(), [closest]);
    }
    await p.click('#map [data-z="104"]');
    assert.match(await p.text('#viewnote'), /^There is too little data to compare rutherfordium/);
    assert.deepEqual(await shown(), ['key']);
    await p.click('#map [data-z="79"]');
    // The mix changes the colours, but nothing except the menu changes the colouring
    await drawn(p);
    let was = await cells();
    await p.key('#tri', 'ArrowUp');
    await drawn(p);
    assert.notDeepEqual(await cells(), was);
    for (const k of ['sim', 'pet', 'ie', 'col']) {
      await p.choose('#view', k);
      was = await colouring();
      await p.unfold('#s-line');
      await p.until('the ring', () => document.querySelector('#longs button'));
      for (const q of [
        '#near .chip:nth-child(3)',
        '#goto',
        '#longs button',
        '#src [data-src="sim"]',
        '#src [data-src="xtal"]',
        '#finder [data-s="1"]',
        '#next',
        '#best',
        '#map [data-z="79"]',
      ]) {
        await p.click(q);
        assert.equal(await colouring(), was, q);
      }
      // The scores under "What is it like?" still use the mix when it is out of sight
      assert.equal(/your own mix: bonding 38%, electron/.test(await p.text('#near')), k !== 'sim', k);
    }
    // The flat table has the ribbon's colours: gold's column stands out, wherever the ribbon is turned
    await drawn(p);
    was = await cells();
    const strong = z => was[z - 1] === was[78];
    assert.deepEqual([29, 47, 111, 30, 78].map(strong), [true, true, true, false, false]);
    await p.key('#c', 'ArrowLeft');
    await drawn(p);
    assert.deepEqual(await cells(), was);
    // Top view is offered only where it can be read
    const top = () => p.run(() => document.querySelector('#top').hidden);
    assert.equal(await top(), true);
    await p.choose('#lay', 'conc');
    assert.equal(await top(), false);
    await p.close();
  });

  test('results are put into words for screen readers', async () => {
    const p = await open(1366, 800),
      said = () => p.text('#said');
    await p.click('#map [data-z="79"]');
    await p.choose('#cmp', '47');
    assert.equal(await said(), `Gold and silver: similarity ${await p.text('#why .both b')}.`);
    const [gaps, bars] = await p.run(() => {
      const b = [...document.querySelectorAll('#why .bar')];
      return [
        b.map(e => e.getAttribute('aria-label')),
        b.map(e => Math.round(parseFloat(e.firstChild.style.width)) + ' out of 100'),
      ];
    });
    assert.equal(gaps.length, 6);
    assert.deepEqual(gaps, bars);
    await p.choose('#cmp', '99');
    assert.equal(await said(), 'Gold and einsteinium: too little data for a similarity score.');
    await p.click('#next');
    assert.equal(await said(), 'Layout: Concentric rings.');
    await p.choose('#view', 'sim');
    await p.key('#tri', 'ArrowUp');
    assert.equal(await said(), 'Bonding 38%, Electron hold 31%, Size 31%. Closest to gold: copper.');
    await p.click('#map [data-z="80"]');
    assert.equal(await said(), ''); // the element's own card is read out instead
    // With a property, its value too, but only when that is news
    await p.choose('#view', 'en');
    assert.equal(await said(), 'Electronegativity: 2.00.');
    await p.click('#map [data-z="10"]');
    assert.equal(await said(), 'Electronegativity: no value.');
    await p.choose('#lay', 'cro');
    assert.equal(await said(), '');
    await p.click('#map [data-z="80"]');
    // Both ride buttons
    for (const q of ['#board', '#demo']) {
      await p.click(q);
      assert.equal(await said(), 'The ride has started. Press Escape to stop.');
      await p.click('#demo');
      assert.equal(await said(), 'The ride has stopped.');
    }
    assert.deepEqual(await Promise.all(['#demo', '[data-film="ride"]'].map(p.text)), [
      'Ride from Hg',
      'Film the ride from Hg',
    ]);
    await p.close();
  });

  test('high contrast mode keeps the colours that mean something, and shows which button is pressed', async () => {
    const p = await open(1366, 800, {contrast: true});
    await p.click('#map [data-z="79"]');
    await p.choose('#cmp', '29'); // presses its button in the list
    await p.choose('#view', 'ie');
    await p.until(
      'the flat table in many blues',
      () => new Set([...document.querySelectorAll('#map i')].map(e => getComputedStyle(e).backgroundColor)).size > 50,
    );
    const [bars, scale, pressed, page, adjust] = await p.run(() => {
      const looks = (q, k = 'backgroundColor') => [
        ...new Set([...document.querySelectorAll(q)].map(e => getComputedStyle(e)[k])),
      ];
      return [
        looks('#why .bar i').length,
        looks('#leg div', 'backgroundImage')[0],
        looks('button[aria-pressed="true"]'),
        looks('body')[0],
        looks('button[aria-pressed="true"]', 'forcedColorAdjust'),
      ];
    });
    assert.equal(bars, 4);
    assert.match(scale, /gradient/);
    assert.equal(pressed.length, 1);
    assert.notEqual(pressed[0], page);
    assert.deepEqual(adjust, ['none']); // or a strip in the page's colour hides the text
    // The system chooses the background, whatever a link says
    await p.choose('#sky', 'paper');
    const [behind, menu] = await p.run(() => [
      getComputedStyle(document.querySelector('#stage')).backgroundColor,
      document.querySelector('#sky').checkVisibility(),
    ]);
    assert.deepEqual([behind, menu], [page, false]);
    await p.close();
  });

  test('the address keeps the layout, element and colours, for a reload or a link', async () => {
    const p = await open(1366, 800),
      address = want => p.until('the address to be ' + want, want => location.hash === want, want),
      shown = () => p.run(() => (({lay, sel, view, prop}) => [lay, sel, view, prop])(PT.S)),
      sky = () => p.run(() => [PT.S.sky, getComputedStyle(document.querySelector('#stage')).backgroundColor]),
      // Does something that loads the page again, and waits until it has
      again = async (f, ...args) => {
        await p.run(() => {
          window.old = true;
        });
        await p.run(f, ...args);
        const ready = () => p.run(() => !window.old && !!document.querySelector('#count')?.textContent);
        for (let i = 0; i < 200 && !(await ready().catch(() => false)); i++) await sleep(25);
      },
      follow = link =>
        again(link => {
          location.hash = link;
        }, link);
    const visits = await p.run(() => history.length);
    await p.choose('#lay', 'conc');
    await p.click('#map [data-z="79"]');
    await p.choose('#view', 'sim');
    await address('#layout=conc&element=Au&colours=sim');
    assert.equal(await p.run(() => history.length), visits); // Back still leaves the page
    await again(() => setTimeout(() => location.reload()));
    assert.deepEqual(await shown(), ['conc', 79, 'sim', 'en']);
    assert.match(await p.text('#info h2'), /gold/);
    // An uneven mix changes the scores, so it goes along too
    await p.click('.ax[data-i="2"]');
    const list = await p.text('#near .row');
    await address('#layout=conc&element=Au&colours=sim&mix=5-5-90');
    await again(() => setTimeout(() => location.reload()));
    assert.equal(await p.text('#near .row'), list);
    assert.deepEqual(await Promise.all([0, 1, 2].map(i => p.text('#w' + i))), ['5%', '5%', '90%']);
    await p.click('#even');
    await address('#layout=conc&element=Au&colours=sim');
    // The background too
    await p.choose('#sky', 'blueprint');
    const blue = await sky();
    await address('#layout=conc&element=Au&colours=sim&background=blueprint');
    await again(() => setTimeout(() => location.reload()));
    assert.deepEqual(await sky(), blue);
    // And so does a mix that is barely uneven, because it can still change the closest element
    await follow('#element=Cr&colours=sim&mix=33.7-33-33.3');
    const close = await p.text('#near .chip');
    await p.click('#map [data-z="24"]');
    await address('#element=Cr&colours=sim&mix=33.7-33-33.3');
    await p.click('#even');
    assert.notEqual(await p.text('#near .chip'), close);
    await address('#element=Cr&colours=sim');
    await follow('#layout=conc&element=Au&colours=sim');
    // A link opened in the same tab, to an element that starts out of sight
    await p.click('#reset');
    await p.click('#ask [value="yes"]');
    await address('');
    const [Z, symbol] = await p.run(() => {
      const {Z} = (PT.score(PT.S.az, PT.S.el), PT.T.find(t => !t.vis));
      return [Z, document.querySelector(`#map [data-z="${Z}"]`).textContent];
    });
    await follow(`#colours=ie&element=${symbol}`);
    assert.deepEqual(await shown(), ['pair', Z, 'prop', 'ie']);
    await p.until('it to show', Z => PT.T[Z - 1].vis, Z);
    // Anything it doesn't know is ignored
    for (const mix of ['0-0-0', '1-x-2', '5--5-90', '1e999-1-1']) {
      await follow('#layout=constructor&element=Zz&colours=__proto__&background=toString&mix=' + mix);
      assert.deepEqual(await shown(), ['pair', 0, 'col', 'en']);
      assert.equal((await sky())[0], 'page');
      near((await p.state()).w[0], 1 / 3, 1e-9);
    }
    await address('');
    await p.close();
  });

  test('Share makes a link to what is on show, angle and all, or to the ride', async () => {
    const LIVE = 'https://lewdwig-v.github.io/periodic-ribbon/', // a copy on a disk has no address to give out
      // The tests have no clipboard. `self.copied` is what would be on it
      clip = `Object.defineProperty(navigator, 'clipboard', {value: {writeText: async t => {
        if (self.refuse) throw Error('no');
        self.copied = t;
      }}})`,
      link = async p => {
        await p.click('#share');
        await p.until('the link', () => self.copied);
        return p.run(() => {
          const t = self.copied;
          delete self.copied;
          return t;
        });
      },
      seen = async p => {
        const {lay, sel, view, prop, w, az, el} = await p.state();
        return {lay, sel, view, prop, w: w.map(v => v.toFixed(3)), sky: await p.run(() => PT.S.sky), az, el};
      };
    const p = await open(1366, 800, {first: clip, motion: true});
    assert.equal(await link(p), LIVE); // nothing to add at the start
    assert.match(await p.text('#copied'), /^Link copied/);
    // The message is beside the button and inside the frame, on the narrowest phone too
    for (const width of [1366, 320]) {
      await p.resize(width, 800);
      const [m, b, f] = await p.run(() =>
        ['#copied', '#share', '#stage'].map(q => document.querySelector(q).getBoundingClientRect().toJSON()),
      );
      assert.ok(
        m.width > 100 && m.right < b.left && b.left - m.right < 12 && m.left > f.left,
        `${width}: beside the button`,
      );
      assert.ok(m.top >= f.top && Math.abs(m.bottom - b.bottom) < 2, `${width}: level with it`);
    }
    await p.resize(1366, 800);
    await p.choose('#lay', 'cro');
    await p.click('#map [data-z="80"]');
    await p.choose('#view', 'sim');
    await p.choose('#sky', 'glass');
    await p.click('.ax[data-i="1"]');
    await p.set({az: -7, el: -0.4});
    const url = await link(p),
      a = await seen(p);
    assert.match(url, /^https:.*#layout=cro&element=Hg&colours=sim&background=glass&mix=[\d.-]+&turn=319&tilt=-23$/);
    // When the browser refuses, the link is there to copy by hand
    await p.run(() => {
      self.refuse = true;
    });
    await p.click('#share');
    await p.until(
      'the link in words',
      url => document.querySelector('#copied').textContent === 'Copy this link: ' + url,
      url,
    );
    await p.run(() => {
      self.refuse = false;
    });
    await p.click('#demo');
    const ride = await link(p);
    assert.match(ride, /&ride=1$/);
    assert.doesNotMatch(ride, /turn|tilt/);
    assert.equal(await p.text('#demo'), 'Stop'); // it goes on
    await p.close();

    const to = (link, o) => open(1366, 800, {...o, url: PAGE.href + new URL(link).hash}),
      q = await to(url),
      b = await seen(q);
    near(Math.cos(b.az - a.az), 1, 1e-3);
    near(b.el, a.el);
    assert.deepEqual({...b, az: 0, el: 0}, {...a, az: 0, el: 0});
    // The page's own address stays short
    await q.until('the short address', () => !/turn|tilt/.test(location.hash) && /background/.test(location.hash));
    await q.close();

    const [flying, calm, odd] = await Promise.all([
      to(ride, {motion: true}),
      to(ride),
      to(LIVE + '#turn=x&tilt=1e999&ride=yes', {motion: true}),
    ]);
    await flying.until('the ride', () => PT.flight()?.ip);
    await flying.until('an address without the ride', () => !/ride/.test(location.hash)); // or a reload would start it again
    assert.equal(await calm.text('#demo'), 'Ride from Hg');
    assert.equal(await odd.text('#demo'), 'Take a ride');
    near((await odd.state()).az, 4.45);
    near((await odd.state()).el, 0.3);
    await Promise.all([flying, calm, odd].map(p => p.close()));
  });

  test("Pettifor's ring draws its links, and shows a long one without changing the selection", async () => {
    const p = await open(1366, 800);
    await p.unfold('#s-line');
    await p.until('the ring', () => document.querySelector('#ring .far'));
    const count = () =>
      p.run(() => [
        document.querySelectorAll('#ring .loc, #ring .far').length,
        document.querySelectorAll('#longs button').length,
      ]);
    assert.deepEqual(await count(), [91, 16]);
    assert.match(
      await p.text('#ringnote'),
      /the 91 pairs .* keeps 75 of them within 25 steps of each other and separates 16\.$/,
    );
    await p.click('#map [data-z="79"]');
    const steps = await p.text('#ring .mid');
    await p.click('#longs [data-a="37"][data-b="81"]');
    assert.deepEqual((({sel, cmp}) => [sel, cmp])(await p.state()), [79, 0]);
    assert.equal(await p.text('#ring .mid'), '69'); // steps apart
    await p.click('#map [data-z="79"]');
    assert.equal(await p.text('#ring .mid'), steps);
    await p.click('#src [data-src="sim"]');
    assert.ok((await count())[0] > 200);
    // Shut away with the section around it, it isn't redrawn until that opens again
    const chem = open =>
        p.run(async open => {
          document.querySelector('#s-chem').open = open;
          await new Promise(r => setTimeout(r, 50)); // the toggle event
        }, open),
      ring = () => p.text('#ring .mid + text + text');
    await chem(false);
    const old = await ring();
    await p.click('#map [data-z="3"]');
    assert.equal(await ring(), old);
    await chem(true);
    assert.match(await ring(), /^Li to /);
    await p.close();
  });

  test('every layout and colouring draws, from the menu or the arrows', async () => {
    const p = await open(1366, 800),
      all = await p.run(() => [...document.querySelectorAll('#lay option')].map(o => o.value));
    assert.equal(all.length, 7);
    await p.click('#map [data-z="60"]');
    for (const lay of all) {
      await p.choose('#lay', lay);
      assert.equal((await p.state()).lay, lay);
      for (const [k, v] of Object.entries({sim: 'sim', pet: 'pet', ox: 'prop', col: 'col'})) {
        await p.choose('#view', k);
        assert.equal((await p.state()).view, v);
      }
      await p.until('a count for ' + lay, () => {
        const {az, el} = PT.S;
        return +document.querySelector('#count').textContent === PT.score(az, el);
      });
      assert.equal(await p.run(() => document.querySelector('#loop').hidden), lay !== 'pair');
    }
    const first = (await p.state()).lay,
      went = [];
    for (let i = 0; i < 7; i++) {
      await p.click('#next');
      went.push((await p.state()).lay);
    }
    assert.deepEqual(went.toSorted(), all.toSorted());
    assert.equal(went.at(-1), first);
    await p.click('#prev');
    assert.equal((await p.state()).lay, went.at(-2));
    await p.close();
  });

  test('a new layout opens in the middle of its frame, where it can be read', async () => {
    const p = await open(1366, 800);
    await p.choose('#lay', 'conc');
    await p.click('#top');
    await p.until('the view from above', () => PT.S.el > 1.5);
    await p.drag([400, 400], [900, 700], 'right');
    assert.ok((await p.state()).px > 100);
    await p.click('#next');
    const {px, py, el} = await p.state();
    assert.deepEqual([px, py, el], [0, 0, 0.3]);
    // Any other angle is kept, to compare layouts from the same side
    await p.drag([400, 400], [460, 440]);
    const {az, el: tilted} = await p.state();
    await p.click('#next');
    assert.deepEqual((({az, el}) => [az, el])(await p.state()), [az, tilted]);
    await p.close();
    // A turn to the view from above doesn't carry on into the next layout
    const q = await open(1366, 800, {motion: true});
    await q.choose('#lay', 'conc');
    await q.click('#top');
    await sleep(200);
    await q.click('#next');
    const {el: then} = await q.state();
    await sleep(700);
    assert.equal((await q.state()).el, then);
    assert.ok(then < 1.25);
    await q.close();
  });

  test('without WebGL it says why, with nothing over the words, and the flat table works', async () => {
    const p = await open(390, 760, {
      first:
        '{const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) {return k == "webgl" ? null : get.call(this, k, ...a);};}',
    });
    await p.click('#map [data-z="79"]');
    const [words, over] = await p.run(() => {
      const r = document.createRange();
      r.selectNodeContents(document.querySelector('#stage').firstChild);
      const a = r.getBoundingClientRect();
      return [
        r.toString(),
        ['#who', '#mini', '#zoom'].filter(q => {
          const b = document.querySelector(q).getBoundingClientRect();
          return b.width && b.height && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
        }),
      ];
    });
    assert.match(words, /needs WebGL/);
    assert.deepEqual(over, []);
    assert.match(await p.text('#info h2'), /gold/);
    await p.close();
  });

  test('ribbon shape: warns when turns overlap, and offers circles or stalled dive loops', async () => {
    const p = await open(1366, 800),
      slide = (q, v) =>
        p.run(
          (q, v) => {
            const e = document.querySelector(q);
            e.value = v;
            e.dispatchEvent(new Event('input'));
          },
          q,
          v,
        );
    assert.match(await p.text('#clash'), /^Clear/);
    await slide('#h', 1.2);
    assert.match(await p.text('#clash'), /^Turns overlap/);
    assert.equal(await p.text('#s-shape small'), 'Turns overlap');
    await slide('#H', 6);
    assert.match(await p.text('#clash'), /^Clear/);
    // Paired lobes starts with stalled dive loops, and no other layout has a choice
    const pressed = p => p.text('#loop [aria-pressed="true"]');
    assert.equal(await pressed(p), 'Stalled dive loops');
    await p.click('#loop [data-v="arc"]');
    assert.equal(await pressed(p), 'Circles');
    await p.until('the address', () => location.hash == '#loops=circles');
    await p.click('#next');
    await p.until('the address', () => location.hash && !/loops/.test(location.hash));
    await p.click('#prev');
    await p.until('the address', () => location.hash == '#loops=circles');
    await p.click('#loop [data-v="cloth"]');
    await p.until('the address', () => !location.hash);
    await p.close();
    for (const [hash, loops] of [
      ['#loops=stalled', 'Stalled dive loops'], // a link from before they came first
      ['#loops=circles', 'Circles'],
    ]) {
      const q = await open(1366, 800, {url: PAGE.href + hash});
      assert.equal(await pressed(q), loops, hash);
      await q.close();
    }
    // Nested loops had them for a while. A link to that still opens, with circles
    const q = await open(1366, 800, {url: PAGE.href + '#layout=nest&loops=stalled'});
    assert.deepEqual(
      await q.run(() => [PT.S.lay, PT.track().some(g => g.cv), document.querySelector('#loop').hidden]),
      ['nest', false, true],
    );
    await q.close();
  });

  test('backgrounds: text on them can be read, their grids stay quiet, and they need not match the page', async () => {
    const p = await open(1366, 800),
      // Contrast between two colours
      apart = (...c) => {
        const [a, b] = c
          .map(c => {
            const [r, g, b] = c
              .match(/[\d.]+/g)
              .map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
          })
          .sort((a, b) => b - a);
        return a / b;
      },
      // Which pixels of the frame's left edge, clear of the ribbon and the map, aren't the background's colour
      lines = () =>
        p.run(async () => {
          const c = document.querySelector('#c');
          c.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft'}));
          await new Promise(requestAnimationFrame);
          const x = Object.assign(document.createElement('canvas'), {width: c.width, height: c.height}).getContext(
            '2d',
          );
          x.drawImage(c, 0, 0);
          const bg = getComputedStyle(document.querySelector('#stage')).backgroundColor.match(/\d+/g),
            d = x.getImageData(0, 100, 150, c.height - 100).data,
            on = [];
          for (let i = 0; i < d.length; i += 4) if (bg.some((v, j) => Math.abs(v - d[i + j]) > 3)) on.push(i / 4);
          return on;
        });
    for (const scheme of ['light', 'dark']) {
      await p.run(s => {
        document.documentElement.style.colorScheme = s;
      }, scheme);
      for (const k of await p.run(() => [...document.querySelectorAll('#sky option')].map(o => o.value))) {
        await p.choose('#sky', k);
        const [bg, ink, soft, line, page] = await p.run(() =>
          [
            ['#stage', 'backgroundColor'],
            ['#zin', 'color'],
            ['#mini', 'color'],
            ['#c', 'color'],
            ['body', 'backgroundColor'],
          ].map(([q, k]) => getComputedStyle(document.querySelector(q))[k]),
        );
        assert.ok(apart(bg, ink) > 7 && apart(bg, soft) > 4.5, `${k} on a ${scheme} page: ${apart(bg, soft)}`);
        assert.ok(apart(bg, line) > 1.15 && apart(bg, line) < 1.7, `${k}: grid ${apart(bg, line)}`);
        assert.equal(bg === page, k === 'page' || k === scheme);
        const a = await lines(),
          plain = k === 'light' || k === 'dark';
        assert.equal(a.length > 300, !plain, `${k}: ${a.length} pixels of grid`);
        if (!plain) assert.notDeepEqual(await lines(), a, 'the grid turns with the ribbon');
      }
    }
    // Reset puts it back, and says so
    await p.click('#reset');
    assert.match(await p.text('#askp'), /background/);
    await p.click('#ask [value="yes"]');
    await p.until(
      'the page behind the ribbon',
      () => PT.S.sky === 'page' && document.querySelector('#sky').value === 'page',
    );
    await p.close();
  });

  test('reset asks first, names what would be lost, and can be cancelled', async () => {
    const p = await open(1366, 800),
      asking = () => p.run(() => document.querySelector('#ask').open);
    await p.click('#reset');
    assert.equal(await asking(), false);
    assert.match(await p.text('#msg'), /already at its starting settings/);
    await p.drag([400, 400], [440, 400]);
    await p.click('#reset');
    assert.equal(await asking(), false);
    near((await p.state()).az, 4.45); // an angle alone isn't worth a question
    await p.choose('#lay', 'cro');
    await p.click('#map [data-z="60"]');
    await p.click('#reset');
    assert.equal(await asking(), true);
    assert.match(await p.text('#askp'), /your layout and selected element back/);
    await p.click('#ask [value="no"]');
    assert.equal((await p.state()).lay, 'cro');
    await p.click('#reset');
    await p.click('#ask [value="yes"]');
    await p.until('the reset', () => PT.S.lay === 'pair' && !PT.S.sel);
    await p.close();
  });

  test('the ride: boards at the selected element, changes trains, and hands back a usable view', async () => {
    const p = await open(1366, 800, {motion: true}),
      // The canvas can be read only in a frame that draws it, and is blank in any other
      still = async () => {
        const c = document.querySelector('#c'),
          shot = async () => {
            await new Promise(requestAnimationFrame);
            return c.toDataURL();
          };
        const a = await shot();
        await new Promise(r => setTimeout(r, 300));
        return a === (await shot());
      };
    assert.equal(await p.text('#demo'), 'Take a ride');
    await p.until('the page to hold still', still); // its last redraw may still be on the way
    await p.click('#map [data-z="60"]');
    assert.equal(await p.text('#demo'), 'Ride from Nd');
    await p.click('#demo');
    assert.equal(await p.text('#demo'), 'Stop');
    assert.equal(await p.run(still), false);
    await p.click('#map [data-z="82"]');
    await p.until('the next train', () => document.querySelector('#demo').textContent === 'Stop');
    assert.equal((await p.state()).sel, 82);
    // Escape in the Reset box shuts that, not the ride
    await p.click('#reset');
    await p.key('#ask', 'Escape');
    assert.equal(await p.text('#demo'), 'Stop');
    await p.click('#ask [value="no"]');
    await p.key('body', 'Escape');
    await p.until(
      'landing',
      () =>
        document.querySelector('#demo').textContent === 'Ride from Pb' &&
        document.querySelector('#seen').style.visibility === '',
    );
    const {el, zoom} = await p.state();
    assert.ok(el >= -1.1 && el <= Math.PI / 2 && zoom === 1);
    await p.until('the page to hold still', still);
    await p.close();
  });

  test('the ride can be asked for while the page plays by itself, and comes into view with its Stop button', async () => {
    // The page starts itself after 45 seconds. Here that is at once
    const p = await open(390, 760, {
      motion: true,
      first: '{const wait = setTimeout; self.setTimeout = (f, n, ...a) => wait(f, n == 45e3 ? 0 : n, ...a);}',
    });
    await p.until('the show', () => PT.flight());
    await sleep(500);
    assert.equal(await p.text('#demo'), 'Stop');
    await p.click('#board');
    await p.until('it to be aboard', () => PT.flight()?.ip > 0);
    const inside = () =>
      ['#c', '#demo'].every(q => {
        const b = document.querySelector(q).getBoundingClientRect();
        return b.top >= -1 && b.bottom <= innerHeight + 1;
      });
    await p.until('the ribbon and Stop to be in view', inside);
    assert.equal(await p.text('#demo'), 'Stop');
    await p.close();
  });

  test('full screen: the ribbon fills it, the ride starts and stops there, and the page comes back as it was', async () => {
    const p = await open(1366, 800, {motion: true}),
      full = () => p.run(() => !!document.fullscreenElement),
      // A real press, because a script may not ask for full screen by itself
      press = async q => {
        const [x, y] = await p.run(q => {
          const b = document.querySelector(q).getBoundingClientRect();
          return [b.left + b.width / 2, b.top + b.height / 2];
        }, q);
        for (const type of ['mousePressed', 'mouseReleased'])
          await p.mouse(type, x, y, {button: 'left', clickCount: 1});
      },
      look = () =>
        p.run(() => {
          const box = q => {
            const b = document.querySelector(q).getBoundingClientRect();
            return [b.left, b.top, b.width, b.height].map(Math.round);
          };
          return {
            stage: box('#stage'),
            canvas: box('#c'),
            fly: document.querySelector('#fly').checkVisibility(),
            scroll: scrollY,
          };
        });
    await p.click('#map [data-z="79"]');
    const before = await look();
    assert.equal(before.fly, false);
    await press('#full');
    await p.until('full screen', () => document.fullscreenElement && document.querySelector('.side').inert);
    const during = await look();
    assert.deepEqual(during.stage, await p.run(() => [0, 0, innerWidth, innerHeight]));
    assert.deepEqual([during.canvas, during.fly], [during.stage, true]);
    assert.equal(await p.run(() => document.querySelector('#who').checkVisibility()), true);
    // Everything that can have the focus is in the frame
    assert.deepEqual(
      await p.run(() =>
        [...document.querySelectorAll('button, select, input, summary, a[href], [tabindex]')]
          .filter(e => e.checkVisibility() && !e.closest('[inert], #stage'))
          .map(e => e.outerHTML),
      ),
      [],
    );
    assert.equal(await p.run(() => document.querySelector('#share').checkVisibility()), true);
    assert.equal(await p.text('#fly'), 'Ride from Au');
    await press('#fly');
    await p.until('the ride', () => PT.flight()?.ip);
    assert.equal(await p.text('#fly'), 'Stop');
    await press('#fly');
    await p.until('the landing', () => !PT.flight());
    await press('#full');
    await p.until('the page', () => !document.fullscreenElement && !document.querySelector('.side').inert);
    assert.equal(await full(), false);
    assert.deepEqual(await look(), before);
    await p.close();
  });

  test('full screen on an iPhone, which allows it only for video: the frame fills the window instead', async () => {
    for (const [w, h] of [
      [390, 664],
      [844, 390], // sideways
      [932, 430], // sideways, and wide enough for two columns
    ]) {
      const p = await open(w, h, {first: 'delete Document.prototype.fullscreenEnabled'}),
        look = () =>
          p.run(() => {
            const box = q => {
              const b = document.querySelector(q).getBoundingClientRect();
              return [b.left, b.top, b.width, b.height].map(Math.round);
            };
            return {
              stage: box('#stage'),
              canvas: box('#c'),
              scroll: scrollY,
              title: document.querySelector('#full').title,
            };
          });
      await p.run(() => scrollTo(0, 60));
      const before = await look();
      await p.click('#full');
      const during = await look();
      assert.deepEqual(during, {stage: [0, 0, w, h], canvas: [0, 0, w, h], scroll: 60, title: 'Leave full screen'});
      // Nothing of the page shows or can be reached, and what is at each corner is the frame's
      assert.deepEqual(
        await p.run(() =>
          [...document.querySelectorAll('h1, p, label, button, select, input, summary, a[href], [tabindex]')]
            .filter(e => e.checkVisibility({visibilityProperty: true}) && !e.closest('#stage, dialog'))
            .map(e => e.outerHTML),
        ),
        ['<p id="said" role="status"></p>'], // for screen readers only
      );
      assert.ok(
        await p.run(() =>
          [
            [2, 2],
            [innerWidth - 2, 2],
            [2, innerHeight - 2],
            [innerWidth - 2, innerHeight - 2],
          ].every(q => document.elementFromPoint(...q)?.closest('#stage')),
        ),
      );
      // Dragging up and down turns the ribbon, sideways too, because there is no page to scroll
      const a = await p.state();
      await p.fingers([[w / 2, h - 40]], [[w / 2, h - 140]]);
      const b = await p.state();
      near(b.el, a.el - 100 * 0.007);
      assert.equal((await look()).scroll, 60);
      await p.click('#fly');
      await p.until('the ride', () => PT.flight());
      await p.key('body', 'Escape'); // first the ride, then full screen
      await p.until('the landing', () => !PT.flight());
      assert.deepEqual((await look()).stage, during.stage);
      await p.key('body', 'Escape');
      assert.deepEqual(await look(), before);
      await p.click('#full');
      await p.click('#full');
      assert.deepEqual(await look(), before);
      assert.equal(await p.run(() => document.querySelectorAll('[inert]').length), 0);
      await p.close();
    }
  });

  test('a tap during the ride takes the tile that is passing, and lands where it shows', async () => {
    const p = await open(1366, 800, {motion: true});
    // The introduction promises a roller coaster, so with nothing selected it boards in seconds too, not after the rest of the show
    await p.click('#board');
    assert.equal(await p.text('#said'), 'The ride has started. Press Escape to stop.');
    await p.until('it to be aboard', () => PT.flight()?.ip > 0);
    await p.key('body', 'Escape');
    assert.equal(await p.text('#said'), 'The ride has stopped.');
    await p.until('landing', () => !PT.flight());
    await p.click('#map [data-z="60"]');
    await p.click('#demo');
    await sleep(4000); // aboard, with the ribbon close by
    // Taps the tile nearest to the eye, in one go because the view is moving. Where it is on screen is worked out as the shader does it
    const Z = await p.run(() => {
      const c = document.querySelector('#c'),
        box = c.getBoundingClientRect(),
        v = PT.flight(),
        {r, u, d} = PT.cam(v.az, v.el),
        C = Math.cos(v.ro),
        Z = Math.sin(v.ro),
        dot = (a, b) => a.reduce((s, q, i) => s + q * b[i], 0);
      const seen = PT.T.map(t => {
        const q = PT.at(t.g, (t.i + 0.5) / t.g.n).map((x, i) => x - v.o[i]),
          w = 1 - dot(q, d) * v.ip,
          x = (dot(q, r) * C + dot(q, u) * Z) / w / v.hf,
          y = (dot(q, u) * C - dot(q, r) * Z) / w / v.hf;
        return {Z: t.Z, w, x: box.left + (box.width + x * box.height) / 2, y: box.top + ((1 - y) * box.height) / 2};
      }).filter(t => t.w > 0 && t.x > box.left + 60 && t.x < box.right - 60 && t.y > box.top && t.y < box.bottom);
      const t = seen.sort((a, b) => a.w - b.w)[0],
        send = type =>
          c.dispatchEvent(new PointerEvent(type, {pointerId: 9, clientX: t.x, clientY: t.y, bubbles: true}));
      c.setPointerCapture = () => {}; // refuses a pointer that isn't real
      send('pointerdown');
      send('pointerup');
      return t.Z;
    });
    assert.equal((await p.state()).sel, Z);
    await p.until('landing', () => !PT.flight());
    await p.until('it to show', Z => PT.T[Z - 1].vis, Z);
    await p.close();
  });

  test('saves a picture of what the frame shows, and leaves the page as it was', async () => {
    const p = await open(1366, 800, {motion: true}),
      size = () => p.run(() => [document.querySelector('#c').width, document.querySelector('#c').height]),
      take = async () => {
        await p.click('[data-film="picture"]');
        await p.until('the picture', () => document.querySelector('#studioi').naturalWidth);
        const r = await p.run(() => {
          const i = document.querySelector('#studioi'),
            [w, h] = [i.naturalWidth, i.naturalHeight],
            x = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d');
          x.drawImage(i, 0, 0);
          const d = x.getImageData(0, 0, w, h).data,
            seen = new Set();
          for (let k = 0; k < d.length; k += 400) seen.add((d[k] >> 4) * 256 + (d[k + 1] >> 4) * 16 + (d[k + 2] >> 4));
          return {
            w,
            h,
            corner: [...d.slice(0, 4)],
            colours: seen.size,
            file: document.querySelector('#studiod').download,
            says: document.querySelector('#studiop').textContent,
          };
        });
        await p.click('#studioc');
        await p.until('the page', () => !document.querySelector('#studioi').getAttribute('src'));
        return r;
      };
    await p.choose('#sky', 'dark');
    const before = await size(),
      r = await take();
    near((r.w * r.h) / 8e6, 1, 0.01);
    near(r.w / r.h, before[0] / before[1], 0.01);
    assert.deepEqual(r.corner, [21, 19, 28, 255]); // the background's own colour
    assert.ok(r.colours > 40, `${r.colours} colours`);
    assert.equal(r.file, 'periodic-ribbon-picture.png');
    assert.match(r.says, /^Your picture is ready: \d+\.\d MB, \d{4} by \d{4}\.$/);
    assert.deepEqual(await size(), before);
    // The ride goes on behind it
    await p.click('#demo');
    await p.until('the ride', () => PT.flight()?.ip);
    assert.ok((await take()).colours > 10);
    assert.equal(await p.text('#demo'), 'Stop');
    await p.close();
  });

  test('filming can be cancelled, and leaves the page as it was', async () => {
    const p = await open(1366, 800);
    await p.click('#map [data-z="79"]');
    const a = await p.state();
    await p.click('#films [data-film="ride"]');
    assert.equal(await p.run(() => document.querySelector('#studio').open), true);
    assert.equal(await p.text('#studioh'), 'Ride from Au');
    assert.equal(await p.run(() => document.activeElement.id), 'studioc');
    assert.equal(await p.run(() => document.querySelector('#mini').className), 'away');
    await sleep(300);
    await p.click('#studioc');
    await p.until('the dialog to shut', () => !document.querySelector('#studio').open);
    await p.until('the page', () => !document.querySelector('#c').style.objectFit); // a slow computer finishes its frame first
    assert.deepEqual(await p.state(), a);
    await p.close();
  });

  test("the ride is filmed with the background's grid, and the whole show without it", async () => {
    // Stops at the first frame, and counts the pixels at its left edge, clear of the ribbon, that aren't the background's
    const p = await open(1366, 800, {
      first: `self.VideoFrame = class {
        constructor(c) {
          const x = Object.assign(document.createElement('canvas'), {width: 200, height: c.height}).getContext('2d');
          x.drawImage(c, 0, 0);
          const d = x.getImageData(0, 0, 200, c.height).data;
          self.lines = d.filter((v, i) => i % 4 == 0 && Math.abs(v - 251) > 3).length;
          throw Error('enough');
        }
      }`,
    });
    await p.choose('#sky', 'paper');
    for (const [kind, grid] of [
      ['ride', true],
      ['show', false],
    ]) {
      await p.click(`[data-film="${kind}"]`);
      await p.until('a frame', () => 'lines' in self && /enough/.test(document.querySelector('#studiop').textContent));
      const n = await p.run(() => {
        const n = self.lines;
        delete self.lines;
        document.querySelector('#studioc').click();
        return n;
      });
      assert.equal(n > 300, grid, `${kind}: ${n} pixels of grid`);
    }
    // Closed and opened again before the browser has told of the closing, it films all the same
    await p.run(() => {
      for (const q of ['[data-film="ride"]', '#studioc', '[data-film="show"]']) document.querySelector(q).click();
    });
    await p.until('the second film', () => /enough/.test(document.querySelector('#studiop').textContent));
    assert.equal(await p.text('#studioh'), 'Whole show');
    assert.equal(await p.run(() => self.lines < 300), true);
    await p.close();
  });

  test('films a whole ride, into a video that plays to its end', async () => {
    const p = await open(1366, 800);
    await p.click('#map [data-z="82"]');
    await p.run(() => {
      self.heard = [];
      new MutationObserver(() => heard.push(document.querySelector('#studiop').textContent)).observe(
        document.querySelector('#studiop'),
        {childList: true},
      );
    });
    await p.click('#films [data-film="ride"]');
    await p.run(async () => {
      while (document.querySelector('#studioc').textContent !== 'Close') await new Promise(r => setTimeout(r, 250));
    });
    assert.match(await p.text('#studiop'), /^Your video is ready: \d+\.\d MB, 720p, 60 frames a second\.$/);
    const heard = await p.run(() => self.heard);
    assert.equal(heard.length, 6, heard.join(' ')); // getting ready, four quarters, and the result
    await p.until('the video to play', () => document.querySelector('#studiov').currentTime > 0);
    const v = await p.run(async () => {
      const v = document.querySelector('#studiov');
      v.pause();
      v.currentTime = v.duration - 0.05;
      await new Promise(r => (v.onseeked = v.onerror = r));
      return {
        size: [v.videoWidth, v.videoHeight],
        long: v.duration,
        left: v.duration - v.currentTime,
        error: v.error?.message,
        name: document.querySelector('#studiod').download,
      };
    });
    assert.equal(v.error, undefined);
    assert.deepEqual(v.size, [1280, 720]);
    assert.ok(v.long > 30 && v.long < 45 && v.left < 0.1, `${v.long} s, stopped ${v.left} s from the end`);
    assert.equal(v.name, 'periodic-ribbon-ride-from-pb.mp4');
    await p.close();
  });

  test('inside a frame it still works, and says where to save pictures and videos', async () => {
    const file = join(dir, 'frame.html');
    writeFileSync(
      file,
      `<iframe style="width:1300px;height:800px" srcdoc="${readFileSync(PAGE, 'utf8').replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"></iframe>`,
    );
    const p = await open(1366, 850, {url: pathToFileURL(file).href}),
      inside = 'document.querySelector("iframe").contentDocument';
    await p.until('the framed page', `() => +${inside}.querySelector('#count')?.textContent > 80`);
    assert.match(await p.run(`() => ${inside}.querySelector('#filmnote').textContent`), /embedded in another/);
    assert.equal(await p.run(`() => ${inside}.querySelector('#films').style.display`), 'none');
    assert.match(await p.run(`() => ${inside}.querySelector('#filmnote a').href`), /^https:.*periodic-ribbon\/$/);
    await p.close();
  });
});
