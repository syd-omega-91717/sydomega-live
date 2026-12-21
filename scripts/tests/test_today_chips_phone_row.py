"""omega-today.js: on phones the not-started chips are one swipeable row under their label; desktop wrap is unchanged."""
import re, unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[2] / "omega-today.js").read_text(encoding="utf-8")


class TodayChipsPhoneRow(unittest.TestCase):
    def test_chips_live_in_one_wrapper_inside_the_idle_row(self):
        self.assertIn("chips.className = 'otd-chips'", SRC)
        self.assertIn("chips.appendChild(c);", SRC)
        self.assertNotIn("row.appendChild(c);", SRC)

    def test_wrapper_is_invisible_to_layout_off_phone(self):
        self.assertIn(".otd-chips{display:contents}", SRC)

    def test_phone_rule_is_a_scroll_row_and_chips_keep_their_size(self):
        m = re.search(r"@media \(max-width:700px\)\{\.otd-idle\{([^}]*)\}.*?\.otd-chips\{([^}]*)\}\.otd-chips \.otd-c\{([^}]*)\}\}", SRC)
        self.assertIsNotNone(m)
        self.assertIn("flex-direction:column", m.group(1))
        for want in ("display:flex", "overflow-x:auto"):
            self.assertIn(want, m.group(2))
        self.assertIn("flex:0 0 auto", m.group(3))  # chips never shrink below their 44px tap size

    def test_wrapper_rule_comes_before_the_phone_override(self):
        self.assertLess(SRC.index(".otd-chips{display:contents}"), SRC.index("@media (max-width:700px){.otd-idle{"))


if __name__ == "__main__":
    unittest.main()
