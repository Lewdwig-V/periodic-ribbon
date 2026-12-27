// Prints every comparable element pair with the gaps the page computes for it, as JSON.
// Row: [Z1, Z2, bonding, electron hold, size, size compared by difference, Pettifor steps]. Gaps are squared.
import {PD} from '../src/model/data.js';
import {gaps, shared} from '../src/model/similarity.js';

// The rule the page used before radii were compared by ratio, kept so the benchmark can show the difference
function byDifference(a, b, size) {
  const sq = (p, q) => ((p - q) / 0.35) ** 2;
  if (a[4][0] === 0 || b[4][0] === 0) return size;
  const k = shared(a, b);
  if (k.length) return k.reduce((s, c) => s + sq(a[6][c], b[6][c]), 0) / k.length;
  return a[1] === null || b[1] === null ? size : sq(a[1], b[1]);
}

const rows = [];
for (let x = 1; x <= 103; x++)
  for (let y = x + 1; y <= 103; y++) {
    const g = gaps(x, y),
      a = PD[x - 1],
      b = PD[y - 1];
    if (g) rows.push([x, y, ...g, byDifference(a, b, g[2]), Math.abs(a[5] - b[5])]);
  }
console.log(JSON.stringify(rows));
