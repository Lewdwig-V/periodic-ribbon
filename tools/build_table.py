"""Embed the data in index.html: PD from data/mendeleev.json, and XL (crystal links) from data/links.json.

    python tools/build_table.py          # rewrite index.html in place
    python tools/build_table.py --check  # exit 1 if index.html is stale

Row: [Pauling EN, ionic radius (angstrom), its charge, IE1 (eV), common states, Pettifor number,
      {charge: radius} for every common state that has one, dipole polarisability (a.u.), valence s-p gap (eV)]
Rows past Z=103 are 0, meaning "no usable data".
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
PAGE = ROOT / "index.html"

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


GAP = json.loads((ROOT / "data" / "sp_gap.json").read_text())
rows = [row(o) for o in json.loads((ROOT / "data" / "mendeleev.json").read_text())]
line = "const PD=" + json.dumps(rows, separators=(",", ":")) + ";"
links = "const XL=" + json.dumps(json.loads((ROOT / "data" / "links.json").read_text()), separators=(",", ":")) + ";"
old = new = PAGE.read_text()
for name, text in (("PD", line), ("XL", links)):
    new, n = re.subn(rf"^const {name}=.*;$", lambda _: text, new, flags=re.M)
    assert n == 1, f"{name} not found in index.html"
if "--check" in sys.argv:
    sys.exit(0 if new == old else "index.html is stale: run tools/build_table.py")
PAGE.write_text(new)
