"""The Life workspace absorbs native My Life and Goals & Dreams panels without deleting their source routes."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class LifeNativeModuleRoutes(unittest.TestCase):
    def test_all_fifteen_life_panels_have_one_native_hub_route(self):
        nav = read("nav.js")
        match = re.search(r"var NATIVE_PANEL_ROUTE=\{([^}]+)\}", nav)
        self.assertIsNotNone(match)
        routes = dict(re.findall(r"([a-zA-Z0-9_-]+):'([^']+)'", match.group(1)))
        expected = {"mylife", "dreams", "body", "workout", "sleep", "mood", "breath",
                    "habits", "fasting", "gratitude", "water", "nutrition", "affirmations", "stoic", "rituals"}
        self.assertEqual(set(routes), expected)
        self.assertEqual(set(routes.values()), {"life"})
        self.assertLess(nav.index("var nativeTarget=nativePanelTarget(rawHref);"),
                        nav.index("if(!HUB_FRAMING) return rawHref;"))
        self.assertIn("panelHost.__omegaPanels.open(nativeTarget.stem)", nav)
        self.assertIn("url.search || url.hash", nav)

    def test_life_panel_list_workspace_registry_and_onehome_table_match(self):
        html = read("life.html")
        match = re.search(r"data-omega-panels='(\[.*?\])'", html)
        self.assertIsNotNone(match)
        panels = json.loads(match.group(1))
        keys = {row[0] for row in panels}
        expected = {"mylife", "dreams", "body", "workout", "sleep", "mood", "breath",
                    "habits", "fasting", "gratitude", "water", "nutrition", "affirmations", "stoic", "rituals"}
        self.assertEqual(keys, expected)
        self.assertIn('data-omega-panels-home="LIFE OVERVIEW"', html)
        ws = read("omega-single-page-workspaces.js")
        self.assertIn("'mylife','dreams','body'", ws)
        self.assertIn("?'mylife dreams body workout sleep mood breath habits fasting gratitude water nutrition affirmations stoic rituals'.split(' ')", ws)
        config = json.loads(read("config/omega-single-page-workspaces.json"))
        self.assertTrue(expected.issubset(set(config["workspaces"]["life"]["capabilities"])))
        bg = read("bg.js")
        self.assertIn("life:'mylife dreams body workout sleep mood breath habits fasting gratitude water nutrition affirmations stoic rituals'", bg)

    def test_original_pages_and_private_feature_gates_remain(self):
        mylife, dreams = read("mylife.html"), read("dreams.html")
        self.assertIn('src="/omega-mylife.js"', mylife)
        self.assertIn('src="/omega-life-sky.js"', mylife)
        self.assertIn('src="/omega-dreams.js"', dreams)
        self.assertIn('data-omega-flag="life_profile_items_enabled"', mylife)
        self.assertIn('data-omega-flag="life_profile_daily_enabled"', mylife)
        self.assertIn('data-omega-flag="life_profile_people_enabled"', mylife)
        self.assertIn('data-omega-flag="life_profile_enabled"', dreams)
        self.assertTrue((ROOT / "mylife.html").is_file())
        self.assertTrue((ROOT / "dreams.html").is_file())

    def test_native_panels_reinitialize_page_controllers_on_reopen(self):
        panels = read("omega-panels.js")
        for path in ("/omega-mylife.js", "/omega-mylife-overview.js", "/omega-mylife-daily.js",
                     "/omega-mylife-people.js", "/omega-life-sky.js", "/omega-dreams.js"):
            self.assertIn(path, panels)
        self.assertIn("n.hasAttribute('data-omega-panel-hide')", panels)
        self.assertIn("data-omega-panel-hide", read("mylife.html"))
        self.assertIn("data-omega-panel-hide", read("dreams.html"))


if __name__ == "__main__":
    unittest.main()
