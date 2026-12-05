"""Contracts for the fail-closed, partitioned Chromium regression runner."""

import importlib.util
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "run-browser-regressions.py"
SPEC = importlib.util.spec_from_file_location("run_browser_regressions", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class BrowserRegressionRunnerTests(unittest.TestCase):
    def test_core_environment_enables_non_hidpi_browser_modules(self):
        env = MODULE.browser_environment({"PATH": "/usr/bin", "KEEP_ME": "yes"}, "core")
        self.assertEqual(env["OMEGA_REQUIRE_BROWSER"], "1")
        self.assertEqual(env["OMEGA_HIDPI_BROWSER"], "0")
        for flag in MODULE.BROWSER_FLAGS:
            if flag != "OMEGA_HIDPI_BROWSER":
                self.assertEqual(env[flag], "1")
        self.assertEqual(env["KEEP_ME"], "yes")

    def test_hidpi_environment_enables_only_hidpi_browser_module(self):
        env = MODULE.browser_environment({"PATH": "/usr/bin"}, "hidpi")
        self.assertEqual(env["OMEGA_REQUIRE_BROWSER"], "1")
        self.assertEqual(env["OMEGA_HIDPI_BROWSER"], "1")
        for flag in MODULE.BROWSER_FLAGS:
            if flag != "OMEGA_HIDPI_BROWSER":
                self.assertEqual(env[flag], "0")

    def test_all_environment_enables_every_documented_browser_flag(self):
        env = MODULE.browser_environment({"PATH": "/usr/bin"}, "all")
        self.assertEqual(env["OMEGA_REQUIRE_BROWSER"], "1")
        for flag in MODULE.BROWSER_FLAGS:
            self.assertEqual(env[flag], "1")

    def test_core_and_hidpi_test_suites_are_disjoint_and_nonempty(self):
        core = list(MODULE.iter_test_cases(MODULE.unittest_suite(ROOT, "core")))
        hidpi = list(MODULE.iter_test_cases(MODULE.unittest_suite(ROOT, "hidpi")))
        self.assertTrue(core)
        self.assertTrue(hidpi)
        self.assertFalse(any(MODULE.is_hidpi_browser_case(test) for test in core))
        self.assertTrue(all(MODULE.is_hidpi_browser_case(test) for test in hidpi))
        self.assertGreater(len(hidpi), 0)

    def test_preflight_fails_when_node_is_missing(self):
        with patch.object(MODULE.shutil, "which", return_value=None):
            ready, detail = MODULE.preflight(ROOT, "core")
        self.assertFalse(ready)
        self.assertIn("Node.js", detail)

    def test_preflight_fails_when_shared_harness_is_missing(self):
        with patch.object(MODULE.shutil, "which", return_value="/usr/bin/node"):
            ready, detail = MODULE.preflight(Path("/tmp/omega-missing-harness"), "core")
        self.assertFalse(ready)
        self.assertIn("harness is missing", detail)

    def test_help_is_available(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--help"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--suite", result.stdout)
        self.assertIn("hidpi", result.stdout)


if __name__ == "__main__":
    unittest.main()
