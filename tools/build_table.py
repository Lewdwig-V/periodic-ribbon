"""Embed the data in index.html: PD from data/mendeleev.json, and XL (crystal links) from data/links.json.
Also writes the same values to data/elements.csv, for reading.

    python tools/build_table.py          # rewrite index.html and data/elements.csv in place
    python tools/build_table.py --check  # exit 1 if either is stale

Row: [Pauling EN, ionic radius (angstrom), its charge, IE1 (eV), common states, Pettifor number,
      {charge: radius} for every common state that has one, dipole polarisability (a.u.), valence s-p gap (eV)]
Rows past Z=103 are 0, meaning "no usable data".
"""
import csv
import io
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
PAGE = ROOT / "index.html"
CSV = ROOT / "data" / "elements.csv"

# Charge whose radius represents each multivalent element. A judgement call.
CHARGE = {7: -3, 8: -2, 9: -1, 16: -2, 17: -1, 34: -2, 35: -1, 52: -2, 53: -1, 15: 5, 33: 3,
          51: 3, 24: 3, 25: 2, 26: 3, 27: 2, 42: 6, 43: 4, 44: 4, 46: 2, 58: 3, 63: 3, 74: 6,
          77: 4, 78: 2, 80: 2, 81: 1, 82: 2, 84: 4, 102: 2, 6: 4, 14: 4, 32: 4, 50: 4}
# The source follows the CRC Handbook, which keeps Pauling's older values for these. The revised thermochemical values
# (Allred 1961) are the ones usually quoted now. Pb is the value for Pb(II), its commoner state.
REVISED_EN = {"Tc": 1.9, "Lu": 1.27, "W": 2.36, "Pt": 2.28, "Au": 2.54, "Hg": 2.0, "Tl": 1.62, "Pb": 1.87, "Bi": 2.02,
              "U": 1.38, "Np": 1.36}
NOBLE = {2, 10, 18, 36, 54, 86}


def radius(o, q):
    """Six-coordinate Shannon radius at charge q, high-spin where the source splits by spin."""
    if o["z"] == 88 and q == 2:
        return 1.48  # Ra: eight-coordinate, no six-coordinate value
    found = [x for x in o["r"] if x[0] == q and x[1] == ("IV" if (o["z"], q) == (7, -3) else "VI")]  # nitride is four-coordinate only
    found = [x for x in found if x[2] == "HS"] or found
    return found[0][3] if found else None


def row(o):
    z = o["z"]
    if z > 103:
        return 0
    ox = [2, 3] if z == 102 else o["ox"]  # No(II) is the stable state; the source lists only 3
    if z in NOBLE:
        ox = [0] + ox
    radii = {q: r for q in ox if (r := radius(o, q))}
    q = CHARGE.get(z, ox[0] if len(ox) == 1 else None)
    en = REVISED_EN.get(o["s"], o["en"])
    r = radius(o, q)
    return [en, r, q if r else None, round(o["ie"], 2), ox, o["pet"], radii, o["pol"], GAP.get(o["s"])]


GAP = json.loads((ROOT / "data" / "sp_gap.json").read_text(encoding="utf-8"))
raw = json.loads((ROOT / "data" / "mendeleev.json").read_text(encoding="utf-8"))
rows = [row(o) for o in raw]
line = "const PD=" + json.dumps(rows, separators=(",", ":")) + ";"
links = "const XL=" + json.dumps(json.loads((ROOT / "data" / "links.json").read_text(encoding="utf-8")), separators=(",", ":")) + ";"
old = new = PAGE.read_text(encoding="utf-8")
for name, text in (("PD", line), ("XL", links)):
    new, n = re.subn(rf"^( *)const {name}=.*;$", lambda m: m[1] + text, new, flags=re.M)
    assert n == 1, f"{name} not found in index.html"
buf = io.StringIO()
out = csv.writer(buf, lineterminator="\n")
out.writerow(["Z", "symbol", "electronegativity_pauling", "ionic_radius_angstrom", "radius_at_charge", "ionisation_energy_ev",
              "common_oxidation_states", "pettifor_1984", "polarisability_au", "sp_gap_ev", "radii_by_charge_angstrom"])
for o, r in zip(raw, rows):
    if r:
        en, rad, q, ie, ox, pet, radii, pol, gap = r
        out.writerow([o["z"], o["s"], en, rad, q, ie, " ".join(f"{x:+d}" if x else "0" for x in ox), pet, pol, gap,
                      " ".join(f"{k:+d}:{v}" for k, v in radii.items())])
table = buf.getvalue()

if "--check" in sys.argv:
    stale = [p.name for p, want in ((PAGE, new), (CSV, table)) if not p.exists() or p.read_text(encoding="utf-8") != want]
    sys.exit(f"stale: {', '.join(stale)}. Run tools/build_table.py" if stale else 0)
PAGE.write_text(new, encoding="utf-8")
CSV.write_text(table, encoding="utf-8")
