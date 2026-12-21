"""The dashboard's do-this-now card is a compact two-row card on phones; desktop layout is untouched."""
import pathlib, re, unittest

HTML = (pathlib.Path(__file__).resolve().parents[2] / "dashboard.html").read_text(encoding="utf-8")


class PhoneStartCard(unittest.TestCase):
    def test_phone_rule_puts_the_button_beside_the_kicker(self):
        m = re.search(r"@media\(max-width:699px\)\{\.dtn\{([^}]*)\}(.*?)\}\n", HTML)
        self.assertIsNotNone(m)
        self.assertIn("display:grid", m.group(1))
        self.assertIn("grid-column:2;grid-row:1", m.group(2))
        self.assertIn("min-height:44px", m.group(2))  # tap target stays >=44px

    def test_phone_rule_comes_after_the_button_base_rule_so_it_wins(self):
        base = HTML.index('body[data-omega-page="dashboard"] .dtn .dtn-go{flex:0 0 auto')
        self.assertLess(base, HTML.index("@media(max-width:699px){.dtn{display:grid"))

    def test_desktop_rule_is_still_there(self):
        self.assertIn("@media(min-width:700px){.dtn{display:grid;grid-template-columns:minmax(0,1fr) auto", HTML)


if __name__ == "__main__":
    unittest.main()
