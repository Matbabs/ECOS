import unittest
from pathlib import Path

from tools.xlsx_links import read_rows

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


if __name__ == "__main__":
    unittest.main()
