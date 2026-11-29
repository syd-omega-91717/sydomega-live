"""Production-truth and interaction contracts for the Media page."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "media.html").read_text(encoding="utf-8")


class MediaCatalogTruthfulUiTests(unittest.TestCase):
    def test_unreleased_catalog_entries_are_not_presented_as_published_films(self):
NATIVE = (ROOT / "omega-media-native.js").read_text(encoding="utf-8")
CSS = (ROOT / "omega-readable-layout-v2.css").read_text(encoding="utf-8")


class MediaCatalogTruthfulUiTests(unittest.TestCase):
    def test_static_catalog_does_not_claim_unreleased_assets_are_released(self):
        self.assertIn("development concepts, not released films or completed games", HTML)
        self.assertIn("12 FRANCHISE CONCEPTS // NOT RELEASED FILMS", HTML)
        self.assertNotIn("12 franchise films, each spawning", HTML)
        self.assertNotIn("12 SERIES // 12 SUB-GAMES", HTML)

    def test_unsupported_catalog_kpis_are_removed_and_concepts_are_labeled(self):
        self.assertNotIn('class="universe-stats"', HTML)
        self.assertNotIn('data-canon-nodes="twelve"', HTML)
        self.assertNotIn('class="ustat-val"', HTML)
        self.assertNotIn("data-canon-nodes=\"twelve\"", HTML)

    def test_series_and_games_are_labeled_as_plans_not_delivery_counts(self):
        self.assertIn("SERIES & GAME CONCEPTS", HTML)
        self.assertIn("not a count of completed, playable or published releases", HTML)
        self.assertIn("SERIES CONCEPTS — DEVELOPMENT PLAN", HTML)
        self.assertIn("GAME CONCEPTS — DEVELOPMENT PLAN", HTML)

    def test_media_tabs_are_semantic_and_keyboard_operable(self):
        tab_buttons = re.findall(r'<button[^>]*class="mtab-btn[^"]*"[^>]*role="tab"', HTML)
        tab_panels = re.findall(r'<div[^>]*class="mtab-panel[^"]*"[^>]*role="tabpanel"', HTML)
        self.assertIn('role="tablist"', HTML)
        self.assertEqual(len(tab_buttons), 4)
        self.assertEqual(len(tab_panels), 4)
        self.assertNotIn("144 SERIES -- 12 FILMS", HTML)
        self.assertNotIn("12 GAMES -- EACH WITH 12 SUB-GAMES", HTML)

    def test_live_metrics_are_projected_from_member_scoped_records(self):
        self.assertIn("OmegaContentFabric.list({sources:['media_items']})", NATIVE)
        self.assertIn("PERSISTED MEDIA RECORDS", NATIVE)
        self.assertIn("RECORDED MEDIA TYPES", NATIVE)
        self.assertIn("FRANCHISE CONCEPTS", NATIVE)
        self.assertIn("RIGHTS & RELEASE", NATIVE)
        self.assertIn("COUNTS ARE UNAVAILABLE, NOT ZERO", NATIVE)
        self.assertIn("SIGN_IN_REQUIRED", NATIVE)
        self.assertIn("RIGHTS, PUBLICATION, ENTITLEMENT AND DELIVERY REQUIRE SEPARATE VERIFICATION", NATIVE)

    def test_tabs_are_semantic_keyboard_operable_controls(self):
        self.assertIn('role="tablist"', HTML)
        self.assertEqual(HTML.count('role="tab"'), 4)
        self.assertEqual(HTML.count('role="tabpanel"'), 4)
        self.assertIn("aria-selected=", HTML)
        self.assertIn("aria-controls=", HTML)
        self.assertIn("event.key==='ArrowRight'", HTML)
        self.assertIn("event.key==='ArrowLeft'", HTML)
        self.assertIn("event.key==='Home'", HTML)
        self.assertIn("event.key==='End'", HTML)

    def test_catalog_filters_expose_and_update_pressed_state(self):
        pressed_true = re.findall(r'<button[^>]*aria-pressed="true"', HTML)
        pressed_false = re.findall(r'<button[^>]*aria-pressed="false"', HTML)
        self.assertEqual(len(pressed_true), 1)
        self.assertEqual(len(pressed_false), 8)
        self.assertIn("btn.setAttribute('aria-pressed','true')", HTML)
        self.assertIn("b.setAttribute('aria-pressed','false')", HTML)

    def test_page_design_is_responsive_keyboard_visible_and_motion_aware(self):
        self.assertIn('id="media-ux-controls"', HTML)
        self.assertIn("min-height:44px", HTML)
        self.assertIn(":focus-visible", HTML)
        self.assertIn("@media(max-width:600px)", HTML)
        self.assertIn("prefers-reduced-motion:reduce", HTML)
        self.assertEqual(HTML.count('aria-pressed="true"'), 1)
        self.assertEqual(HTML.count('aria-pressed="false"'), 8)
        self.assertIn("btn.setAttribute('aria-pressed','true')", HTML)
        self.assertIn("b.setAttribute('aria-pressed','false')", HTML)

    def test_controls_have_touch_targets_focus_and_reduced_motion_support(self):
        self.assertIn("min-height:44px", CSS)
        self.assertIn(":focus-visible", CSS)
        self.assertIn("@media(prefers-reduced-motion:reduce)", CSS)
        self.assertIn(".mtab-panel[hidden]", CSS)


if __name__ == "__main__":
    unittest.main()
