"""Fusionne les sources ECOS en site/data.js. Usage : python3 tools/build_data.py"""
import re
from pathlib import Path

try:
    from tools.xlsx_links import read_rows
except ImportError:  # lancé comme script depuis la racine
    from xlsx_links import read_rows

ROOT = Path(__file__).resolve().parent.parent

MATIERES = sorted([
    "HGE", "Cardiologie", "Pneumologie", "Néphrologie", "Urologie", "Gynécologie", "Pédiatrie",
    "Gériatrie", "Neurologie", "Psychiatrie", "Dermatologie", "ORL", "CMF", "Ophtalmologie",
    "Infectiologie", "Hématologie", "Oncologie", "Médecine interne", "Endocrinologie", "Nutrition",
    "Rhumato Ortho MPR", "Urgences", "Réanimation", "Médecine générale", "Santé publique",
    "Médecine légale", "Médecine du travail", "Imagerie", "Divers",
])

ALIASES = {
    "Santé pub": ["Santé publique"],
    "réa": ["Réanimation"],
    "Onco": ["Oncologie"],
    "Médecine lég- Méd du W": ["Médecine légale", "Médecine du travail"],
    "Onco-hélato-med int": ["Oncologie", "Hématologie", "Médecine interne"],
    "Endoc- Nutri": ["Endocrinologie", "Nutrition"],
    "Hémato- Méd int": ["Hématologie", "Médecine interne"],
    "Nutrition-hémato-onco": ["Nutrition", "Hématologie", "Oncologie"],
}


class UnknownMatiere(ValueError):
    def __init__(self, values):
        super().__init__("Matières inconnues : " + ", ".join(values))
        self.values = values


def normalize_matieres(raw):
    out, unknown = [], []
    for tok in re.split(r",| - ", raw or ""):
        tok = tok.strip()
        if not tok:
            continue
        for m in ALIASES.get(tok, [tok]):
            if m not in MATIERES:
                unknown.append(m)
            elif m not in out:
                out.append(m)
    if unknown:
        raise UnknownMatiere(unknown)
    return out


def load_perso(path):
    """Colonnes du tableur perso : SDD, Famille, Intitulé, Matières."""
    sdd, unknown = [], []
    for r in read_rows(path):
        c = r["cells"] + [""] * 4
        try:
            mats = normalize_matieres(c[3])
        except UnknownMatiere as e:
            unknown += [v for v in e.values if v not in unknown]
            mats = []
        sdd.append({"n": r["sdd"], "famille": c[1].strip(), "intitule": c[2].strip(), "matieres": mats})
    if unknown:
        raise UnknownMatiere(unknown)
    return sorted(sdd, key=lambda x: x["n"])
