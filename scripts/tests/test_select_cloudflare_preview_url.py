#!/usr/bin/env python3
"""Tests for exact-SHA Cloudflare Pages preview URL selection."""
from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "select_cloudflare_preview_url.py"
SPEC = importlib.util.spec_from_file_location("select_cloudflare_preview_url", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

BOT = "cloudflare-workers-and-pages[bot]"


def comment(body: str, login: str = BOT) -> dict[str, object]:
    return {"user": {"login": login}, "body": body}


class CloudflarePreviewUrlTests(unittest.TestCase):
    def test_selects_first_immutable_url_from_latest_exact_sha_bot_comment(self):
        comments = [
            comment("Deployment abcdef0 https://old-preview.sydomega.pages.dev"),
            comment("Deployment abcdef1 https://new-preview.sydomega.pages.dev https://branch-preview.sydomega.pages.dev"),
            comment("Deployment abcdef1 https://attacker.example", login="someone-else"),
        ]
        self.assertEqual(
            MODULE.select_preview_url(comments, "abcdef1"),
            "https://new-preview.sydomega.pages.dev",
        )

    def test_ignores_non_bot_comments_and_other_commits(self):
        comments = [
            comment("abcdef1 https://spoofed.sydomega.pages.dev", login="member"),
            comment("abcdef0 https://old-preview.sydomega.pages.dev"),
        ]
        self.assertEqual(MODULE.select_preview_url(comments, "abcdef1"), "")

    def test_latest_matching_bot_comment_without_url_does_not_fall_back_to_stale_url(self):
        comments = [
            comment("abcdef1 https://old-preview.sydomega.pages.dev"),
            comment("abcdef1 deployment is still provisioning"),
        ]
        self.assertEqual(MODULE.select_preview_url(comments, "abcdef1"), "")

    def test_rejects_cloudflare_hostname_suffix_spoofing(self):
        comments = [
            comment("abcdef1 https://preview.sydomega.pages.dev.evil.example"),
            comment("abcdef1 https://preview.sydomega.pages.dev:8443"),
        ]
        self.assertEqual(MODULE.select_preview_url(comments, "abcdef1"), "")

    def test_rejects_missing_or_malformed_inputs(self):
        self.assertEqual(MODULE.select_preview_url(None, "abcdef1"), "")
        self.assertEqual(MODULE.select_preview_url([], ""), "")
        self.assertEqual(MODULE.select_preview_url([{"user": {}, "body": "x"}], "abcdef1"), "")


if __name__ == "__main__":
    unittest.main()
