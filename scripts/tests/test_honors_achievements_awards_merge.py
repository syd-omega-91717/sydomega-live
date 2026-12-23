"""achievements.html and awards.html were merged into honors.html (MY RECORD and AWARDS tabs). Nothing may point at them."""
import glob, json, os, unittest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def read(name):
    return open(os.path.join(ROOT, name), encoding="utf-8").read()


class MergedIntoHonors(unittest.TestCase):
    def test_the_pages_are_gone_and_redirect_to_their_tab(self):
        redirects = {r["source"]: r["destination"] for r in json.loads(read("vercel.json"))["redirects"]}
        for page, tab in (("achievements", "record"), ("awards", "awards")):
            self.assertFalse(os.path.exists(os.path.join(ROOT, page + ".html")))
            for source in ("/" + page, "/" + page + ".html"):
                self.assertEqual(redirects.get(source), "/honors#" + tab)

    def test_nothing_links_to_the_retired_pages(self):
        bad = [os.path.basename(f) for pattern in ("*.html", "*.js") for f in glob.glob(os.path.join(ROOT, pattern))
               for name in ("/achievements.html", "/awards.html") if name in read(os.path.basename(f))]
        self.assertEqual(bad, [])

    def test_honors_carries_the_ported_surfaces(self):
        s = read("honors.html")
        for needle in ('data-mtab="awards"', 'id="mtab-awards"', "APEX SOVEREIGN", "ORDER OF THE LATTICE",
                       "THE SOVEREIGN SEAL CEREMONY", "PIONEER SCARCITY", "VARIABLE REWARD SCHEDULE",
                       'data-omega-sculpture="sky"', 'id="hist-list"', "/omega-honors-record.js"):
            self.assertIn(needle, s)

    def test_history_filters_to_the_viewer_reports_errors_and_uses_text_nodes(self):
        j = read("omega-honors-record.js")
        self.assertEqual(j.count(".eq('user_id', uid)"), 4)
        self.assertIn("res.some((r) => r.error)", j)
        self.assertNotIn("innerHTML", j)


if __name__ == "__main__":
    unittest.main()
