#!/usr/bin/env python3
"""Run fail-closed Chromium regressions, with the long HiDPI suite isolated.

The core suite enables every documented browser module except the deliberately
slow HiDPI canvas/pointer checks. The HiDPI suite runs only those browser tests
in a separate job so long render/layout checks cannot hold up the core suite.

Install dependencies before running:
    npm install --no-save --ignore-scripts @playwright/test@1.63.0 @axe-core/playwright@4.13.0
    npx --no-install playwright install --with-deps chromium

Examples:
    python3 scripts/run-browser-regressions.py --suite core
    python3 scripts/run-browser-regressions.py --suite hidpi
    python3 scripts/run-browser-regressions.py --suite all
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BROWSER_FLAGS = (
    "OMEGA_CERT_BROWSER",
    "OMEGA_ELEMENTS_BROWSER",
    "OMEGA_HIDPI_BROWSER",
    "OMEGA_LADDER_BROWSER",
    "OMEGA_NAVBRAND_BROWSER",
    "OMEGA_SERIES_BROWSER",
    "OMEGA_SIGMA_BROWSER",
    "OMEGA_WATCH_BROWSER",
)


def browser_environment(
    base: dict[str, str] | None = None,
    suite: str = "all",
) -> dict[str, str]:
    """Enable the browser flags required by the selected isolated suite."""
    if suite not in {"all", "core", "hidpi"}:
        raise ValueError(f"unknown browser suite: {suite}")
    env = dict(os.environ if base is None else base)
    env["OMEGA_REQUIRE_BROWSER"] = "1"
    for flag in BROWSER_FLAGS:
        enabled = (
            suite == "all"
            or (suite == "core" and flag != "OMEGA_HIDPI_BROWSER")
            or (suite == "hidpi" and flag == "OMEGA_HIDPI_BROWSER")
        )
        env[flag] = "1" if enabled else "0"
    return env


def is_hidpi_browser_case(test: unittest.case.TestCase) -> bool:
    """Identify only the slow real-browser HiDPI cases, not static contracts."""
    module = test.__class__.__module__.rsplit(".", 1)[-1]
    return module == "test_hidpi_charts" and test.__class__.__name__ == "Browser"


def iter_test_cases(suite: unittest.TestSuite):
    for item in suite:
        if isinstance(item, unittest.TestSuite):
            yield from iter_test_cases(item)
        else:
            yield item


def unittest_suite(
    root: Path = ROOT,
    suite_name: str = "all",
) -> unittest.TestSuite:
    """Discover all script tests and partition slow HiDPI browser cases."""
    if suite_name not in {"all", "core", "hidpi"}:
        raise ValueError(f"unknown browser suite: {suite_name}")
    loader = unittest.TestLoader()
    discovered = loader.discover(str(root / "scripts" / "tests"), pattern="test_*.py")
    cases = list(iter_test_cases(discovered))
    if suite_name == "core":
        cases = [case for case in cases if not is_hidpi_browser_case(case)]
    elif suite_name == "hidpi":
        cases = [case for case in cases if is_hidpi_browser_case(case)]
    if not cases:
        raise RuntimeError(f"no tests discovered for browser suite: {suite_name}")
    return unittest.TestSuite(cases)


def preflight(
    root: Path = ROOT,
    suite: str = "all",
) -> tuple[bool, str]:
    """Fail before unittest if the real browser prerequisites are unavailable."""
    node = shutil.which("node")
    if not node:
        return False, "Node.js is required but was not found on PATH."
    harness = root / ".claude" / "skills" / "verify-in-browser" / "harness" / "sbstub.js"
    if not harness.is_file():
        return False, f"Shared Supabase browser harness is missing: {harness.relative_to(root)}"

    probe = (
        "const { chromium } = require('playwright');"
        "chromium.launch().then(async b => { await b.close(); process.exit(0); })"
        ".catch(e => { console.error(e.message); process.exit(1); });"
    )
    try:
        result = subprocess.run(
            [node, "-e", probe],
            cwd=root,
            env=browser_environment(suite=suite),
            capture_output=True,
            text=True,
            timeout=90,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return False, "Chromium launch preflight timed out after 90 seconds."
    if result.returncode:
        detail = (result.stderr or result.stdout).strip()
        return False, "Playwright Chromium could not launch. " + detail[-1200:]
    return True, "Node.js, Playwright Chromium, and the shared harness are available."


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "--root",
        type=Path,
        default=ROOT,
        help="repository root (defaults to the parent of scripts/)",
    )
    parser.add_argument(
        "--suite",
        choices=("all", "core", "hidpi"),
        default="all",
        help="run all tests, core browser tests, or the isolated HiDPI browser tests",
    )
    args = parser.parse_args(argv)
    root = args.root.resolve()

    print("SYD OMEGA — opt-in browser regression suite")
    print(f"Repository root: {root}")
    print(f"Suite: {args.suite}")
    print("Skip policy: fail closed (OMEGA_REQUIRE_BROWSER=1)")

    ready, detail = preflight(root, args.suite)
    print(("PASS " if ready else "FAIL ") + detail)
    if not ready:
        return 2

    try:
        env = browser_environment(suite=args.suite)
        os.environ.update(env)
        suite = unittest_suite(root, args.suite)
    except (OSError, RuntimeError, ValueError) as error:
        print(f"FAIL: unable to construct {args.suite} browser suite: {error}")
        return 2

    print(f"Discovered tests: {suite.countTestCases()}")
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if not result.wasSuccessful():
        print(f"FAILED: {args.suite} browser regression suite")
        return 1
    print(f"PASSED: {args.suite} browser regression suite ({result.testsRun} tests).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
