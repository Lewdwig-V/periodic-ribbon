import {T} from './elements.js';
import {PD} from './data.js';
import {sim} from './similarity.js';
import {S, VIEW} from './state.js';

const RAD = r => (r[2] == null ? null : r[1]);
export const PROPS = {
  en: ['Electronegativity', r => r[0], v => v.toFixed(2), 'Pauling scale.'],
  rad: [
    'Ionic radius',
    RAD,
    v => v.toFixed(2) + ' Å',
    "At each element's usual charge. Anions are far larger than cations.",
  ],
  grow: [
    'Growth from above',
    r => r[10],
    v => {
      const n = Math.round(v * 100);
      return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';
    },
    'How much bigger each ion is than the one above it in its block, at the charges they share. The 5d row (Lu to Hg) barely grows, which is mostly the lanthanide contraction.',
  ],
  ie: ['Ionisation energy', r => r[3], v => v.toFixed(1) + ' eV', 'Energy to remove the first electron.'],
  pol: [
    'Polarisability',
    r => r[7],
    v => v.toFixed(v < 10 ? 1 : 0) + ' a₀³',
    'How easily the electron cloud distorts, in atomic units (cubic Bohr radii).',
  ],
  sp: [
    's–p gap',
    r => r[8],
    v => v.toFixed(1) + ' eV',
    'Between the valence s and p levels, calculated. Only the p block fills both.',
  ],
  ox: [
    'Highest common oxidation state',
    r => Math.max(...r[4]),
    v => sgn(v),
    'Some elements go higher in a few compounds.',
  ],
};
export const sgn = v => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0');
// Rank from 0 to 1 with ties averaged, or null where there is no value
export const RANK = Object.fromEntries(
  Object.entries(PROPS).map(([k, p]) => {
    const v = T.map(t => (PD[t.Z - 1] ? p[1](PD[t.Z - 1]) : null)),
      o = v.filter(x => x != null).sort((a, b) => a - b);
    return [k, {v, o, r: v.map(x => (x == null ? null : (o.indexOf(x) + o.lastIndexOf(x)) / 2 / (o.length - 1)))}];
  }),
);
// The menu and links share one list of keys: those of VIEW, and each property's own
export const colouring = () => (S.view == 'prop' ? S.prop : S.view);
export const colourBy = k => {
  if (Object.hasOwn(VIEW, k)) S.view = k;
  if (Object.hasOwn(PROPS, k)) {
    S.view = 'prop';
    S.prop = k;
  }
};
export const colv = () => S.view == 'col' || S.view == 'prop';
export const fam = t => {
  const s = T[S.sel - 1];
  return !S.sel || t.col == s.col;
};
// Display only. Cubing the score thins out a crowd, but blacks out the relatives of an element that has no close ones, such as F.
// So ease off, as far as a straight line, until the twelfth closest element shows at 30%
let toneKey = '',
  toneBy = 3;
export const tone = () => {
  const k = [S.sel, S.view, S.w].join();
  if (k != toneKey) {
    toneKey = k;
    const v = T.map(t => (t.Z == S.sel ? 0 : (sim(S.sel, t.Z) ?? 0))).sort((a, b) => b - a)[11];
    toneBy = Math.min(3, Math.max(1, Math.log(0.3) / Math.log(Math.min(0.99, Math.max(0.01, v)))));
  }
  return toneBy;
};
export const emph = t => {
  if (S.view == 'prop') return RANK[S.prop].r[t.Z - 1] ?? -1;
  if (!S.sel || t.Z == S.sel) return 1; // the selected tile keeps its colour, even without data
  if (S.view == 'col') return fam(t) ? 1 : 0.38;
  const v = sim(S.sel, t.Z);
  return v == null ? -1 : v ** tone();
};
