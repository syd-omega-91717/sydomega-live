"""Guard the seventh arcade game and its truthful progression boundary."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
ARCADE = (ROOT / "omega-arcade.js").read_text(encoding="utf-8")
GAMING = (ROOT / "gaming.html").read_text(encoding="utf-8")
START = ARCADE.index("var ORBIT = {")
END = ARCADE.index("var GAMES =", START)
ORBIT = ARCADE[START:END]


class OmegaOrbitArcadeTests(unittest.TestCase):
    def test_orbit_is_registered_as_a_seventh_playable_game(self):
        self.assertIn("id: 'orbit', name: 'OMEGA ORBIT'", ORBIT)
        self.assertIn("var GAMES = [ASCEND, SERPENT, ORACLE, ZODIAC, AEGIS, HADES, ORBIT]", ARCADE)
        self.assertIn("thumbs(el)    -> grid of seven tiles", ARCADE)
        self.assertIn('src="/omega-arcade.js"', GAMING)
        self.assertIn('data-omega-arcade="thumbs"', GAMING)

    def test_orbit_has_keyboard_touch_pause_and_preview_contracts(self):
        for token in ("step: step", "key: function", "keyup: function", "draw: function",
                      "isActive: function", "attract: function", "h.controls.appendChild(row)",
                      "control('SHIFT'", "control('PULSE'"):
            with self.subTest(token=token):
                self.assertIn(token, ORBIT)

    def test_touch_controls_are_inert_after_game_over(self):
        self.assertIn("if (!s.over && !h.hasMsg()) s.angle = orbitWrap(s.angle - .42)", ORBIT)
        self.assertIn("if (!s.over && !h.hasMsg()) s.angle = orbitWrap(s.angle + .42)", ORBIT)
        self.assertIn("function shift() { if (!s.over && !h.hasMsg())", ORBIT)
        self.assertIn("if (s.over || h.hasMsg()) return;", ORBIT)

    def test_mastery_is_only_recorded_after_nine_signals(self):
        self.assertIn("if (s.signals >= 9) { finish(true); return; }", ORBIT)
        self.assertIn("if (won) achieve(ORBIT);", ORBIT)
        self.assertIn("offerBest('orbit', s.score, false)", ORBIT)

    def test_game_uses_no_remote_data_or_synthetic_member_records(self):
        self.assertNotIn("fetch(", ORBIT.lower())
        self.assertNotIn("innerhtml", ORBIT.lower())
        self.assertIn("Recover nine signals", ORBIT)


if __name__ == "__main__":
    unittest.main()
