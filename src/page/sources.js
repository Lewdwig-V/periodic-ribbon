import {$} from './dom.js';

// Where every number comes from. Free copies are listed beside papers that charge
const GH = 'https://github.com/Lewdwig-V/periodic-ribbon/',
  WP = 'https://en.wikipedia.org/wiki/',
  ln = (u, t) => `<a href="${u}">${t}</a>`;
export const FROM = {
  en: [
    'Electronegativity',
    'Pauling scale, with the revised values for eleven elements.',
    ln(WP + 'Electronegativities_of_the_elements_(data_page)', 'Table of both versions'),
  ],
  rad: [
    'Ionic radius',
    'Shannon’s effective radii, 1976. Growth from above is worked out from these.',
    ln('https://doi.org/10.1107/S0567739476001551', 'Paper') + ' ' + ln(WP + 'Ionic_radius#Tables', 'Free table'),
  ],
  ie: [
    'Ionisation energy',
    'NIST’s evaluated values.',
    ln('https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html', 'NIST database'),
  ],
  pol: [
    'Polarisability',
    'Schwerdtfeger and Nagle, 2023 update.',
    ln('https://digitalcommons.bowdoin.edu/chemistry-faculty-publications/20', '2018 edition, free copy'),
  ],
  sp: [
    's–p gap',
    'Calculated for this page, then checked against NIST for tin and lead.',
    ln(GH + 'blob/main/tools/compute_sp_gap.py', 'Our script') +
      ' ' +
      ln('https://math.nist.gov/DFTdata/atomdata/tables/50Sn.html', 'NIST tin') +
      ' ' +
      ln('https://math.nist.gov/DFTdata/atomdata/tables/82Pb.html', 'NIST lead'),
  ],
  ox: ['Oxidation states', 'The common ones, as Wikipedia lists them.', ln(WP + 'Oxidation_state', 'List')],
  pet: [
    'Pettifor’s scale',
    'His 1984 order. All 103 places match the open-access table.',
    ln('https://doi.org/10.1016/0038-1098(84)90765-8', 'Paper') +
      ' ' +
      ln('https://doi.org/10.1088/1367-2630/18/9/093011', 'Free table (Glawe et al., table 1)'),
  ],
  xtal: [
    'Crystal substitutions',
    'Hautier and colleagues, 2011.',
    ln('https://doi.org/10.1021/ic102031h', 'Paper') +
      ' ' +
      ln(
        'https://github.com/materialsproject/pymatgen-core/blob/v2026.12.15/src/pymatgen/core/structure_prediction/data/lambda.json',
        'Raw data',
      ),
  ],
  sim: [
    'Similarity',
    'Our own score, built from the values above.',
    ln(GH + '#limits', 'Known limits') + ' ' + ln(GH + '#checking-the-scores', 'How it was tested'),
  ],
  lay: [
    'Historical layouts',
    'Crookes, Schaltenbrand, Janet and Mazurs.',
    ln(GH + '#sources-and-prior-art', 'Originals and what we changed'),
  ],
};
$('srctop').innerHTML =
  `Every element value the page starts from is in ${ln(GH + 'blob/main/data/elements.csv', 'one table')}. The ${ln(GH, 'code')} is public too.`;
$('srcs').innerHTML = Object.values(FROM)
  .map(([n, d, l]) => `<li><b>${n}</b><span class="soft">${d}</span><br>${l}</li>`)
  .join('');
// On its own page a link opens a new tab, so following one doesn't lose the current view. Inside a frame the host decides
export const tabs = q => {
  if (self === top)
    for (const a of q.querySelectorAll('a')) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
};
tabs($('s-src'));
tabs(document.querySelector('footer'));
