"""Production-truth and interaction contracts for the Media page."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "media.html").read_text(encoding="utf-8")


class MediaCatalogTruthfulUiTests(unittest.TestCase):
    def test_unreleased_catalog_entries_are_not_presented_as_published_films(self):
        self.assertIn("development concepts, not released films or completed games", HTML)
        self.assertIn("12 FRANCHISE CONCEPTS // NOT RELEASED FILMS", HTML)
        self.assertNotIn("12 franchise films, each spawning", HTML)
        self.assertNotIn("12 SERIES // 12 SUB-GAMES", HTML)

    def test_unsupported_catalog_kpis_are_removed_and_concepts_are_labeled(self):
        self.assertNotIn('class="universe-stats"', HTML)
        self.assertNotIn('data-canon-nodes="twelve"', HTML)
        self.assertIn("SERIES & GAME CONCEPTS", HTML)
        self.assertIn("not a count of completed, playable or published releases", HTML)
        self.assertIn("SERIES CONCEPTS — DEVELOPMENT PLAN", HTML)
        self.assertIn("GAME CONCEPTS — DEVELOPMENT PLAN", HTML)

    def test_media_tabs_are_semantic_and_keyboard_operable(self):
        tab_buttons = re.findall(r'<button\\b[^>]*class="mtab-btn[^"]*"[^>]*role="tab"', HTML)
        tab_panels = re.findall(r'<div\\b[^>]*class="mtab-panel[^"]*"[^>]*role="tabpanel"', HTML)
        self.assertIn('role="tablist"', HTML)
        self.assertEqual(len(tab_buttons), 4)
        self.assertEqual(len(tab_panels), 4)
        self.assertIn("aria-selected=", HTML)
        self.assertIn("aria-controls=", HTML)
        self.assertIn("event.key==='ArrowRight'", HTML)
        self.assertIn("event.key==='ArrowLeft'", HTML)
        self.assertIn("event.key==='Home'", HTML)
        self.assertIn("event.key==='End'", HTML)

    def test_catalog_filters_expose_and_update_pressed_state(self):
        pressed_true = re.findall(r'<button\\b[^>]*aria-pressed="true"', HTML)
        pressed_false = re.findall(r'<button\\b[^>]*aria-pressed="false"', HTML)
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


if __name__ == "__main__":
    unittest.main()
