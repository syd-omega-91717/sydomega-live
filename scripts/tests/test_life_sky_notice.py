"""The Sky's "What your days say" lines appear only when real entries support them (omega-life-sky.js notice())."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

SKY = Path(__file__).resolve().parents[2] / "omega-life-sky.js"
RUN = """
global.window = {}; global.document = { getElementById: () => null };
require(process.argv[1]);
const [entries, items] = JSON.parse(process.argv[2]);
console.log(JSON.stringify(window.OmegaSky.notice(entries, items, new Date(2026, 11, 22, 12))));
"""


def notice(entries, items=()):
    out = subprocess.run(["node", "-e", RUN, str(SKY), json.dumps([list(entries), list(items)])],
                         capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def days(moods, start=22):
    return [{"entry_date": "2026-12-%02d" % (start - i), "mood": m} for i, m in enumerate(moods)]


@unittest.skipUnless(shutil.which("node"), "node not installed")
class LifeSkyNotice(unittest.TestCase):
    def test_no_entries_claims_no_pattern(self):
        self.assertEqual([n["tone"] for n in notice([])], ["info"])

    def test_two_low_days_raise_no_warning(self):
        self.assertNotIn("warn", [n["tone"] for n in notice(days([1, 1]))])

    def test_three_recent_low_days_warn(self):
        self.assertIn("warn", [n["tone"] for n in notice(days([2, 1, 2]))])

    def test_old_low_days_do_not_warn(self):
        self.assertNotIn("warn", [n["tone"] for n in notice(days([1, 1, 1], start=5))])

    def test_week_comparison_needs_three_days_each_side(self):
        text = " ".join(n["text"] for n in notice(days([5, 5, 5, 5, 5, 5, 5, 3, 3])))
        self.assertNotIn("week before", text)
        text = " ".join(n["text"] for n in notice(days([5, 5, 5, 5, 5, 5, 5, 3, 3, 3])))
        self.assertIn("higher than the week before", text)


if __name__ == "__main__":
    unittest.main()
