"""One pause for every in-app nudge (omega-nudge-pause.js, intake I20).

The member sets it and nothing here sets it for them. It must fail open: a corrupt, unreadable or expired value reads as "not paused", because a broken
value must never silence the platform for good. Both nudge modules ask it before they speak, and neither's own on/off setting is touched.
"""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = (ROOT / "omega-nudge-pause.js").read_text(encoding="utf-8")
JS = re.sub(r"/\*.*?\*/", "", RAW, flags=re.S)
JS = re.sub(r"(?m)^\s*//.*$", "", JS)
REM = (ROOT / "omega-reminders.js").read_text(encoding="utf-8")
MIC = (ROOT / "omega-microlesson.js").read_text(encoding="utf-8")
BG = (ROOT / "bg.js").read_text(encoding="utf-8")
NOTIF = (ROOT / "notifications.html").read_text(encoding="utf-8")


class NudgePause(unittest.TestCase):
    def test_no_markup_is_built_from_data(self):
        for bad in ("innerHTML", "insertAdjacentHTML", "outerHTML", "document.write", "eval(", "new Function"):
            self.assertNotIn(bad, JS, bad)
        self.assertNotRegex(JS, r"\bon[a-z]+\s*=\s*['\"]")

    def test_it_fails_open(self):
        """Unreadable storage, junk JSON, the wrong shape and a past time are all 'not paused'."""
        self.assertRegex(JS, r"function read\(\) \{ try \{[^}]*\} catch \(e\) \{ return null; \} \}")
        self.assertIn("if (!v || typeof v !== 'object') return { kind: 'none' };", JS)
        self.assertIn("typeof v.until === 'number' && isFinite(v.until) && v.until > Date.now()", JS)
        self.assertIn("if (typeof v.until === 'number') clear();", JS)

    def test_a_timed_pause_ends_by_itself_and_only_resume_is_open_ended(self):
        self.assertIn("v.until === 'resume'", JS)
        self.assertIn("Date.now() + days * DAY", JS)

    def test_nothing_pauses_for_the_member(self):
        """Only a click writes the pause; mounting never does."""
        self.assertEqual(len(re.findall(r"\bwrite\(", JS)), 3, "the definition plus the two writers; render() and mount never write")
        mount = JS[JS.index("function mountAll"):]
        self.assertNotIn("write(", mount)

    def test_a_pause_that_storage_refused_is_not_shown(self):
        self.assertIn("if (fn()) render(host); else line.textContent =", JS)
        self.assertIn("nothing was paused", JS)

    def test_it_never_touches_the_modules_own_settings(self):
        for key in ("omega_reminder_prefs", "omega_micro_prefs", "omega_reminder_sent", "omega_micro_sent"):
            self.assertNotIn(key, JS, key)
        self.assertEqual(set(re.findall(r"omega_[a-z_]+", JS)), {"omega_nudge_pause_until"})

    def test_both_modules_ask_before_they_speak(self):
        self.assertRegex(REM, r"if \(!p\.on \|\| !approved\(\)\) return;\s*\n\s*if \(window\.OmegaNudgePause && window\.OmegaNudgePause\.paused\(\)\) return;")
        self.assertRegex(MIC, r"function eligible\(\) \{\s*\n\s*if \(!prefs\(\)\.on\) return false;\s*\n\s*if \(window\.OmegaNudgePause && window\.OmegaNudgePause\.paused\(\)\) return false;")

    def test_reminders_claim_nothing_while_paused(self):
        """The check sits before evaluate()/claim(), so no daily offer is spent while the pause holds."""
        tick = REM[REM.index("function tick()"):]
        self.assertLess(tick.index("OmegaNudgePause"), tick.index("evaluate()"))
        self.assertLess(tick.index("OmegaNudgePause"), tick.index("claim("))

    def test_bg_loads_it_ahead_of_both_consumers(self):
        self.assertIn("/omega-nudge-pause.js", BG)
        self.assertLess(BG.index("data-omega-nudge-pause-mod"), BG.index("data-omega-reminders-mod"))
        self.assertLess(BG.index("data-omega-nudge-pause-mod"), BG.index("data-omega-microlesson-mod"))

    def test_the_card_is_mounted_above_the_two_settings_it_governs(self):
        self.assertEqual(NOTIF.count("data-omega-nudge-pause"), 1)
        self.assertLess(NOTIF.index("data-omega-nudge-pause"), NOTIF.index("data-omega-reminders"))
        self.assertLess(NOTIF.index("data-omega-nudge-pause"), NOTIF.index("data-omega-microlesson"))

    def test_buttons_are_real_44px_targets_and_type_floor(self):
        self.assertIn("min-height:44px", JS)
        self.assertIn("b.type = 'button'", JS)
        sizes = [int(x) for x in re.findall(r"font-size:(\d+)px", JS)]
        self.assertTrue(sizes and all(s >= 12 for s in sizes), sizes)

    def test_the_status_line_is_announced(self):
        self.assertIn("setAttribute('role', 'status')", JS)

    def test_it_declares_itself_once(self):
        self.assertIn("if (window.OmegaNudgePause) return;", JS)
        self.assertEqual(len(re.findall(r"window\.OmegaNudgePause\s*=", JS)), 1)


if __name__ == "__main__":
    unittest.main()
