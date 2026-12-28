export const D = {
  H: 2.8,
  h: 0.6,
  lay: 'pair',
  mode: 'block',
  loop: 'arc',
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
  src: 'xtal',
  open: ['flat', 'colour'],
};
export const S = {...D};
export const LAY = {
  pair: [
    'Paired lobes',
    's and d on one side of the spine, p and f on the other. Every block hands over on the same tangent.',
  ],
  three: [
    'Mazurs’ lemniscate, 1974',
    'Main group, transition metals and f block, as in Edward Mazurs’ redrawing of Janet. The s block joins p in one loop of eight, so each noble gas runs straight into the next alkali metal, and H and He sit over F and Ne. Roy Alexander’s 3D table of 1965 loops out its d and f blocks in a similar way.',
  ],
  four: [
    'Janet’s lemniscate, 1928',
    'One lobe per block, after Charles Janet’s flat diagram, here given height. The small ring joining the lobes is ours, and the s tiles are twice as wide so that they stay readable.',
  ],
  nest: [
    'Janet’s tubes, 1928',
    'Four nested loops of 2, 6, 10 and 14 touching along one line, as Charles Janet drew them, stood on end. The s loop sits behind up to three walls.',
  ],
  conc: [
    'Concentric',
    'Loops share a centre, with s innermost, then p, d and f. The rings are evenly spaced because each block holds four more elements than the last: 2, 6, 10, 14. Top view shows it best. The loops never touch, so dotted links, which carry no elements, have to bridge them.',
  ],
  sch: [
    'Schaltenbrand, 1920',
    'Four nested coils of 2, 6, 10 and 14, but cut by family rather than by orbital. H and He share the smallest coil with the halogens and noble gases, so helium sits over neon. Idealised from his figure and extended to 118.',
  ],
  cro: [
    'Crookes, 1898',
    'A figure-eight with seven elements to a lobe. Noble gases and the iron, ruthenium and osmium triads sit at the crossing. He spaced heights by atomic weight; this uses equal steps. The lanthanides, actinides and blanks are our extension.',
  ],
};
export const VIEW = {
  col: ['Column', ''],
  sim: [
    'Similarity',
    'Shaded by closeness to the selected element, using the weights under Similarity mix. Scores are the percentage of all pairs that are less alike. Brightness adapts to the element selected, so use the percentages to compare one selection with another. Hatched means too little data to compare.',
  ],
  pet: [
    'Pettifor',
    "Shaded by distance along Pettifor's 1984 chemical scale, which ranks elements 1 to 103 by how they behave in binary compounds. Scores are the percentage of all pairs further apart on it. Hatched means unranked.",
  ],
  prop: ['Property', 'Shaded by rank, so small differences still show. Hatched means no value.'],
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
    'Clothoids',
    'Curvature climbs from zero and returns to zero on every loop, and the slope eases too, so nothing jumps at the joins. Tiles keep their width and their column.',
  ],
};
export const bends = () => S.loop == 'cloth' && (S.lay == 'pair' || S.lay == 'nest');
