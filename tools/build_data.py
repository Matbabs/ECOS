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


# --- Fusion des sources -------------------------------------------------------

import html as _html
import json
import sys
import urllib.request
from datetime import datetime, timezone

SHEETS = {
    "medecins": "1OegHlax5xGYjqrsfr-tq7v-2-GmV8wkM-Vepqz4XPdM",
    "etudiants": "1NK-wG4nHeGjvFSKj3ZkOk-j7E8ZN3U2xd-UGr4RMCqk",
}
RECAP = "16rHd2E4iDHZZPmzR2yjwOmG8-FAxzlj_vnRdV0UBGSQ"
ICAP_URL = "https://icap.univ-lyon1.fr/projets/realisations/preparation-ecos"
FAMILLES = ["Situations cliniques", "Prise en charge", "Données paracliniques", "Prévention", "Situations diverses"]
PAGE_MATIERE = {
    "Maladie infectieuse": "Infectiologie",
    "Rhumatologie": "Rhumato Ortho MPR",
    "Orthopédie": "Rhumato Ortho MPR",
    "Urgences et réanimation": "Urgences",
}
CACHE = ROOT / "data" / "cache" / "drive_titles.json"


def drive_id(url):
    m = re.search(r"/d/([\w-]+)", url) or re.search(r"[?&]id=([\w-]+)", url)
    return m.group(1) if m else None


def _key(url):
    return drive_id(url) or url


def _fallback(fid):
    return "Fichier " + fid[:8]


def page_matiere(title):
    name = re.sub(r"^Tutorat CREPE - ", "", title)
    name = re.sub(r" ECOS$", "", name).strip()
    name = PAGE_MATIERE.get(name, name)
    return name if name in MATIERES else None


def page_files(page):
    """Ids des fichiers Drive (/file/d/) d'une page CREPE, ordre conservé, url canonique."""
    out = {}
    for u in page.get("drive", []):
        if "/file/d/" in u:
            fid = drive_id(u)
            out.setdefault(fid, "https://drive.google.com/file/d/%s/view" % fid)
    return out


def merge(perso, sources, crepe_pages, titles):
    by_n = {s["n"]: {**s, "sources": {k: [] for k in ("crepe", "medecins", "etudiants")}} for s in perso}
    seen = {n: {k: set() for k in ("crepe", "medecins", "etudiants")} for n in by_n}
    for src, rows in sources.items():
        for r in rows:
            if r["sdd"] not in by_n:
                continue
            for l in r["links"]:
                k = _key(l["url"])
                if k in seen[r["sdd"]][src]:
                    continue
                seen[r["sdd"]][src].add(k)
                by_n[r["sdd"]]["sources"][src].append({"label": l["label"] or _fallback(k), "url": l["url"]})
    linked = {_key(l["url"]) for s in by_n.values() for l in s["sources"]["crepe"]}
    autres = {}
    for p in crepe_pages:
        m = page_matiere(p.get("title", ""))
        if not m:
            continue
        for fid, url in page_files(p).items():
            if fid in linked or any(x["url"] == url for x in autres.get(m, [])):
                continue
            autres.setdefault(m, []).append({"label": titles.get(fid) or _fallback(fid), "url": url})
    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "matieres": MATIERES,
        "familles": FAMILLES,
        "sdd": [by_n[n] for n in sorted(by_n)],
        "autresCrepe": autres,
    }


def fetch_title(fid, cache):
    if fid in cache:
        return cache[fid]
    try:
        with urllib.request.urlopen("https://drive.google.com/file/d/%s/view" % fid, timeout=10) as r:
            page = r.read().decode("utf-8", "replace")
        m = re.search(r"<title>(.*?)</title>", page, re.S)
        title = _html.unescape(m.group(1)).replace("\xa0", " ").replace(" - Google Drive", "").strip() if m else ""
        if not title or "Sign-in" in title or "connexion" in title:
            return _fallback(fid)
    except Exception:
        return _fallback(fid)
    cache[fid] = title
    return title


# Liens morts publiés tels quels sur la page ICAP (faute de frappe dans l'adresse) → adresse vérifiée.
ICAP_URL_FIXES = {
    "https://myvideo.univ-lyon1.fr/videos/35-mesure-dun-index-de-presssion-systolique-a-la-cheville/":
        "https://myvideo.univ-lyon1.fr/videos/35-mesure-dun-index-de-pression-systolique-a-la-cheville/",
}


def parse_icap(page):
    out = {}
    for href, slug, text in re.findall(
            r'<a [^>]*href="(https://(?:my)?video\.univ-lyon1\.fr/videos/([^/"]+)/)"[^>]*>([^<]*)<', page):
        m = re.match(r"(\d+)-(.*)", slug)
        n = int(m.group(1)) if m else 0
        titre = re.sub(r"^Vidéo\s*\d+\s*:\s*", "", _html.unescape(text).strip())
        if not titre:
            titre = (m.group(2) if m else slug).replace("-", " ").capitalize()
        out.setdefault(slug, {"id": slug, "n": n, "titre": titre, "url": ICAP_URL_FIXES.get(href, href)})
    return sorted(out.values(), key=lambda g: g["n"])


def parse_ccb(files):
    out = []
    for f in files:
        name = re.sub(r"\s*(\.docx(-\d+)?)?(\.pdf)?$", "", f["titre"]).strip()
        m = re.search(r"CCB(?:\s?\d+)?(?: \d{2}-\d{2}| [a-zéû]+ \d{4}| TACFA)?", name)
        concours = m.group(0) if m else "Autres"
        titre = name[len(concours):].lstrip(" -") if name.startswith(concours + " ") else name
        out.append({"concours": concours, "titre": titre, "url": "https://drive.google.com/file/d/%s/view" % f["id"]})
    return out


def _get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read()


def _sheet(sid):
    return read_rows(_get("https://docs.google.com/spreadsheets/d/%s/export?format=xlsx" % sid))


def main():
    perso = load_perso(ROOT / "data/sources/tableau-perso.xlsx")
    pages = json.loads((ROOT / "data/sources/crepe-export.json").read_text())["pages"]
    sources = {k: _sheet(v) for k, v in SHEETS.items()}
    crepe_ids = [RECAP]
    for p in pages:
        for u in p.get("drive", []):
            m = re.search(r"spreadsheets/d/([\w-]+)", u)
            if m and m.group(1) not in crepe_ids:
                crepe_ids.append(m.group(1))
    sources["crepe"] = [r for sid in crepe_ids for r in _sheet(sid)]

    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    titles = {}
    data = merge(perso, sources, pages, titles)  # 1er passage : quels fichiers manquent de nom
    need = {drive_id(l["url"]) for ls in data["autresCrepe"].values() for l in ls}
    ccb_page = next((p for p in pages if "Annales CCB" in p.get("title", "")), {"drive": []})
    ccb_ids = list(page_files(ccb_page))
    for fid in need | set(ccb_ids):
        titles[fid] = fetch_title(fid, cache)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1, sort_keys=True))

    data = merge(perso, sources, pages, titles)
    data["gestes"] = parse_icap(_get(ICAP_URL).decode("utf-8", "replace"))
    data["ccb"] = parse_ccb([{"id": i, "titre": titles[i]} for i in ccb_ids])
    out = ROOT / "site" / "data.js"
    out.parent.mkdir(exist_ok=True)
    out.write_text("window.ECOS_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n")
    count = lambda k: sum(len(s["sources"][k]) for s in data["sdd"])
    print("SDD %d | crepe %d | médecins %d | étudiants %d | autres CREPE %d | gestes %d | CCB %d" % (
        len(data["sdd"]), count("crepe"), count("medecins"), count("etudiants"),
        sum(map(len, data["autresCrepe"].values())), len(data["gestes"]), len(data["ccb"])))


if __name__ == "__main__":
    sys.exit(main())
