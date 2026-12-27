"""The Sky's first minute asks for mood, goal and concern in turn, and never returns for a member with older entries."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

SKY = Path(__file__).resolve().parents[2] / "omega-life-sky.js"
RUN = """
global.window = {}; global.document = { getElementById: () => null };
require(process.argv[1]);
const [entry, items, entries] = JSON.parse(process.argv[2]);
console.log(JSON.stringify(window.OmegaSky.firstStep(entry, items, entries, new Date(2026, 11, 22, 12))));
"""
TODAY = {"entry_date": "2026-12-22", "mood": 3}


def star(kind, made="2026-12-22T12:00:00"):
    return {"kind": kind, "made": made}


def step(entry, items=(), entries=()):
    out = subprocess.run(["node", "-e", RUN, str(SKY), json.dumps([entry, list(items), list(entries)])],
                         capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


@unittest.skipUnless(shutil.which("node"), "node not installed")
class LifeSkyFirstMinute(unittest.TestCase):
    def test_steps_run_in_order(self):
        self.assertEqual(step(None), "mood")
        self.assertEqual(step(TODAY, [], [TODAY]), "goal")
        self.assertEqual(step(TODAY, [star("goal")], [TODAY]), "concern")
        self.assertEqual(step(TODAY, [star("dream"), star("concern")], [TODAY]), "done")

    def test_older_entries_end_it(self):
        self.assertIsNone(step(None, [star("goal", "2026-12-01T12:00:00")]))
        self.assertIsNone(step(None, [], [{"entry_date": "2026-12-01", "mood": 4}]))


class TheFirstMinuteFitsAPhone(unittest.TestCase):
    """At 360x640 the faces the member was told to tap sat under the bottom bar, and step 2's Add button was cut off."""

    def test_question_and_answer_stay_together(self):
        root = Path(__file__).resolve().parents[2]
        css = (root / "css/omega-life-sky.css").read_text(encoding="utf-8")
        js = (root / "omega-life-sky.js").read_text(encoding="utf-8")
        self.assertIn('.sky.first[data-step="goal"] .sky-tap,.sky.first[data-step="concern"] .sky-tap{display:none}', css)
        self.assertIn("root.dataset.step = next || ''", js)
        self.assertIn("box.scrollIntoView({ block: 'start' })", js)
        self.assertIn("ask('need'); const f = $('.sky-add'); if (f.scrollIntoView)", js)

    def test_picture_cards_answer_the_goal_and_concern_steps(self):
        root = Path(__file__).resolve().parents[2]
        js = (root / "omega-life-sky.js").read_text(encoding="utf-8")
        self.assertIn("drawCards(next === 'goal' || next === 'concern' ? next : null)", js)
        self.assertIn("if (picking) return;", js)
        for art in ("life", "services", "vault", "order", "ascend", "cosmos", "media", "identity"):
            self.assertTrue((root / "assets/nav" / (art + ".webp")).is_file(), art)

    def test_nothing_opens_over_the_first_minute(self):
        root = Path(__file__).resolve().parents[2]
        demo = (root / "omega-demo-video.js").read_text(encoding="utf-8")
        legal = (root / "omega-legal.js").read_text(encoding="utf-8")
        self.assertIn("document.querySelector('.sky.first')", demo)
        self.assertIn("whenSkyAllows(function () {", demo)
        self.assertIn("#omega-consent .lc-btns{width:100%;flex-wrap:nowrap}", legal)


if __name__ == "__main__":
    unittest.main()
