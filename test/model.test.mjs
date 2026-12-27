// Runs the page's own script without a DOM: geometry, visibility and similarity only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
globalThis.self = globalThis;
globalThis.document = undefined;
(0, eval)(html.split('<script>')[1].split('</script>')[0]);
const {S, T, B, X, geom, best, score, closest, conf, sim} = globalThis.PT;
const reset = o => { Object.assign(S, {H: 2.8, h: .6, lay: 'pair', mode: 'block', view: 'col', sel: 0, wEN: 1, wR: 1, wOx: 1, wIE: 1}, o); geom(); };

test('118 tiles in 19 blocks, Z in ribbon order', () => {
  assert.equal(T.length, 118); assert.equal(B.length, 19);
  T.forEach((t, i) => assert.equal(t.Z, i + 1));
});

test('idealised and exceptional configurations', () => {
  assert.equal(conf(T[25]), '[Ar] 3d6 4s2');
  assert.equal(conf(T[117]), '[Rn] 5f14 6d10 7s2 7p6');
  assert.equal(Object.keys(X).length, 20);
});

test('ribbon is continuous in z and drops monotonically', () => {
  for (const mode of ['block', 'period']) {
    reset({mode});
    for (let i = 1; i < B.length; i++) assert.ok(Math.abs(B[i].z - (B[i - 1].z - B[i - 1].drop)) < 1e-9);
    assert.ok(B.every(b => b.drop > 0));
  }
});

test('paired lobes beat the other layouts at their best angle', () => {
  const n = {};
  for (const lay of ['pair', 'nest', 'conc']) { reset({lay}); const [, a, e] = best(); n[lay] = score(a, e); }
  assert.ok(n.pair > n.nest && n.pair > n.conc, JSON.stringify(n));
});

test('similarity: known pairs', () => {
  reset({view: 'sim'});
  assert.ok(sim(40, 72) > .95, 'Zr/Hf');
  assert.ok(sim(60, 59) > .95, 'Nd/Pr');
  assert.ok(sim(2, 4) < .05, 'He/Be');
  assert.equal(sim(3, 104), null);
  assert.equal(sim(12, 30), sim(30, 12));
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
