"""bg.js creates window.OmegaSB. A script a page loads before bg.js must not give up because it is not there yet.

omega-life-week.js did, and the weekly review's life block never appeared (docs/fixes/2026-12-26-weekly-life-block-never-showed.md).
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# Loaded early and safe: they ask for the client only when something later calls them. Check that before adding a name.
CALLED_LATER = {"nav.js", "upload.js", "omega-content-tasks.js", "omega-content-fabric.js", "omega-data-reality.js"}
SRC = re.compile(r'<script\b([^>]*?)\bsrc="/?([\w./-]+\.js)[^"]*"([^>]*)>')


def early_scripts():
    """(page, script) for every classic local script that runs before bg.js does."""
    for page in sorted(ROOT.glob("*.html")):
        tags = [(m[2], m[1] + m[3]) for m in SRC.finditer(page.read_text(encoding="utf-8", errors="ignore"))]
        names = [t[0] for t in tags]
        if "bg.js" not in names:
            continue
        at = names.index("bg.js")
        bg_deferred = "defer" in tags[at][1]
        for name, attrs in tags[:at]:
            if 'type="module"' not in attrs and ("defer" not in attrs or bg_deferred):
                yield page.name, name


class ScriptsBeforeBg(unittest.TestCase):
    def test_no_early_script_gives_up_on_the_client(self):
        bad = []
        for page, name in early_scripts():
            path = ROOT / name
            if name in CALLED_LATER or name.startswith("vendor/") or not path.is_file():
                continue
            js = path.read_text(encoding="utf-8", errors="ignore")
            if "OmegaSB" in js and "DOMContentLoaded" not in js:
                bad.append(page + " loads " + name + " before bg.js")
        self.assertEqual(bad, [])

    def test_the_scan_sees_the_case_it_was_written_for(self):
        self.assertIn(("weekly.html", "omega-life-week.js"), set(early_scripts()))


if __name__ == "__main__":
    unittest.main()
