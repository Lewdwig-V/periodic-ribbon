export const D = {
  H: 2.8,
  h: 0.6,
  lay: 'pair',
  mode: 'block',
  loop: '', // the layout's own
  az: 4.45,
  el: 0.3,
  zoom: 1,
  px: 0,
  py: 0,
  sel: 0,
  view: 'col',
  w: [1 / 3, 1 / 3, 1 / 3],
  prop: 'en',
  cmp: 0,
  pair: 0,
  src: 'xtal',
  sky: 'page',
  open: ['view', 'flat', 'like'],
};
export const S = {...D};
export const even = () => S.w.every((v, i) => Math.abs(v - D.w[i]) < 0.004);
export const LAY = {
  pair: ['Paired lobes', 'Shows the four blocks most clearly: s and d on one side of the spine, p and f on the other.'],
  three: [
    'Three lobes (Mazurs, 1974)',
    'Shows the main groups as one loop of eight, so each noble gas runs straight into the next alkali metal, and H and He sit over F and Ne. The d and f blocks have a lobe each. After Edward Mazurs’ redrawing of Janet. Roy Alexander’s 3D table of 1965 loops out its d and f blocks in a similar way.',
  ],
  four: [
    'Four lobes (Janet, 1928)',
    'Shows each block as a lobe of its own, after Charles Janet’s flat diagram, here given height. The small ring joining the lobes is ours, and the s tiles are twice as wide so that they stay readable.',
  ],
  nest: [
    'Nested loops (Janet, 1928)',
    'Shows how the blocks fit inside one another: loops of 2, 6, 10 and 14 touching along one line, as Charles Janet drew them, stood on end. The s loop sits behind up to three walls.',
  ],
  conc: [
    'Concentric rings',
    'Shows how the blocks grow. Each holds four more elements than the last, 2, 6, 10 and 14, so the rings are evenly spaced, with s innermost, then p, d and f. Top view shows it best. The loops never touch, so dotted links, which carry no elements, have to bridge them.',
  ],
  sch: [
    'Family coils (Schaltenbrand, 1920)',
    'Shows families rather than orbitals, in four nested coils of 2, 6, 10 and 14. H and He share the smallest coil with the halogens and noble gases, so helium sits over neon. Idealised from his figure and extended to 118.',
  ],
  cro: [
    'Figure of eight (Crookes, 1898)',
    'Shows the most elements on average as you turn it, with seven to a lobe. Noble gases and the iron, ruthenium and osmium triads sit at the crossing. Crookes spaced heights by atomic weight; this uses equal steps. The lanthanides, actinides and blanks are our extension.',
  ],
};
// Its name in the menu, without an element and with one, then what the colours mean with one
export const VIEW = {
  col: ['Column', n => 'Column of ' + n, n => `The column of ${n} keeps its full colour, and the rest fade.`],
  sim: [
    'Similarity (pick an element)',
    n => 'Similarity to ' + n,
    n => `Stronger colour means more like ${n}. Hatched means too little data to compare.`,
  ],
  pet: [
    "Pettifor's line (pick an element)",
    n => `Closeness to ${n} (Pettifor)`,
    n =>
      `Stronger colour means closer to ${n}. Hatched means unranked. To see the line itself, open "Pettifor's line" under "For chemists".`,
  ],
};
// What is behind the ribbon: its name, whether light or dark, its colour and its grid's. The page's own come from the styles
export const SKY = {
  page: ['Match the page', ''],
  light: ['Plain light', 'light', '#ffffff'],
  dark: ['Plain dark', 'dark', '#15131c'],
  paper: ['Graph paper', 'light', '#fbf4e4', '#b4c3dc'],
  glass: ['Sea glass', 'light', '#e4f2ea', '#e3b5bf'],
  blueprint: ['Blueprint', 'dark', '#0d1a33', '#4a3a34'],
  aubergine: ['Aubergine', 'dark', '#231527', '#333f31'],
};
export const MODE = {
  block: ['Equal drop per block', 'Each block drops H/4, so slopes stay shallow. Short periods take less than H.'],
  period: [
    'Equal drop per period',
    'Every period drops exactly H. Period 1 has to fall that far in two tiles, hence the steep start.',
  ],
};
export const LOOPS = {
  arc: ['Circles', 'Radius follows block capacity, 1:3:5:7. Curvature jumps at every join.'],
  cloth: [
    'Stalled dive loops',
    'Borrowed from modern roller coasters. Curvature climbs from zero and returns to zero on every loop, and the slope eases too, so nothing jumps at the joins. In Paired lobes each is a teardrop that crosses the spine: the track of a train pulled towards the axis, in free fall over the top. In Nested loops they are all on one side, so each is an arch. Tiles keep their width and their column. Take the ride, and hang on.',
  ],
};
// Only these two layouts have a choice of loops, and this is what each starts with. Janet drew circles
const LOOP = {pair: 'cloth', nest: 'arc'};
export const loops = () => S.loop || LOOP[S.lay] || 'arc';
export const bends = () => S.lay in LOOP && loops() == 'cloth';
// Going back to what the layout starts with counts as no choice, so that the other one keeps what it starts with too
export const setLoops = v => (S.loop = v == LOOP[S.lay] ? '' : v);
// For the address: the choice, if it makes a difference here
export const chosen = () => S.lay in LOOP && loops() != LOOP[S.lay] && loops();
