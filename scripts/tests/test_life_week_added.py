"""The weekly review's life block says what the member added this week, and only what rows support."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RUN = """
global.window = {}; require(process.argv[1]);
const [goals, items] = JSON.parse(process.argv[2]);
console.log(JSON.stringify(window.OmegaLifeWeek.build(goals, items, [], [], new Date(2026, 11, 26, 12)).lines.map((l) => l.text)));
"""


def lines(goals, items=()):
    out = subprocess.run(["node", "-e", RUN, str(ROOT / "omega-life-week.js"), json.dumps([list(goals), list(items)])],
                         capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def row(day, **extra):
    return dict(status="active", created_at="2026-12-%02dT12:00:00Z" % day, **extra)


@unittest.skipUnless(shutil.which("node"), "node not installed")
class LifeWeekAdded(unittest.TestCase):
    def test_counts_this_weeks_rows_by_kind(self):
        got = lines([row(26), row(21)], [row(25, section="concern"), row(24, section="need"), row(23, section="need")])
        self.assertIn("You added 2 goals, 1 worry and 2 needs in the last 7 days.", got)

    def test_older_and_dropped_rows_are_not_counted(self):
        dropped = row(26)
        dropped["status"] = "dropped"
        self.assertFalse([t for t in lines([row(1), dropped]) if t.startswith("You added")])

    def test_home_links_to_the_block(self):
        self.assertIn('href="/weekly.html#lwk-panel"', (ROOT / "omega-life-sky.js").read_text(encoding="utf-8"))


    def test_block_waits_for_the_client_bg_js_creates(self):
        js = (ROOT / "omega-life-week.js").read_text(encoding="utf-8")
        self.assertIn("if (window.OmegaSB) run();", js)
        self.assertIn("document.addEventListener('DOMContentLoaded', run, { once: true })", js)


if __name__ == "__main__":
    unittest.main()
