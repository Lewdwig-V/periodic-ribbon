"""Dump the raw properties we use from the `mendeleev` package to data/mendeleev.json.

    pip install mendeleev==1.4.0
    python tools/fetch_data.py
"""
import json
from pathlib import Path

from mendeleev import element

OUT = Path(__file__).parent.parent / "data" / "mendeleev.json"
COORD = ("VI", "IV", "VIII", "IX", "XII")

out = []
for z in range(1, 119):
    e = element(z)
    out.append(dict(
        z=z, s=e.symbol, en=e.en_pauling, ie=e.ionenergies.get(1),
        ox=sorted(e.oxistates or []), pol=e.dipole_polarizability,
        pet=e.pettifor_number, men=e.mendeleev_number, gl=e.glawe_number,
        r=[(i.charge, i.coordination, i.spin, round(i.ionic_radius / 100, 3))
           for i in e.ionic_radii if i.coordination in COORD],
    ))
OUT.write_text(json.dumps(out))
