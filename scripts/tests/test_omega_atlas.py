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

    def test_home_waits_for_approval_and_stays_under_onboarding_and_consent(self):
        self.assertIn("contains('omega-approved')", ATLAS)  # never before the guard reveals the page
        z = int(ATLAS.split("#omega-atlas.oa-home{z-index:")[1].split("}")[0])
        onboard = (ROOT / "omega-onboard.js").read_text(encoding="utf-8")
        legal = (ROOT / "omega-legal.js").read_text(encoding="utf-8")
        self.assertIn("z-index:9995", onboard)
        self.assertIn("z-index:9990", legal)
        self.assertLess(z, 9990)

    def test_home_leaves_the_first_visit_to_the_guided_tour(self):
        key = "omega_tour_done_"
        self.assertIn(key + "dashboard", ATLAS)
        self.assertIn(key, (ROOT / "omega-tour.js").read_text(encoding="utf-8"))

    def test_addresses_match_with_or_without_html(self):
        # Production serves /habits for /habits.html; both must count as one place.
        self.assertIn("norm(location.pathname)", ATLAS)


if __name__ == "__main__":
    unittest.main()
