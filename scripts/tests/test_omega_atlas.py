"""The visual atlas (omega-portal.js) must draw from the menu's own data and never replace the full launcher."""
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
NAV = (ROOT / "nav.js").read_text(encoding="utf-8")
ATLAS = (ROOT / "omega-portal.js").read_text(encoding="utf-8")


class AtlasContract(unittest.TestCase):
    def test_nav_publishes_every_door_entry_and_loads_the_atlas(self):
        self.assertIn("window.OmegaAtlasData={doors:GROUPS.map(", NAV)
        self.assertIn("pages:g.sub.map(", NAV)  # all entries, folded ones included
        self.assertIn("/omega-portal.js", NAV)

    def test_atlas_does_not_take_the_full_menu_global(self):
        self.assertNotIn("window.OmegaMenu", ATLAS)
        self.assertNotIn("window.OmegaAtlasData =", ATLAS)

    def test_owner_entries_are_gated_and_no_html_strings_are_used(self):
        self.assertIn("!p.owner || isOwner()", ATLAS)
        self.assertNotIn("innerHTML", ATLAS)


if __name__ == "__main__":
    unittest.main()
