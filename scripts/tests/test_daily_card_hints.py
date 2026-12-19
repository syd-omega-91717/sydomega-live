"""Daily Three cards 1 and 2 used to be ~100px of empty space above their button; each now carries an aria-hidden
preview of the game's own shape."""
import unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[1].parent / "omega-daily.js").read_text(encoding="utf-8")


class DailyCardHints(unittest.TestCase):
    def test_both_text_cards_draw_a_preview_before_the_button(self):
        w = SRC.index("function wordCard()")
        self.assertLess(SRC.index("hintTiles());", w), SRC.index("PLAY TODAY", w))
        q = SRC.index("'Three questions, three sectors.'")
        self.assertLess(SRC.index("hintPips());", q), SRC.index("btn('START'", q))

    def test_preview_is_decorative_only(self):
        self.assertGreaterEqual(SRC.count("w.setAttribute('aria-hidden', 'true')"), 2)
        self.assertIn("w.setAttribute('aria-hidden', 'true')", SRC)

    def test_done_state_has_no_preview(self):
        done = SRC[SRC.index("if (S.word) {"):SRC.index("} else {", SRC.index("if (S.word) {"))]
        self.assertNotIn("hintTiles", done)


if __name__ == "__main__":
    unittest.main()
