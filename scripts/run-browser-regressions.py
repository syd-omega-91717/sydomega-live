#!/usr/bin/env python3
"""Run the repository's opt-in Chromium regression tests as a fail-closed suite.

The fast Python suite intentionally skips these real-render checks unless their
individual OMEGA_*_BROWSER switches are enabled. This runner enables every
currently documented opt-in browser module, verifies Node, Playwright,
Chromium, and the shared Supabase test harness are available, then runs those
modules through unittest.

Run after installing the repository's pinned browser test dependencies:
    npm install --no-save --ignore-scripts @playwright/test@1.63.0 @axe-core/playwright@4.13.0
    npx --no-install playwright install --with-deps chromium
    python3 scripts/run-browser-regressions.py
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Sequence

ROOT = Path(__file__).resolve().parents[1]
HARNESS = ROOT / ".claude" / "skills" / "verify-in-browser" / "harness" / "sbstub.js"

# Keep this list explicit: adding a browser-only test module requires adding it
# here and its corresponding opt-in environment switch below.
BROWSER_MODULES = (
    "scripts.tests.test_certificate_console",
    "scripts.tests.test_elements_canvas_aspect",
    "scripts.tests.test_hidpi_charts",
    "scripts.tests.test_ladder_merge",
    "scripts.tests.test_nav_brand_emblem",
    "scripts.tests.test_series_emblems",
    "scripts.tests.test_sigma_canvases",
    "scripts.tests.test_watch_extras",
)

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


def browser_environment(base: dict[str, str] | None = None) -> dict[str, str]:
    """Return an environment that explicitly enables every browser regression."""
    env = dict(os.environ if base is None else base)
    env["OMEGA_REQUIRE_BROWSER"] = "1"
    for flag in BROWSER_FLAGS:
        env[flag] = "1"
    return env


def preflight(root: Path = ROOT) -> tuple[bool, str]:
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
            env=browser_environment(),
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


def main(argv: Sequence[str] | None = None) -> int:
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
    args = parser.parse_args(argv)
    root = args.root.resolve()

    print("SYD OMEGA — opt-in browser regression suite")
    print(f"Repository root: {root}")
    print(f"Browser test modules: {len(BROWSER_MODULES)}")
    print("Skip policy: fail closed (OMEGA_REQUIRE_BROWSER=1)")

    ready, detail = preflight(root)
    print(("PASS " if ready else "FAIL ") + detail)
    if not ready:
        return 2

    command = [sys.executable, "-m", "unittest", "-v", *BROWSER_MODULES]
    result = subprocess.run(
        command,
        cwd=root,
        env=browser_environment(),
        check=False,
    )
    if result.returncode:
        print(f"FAILED: browser regression unittest exit code {result.returncode}")
        return result.returncode
    print("PASSED: all selected browser regression tests completed without skips.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
