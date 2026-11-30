"""Contracts for the fail-closed opt-in browser regression runner."""

import importlib.util
import os
import subprocess
import sys
import tempfile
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
    def test_every_documented_browser_flag_is_enabled_and_skip_is_fatal(self):
        env = MODULE.browser_environment({"PATH": "/usr/bin", "KEEP_ME": "yes"})
        self.assertEqual(env["OMEGA_REQUIRE_BROWSER"], "1")
        for flag in MODULE.BROWSER_FLAGS:
            self.assertEqual(env[flag], "1")
        self.assertEqual(env["KEEP_ME"], "yes")

    def test_runner_uses_full_scripts_tests_discovery(self):
        command = MODULE.unittest_command()
        self.assertEqual(
            command,
            [sys.executable, "-m", "unittest", "discover", "-s", "scripts/tests", "-v"],
        )
        self.assertEqual(
            set(MODULE.BROWSER_FLAGS),
            {
                "OMEGA_CERT_BROWSER",
                "OMEGA_ELEMENTS_BROWSER",
                "OMEGA_HIDPI_BROWSER",
                "OMEGA_LADDER_BROWSER",
                "OMEGA_NAVBRAND_BROWSER",
                "OMEGA_SERIES_BROWSER",
                "OMEGA_SIGMA_BROWSER",
                "OMEGA_WATCH_BROWSER",
            },
        )

    def test_preflight_fails_when_node_is_missing(self):
        with patch.object(MODULE.shutil, "which", return_value=None):
            ready, detail = MODULE.preflight(ROOT)
        self.assertFalse(ready)
        self.assertIn("Node.js", detail)

    def test_preflight_fails_when_shared_harness_is_missing(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(
            MODULE.shutil, "which", return_value="/usr/bin/node"
        ):
            ready, detail = MODULE.preflight(Path(tmp))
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
        self.assertIn("fail-closed suite", result.stdout)


if __name__ == "__main__":
    unittest.main()
