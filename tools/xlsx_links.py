"""Lecture minimale d'un xlsx (1re feuille) : texte des cellules + hyperliens, stdlib uniquement."""
import io
from pathlib import Path
import re
import zipfile
import xml.etree.ElementTree as ET

NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}
R_ID = "{%s}id" % NS["r"]


def _col(ref):
    """'D3' -> 3 (index de colonne base 0)."""
    n = 0
    for ch in re.match(r"[A-Z]+", ref).group():
        n = n * 26 + ord(ch) - 64
    return n - 1


def _text(el):
    return "".join(t.text or "" for t in el.iter("{%s}t" % NS["m"]))


def read_rows(src):
    """Lignes dont la 1re cellule est un entier : {"sdd", "cells", "links": [{"label", "url"}]}."""
    data = src if isinstance(src, (bytes, bytearray)) else Path(src).read_bytes()
    z = zipfile.ZipFile(io.BytesIO(data))
    names = set(z.namelist())
    shared = []
    if "xl/sharedStrings.xml" in names:
        shared = [_text(si) for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS)]
    sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
    rels = {}
    if "xl/worksheets/_rels/sheet1.xml.rels" in names:
        for r in ET.fromstring(z.read("xl/worksheets/_rels/sheet1.xml.rels")).findall("rel:Relationship", NS):
            rels[r.get("Id")] = r.get("Target")
    links_by_ref = {}
    for h in sheet.iterfind("m:hyperlinks/m:hyperlink", NS):
        url = rels.get(h.get(R_ID))
        if url:
            links_by_ref[h.get("ref")] = url

    rows = []
    for row in sheet.iterfind("m:sheetData/m:row", NS):
        cells, links = {}, []
        for c in row.findall("m:c", NS):
            ref, t = c.get("r"), c.get("t")
            v = c.find("m:v", NS)
            if t == "s" and v is not None:
                val = shared[int(v.text)]
            elif t == "inlineStr":
                val = _text(c)
            else:
                val = v.text if v is not None else ""
            cells[_col(ref)] = (val or "").strip()
            if ref in links_by_ref:
                links.append((_col(ref), {"label": cells[_col(ref)], "url": links_by_ref[ref]}))
        if not cells:
            continue
        flat = [cells.get(i, "") for i in range(max(cells) + 1)]
        try:
            n = int(float(flat[0]))
        except ValueError:
            continue
        rows.append({"sdd": n, "cells": flat, "links": [l for _, l in sorted(links, key=lambda x: x[0])]})
    return rows
