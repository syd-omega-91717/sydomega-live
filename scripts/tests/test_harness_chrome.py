"""The verify-in-browser harness finds the installed Chromium instead of a hardcoded revision.

The path moved between container images (chromium-1194/chrome-linux, then chromium-1243/chrome-linux64). A path typed for one revision makes every harness
render die with "executable doesn't exist", which looks like a broken page rather than a missing browser (CLAUDE.md 8.4). Resolution order is pinned here.
"""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = (ROOT / ".claude" / "skills" / "verify-in-browser" / "harness" / "session.js").read_text(encoding="utf-8")
BODY = SRC[SRC.index("function findChrome()"):SRC.index("const CHROME = findChrome();")]


class HarnessChrome(unittest.TestCase):
    def test_an_explicit_override_wins_first(self):
        self.assertLess(BODY.index("process.env.OMEGA_CHROME"), BODY.index("chromium-1194"))

    def test_the_legacy_path_is_still_preferred_when_it_exists(self):
        self.assertIn("if (fs.existsSync(legacy)) return legacy;", BODY)
        self.assertLess(BODY.index("if (fs.existsSync(legacy))"), BODY.index("readdirSync"))

    def test_the_highest_installed_revision_is_found_in_either_directory_layout(self):
        self.assertIn("sort((a, b) => b - a)", BODY)
        self.assertIn("['chrome-linux64', 'chrome-linux']", BODY)
        self.assertRegex(BODY, r"/\^chromium-\(\\d\+\)\$/")

    def test_nothing_found_falls_back_to_playwrights_own_default(self):
        self.assertIn("return undefined;", BODY)
        self.assertIn("chromium.launch(CHROME ? { executablePath: CHROME } : {})", SRC)

    def test_a_missing_browser_directory_never_throws_at_load(self):
        self.assertRegex(BODY, re.compile(r"try \{.*\} catch \(e\)", re.S))
        self.assertIsNotNone(re.search(r"catch \(e\) \{ /\* no /opt/pw-browsers", BODY))

    def test_no_launch_still_hardcodes_a_revision(self):
        self.assertNotRegex(SRC.replace(BODY, ""), r"executablePath:\s*'/opt/pw-browsers")


if __name__ == "__main__":
    unittest.main()
