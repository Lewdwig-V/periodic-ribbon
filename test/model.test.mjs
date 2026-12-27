// Runs the page's own script without a DOM: geometry, visibility and similarity only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
globalThis.self = globalThis;
globalThis.document = undefined;
(0, eval)(html.split('<script>')[1].split('</script>')[0]);
const {S, T, B, X, geom, best, score, closest, conf, sim, PD, at, frame, track} = globalThis.PT;
const reset = o => { Object.assign(S, {H: 2.8, h: .6, lay: 'pair', mode: 'block', view: 'col', sel: 0, w: [1 / 3, 1 / 3, 1 / 3]}, o); geom(); };

test('118 tiles in 19 blocks, Z in ribbon order', () => {
  assert.equal(T.length, 118); assert.equal(B.length, 19);
  T.forEach((t, i) => assert.equal(t.Z, i + 1));
});

test('idealised and exceptional configurations', () => {
  assert.equal(conf(T[25]), '[Ar] 3d6 4s2');
  assert.equal(conf(T[117]), '[Rn] 5f14 6d10 7s2 7p6');
  assert.equal(Object.keys(X).length, 20);
});

const LAYOUTS = ['pair', 'nest', 'conc', 'sch', 'cro'];

test('every layout is one ribbon: Z in order, no breaks or kinks, always dropping', () => {
  for (const lay of LAYOUTS) for (const mode of ['block', 'period']) {
    reset({lay, mode});
    const g = track();
    assert.deepEqual(g.flatMap(x => x.tiles).filter(Boolean), T.map(t => t.Z), lay);
    assert.ok(g.every(x => x.drop > 0));
    for (let i = 1; i < g.length; i++) {
      const a = at(g[i - 1], 1), b = at(g[i], 0), u = frame(g[i - 1], 1)[1], v = frame(g[i], 0)[1];
      assert.ok(Math.abs(a[2] - b[2]) < 1e-9, lay);
      if (lay !== 'conc') assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < .001, lay);
      assert.ok(u[0] * v[0] + u[1] * v[1] > .999999, lay);
    }
  }
});

test('historical layouts keep their own families', () => {
  const col = z => T.filter(t => t.col === T[z - 1].col).map(t => t.Z);
  reset({lay: 'sch'});
  assert.deepEqual(col(2), [2, 10, 18, 36, 54, 86, 118]); // helium over neon
  assert.deepEqual(col(13), [5, 13, 21, 39, 57, 89]);     // Al over Sc
  reset({lay: 'cro'});
  assert.deepEqual(col(22), [6, 22, 40, 58, 72, 90, 104]); // C, Ti, Zr, Ce...
  assert.ok([2, 10, 18, 36, 54, 86, 118].every(z => T[z - 1].col === 'axis'));
});

test('paired lobes beat the other orbital-block layouts at their best angle', () => {
  const n = {};
  for (const lay of ['pair', 'nest', 'conc']) { reset({lay}); const [, a, e] = best(); n[lay] = score(a, e); }
  assert.ok(n.pair > n.nest && n.pair > n.conc, JSON.stringify(n));
});

test('similarity: known pairs', () => {
  reset({view: 'sim'});
  assert.ok(sim(40, 72) > .95, 'Zr/Hf');
  assert.ok(sim(60, 59) > .95, 'Nd/Pr');
  assert.ok(sim(2, 4) < .05, 'He/Be');
  assert.ok(sim(9, 17) > sim(9, 18), 'F is closer to Cl than to Ar');
  assert.ok(sim(8, 16) > sim(8, 10), 'O is closer to S than to Ne');
  assert.equal(sim(3, 104), null);
  assert.equal(sim(12, 30), sim(30, 12));
});

test('similarity: every weighting is symmetric and bounded', () => {
  for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.2, .5, .3]]) {
    reset({view: 'sim', w});
    for (let a = 1; a <= 118; a += 3) for (let b = 1; b <= 118; b += 5) {
      const v = sim(a, b); assert.equal(v, sim(b, a));
      if (v !== null) assert.ok(v >= 0 && v <= 1);
    }
  }
});

test('valence', () => {
  const v = Object.fromEntries([1, 2, 6, 7, 11, 17, 18, 21, 26, 29, 30, 60, 92].map(z => [z, PD[z - 1][6]]));
  assert.deepEqual(v, {1: 1, 2: 0, 6: 4, 7: -3, 11: 1, 17: -1, 18: 0, 21: 3, 26: 8, 29: 1, 30: 2, 60: 3, 92: 6});
});

test('best angle always shows the selected tile, and its whole column', () => {
  for (let z = 1; z <= 118; z++) {
    reset({sel: z});
    const m = best(); assert.ok(m, `Z=${z} blocked`);
    score(m[1], m[2]);
    assert.ok(T[z - 1].vis, `Z=${z} hidden`);
    assert.ok(closest().every(x => T[x - 1].vis), `column of Z=${z}`);
  }
});
