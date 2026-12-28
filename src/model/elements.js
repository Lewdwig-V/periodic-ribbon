import {PD} from './data.js';

export const TAU = 2 * Math.PI,
  L = 'spdf';
export const E =
  `H Hydrogen,He Helium,Li Lithium,Be Beryllium,B Boron,C Carbon,N Nitrogen,O Oxygen,F Fluorine,Ne Neon,Na Sodium,Mg Magnesium,Al Aluminium,Si Silicon,P Phosphorus,S Sulfur,Cl Chlorine,Ar Argon,K Potassium,Ca Calcium,Sc Scandium,Ti Titanium,V Vanadium,Cr Chromium,Mn Manganese,Fe Iron,Co Cobalt,Ni Nickel,Cu Copper,Zn Zinc,Ga Gallium,Ge Germanium,As Arsenic,Se Selenium,Br Bromine,Kr Krypton,Rb Rubidium,Sr Strontium,Y Yttrium,Zr Zirconium,Nb Niobium,Mo Molybdenum,Tc Technetium,Ru Ruthenium,Rh Rhodium,Pd Palladium,Ag Silver,Cd Cadmium,In Indium,Sn Tin,Sb Antimony,Te Tellurium,I Iodine,Xe Xenon,Cs Caesium,Ba Barium,La Lanthanum,Ce Cerium,Pr Praseodymium,Nd Neodymium,Pm Promethium,Sm Samarium,Eu Europium,Gd Gadolinium,Tb Terbium,Dy Dysprosium,Ho Holmium,Er Erbium,Tm Thulium,Yb Ytterbium,Lu Lutetium,Hf Hafnium,Ta Tantalum,W Tungsten,Re Rhenium,Os Osmium,Ir Iridium,Pt Platinum,Au Gold,Hg Mercury,Tl Thallium,Pb Lead,Bi Bismuth,Po Polonium,At Astatine,Rn Radon,Fr Francium,Ra Radium,Ac Actinium,Th Thorium,Pa Protactinium,U Uranium,Np Neptunium,Pu Plutonium,Am Americium,Cm Curium,Bk Berkelium,Cf Californium,Es Einsteinium,Fm Fermium,Md Mendelevium,No Nobelium,Lr Lawrencium,Rf Rutherfordium,Db Dubnium,Sg Seaborgium,Bh Bohrium,Hs Hassium,Mt Meitnerium,Ds Darmstadtium,Rg Roentgenium,Cn Copernicium,Nh Nihonium,Fl Flerovium,Mc Moscovium,Lv Livermorium,Ts Tennessine,Og Oganesson`
    .split(',')
    .map(x => x.split(' '));
// Accepted ground states that depart from Madelung filling. Lawrencium's is calculated, not measured
export const X = {
  24: '3d5 4s1',
  29: '3d10 4s1',
  41: '4d4 5s1',
  42: '4d5 5s1',
  44: '4d7 5s1',
  45: '4d8 5s1',
  46: '4d10',
  47: '4d10 5s1',
  57: '5d1 6s2',
  58: '4f1 5d1 6s2',
  64: '4f7 5d1 6s2',
  78: '4f14 5d9 6s1',
  79: '4f14 5d10 6s1',
  89: '6d1 7s2',
  90: '6d2 7s2',
  91: '5f2 6d1 7s2',
  92: '5f3 6d1 7s2',
  93: '5f4 6d1 7s2',
  96: '5f7 6d1 7s2',
  103: '5f14 7s2 7p1',
};
export const B = [],
  T = [];
[[0], [0, 1], [0, 1], [0, 2, 1], [0, 2, 1], [0, 3, 2, 1], [0, 3, 2, 1]].forEach((bs, i) =>
  bs.forEach((l, j) => {
    const n = 4 * l + 2,
      b = {l, n, per: i + 1, j, k: bs.length, shell: l < 2 ? i + 1 : l == 2 ? i : i - 1, z0: T.length};
    B.push(b);
    for (let q = 0; q < n; q++) T.push({Z: T.length + 1, b, q});
  }),
);
// PD: Pauling EN, 6-coordinate ionic radius (Å), charge used for it, first ionisation energy (eV), common states, Pettifor number, {charge: radius} for each common state, dipole polarisability (a.u.), valence s-p gap (eV); valence is appended below
// Signed electron count from the nearest closed shell: Na 1, Zn 2, Sc 3, Cl -1, Ar 0. Filled d and f shells count as closed.
// Partly filled f shells are treated as core, so the f block is 3, except Th, Pa and U, which use all their valence electrons.
const val = t => {
  const l = t.b.l,
    q = t.q;
  return t.Z == 2
    ? 0
    : l == 0
      ? q + 1
      : l == 1
        ? q < 2
          ? q + 3
          : q - 5
        : l == 2
          ? q < 8
            ? q + 3
            : q - 7
          : t.Z > 89 && t.Z < 93
            ? t.Z - 86
            : 3;
};
PD.forEach((r, i) => r && (r[9] = val(T[i])));
// An inert closed shell is unlike anything open, however few electrons apart
export const vd = (a, b) => (a === b ? 0 : !a || !b ? 2 : Math.min(2, Math.abs(a - b) / 2));
export const oxd = (a, b) => {
  const f = (p, q) => p.reduce((s, x) => s + Math.min(...q.map(y => Math.abs(x - y))), 0) / p.length;
  return (f(a, b) + f(b, a)) / 2;
};
export const conf = t => {
  const noble = [0, 2, 10, 18, 36, 54, 86][t.b.per - 1],
    v = B.filter(b => b.per == t.b.per && b.j <= t.b.j).map(b => [b.shell + L[b.l], b == t.b ? t.q + 1 : b.n]);
  return (
    (noble ? '[' + E[noble - 1][0] + '] ' : '') +
    v
      .sort((a, b) => a[0][0] - b[0][0] || L.indexOf(a[0][1]) - L.indexOf(b[0][1]))
      .map(a => a[0] + a[1])
      .join(' ')
  );
};
export const sup = s => s.replace(/([spdf])(\d+)/g, '$1<sup>$2</sup>');
