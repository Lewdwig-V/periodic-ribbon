import {$, say} from './dom.js';
import {E, T, L, X, sup, conf} from '../model/elements.js';
import {PD} from '../model/data.js';
import {
  pct,
  sim,
  LONG,
  links,
  route,
  steps,
  ringP,
  RR,
  ringA,
  above,
  alike,
  pettifor,
  split,
  AX,
  parts,
  shared,
  gaps,
  stacked,
} from '../model/similarity.js';
import {colv, colouring, emph, PROPS, RANK, sgn} from '../model/colour.js';
import {S, VIEW, LAY, MODE, LOOPS, SKY, even, loops} from '../model/state.js';
import {cam, score, kin, closest, ranked, tied} from '../model/visibility.js';
import {mesh, col} from './gl.js';
import {W, Hh, K, own, under, rampAt, rampRgb, partner, nearest, paint, css, mixc, hexbg, onTop} from './view.js';
import {FROM, tabs} from './sources.js';
import {pickZ} from './controls.js';
import {tri, shares} from './weights.js';
import {lbl, show} from './attract.js';
import {keep} from './address.js';

export function readout() {
  $('count').textContent = score(S.az, S.el);
  // Turned towards us, not covered, and not zoomed or moved off the edge
  const v = own(),
    {r, u} = cam(S.az, S.el),
    off = (p, a) => Math.abs(a.reduce((s, q, i) => s + q * (p[i] - v.o[i]), 0)) * K,
    seen = t => t.vis && off(t.pts.c[0], r) < W / 2 && off(t.pts.c[0], u) < Hh / 2;
  $('rel').textContent = S.sel
    ? `${E[S.sel - 1][0]} is ${seen(T[S.sel - 1]) ? 'in' : 'out of'} sight${rel.length ? `, with ${rel.filter(z => seen(T[z - 1])).length} of ${rel.length} ${colv() ? 'others in its column' : 'closest'} in sight` : ''}.`
    : '';
  // The map of them gives way to the ribbon, to the ride and to filming
  const m = $('mini'),
    every10 = (from, size) => Array.from({length: size / 10 + 1}, (_, i) => from + i * 10),
    ys = every10(m.offsetTop, m.offsetHeight);
  m.className =
    show || $('studio').open || every10(m.offsetLeft, m.offsetWidth).some(x => ys.some(y => under(v, x, y)))
      ? 'away'
      : '';
  T.forEach((t, i) => {
    dots[i].classList.toggle('on', seen(t));
    dots[i].classList.toggle('sel', t.Z == S.sel);
  });
  $('lost').textContent = S.sel && !show && !seen(T[S.sel - 1]) ? `${E[S.sel - 1][1]} is out of sight from here.` : '';
  const cz = partner(),
    near8 = kin(),
    bg = hexbg();
  T.forEach((t, i) => {
    const e = cells[i];
    // The ribbon's colours, faded as its shader does
    const v = emph(t),
      c = S.view == 'prop' ? rampRgb(v) : mixc(bg, col[L[t.b.l]], 0.14 + 0.86 * v);
    e.style.background = v < 0 ? 'repeating-linear-gradient(135deg,var(--line) 0 2px,transparent 2px 4px)' : css(c);
    e.style.color = v < 0 ? 'var(--soft)' : onTop(c);
    e.style.outline =
      S.sel == t.Z
        ? '2px solid var(--ink)'
        : cz == t.Z
          ? '2px dotted var(--ink)'
          : near8.has(t.Z)
            ? '1px solid var(--ink)'
            : '';
  });
}
// The school table: helium over neon, and the f block in two rows of its own
const area = ({Z, q, b}) => `grid-area:${b.per + (b.l == 3 ? 3 : 0)}/${Z == 2 ? 18 : [1, 13, 3, 3][b.l] + q}`;
$('map').innerHTML = T.map(
  t => `<i data-z="${t.Z}" title="${E[t.Z - 1][1]}" style="${area(t)}">${E[t.Z - 1][0]}</i>`,
).join('');
// The same table in miniature, on the ribbon's frame: which tiles are in sight
$('mini').firstChild.innerHTML = T.map(t => `<i style="${area(t)}"></i>`).join('');
const cells = [...$('map').children],
  dots = [...$('mini').firstChild.children];
// Element lists go by name, so that typing one finds it
const options = ts =>
  ts
    .map(t => E[t.Z - 1].concat(t.Z))
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([y, n, z]) => `<option value="${z}">${n} (${y})</option>`)
    .join('');
$('find').innerHTML = '<option value="0">Choose by name</option>' + options(T);
$('cmp').innerHTML = options(T.filter(t => PD[t.Z - 1]));
// Redraws only what has changed, so the focus stays where it is
const put = (e, html) => {
    if (e.was !== html) e.innerHTML = e.was = html;
  },
  and = a => new Intl.ListFormat('en-GB').format(a);
const called = () => S.sel && E[S.sel - 1][1].toLowerCase(),
  option = (k, n) => `<option value="${k}">${n}</option>`;
let told = '';
export function info() {
  const c = called(),
    view = k => option(k, c ? VIEW[k][1](c) : VIEW[k][0]);
  put(
    $('view'),
    view('col') +
      view('sim') +
      `<optgroup label="For chemists">${view('pet')}${Object.entries(PROPS)
        .map(([k, p]) => option(k, p[0]))
        .join('')}</optgroup>`,
  );
  $('view').value = colouring();
  near();
  $('msg').textContent = '';
  keep();
  $('best').textContent = S.sel ? 'Best angle for ' + E[S.sel - 1][0] : 'Best angle';
  lbl();
  $('find').value = S.sel;
  const t = T[S.sel - 1],
    v = t && S.view == 'prop' ? RANK[S.prop].v[S.sel - 1] : undefined,
    value = v === undefined ? '' : `${PROPS[S.prop][0]}: ${v == null ? 'no value' : PROPS[S.prop][2](v)}.`;
  say(value == told ? '' : value);
  told = value;
  if (!t) {
    $('info').innerHTML =
      '<h2>No element selected</h2><p class="soft">Tap a tile on the ribbon, or find one by name.</p>';
    return;
  }
  const [y, n] = E[S.sel - 1],
    l = t.b.l,
    g = l == 0 ? t.q + 1 : l == 2 ? t.q + 3 : l == 1 ? t.q + 13 : 0,
    f = T.filter(x => x != t && x.col == t.col).map(x => E[x.Z - 1][1].toLowerCase());
  const [core, ...rule] = conf(t).split(' ');
  const note = X[t.Z]
    ? `${t.Z == 103 ? 'That is calculated, not measured. ' : ''}The simple filling rule predicts ${sup(rule.join(' '))}. The dot on its tile marks the 20 elements that break the rule.`
    : t.Z == 2 && t.col == T[3].col
      ? 'Chemically group 18. The s loop puts it over beryllium.'
      : t.Z > 103
        ? 'Configuration is predicted, not measured.'
        : '';
  // Which pair belongs in group 3 isn't settled
  const la = ' Some tables put lanthanum in group 3 instead of lutetium.',
    ac = ' Some tables put actinium in group 3 instead of lawrencium.';
  $('info').innerHTML = `<h2>${t.Z} ${y}, ${n.toLowerCase()}</h2>${f.length ? `<p>In line with ${and(f)}.</p>` : ''}
 <p class="soft">Period ${t.b.per}, ${L[l]} block${g ? (t.Z == 2 ? '' : ', group ' + g) : ''}. Electrons: ${sup(X[t.Z] ? core + ' ' + X[t.Z] : conf(t))}. ${note}${{57: la, 71: la, 89: ac, 103: ac}[t.Z] || ''}</p>`;
}
export let rel = [];
const isOpen = k => !$('s-' + k).closest('details:not([open])'), // itself, or the one around it
  sum = (k, t) => {
    $('s-' + k).querySelector('small').textContent = t;
  };
// Each section draws itself only while open. Its heading always shows its current state
export function near() {
  rel = closest();
  const x = S.sel,
    A = x ? E[x - 1][0] : '',
    y = partner();
  sum('like', y ? `${E[x - 1][1]} and ${E[y - 1][1].toLowerCase()}` : '');
  sum('view', $('view').selectedOptions[0].text);
  sum('line', SRC[S.src][0]);
  $('films').querySelector('[data-film=ride]').textContent = x ? 'Film the ride from ' + A : 'Surprise ride';
  sum('shape', S.h > S.H / 4 + 1e-6 ? 'Turns overlap' : `H ${S.H.toFixed(1)}, height ${S.h.toFixed(2)}`);
  sum('flat', x ? A + ' selected' : '');
  if (isOpen('like')) {
    like(x, y);
    if (y) why(x, y);
  }
  $('why').hidden = !y;
  const {o} = RANK[S.prop],
    f = PROPS[S.prop][2];
  put(
    $('hues'),
    S.view == 'prop'
      ? `${f(o[0])} <b style="background:${scale()}"></b> ${f(o[o.length - 1])}`
      : 'Blocks: ' + [...L].map(l => `<i style="background:var(--${l})"></i> ${l}`).join(' '),
  );
  if (isOpen('view')) colours();
  if (isOpen('line')) audit();
}
// What the colouring means, and its settings. The mix is there only while changing it changes the colours
function colours() {
  const c = called(),
    prop = S.view == 'prop',
    none = c && !colv() && !nearest(sim);
  $('viewnote').textContent = prop
    ? 'Shaded by rank, so small differences still show. Hatched means no value.'
    : none
      ? `There is too little data to compare ${c} with the others, so their tiles are hatched.`
      : c
        ? VIEW[S.view][2](c)
        : S.view == 'col'
          ? 'Each block has a colour. Pick an element, and its column stands out.'
          : 'Pick an element, and the ribbon shows how close the others are to it.';
  $('key').hidden = prop;
  $('props').hidden = !prop;
  $('mix').hidden = S.view != 'sim' || !c || none;
  if (prop) legend();
  if (!$('mix').hidden) tri();
}
// Which of the closest are outlined on the ribbon, after the one compared with
const thin = a => {
  const n = tied(a),
    e = a[7][1],
    all = `${n} elements tie at ${pct(e)}, so`;
  if (colv()) return '.';
  if (e < 0.3) return ', and any others that score 30 or more a thin one.';
  if (n > a.length / 2) return `. ${all} those aren't outlined.`;
  return ', and the others a thin one.' + (n ? ` ${all} they are all outlined.` : '');
};
// The closest elements by Similarity, or along Pettifor's line when that colours the ribbon
function like(x, y) {
  const n = called(),
    a = x ? ranked() : [],
    pet = S.view == 'pet';
  put(
    $('near'),
    !x
      ? 'Tap an element, or find one by name, to see what it is most like.'
      : !a.length
        ? `There is too little data ${y ? 'for a Similarity score for' : 'to compare'} ${n}.`
        : `<p class="lead">Closest to ${n}${pet ? ' on Pettifor’s line' : ''}</p><p class="soft">Tap one to compare it below. On the ribbon it gets a dashed outline${thin(a)}</p><div class="row">` +
          a
            .slice(0, 8)
            .map(
              ([z, v]) =>
                `<button data-z="${z}" class="chip" aria-pressed="${z == y}">${E[z - 1][1]} <small>${pct(v)}</small></button>`,
            )
            .join('') +
          `</div><p class="soft">${pct(a[0][1])} means ${pet ? 'closer' : 'more alike'} than ${pct(a[0][1])}% of all pairs.${pet ? '' : ' Elements that usually carry different charges score lower, even close relatives such as gold and silver.'}</p>` +
          (S.view == 'sim' || even()
            ? ''
            : `<p class="soft">Similarity scores use your own mix: ${and(AX.map(([n], i) => `${n.toLowerCase()} ${shares()[i]}%`))}. To change it, colour the ribbon by Similarity.</p>`),
  );
}
const SRC = {
  xtal: ['Crystals', 'swap most readily in real crystals, as ions of the same charge'],
  sim: ['Our score', 'have the closest Similarity scores at the current balance'],
};
$('audit').innerHTML =
  `<p class="soft">In 1984 David Pettifor put the elements in a single line, so that neighbours tend to form compounds with the same crystal structure. Here the line is bent into a ring, from helium round to hydrogen. To colour the ribbon by it, choose it under "Colour by".</p><p class="soft">Can one line keep all similar elements together? Each link joins two that are alike. A short link means the line keeps them close. A long, bold one means it pulls them apart.</p><p class="soft">Alike according to:</p><div class="row" id="src" role="group" aria-label="Alike according to">${Object.entries(
    SRC,
  )
    .map(([k, v]) => `<button data-src="${k}">${v[0]}</button>`)
    .join(
      '',
    )}</div><svg id="ring" viewBox="0 0 400 400" role="img" aria-label="Elements in Pettifor order around a ring, with links joining similar pairs"></svg><p class="soft" id="ringnote"></p><div id="long"><p class="lead" id="longh">Alike, but far apart on the line</p><p class="soft">The number is how many steps apart they are. Tap a pair to see it on the ring. Your selected element stays as it is.</p><div class="row" id="longs"></div></div>`;
let linkKey = '',
  LK = [];
function audit() {
  const k = S.src + (S.src == 'sim' ? S.w.join() : '');
  if (k != linkKey) {
    linkKey = k;
    LK = links(S.src);
  }
  const [x, y] = S.pair || [S.sel, partner()],
    rk = z => PD[z - 1][5],
    mine = l => l[0] == x || l[1] == x,
    far = LK.filter(l => l[2] > LONG),
    own = LK.filter(mine),
    dim = own.length > 0;
  const fx = q => q.map(v => v.toFixed(1)),
    line = (a, b, c) => `<path d="M${route(rk(a), rk(b)).map(fx).join('L')}" class="${c}"></path>`;
  let g = [...LK]
    .sort((a, b) => (a[2] > LONG) - (b[2] > LONG) || mine(a) - mine(b))
    .map(l => line(l[0], l[1], (l[2] > LONG ? 'far' : 'loc') + (dim && !mine(l) ? ' dim' : '')))
    .join('');
  if (x && y && PD[x - 1] && PD[y - 1]) {
    const n = steps(x, y);
    g +=
      line(x, y, 'cmp') +
      `<text x="200" y="192" class="mid">${n}</text><text x="200" y="216" class="mid2">step${n == 1 ? '' : 's'}</text><text x="200" y="234" class="mid2">${E[x - 1][0]} to ${E[y - 1][0]}</text>`;
  }
  for (const t of T)
    if (PD[t.Z - 1]) {
      const p = rk(t.Z),
        a = fx(ringP(p - 0.42, RR + 5)),
        b = fx(ringP(p + 0.42, RR + 5));
      g += `<path d="M${a}A${RR + 5} ${RR + 5} 0 0 1 ${b}" stroke="var(--${L[t.b.l]})" class="seg"></path>`;
    }
  // Labels: both ends of the line, every long link and the current pair, nudged apart and tied back with a leader
  const by = T.filter(t => PD[t.Z - 1])
      .map(t => t.Z)
      .sort((a, b) => rk(a) - rk(b)),
    want = new Set([by[0], by[by.length - 1], ...far.flatMap(l => [l[0], l[1]]), ...own.flatMap(l => [l[0], l[1]])]);
  if (x && PD[x - 1]) {
    want.add(x);
    if (y) want.add(y);
  }
  const lab = by.filter(z => want.has(z)).map(z => ({z, p: rk(z), q: rk(z)})),
    gap = Math.min(1.72, 101 / Math.max(1, lab.length - 1));
  for (let n = 0; n < 200; n++)
    for (let i = 1; i < lab.length; i++) {
      const d = lab[i - 1].q + gap - lab[i].q;
      if (d > 0) {
        lab[i - 1].q -= d / 2;
        lab[i].q += d / 2;
      }
    }
  for (const l of lab) {
    const a = (ringA(l.q) * 180) / Math.PI,
      flip = Math.cos(ringA(l.q)) < 0,
      at = fx(ringP(l.q, RR + 23)),
      on = l.z == x || l.z == y;
    g += `<path d="M${fx(ringP(l.p, RR + 9))}L${fx(ringP(l.q, RR + 19))}" class="tie"></path><text x="${at[0]}" y="${at[1]}" class="${on ? 'on' : ''}" text-anchor="${flip ? 'end' : 'start'}" transform="rotate(${(flip ? a + 180 : a).toFixed(1)} ${at})">${E[l.z - 1][0]}</text>`;
  }
  $('ring').innerHTML = g;
  for (const b of $('src').children) b.setAttribute('aria-pressed', b.dataset.src == S.src);
  const nf = own.filter(l => l[2] > LONG).length;
  $('ringnote').textContent =
    `These are the ${LK.length} pairs that ${SRC[S.src][1]}. The line keeps ${LK.length - far.length} of them within ${LONG} steps of each other and separates ${far.length || 'none'}.${x ? (own.length ? ` ${E[x - 1][0]} is in ${own.length} of them, and ${nf || 'none'} ${nf == 1 ? 'is' : 'are'} far apart.` : ` ${E[x - 1][0]} is in none of them.`) : ''}`;
  $('long').hidden = !far.length;
  $('longs').innerHTML = far
    .map(
      l =>
        `<button class="chip" data-a="${l[0]}" data-b="${l[1]}" aria-pressed="${mine(l) && (l[0] == y || l[1] == y)}">${E[l[0] - 1][0]}/${E[l[1] - 1][0]} <small>${l[2]}</small></button>`,
    )
    .join('');
}
$('audit').onclick = e => {
  const b = e.target.closest('button');
  if (b?.dataset.src) {
    S.src = b.dataset.src;
    S.pair = 0;
    near();
    return;
  }
  if (b?.dataset.a) {
    S.pair = [+b.dataset.a, +b.dataset.b];
    near();
    $('longs').querySelector(`[data-a="${b.dataset.a}"][data-b="${b.dataset.b}"]`).focus();
    return;
  }
  if (e.target.closest('#ring')) {
    const r = $('ring').getBoundingClientRect(),
      X = ((e.clientX - r.left) / r.width) * 400 - 200,
      Y = ((e.clientY - r.top) / r.height) * 400 - 200;
    if (Math.hypot(X, Y) < RR * 0.82) return;
    let a = (Math.atan2(Y, X) * 180) / Math.PI + 70;
    a = ((a % 360) + 360) % 360;
    if (a > 322 && a < 358) return;
    const p = Math.max(1, Math.min(103, Math.round(((a >= 358 ? 0 : a) / 320) * 102) + 1));
    pickZ(PD.findIndex(r => r && r[5] == p) + 1);
  }
};
const scale = () => `linear-gradient(90deg,${[0, 0.25, 0.5, 0.75, 1].map(rampAt)})`;
// Legend for the property view: values sit at their rank, so the scale is even in elements, not in units
function legend() {
  const {v, o, r} = RANK[S.prop],
    [, , f, d] = PROPS[S.prop],
    q = [0, 0.25, 0.5, 0.75, 1],
    z = S.sel,
    x = z ? v[z - 1] : null,
    A = z ? E[z - 1][0] : '',
    u = z && S.prop == 'grow' ? above(T[z - 1]) : 0,
    U = u ? E[u.Z - 1][0] : '',
    c = S.prop == 'rad' && x != null ? PD[z - 1][2] : 0,
    ion = c ? `<sup>${Math.abs(c) > 1 ? Math.abs(c) : ''}${c > 0 ? '+' : '−'}</sup>` : '';
  put(
    $('props'),
    `<div id="leg"><div style="background:${scale()}">${x == null ? '' : `<i style="left:${r[z - 1] * 100}%"></i>`}</div><p>${q.map(k => `<span>${f(o[Math.round(k * (o.length - 1))])}</span>`).join('')}</p></div>
 <p class="soft">${z ? (x == null ? `No value for ${A}${S.prop != 'grow' || !PD[z - 1] ? '' : u ? `, because it shares no common charge with ${U} that has a radius` : ', because nothing is above it in its block'}. ` : `${A}${ion}: ${f(x)}${u ? ' against ' + U : ''}. `) : ''}${d}</p><p class="soft links">Source: ${FROM[S.prop == 'grow' ? 'rad' : S.prop][2]}</p>`,
  );
  tabs($('props'));
}
// Side-by-side values behind one similarity score
function why(x, y) {
  const a = PD[x - 1],
    b = PD[y - 1],
    A = E[x - 1],
    Bn = E[y - 1];
  $('cmp').labels[0].textContent = A[0] + ' against';
  for (const o of $('cmp').options) o.disabled = o.value == x;
  $('cmp').value = y;
  $('goto').textContent = 'Select ' + Bn[0];
  const s1 = alike(x, y),
    s2 = pettifor(x, y),
    note =
      (split(x, y) ? 'These differ because they ask different questions. ' : '') +
      'Similarity compares the atoms themselves; Pettifor compares the compounds they form.';
  const scores = (m = '') =>
    `<p class="lead both"><span>Similarity <b>${s1 == null ? 'no data' : pct(s1)}</b></span><span>Second opinion, Pettifor <b>${pct(s2)}</b></span></p>` +
    `<p class="soft" style="margin-bottom:6px">${m} ${note}</p>`;
  const tab = rows =>
    `<table><thead><tr><td></td><th>${A[0]}</th><th>${Bn[0]}</th><th>Gap</th></tr></thead><tbody>${rows}</tbody></table>`;
  const row = (n, p, q, d, c, guess) => {
    const w = Math.min(100, d * 50);
    return `<tr><th>${n}</th><td>${p}</td><td>${q}</td><td><b class="bar" role="img" aria-label="${Math.round(w)} out of 100${guess ? ', not measured' : ''}"><i ${guess ? 'class="guess" ' : ''}style="width:${w}%${c ? `;--c:rgb(${AX[c - 1][2]})` : ''}"></i></b></td></tr>`;
  };
  const last = row('Pettifor rank', a[5], b[5], steps(x, y) / 51);
  const g = parts(x, y);
  if (!g) {
    $('vals').innerHTML = scores() + tab(last);
    return;
  }
  const none = '<span class="soft">none</span>',
    num = (q, f) => (q == null ? none : f(q)),
    d = g.map(Math.sqrt),
    k = shared(a, b),
    st = r => r[4].map(sgn).join(', '),
    val = r => (r[9] < 0 ? -r[9] + ' short of full' : r[9] || 'full shell');
  const rad = r =>
    r[4][0] === 0
      ? none
      : k.length
        ? k.map(c => r[6][c].toFixed(2)).join(', ')
        : r[1] == null
          ? none
          : `${r[1].toFixed(2)} at ${sgn(r[2])}`;
  const G3 = gaps(x, y),
    part = G3.map((q, i) => q * S.w[i]),
    t = part[0] + part[1] + part[2],
    top = part.indexOf(Math.max(...part));
  // What parts() puts in place of a missing value
  const lack = (i, what, instead) => {
      const n = [A, Bn].filter((_, j) => [a, b][j][i] == null).map((e, j) => (j ? e[1].toLowerCase() : e[1]));
      return n.length
        ? `${n.join(' and ')} ${n.length > 1 ? 'have' : 'has'} no ${what}, so ${instead} stands in (hatched).`
        : '';
    },
    inert = [a, b].filter(r => r[4][0] === 0).length,
    hold = lack(0, 'electronegativity value', 'the gap in ionisation energy'),
    size =
      inert == 1
        ? 'Noble gases form no simple ions, so their size counts as far from everyone else’s (hatched).'
        : inert || k.length
          ? ''
          : lack(1, 'ionic radius', 'a typical gap');
  $('vals').innerHTML =
    scores(
      [
        t > 1e-6 && !['', hold, size][top]
          ? `${AX[top][0]} makes up ${Math.round((part[top] / t) * 100)}% of the gap.`
          : '',
        hold,
        size,
      ]
        .filter(Boolean)
        .join(' '),
    ) +
    tab(
      row('Outer electrons', val(a), val(b), d[0], 1) +
        row('Oxidation states', st(a), st(b), d[1], 1) +
        row(
          'Electronegativity',
          num(a[0], q => q.toFixed(2)),
          num(b[0], q => q.toFixed(2)),
          d[2],
          2,
          hold,
        ) +
        row('Ionisation energy, eV', a[3].toFixed(1), b[3].toFixed(1), d[3], 2) +
        row('Ionic radius, Å' + (k.length ? ' at ' + k.map(sgn).join(', ') : ''), rad(a), rad(b), d[4], 3, size) +
        last,
    );
}
export function ui() {
  $('chem').innerHTML =
    `Stacked neighbours are more alike than <b>${pct(stacked())}%</b> of pairs on average (chance is 50%).`;
  $('top').hidden = S.lay != 'conc';
  $('H').value = S.H;
  $('h').value = S.h;
  $('mode').hidden = $('modenote').hidden = S.lay == 'cro' || S.lay == 'three';
  $('loop').hidden = $('loopnote').hidden = S.lay != 'pair' && S.lay != 'nest';
  $('Ho').textContent = S.H.toFixed(1) + ' tiles';
  $('ho').textContent = S.h.toFixed(2) + ' tiles';
  const bad = S.h > S.H / 4 + 1e-6;
  $('clash').textContent = bad
    ? `Turns overlap: height exceeds H/4 (${(S.H / 4).toFixed(2)})`
    : `Clear: height is ${Math.round((S.h / S.H) * 400)}% of the H/4 limit`;
  $('clash').style.color = bad ? 'light-dark(#b3200f,#ff8a78)' : '';
  $('lay').value = S.lay;
  $('sky').value = S.sky;
  const [, scheme, bg, grid] = SKY[S.sky];
  $('stage').className = scheme;
  $('stage').style.setProperty('--bg', bg || '');
  $('stage').style.setProperty('--line', grid || '');
  $('laynote').textContent = LAY[S.lay][1];
  for (const [k, M, now] of [
    ['mode', MODE, S.mode],
    ['loop', LOOPS, loops()],
  ])
    $(k).innerHTML = Object.keys(M)
      .map(x => `<button data-v="${x}" aria-pressed="${now == x}">${M[x][0]}</button>`)
      .join('');
  $('modenote').textContent = MODE[S.mode][1];
  $('loopnote').textContent = LOOPS[loops()][1];
}
