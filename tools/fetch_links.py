"""Write the strongest crystal substitutions to data/links.json, for the ring in the Pettifor view.

    pip install pymatgen==2026.10.24
    python tools/fetch_links.py && python tools/build_table.py

Keeps the top 15% of element pairs that swap as ions of the same charge, strongest first.
"""
import json

from crystal import ROOT, load

same, _ = load()
pairs = sorted(same, key=lambda k: (-same[k], k))
keep = pairs[: round(len(pairs) * .15)]
(ROOT / "data" / "links.json").write_text(json.dumps({"of": len(pairs), "pairs": keep}))
print(len(keep), "of", len(pairs))
