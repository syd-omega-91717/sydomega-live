"""Something due must reach the member: above the Sky, in their language."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KEYS = set(re.findall(r"tr\('(ltd_\w+)'", (ROOT / "omega-life-today.js").read_text(encoding="utf-8")))
RUN = """
const fs = require('fs');
global.window = { OmegaI18n: { t: (k) => k === 'ltd_goal_late' ? 'LATE {title} {n}' : k } };
new Function(fs.readFileSync(process.argv[1], 'utf8'))();
const goals = [{ status: 'active', title: 'Exam', target_date: '2026-12-20' }];
console.log(JSON.stringify(window.OmegaLifeToday.build(goals, [], [], [], new Date(2026, 11, 26)).lines));
"""


class LifeTodayAlert(unittest.TestCase):
    def test_a_line_uses_the_members_language(self):
        out = subprocess.run(["node", "-e", RUN, str(ROOT / "omega-life-today.js")], capture_output=True, text=True, check=True)
        line = json.loads(out.stdout)[0]
        self.assertEqual((line["text"], line["tone"]), ("LATE Exam 6", "warn"))

    def test_every_language_has_every_string(self):
        self.assertIn("ltd_goal_late", KEYS)
        for pack in (ROOT / "i18n").glob("*.json"):
            have = json.loads(pack.read_text(encoding="utf-8"))
            self.assertEqual(sorted(KEYS - set(have.get("strings", have))), [], pack.name)

    def test_first_steps_come_from_the_members_own_rows(self):
        run = RUN.split("const goals")[0] + """
const f = window.OmegaLifeToday.firstStep;
console.log(JSON.stringify([f({display_name: ' '}, 0), f({display_name: 'A'}, 0), f({display_name: 'A'}, 3),
  f({display_name: 'A'}, null), f({is_owner: true}, 0), f(null, 0)]));
"""
        out = subprocess.run(["node", "-e", run, str(ROOT / "omega-life-today.js")], capture_output=True, text=True, check=True)
        self.assertEqual(json.loads(out.stdout), ["name", "task", None, None, None, None])

    def test_both_load_orders_put_an_urgent_card_above_the_sky(self):
        today = (ROOT / "omega-life-today.js").read_text(encoding="utf-8")
        home = (ROOT / "omega-calm-home.js").read_text(encoding="utf-8")
        self.assertIn("sky.before(c)", today)
        self.assertIn("contains('dtn-urgent') ? 'afterend' : 'beforebegin'", home)


if __name__ == "__main__":
    unittest.main()
