from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SELECTOR = ROOT / "scripts/select_cloudflare_preview_url.py"


class CloudflarePreviewSelectionTests(unittest.TestCase):
    def test_selects_immutable_deployment_url_not_stale_branch_alias(self):
        comments = [{
            "user": {"login": "cloudflare-workers-and-pages[bot]"},
            "body": (
                "Latest commit: 26218ee\n"
                "Preview URL: https://4cce27af.sydomega.pages.dev\n"
                "Branch Preview URL: https://fix-production-regression-an.sydomega.pages.dev"
            ),
        }]
        result = subprocess.run(
            [sys.executable, str(SELECTOR), "26218ee"],
            cwd=ROOT,
            input=json.dumps(comments),
            text=True,
            capture_output=True,
            timeout=10,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), "https://4cce27af.sydomega.pages.dev")

    def test_rejects_comments_for_a_different_commit(self):
        comments = [{
            "user": {"login": "cloudflare-workers-and-pages[bot]"},
            "body": "Latest commit: 1111111 https://old.sydomega.pages.dev",
        }]
        result = subprocess.run(
            [sys.executable, str(SELECTOR), "2222222"],
            cwd=ROOT,
            input=json.dumps(comments),
            text=True,
            capture_output=True,
            timeout=10,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), "")

    def test_required_preview_check_runs_on_every_pull_request(self):
        workflow = (ROOT / ".github/workflows/pr-preview-browser-evidence.yml").read_text(encoding="utf-8")
        self.assertIn("pull_request:", workflow)
        self.assertNotRegex(workflow.split("permissions:", 1)[0], r"(?m)^\\s+paths:")
        self.assertIn("Chromium browser evidence on exact Cloudflare PR preview", workflow)

    def test_selector_is_run_locally_and_has_no_stale_parity_exemption(self):
        exemptions = json.loads((ROOT / "config/ci-parity-exempt.json").read_text(encoding="utf-8"))
        suite = (ROOT / "scripts/contract-suite.py").read_text(encoding="utf-8")
        self.assertNotIn("select_cloudflare_preview_url.py", exemptions)
        self.assertIn("scripts/select_cloudflare_preview_url.py", suite)
        self.assertIn("scripts/tests/test_cloudflare_preview_selection.py", suite)

    def test_ignores_non_cloudflare_comments(self):
        comments = [{
            "user": {"login": "human"},
            "body": "Latest commit: 26218ee https://not-cloudflare.sydomega.pages.dev",
        }]
        result = subprocess.run(
            [sys.executable, str(SELECTOR), "26218ee"],
            cwd=ROOT,
            input=json.dumps(comments),
            text=True,
            capture_output=True,
            timeout=10,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), "")


if __name__ == "__main__":
    unittest.main()
