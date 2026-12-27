"""Compute the valence s-p energy gap of the p-block atoms and write data/sp_gap.json (eV).

    pip install pyscf==2.* && python tools/compute_sp_gap.py     # about ten minutes

Spherically averaged atoms, LDA (VWN), scalar-relativistic (spin-free X2C), ANO-RCC basis. Spin-orbit splitting is
ignored. The s and p levels are Kohn-Sham eigenvalues of the same shell. Only the p block has both occupied.
"""
import json
from pathlib import Path

import numpy as np
from pyscf import gto
from pyscf.scf import atom_ks
from pyscf.x2c import sfx2c1e

OUT = Path(__file__).parent.parent / "data" / "sp_gap.json"
SHELL = {2: "B C N O F Ne", 3: "Al Si P S Cl Ar", 4: "Ga Ge As Se Br Kr", 5: "In Sn Sb Te I Xe", 6: "Tl Pb Bi Po At Rn"}
SphericalAtom = getattr(atom_ks, "AtomSphAverageRKS", None) or atom_ks.AtomSphericAverageRKS


def gap(symbol, n):
    mol = gto.M(atom=[[symbol, (0, 0, 0)]], basis="ano-rcc", spin=None, verbose=0)
    mf = SphericalAtom(mol)
    mf.xc = "lda,vwn"
    core = sfx2c1e.SpinFreeX2CHelper(mol).get_hcore(mol)
    mf.get_hcore = lambda *a, **k: core
    mf.max_cycle = 100
    mf.kernel()
    assert mf.converged, symbol
    ang = np.concatenate([[mol.bas_angular(b)] * ((2 * mol.bas_angular(b) + 1) * mol.bas_nctr(b)) for b in range(mol.nbas)])
    overlap = mol.intor("int1e_ovlp")

    def level(l, i):
        on = ang == l
        weight = np.einsum("pi,pq,qi->i", mf.mo_coeff[on], overlap[np.ix_(on, on)], mf.mo_coeff[on])
        return sorted(mf.mo_energy[weight > .9])[i]
    return (level(1, 3 * (n - 2)) - level(0, n - 1)) * 27.211386


out = {}
for n, row in SHELL.items():
    for symbol in row.split():
        out[symbol] = round(float(gap(symbol, n)), 2)
        print(symbol, out[symbol], flush=True)
        OUT.write_text(json.dumps(out))
