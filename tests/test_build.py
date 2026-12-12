import unittest
from pathlib import Path

from tools.xlsx_links import read_rows
from tools.build_data import UnknownMatiere, load_perso, normalize_matieres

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


if __name__ == "__main__":
    unittest.main()
