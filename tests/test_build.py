import unittest
from unittest import mock
from pathlib import Path

from tools.xlsx_links import read_rows
from tools.build_data import UnknownMatiere, fetch_title, load_perso, merge, normalize_matieres, parse_ccb, parse_icap

ROOT = Path(__file__).resolve().parent.parent
FIX = ROOT / "tests" / "fixtures"


class XlsxTest(unittest.TestCase):
    def test_recap_rows(self):
        rows = read_rows(FIX / "recap.xlsx")
        self.assertEqual(len(rows), 356)
        r2 = next(r for r in rows if r["sdd"] == 2)
        self.assertEqual(r2["cells"][1], "Diarrhée")
        self.assertTrue(r2["links"][0]["label"].startswith("ECOS_HGE_3"))
        self.assertIn("drive.google.com", r2["links"][0]["url"])
        self.assertEqual(sum(len(r["links"]) for r in rows), 276)


class PersoTest(unittest.TestCase):
    def test_normalize(self):
        self.assertEqual(normalize_matieres("Néphrologie,Urologie"), ["Néphrologie", "Urologie"])
        self.assertEqual(normalize_matieres("HGE - Pneumologie"), ["HGE", "Pneumologie"])
        self.assertEqual(normalize_matieres("Onco-hélato-med int"), ["Oncologie", "Hématologie", "Médecine interne"])

    def test_unknown_matiere_raises(self):
        with self.assertRaises(UnknownMatiere) as c:
            normalize_matieres("Cardio, Truc")
        self.assertEqual(c.exception.values, ["Cardio", "Truc"])

    def test_load_perso(self):
        s = load_perso(ROOT / "data/sources/tableau-perso.xlsx")
        self.assertEqual(len(s), 356)
        self.assertEqual({x["famille"] for x in s}, {"Situations cliniques", "Prise en charge", "Données paracliniques", "Situations diverses", "Prévention"})
        self.assertEqual(s[101]["n"], 102)
        self.assertEqual(s[101]["matieres"], ["Néphrologie", "Urologie"])


PERSO_MIN = [{"n": 1, "famille": "Situations cliniques", "intitule": "Constipation", "matieres": ["HGE"]}]
NO_SRC = {"crepe": [], "medecins": [], "etudiants": []}


class MergeTest(unittest.TestCase):
    def test_dedupe_by_drive_id(self):
        row = {"sdd": 1, "cells": [], "links": [
            {"label": "A", "url": "https://drive.google.com/file/d/X123/view?usp=sharing"},
            {"label": "A bis", "url": "https://drive.google.com/open?id=X123"}]}
        d = merge(PERSO_MIN, {**NO_SRC, "crepe": [row]}, [], {})
        self.assertEqual(len(d["sdd"][0]["sources"]["crepe"]), 1)

    def test_autres_crepe(self):
        page = {"title": "Tutorat CREPE - Maladie infectieuse ECOS", "drive": ["https://drive.google.com/file/d/ZZZ/view"]}
        d = merge(PERSO_MIN, NO_SRC, [page], {"ZZZ": "ECOS_MAL INF_9.pdf"})
        self.assertEqual(d["autresCrepe"]["Infectiologie"],
                         [{"label": "ECOS_MAL INF_9.pdf", "url": "https://drive.google.com/file/d/ZZZ/view"}])

    def test_autres_crepe_excludes_linked(self):
        row = {"sdd": 1, "cells": [], "links": [{"label": "A", "url": "https://drive.google.com/file/d/ZZZ/view"}]}
        page = {"title": "Tutorat CREPE - HGE ECOS", "drive": ["https://drive.google.com/file/d/ZZZ/view"]}
        d = merge(PERSO_MIN, {**NO_SRC, "crepe": [row]}, [page], {})
        self.assertEqual(d["autresCrepe"], {})

    def test_title_fallback(self):
        with mock.patch("urllib.request.urlopen", side_effect=OSError):
            self.assertEqual(fetch_title("1abcdefghijk", {}), "Fichier 1abcdefg")

    def test_icap(self):
        g = parse_icap((FIX / "icap.html").read_text())
        self.assertEqual(len(g), 36)
        self.assertEqual(g[0]["n"], 0)
        self.assertEqual(g[-1]["n"], 35)
        self.assertEqual(g[1]["titre"], "Massage cardiaque externe")

    def test_ccb(self):
        c = parse_ccb([{"id": "a", "titre": "CCB1 24-25 Station 2.pdf"}])
        self.assertEqual((c[0]["concours"], c[0]["titre"]), ("CCB1 24-25", "Station 2"))

    def test_ccb_real_names(self):
        names = ["ECOS CCB 2 Station 1 (psychiatrie).pdf", "STATION 3 CCB mars 2026.pdf",
                 "SUJET N°1 - CCB TACFA .docx.pdf", "STATION 2 (gynéco).docx.pdf"]
        c = parse_ccb([{"id": str(i), "titre": t} for i, t in enumerate(names)])
        self.assertEqual([x["concours"] for x in c], ["CCB 2", "CCB mars 2026", "CCB TACFA", "Autres"])
        self.assertEqual([x["titre"] for x in c],
                         ["ECOS CCB 2 Station 1 (psychiatrie)", "STATION 3 CCB mars 2026", "SUJET N°1 - CCB TACFA", "STATION 2 (gynéco)"])
        c = parse_ccb([{"id": "a", "titre": "Station-1.pdf"}, {"id": "b", "titre": "CCB1 24-25 - Station 1.pdf"},
                       {"id": "c", "titre": "SUJET N°5 - CCB TACFA .docx-1.pdf"}])
        self.assertEqual([(x["concours"], x["titre"]) for x in c],
                         [("Autres", "Station-1"), ("CCB1 24-25", "Station 1"), ("CCB TACFA", "SUJET N°5 - CCB TACFA")])

    def test_title_nbsp(self):
        page = b"<html><title>Station-1.pdf - Google\xc2\xa0Drive</title></html>"
        resp = mock.MagicMock()
        resp.__enter__.return_value.read.return_value = page
        with mock.patch("urllib.request.urlopen", return_value=resp):
            self.assertEqual(fetch_title("abc", {}), "Station-1.pdf")


if __name__ == "__main__":
    unittest.main()


class IcapUrlFix(unittest.TestCase):
    def test_lien_mort_de_la_page_icap_corrige_id_conserve(self):
        page = ('<a href="https://myvideo.univ-lyon1.fr/videos/35-mesure-dun-index-de-presssion-systolique-a-la-cheville/">'
                'Vidéo 35 : Prise d’IPS</a>')
        g = parse_icap(page)[0]
        self.assertEqual(g["url"], "https://myvideo.univ-lyon1.fr/videos/35-mesure-dun-index-de-pression-systolique-a-la-cheville/")
        self.assertEqual(g["id"], "35-mesure-dun-index-de-presssion-systolique-a-la-cheville")

