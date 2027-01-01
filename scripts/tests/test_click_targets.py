#!/usr/bin/env python3
"""Click targets stay real and panels stay where a page puts them (2026-12-31 click audit)."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class ClickTargets(unittest.TestCase):
    def test_only_registered_destinations_become_living_objects(self):
        self.assertIn("if(!obj||!obj.page||el.dataset.oaAttached) return;", read("omega-actions.js"))

    def test_backdrops_are_not_buttons(self):
        src = read("omega-a11y-controls.js")
        self.assertIn("BACKDROP.test(code)", src)
        self.assertIn("#on-back,#on-logout,#omega-guardian-badge", src)

    def test_shared_sheets_position_cards_with_zero_specificity(self):
        for sheet in ("omega-visual-evolution.css", "omega-visual-evolution-v3.css", "omega-spatial-system.css"):
            css = re.sub(r"/\*.*?\*/", "", read(sheet), flags=re.S)
            for selector, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
                selector = selector.strip()
                if re.search(r"\.panel\b|\[class\*=\"panel\"\]", selector) and re.search(r"(?<![\w-])position\s*:\s*relative", body):
                    self.assertTrue(selector.startswith(":where("), f"{sheet}: {selector[:80]}")


if __name__ == "__main__":
    unittest.main()
