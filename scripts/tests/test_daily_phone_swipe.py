"""Daily Three is a swipe row on phones (not three stacked cards) and stays a grid on desktop."""
import pathlib, re, unittest

JS = (pathlib.Path(__file__).resolve().parents[2] / "omega-daily.js").read_text(encoding="utf-8")


class DailyPhoneSwipe(unittest.TestCase):
    def test_phone_rule_is_a_scroll_snap_row_with_a_peeking_next_card(self):
        m = re.search(r"@media \(max-width:700px\)\{\.odl-grid\{([^}]*)\}\.odl-card\{([^}]*)\}\}", JS)
        self.assertIsNotNone(m)
        grid, card = m.groups()
        for want in ("display:flex", "overflow-x:auto", "scroll-snap-type:x mandatory"):
            self.assertIn(want, grid)
        self.assertIn("flex:0 0 82%", card)  # under 100% so the next card shows at the edge
        self.assertIn("scroll-snap-align:start", card)

    def test_desktop_grid_is_unchanged_and_comes_first(self):
        base = JS.index(".odl-grid{display:grid;grid-template-columns:repeat(auto-fit")
        self.assertLess(base, JS.index("@media (max-width:700px){.odl-grid{"))


if __name__ == "__main__":
    unittest.main()
