"""omega-today.js: modules the member has not used are chips, not nine dashed START tiles."""
import unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[2] / "omega-today.js").read_text(encoding="utf-8")


class TodayIdleChips(unittest.TestCase):
    def test_only_started_modules_get_tiles(self):
        self.assertIn("if (x.r) grid.appendChild(tile(x.p, x.r));", SRC)

    def test_idle_modules_are_chips_with_hook_and_label(self):
        self.assertIn("c.className = 'otd-c'", SRC)
        self.assertIn("c.setAttribute('data-omega-today-tile', x.p.id)", SRC)
        self.assertIn("not started, open to begin", SRC)

    def test_chip_meets_tap_target_and_text_floor(self):
        css = SRC[SRC.index(".otd-c{"):SRC.index(".otd-c span")]
        self.assertIn("min-height:44px", css)
        self.assertIn("font-size:12px", css)

    def test_no_empty_grid_when_nothing_started(self):
        self.assertIn("if (started.length) host.appendChild(grid);", SRC)

    def test_few_tiles_do_not_stretch_across_the_row(self):
        self.assertIn("if (started.length <= 3) grid.className += ' otd-few';", SRC)
        self.assertIn(".otd-grid.otd-few{grid-template-columns:repeat(auto-fit,minmax(118px,200px))}", SRC)


if __name__ == "__main__":
    unittest.main()
