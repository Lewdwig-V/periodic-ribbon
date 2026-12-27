"""Check the Similarity score against how readily elements replace each other in real crystals.

    pip install pymatgen==2026.10.24 scipy
    python tools/benchmark.py

Reference: ion substitution strengths mined from the ICSD by Hautier et al., Inorg. Chem. 50, 656 (2011),
as shipped with pymatgen. An element pair takes its strongest substitution between ions of the same charge,
counting only ions with at least MIN_COUNT entries. Agreement is Spearman's rank correlation.

This measures one kind of similarity. Substitution is strict about size, for example, so use it to check
the score, not to define it.
"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import pymatgen.core
import yaml
from scipy.stats import spearmanr

ROOT = Path(__file__).parent.parent
CORE = Path(list(pymatgen.core.__path__)[0])
MIN_COUNT = 100
SHOW = ["F Cl", "F O", "O S", "Li Na", "Li Mg", "Be Al", "Be Mg", "B Si", "Mg Zn", "Zr Hf", "Y Lu", "Y La"]

symbols = [o["s"] for o in json.loads((ROOT / "data" / "mendeleev.json").read_text())]
Z = {s: i + 1 for i, s in enumerate(symbols)}


def ion(text):
    m = re.match(r"^([A-Z][a-z]?)(\d*\.?\d*)([+-])$", text)
    return (Z[m[1]], float(m[2] or 1) * (1 if m[3] == "+" else -1)) if m and m[1] in Z else None


counts = yaml.safe_load((CORE / "icsd_bv.yaml").read_text())["occurrence"]
common = {ion(k) for k, n in counts.items() if n >= MIN_COUNT}
crystal, any_charge = {}, {}
for a, b, strength in json.loads((CORE / "structure_prediction/data/lambda.json").read_text()):
    p, q = ion(a), ion(b)
    if p and q and p in common and q in common and p[0] != q[0]:
        key = tuple(sorted((p[0], q[0])))
        for table in [any_charge] + [crystal] * (p[1] == q[1]):
            table[key] = max(table.get(key, -np.inf), strength)

rows = np.array(json.loads(subprocess.check_output(["node", ROOT / "tools" / "dump_scores.mjs"])), float)
keys = [(int(r[0]), int(r[1])) for r in rows]
used = [i for i, k in enumerate(keys) if k in crystal]
truth = np.array([crystal[keys[i]] for i in used])
gaps = rows[used][:, 2:5]
rho = lambda d, m=slice(None): spearmanr(-d[m], truth[m])[0]

models = {
    "Similarity, even balance": gaps.mean(1),
    "  with radii by difference": rows[used][:, [2, 3, 5]].mean(1),
    "Pettifor": rows[used][:, 6],
}
elements = np.array(sorted({z for i in used for z in keys[i]}))
rng = np.random.default_rng(0)
a, b = np.array([keys[i] for i in used]).T

# Pairs share elements, so resample elements rather than pairs
samples = []
for _ in range(300):
    keep = rng.choice(elements, len(elements) * 2 // 3, replace=False)
    m = np.isin(a, keep) & np.isin(b, keep)
    samples.append([rho(d, m) for d in models.values()])
samples = np.array(samples)
print(f"{len(used)} pairs, {len(elements)} elements\n")
for i, (name, d) in enumerate(models.items()):
    lo, hi = np.percentile(samples[:, i], [5, 95])
    beat = "" if i == 0 else f"   Similarity ahead in {100 * (samples[:, 0] > samples[:, i]).mean():.0f}% of subsamples"
    print(f"{name:28s} rho {rho(d):.2f}  (90% of subsamples {lo:.2f} to {hi:.2f}){beat}")

# Would tuned weights do better on elements they were not tuned on?
grid = [np.array([i, j, 10 - i - j]) / 10 for i in range(11) for j in range(11 - i)]
wins, fitted, even = 0, [], []
for _ in range(40):
    held = rng.choice(elements, len(elements) // 5, replace=False)
    test = np.isin(a, held) | np.isin(b, held)
    w = max(grid, key=lambda w: rho(gaps @ w, ~test))
    fitted.append(rho(gaps @ w, test)); even.append(rho(gaps.mean(1), test))
print(f"\nHeld-out elements: fitted weights {np.mean(fitted):.2f}, even balance {np.mean(even):.2f}; "
      f"fitting helps in {100 * np.mean(np.array(fitted) > even):.0f}% of splits")

# Is Pettifor's scale saying the same thing, and would mixing it in help?
everyone, line = rows[:, 2:5], rows[:, 6]
print(f"\nAgreement with Pettifor over all {len(rows)} pairs: {spearmanr(everyone.mean(1), line)[0]:.2f}; by axis",
      ", ".join(f"{n} {spearmanr(everyone[:, i], line)[0]:.2f}" for i, n in enumerate(["bonding", "electron hold", "size"])))
rank = lambda d, ref: np.searchsorted(np.sort(ref), d) / len(ref)
ours, his = rank(gaps.mean(1), everyone.mean(1)), rank(rows[used][:, 6], line)
blend = lambda w: (1 - w) * ours + w * his
mixed, alone = [], []
for _ in range(60):
    held = rng.choice(elements, len(elements) // 5, replace=False)
    test = np.isin(a, held) | np.isin(b, held)
    w = max(np.arange(0, 1.01, .05), key=lambda w: rho(blend(w), ~test))
    mixed.append(rho(blend(w), test)); alone.append(rho(ours, test))
print(f"Held-out elements: best blend with Pettifor {np.mean(mixed):.2f}, Similarity alone {np.mean(alone):.2f}")

every = np.sort(rows[:, 2:5].mean(1))
strengths = np.array(list(any_charge.values()))
print("\nPercentile        page  crystals (ions of any charge)")
for pair in SHOW:
    k = tuple(sorted(Z[s] for s in pair.split()))
    page = 100 * (1 - np.searchsorted(every, rows[keys.index(k), 2:5].mean()) / len(every))
    print(f"{pair.replace(' ', '/'):16s} {page:5.0f}  " + (f"{100 * (strengths < any_charge[k]).mean():5.0f}" if k in any_charge else "    -"))
