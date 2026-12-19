"""omega-chronometer.js must not reload forever for a member whose approval
window is already over (start_trial_countdown returns seconds_remaining = 0)."""
import re
import unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[2] / "omega-chronometer.js").read_text(encoding="utf-8")


class ChronometerReloadLoop(unittest.TestCase):
    def banner(self):
        m = re.search(r"function trialBanner\(.*?\n  \}\n", SRC, re.S)
        self.assertIsNotNone(m, "trialBanner not found")
        return m.group(0)

    def test_reload_requires_having_watched_the_window_run_out(self):
        b = self.banner()
        self.assertIn("sawTimeLeft", b)
        self.assertLess(b.index("sawTimeLeft"), b.index("location.reload"))

    def test_reload_is_rate_limited_across_loads(self):
        b = self.banner()
        self.assertIn("sessionStorage", b)
        self.assertLess(b.index("sessionStorage.setItem"), b.index("location.reload"))

    def test_flag_is_set_when_time_remains(self):
        self.assertRegex(SRC, r"st\.sawTimeLeft = true;\s*\n\s*el\.innerHTML")


if __name__ == "__main__":
    unittest.main()
