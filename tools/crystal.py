"""Ion substitution strengths mined from the ICSD by Hautier et al., Inorg. Chem. 50, 656 (2011), read from pymatgen."""
import json
import re
from pathlib import Path

import numpy as np
import pymatgen.core
import yaml

ROOT = Path(__file__).parent.parent
CORE = Path(list(pymatgen.core.__path__)[0])
MIN_COUNT = 100  # ICSD entries an ion needs before its pairs count

symbols = [o["s"] for o in json.loads((ROOT / "data" / "mendeleev.json").read_text())]
Z = {s: i + 1 for i, s in enumerate(symbols)}


def ion(text):
    m = re.match(r"^([A-Z][a-z]?)(\d*\.?\d*)([+-])$", text)
    return (Z[m[1]], float(m[2] or 1) * (1 if m[3] == "+" else -1)) if m and m[1] in Z else None


def load():
    """Strongest substitution per element pair: between ions of the same charge, and between ions of any charge."""
    counts = yaml.safe_load((CORE / "icsd_bv.yaml").read_text())["occurrence"]
    common = {ion(k) for k, n in counts.items() if n >= MIN_COUNT}
    same, any_charge = {}, {}
    for a, b, strength in json.loads((CORE / "structure_prediction/data/lambda.json").read_text()):
        p, q = ion(a), ion(b)
        if p and q and p in common and q in common and p[0] != q[0]:
            key = tuple(sorted((p[0], q[0])))
            for table in [any_charge] + [same] * (p[1] == q[1]):
                table[key] = max(table.get(key, -np.inf), strength)
    return same, any_charge
