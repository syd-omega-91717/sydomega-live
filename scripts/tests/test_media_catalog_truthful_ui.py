"""Production-truth and interaction contracts for the Media page."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "media.html").read_text(encoding="utf-8")


class MediaCatalogTruthfulUiTests(unittest.TestCase):
    def test_unreleased_catalog_entries_are_not_presented_as_published_films(self):
        self.assertIn("development concepts, not released films or completed games", HTML)
        self.assertIn("12 FILM CONCEPTS · 1 SERIES PREVIEW // NOT RELEASED", HTML)
        self.assertIn("MEDIA RIGHTS: UNREVIEWED", HTML)
        self.assertIn("not a finished or released production", HTML)
        self.assertIn("ASSET RIGHTS: UNREVIEWED", HTML)
        self.assertNotIn("12 franchise films, each spawning", HTML)
        self.assertNotIn("12 SERIES // 12 SUB-GAMES", HTML)

    def test_series_catalog_uses_the_canonical_season_manifest(self):
        self.assertIn("fetch('/assets/series/twelve-houses-s1.json'", HTML)
        self.assertIn("card.dataset.cat='series'", HTML)
        self.assertIn("card.href='/series.html'", HTML)
        self.assertIn("RIGHTS UNREVIEWED", HTML)

    def test_game_prototype_links_are_real_and_never_claim_release(self):
        for route in (
            "/game-zodiac-wars.html",
            "/game-origins.html",
            "/game-last-galactic-empire.html",
            "/game-omega-civilization.html",
            "/game-origins-bridge.html",
        ):
            self.assertIn('href="' + route + '"', HTML)
        self.assertEqual(HTML.count('class="media-prototype-card"'), 5)
        self.assertIn("BROWSER PROTOTYPES · NOT RELEASED GAMES", HTML)
        self.assertIn("Multiplayer, paid currency, NFT rewards and external asset transactions are unavailable", HTML)

    def test_unsupported_catalog_kpis_are_removed(self):
        self.assertNotIn('class="universe-stats"', HTML)
        self.assertNotIn('data-canon-nodes="twelve"', HTML)


    def test_series_and_games_are_labeled_as_development_plans(self):
        self.assertIn("SERIES & GAME CONCEPTS", HTML)
        self.assertIn("not a count of completed, playable or published releases", HTML)
        self.assertIn("SERIES CONCEPTS — DEVELOPMENT PLAN", HTML)
        self.assertIn("GAME CONCEPTS — DEVELOPMENT PLAN", HTML)

    def test_tabs_are_semantic_and_keyboard_operable(self):
        tabs = re.findall(r'<button[^>]*class="mtab-btn[^"]*"[^>]*role="tab"', HTML)
        panels = re.findall(r'<div[^>]*class="mtab-panel[^"]*"[^>]*role="tabpanel"', HTML)
        self.assertIn('role="tablist"', HTML)
        self.assertEqual(len(tabs), 4)
        self.assertEqual(len(panels), 4)
        self.assertIn("aria-selected=", HTML)
        self.assertIn("aria-controls=", HTML)
        for key in ("ArrowRight", "ArrowLeft", "Home", "End"):
            self.assertIn("event.key==='" + key + "'", HTML)

    def test_catalog_filters_expose_and_update_pressed_state(self):
        self.assertEqual(len(re.findall(r'<button[^>]*class="filter-btn[^"]*"[^>]*aria-pressed="true"', HTML)), 1)
        self.assertEqual(len(re.findall(r'<button[^>]*class="filter-btn[^"]*"[^>]*aria-pressed="false"', HTML)), 8)
        self.assertIn("btn.setAttribute('aria-pressed','true')", HTML)
        self.assertIn("b.setAttribute('aria-pressed','false')", HTML)

    def test_page_design_is_responsive_keyboard_visible_and_motion_aware(self):
        self.assertIn('id="media-ux-controls"', HTML)
        self.assertIn("min-height:44px", HTML)
        self.assertIn(":focus-visible", HTML)
        self.assertIn("@media(max-width:600px)", HTML)
        self.assertIn("prefers-reduced-motion:reduce", HTML)
        self.assertIn(".mtab-panel[hidden]", HTML)


if __name__ == "__main__":
    unittest.main()
