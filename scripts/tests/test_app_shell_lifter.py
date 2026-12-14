"""A page that ships its shell hidden must have something that reveals it.

WHY: ladder.html shipped `<div class="shell" id="app" style="display:none">` and, from 2026-10-17, nothing that ever cleared it: commit
ce6e67275 rewrote its renderer for levels.html. Members saw a blank page behind a working menu link. bg.js's approval guard only removes
its own `!important` rule; it cannot beat an inline style, so every page needs its own lifter. Nothing static noticed, and the full browser
sweep (verify-runtime.js --all) was not in CI; it now is (capability-evidence.yml, runtime-sweep). This static check stays as the fast pre-browser guard.

The check reads the page plus the local scripts it loads (src= or an inline `import "/x.js"`), and deliberately NOT the global ones: bg.js
contains an unrelated `style.display='flex'`, so counting it makes every page look fine (measured: the broken ladder.html passed that way).

Also pins the restored ladder page: its own module, the shared escaper, the fail-closed locked state, and (when a browser is required) the
browser suite scripts/verify-ladder-climb.js.
"""
import glob
import os
import re
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GLOBAL = {"bg.js", "nav.js", "omega-morph.js", "omega-analytics-init.js", "omega-speed-insights-init.js"}
LIFT = re.compile(
    r"""(getElementById\(\s*['"]app['"]\s*\)|\bel\(\s*['"]app['"]\s*\)|\$\(\s*['"]#?app['"]\s*\)|querySelector\(\s*['"]#app['"]\s*\))"""
    r"""[^;\n]{0,60}?\.style\.(display\s*=\s*['"](flex|block|grid)['"]|removeProperty)""")
LIFT_FLEX = re.compile(r"""\.style\.display\s*=\s*['"]flex['"]""")
HIDDEN = re.compile(r'id="app"[^>]*style="[^"]*display:\s*none')
SRC = re.compile(r'<script[^>]*\ssrc="/?([^"?#]+\.js)"')
IMPORT = re.compile(r'''import\s*(?:[^;\n]*?from\s*)?["']/([^"'?#]+\.js)["']''')


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8", errors="ignore") as f:
        return f.read()


def pages_without_a_lifter(root=ROOT):
    bad = []
    for path in sorted(glob.glob(os.path.join(root, "*.html"))):
        with open(path, encoding="utf-8") as f:
            html = f.read()
        if not HIDDEN.search(html):
            continue
        text = html
        for src in SRC.findall(html) + IMPORT.findall(html):
            if src not in GLOBAL and os.path.exists(os.path.join(root, src)):
                text += read(src)
        if not (LIFT.search(text) or LIFT_FLEX.search(text)):
            bad.append(os.path.basename(path))
    return bad


class ShellLifter(unittest.TestCase):
    def test_every_page_that_hides_its_shell_can_reveal_it(self):
        self.assertEqual(pages_without_a_lifter(), [], "these pages ship #app display:none and nothing local ever clears it")

    def test_the_check_would_have_caught_ladder(self):
        """Must-find: a hidden shell with only global scripts is reported (a result of 0 alone does not prove the check works)."""
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "x.html"), "w", encoding="utf-8") as f:
                f.write('<div class="shell" id="app" style="display:none"></div><script src="/bg.js" defer></script>')
            with open(os.path.join(d, "bg.js"), "w", encoding="utf-8") as f:
                f.write("el.style.display='flex'")
            self.assertEqual(pages_without_a_lifter(d), ["x.html"])


class LadderPage(unittest.TestCase):
    def test_ladder_has_its_own_renderer_not_the_levels_one(self):
        html = read("ladder.html")
        self.assertIn('src="/omega-ladder-climb.js"', html)
        self.assertNotIn('src="/omega-ladder.js"', html)
        # every id the renderer draws into exists on the page
        js = read("omega-ladder-climb.js")
        for i in set(re.findall(r"\$\('(lad-[a-z-]+)'\)", js)):
            self.assertIn('id="%s"' % i, html, i)

    def test_it_uses_the_shared_escaper_and_fails_closed(self):
        js = read("omega-ladder-climb.js")
        self.assertIn("window.OmegaEsc ? OmegaEsc.esc(v) : ''", js)
        self.assertNotIn("replace(/[&<>", js, "a private escaper (test_omega_esc)")
        self.assertIn("access-load-error", read("ladder.html"))
        self.assertNotRegex(js, r"catch\s*\(e\)\s*\{\s*document\.getElementById\('app'\)\.style\.display\s*=\s*'flex'",
                            "the original failed OPEN: a verification error revealed the page")

    def test_a_failed_honors_read_is_not_shown_as_zero(self):
        js = read("omega-ladder-climb.js")
        self.assertIn("S.ok[x[0]] = false", js)

    def test_browser_suite_when_required(self):
        if not (os.environ.get("OMEGA_REQUIRE_BROWSER") or os.environ.get("OMEGA_LADDER_BROWSER")):
            self.skipTest("set OMEGA_LADDER_BROWSER=1 (CI sets OMEGA_REQUIRE_BROWSER) to run scripts/verify-ladder-climb.js")
        r = subprocess.run(["node", os.path.join(ROOT, "scripts", "verify-ladder-climb.js")], capture_output=True, text=True, timeout=300)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
