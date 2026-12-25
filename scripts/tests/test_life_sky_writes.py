"""The Sky (omega-life-sky.js) must not overwrite yesterday, collide two quick taps, or offer a switched-off add."""
import re
import unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[2] / "omega-life-sky.js").read_text(encoding="utf-8")


class LifeSkyWrites(unittest.TestCase):
    def test_check_in_reads_the_current_day_before_writing(self):
        body = SRC[SRC.index("async function save("):SRC.index("/* ---- one line")]
        self.assertIn("dayStr(new Date())", body)
        self.assertLess(body.index(".eq('entry_date', day)"), body.index(".update(patch)"))

    def test_taps_are_queued(self):
        self.assertIn("queue = queue.then(() => save(field, value))", SRC)

    def test_every_add_is_behind_its_table_flag(self):
        for flag in ("life_profile_enabled", "life_profile_items_enabled", "life_profile_daily_enabled"):
            self.assertIn("'%s'" % flag, SRC)
        self.assertTrue(re.search(r"b\.hidden = !\(.*\? on\.goals : on\.items\)", SRC))


class TellMeReportsAndUndoes(unittest.TestCase):
    """The confirmation sits under the box (the Sky's own message line is behind the phone's bottom bar), and Undo is the same delete as Delete."""

    def test_undo_uses_the_shared_delete_and_the_message_is_in_the_form(self):
        js = (Path(__file__).resolve().parents[2] / "omega-life-sky.js").read_text(encoding="utf-8")
        self.assertIn('class="sky-told" role="status" aria-live="polite"', js)
        self.assertIn("if (!(await drop(s))) return near(", js)
        self.assertIn("if (await drop(s)) say(tr('sky_deleted'", js)
        drop = js[js.index("async function drop(s)"):js.index("function burst(s)")]
        self.assertLess(drop.index("removeCopies"), drop.index(".delete()"), "the advisor's copy goes first")


if __name__ == "__main__":
    unittest.main()
