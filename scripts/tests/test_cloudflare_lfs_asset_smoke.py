#!/usr/bin/env python3
"""Regression tests for production verification of the LFS-backed showreel."""
from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "scripts" / "cloudflare-lfs-asset-smoke.py"
SPEC = importlib.util.spec_from_file_location("cloudflare_lfs_asset_smoke", SOURCE)
assert SPEC is not None and SPEC.loader is not None
SMOKE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SMOKE)


class FakeResponse:
    def __init__(self, status=200, body=b"", headers=None):
        self.status_code = status
        self.body = body
        self.headers = headers or {}
        self.closed = False

    def iter_content(self, chunk_size=65536):
        for offset in range(0, len(self.body), chunk_size):
            yield self.body[offset:offset + chunk_size]

    def close(self):
        self.closed = True


class FakeSession:
    def __init__(self, responses):
        self.responses = list(responses)
        self.trust_env = True
        self.calls = []
        self.closed = False

    def get(self, url, **kwargs):
        self.calls.append((url, kwargs))
        return self.responses.pop(0)

    def close(self):
        self.closed = True


class FakeRequests:
    RequestException = Exception

    def __init__(self, session):
        self.session = session

    def Session(self):
        return self.session


class ProductionLfsAssetSmokeTests(unittest.TestCase):
    def setUp(self):
        self.body = b"\x00\x00\x00\x18ftypmp42" + b"real-mp4-content"
        self.expected_hash = hashlib.sha256(self.body).hexdigest()
        self.patch_size = patch.object(SMOKE, "EXPECTED_SIZE", len(self.body))
        self.patch_hash = patch.object(SMOKE, "EXPECTED_SHA256", self.expected_hash)
        self.patch_size.start()
        self.patch_hash.start()
        self.addCleanup(self.patch_size.stop)
        self.addCleanup(self.patch_hash.stop)

    def run_with(self, responses, base_url="https://sydomega.com"):
        session = FakeSession(responses)
        with patch.object(SMOKE, "requests", FakeRequests(session)):
            result = SMOKE.verify_asset(base_url, timeout=3)
        return result, session

    def test_exact_video_bytes_type_size_and_hash_pass(self):
        response = FakeResponse(headers={"Content-Type": "video/mp4", "Content-Length": str(len(self.body))}, body=self.body)
        result, session = self.run_with([response])
        self.assertTrue(result["ok"], result)
        self.assertEqual(result["bytes"], len(self.body))
        self.assertEqual(result["sha256"], self.expected_hash)
        self.assertFalse(session.trust_env)
        self.assertTrue(session.closed)
        self.assertTrue(response.closed)
        self.assertEqual(session.calls[0][1]["allow_redirects"], False)
        self.assertTrue(session.calls[0][1]["stream"])

    def test_lfs_pointer_body_is_rejected_even_if_http_200(self):
        pointer = b"version https://git-lfs.github.com/spec/v1\noid sha256:" + b"a" * 64 + b"\nsize 2539557\n"
        response = FakeResponse(headers={"Content-Type": "text/plain", "Content-Length": str(len(pointer))}, body=pointer)
        result, _ = self.run_with([response])
        self.assertFalse(result["ok"])
        self.assertEqual(result["error"], "unexpected_content_type")

    def test_wrong_content_length_is_rejected_before_download(self):
        response = FakeResponse(headers={"Content-Type": "video/mp4", "Content-Length": "123"}, body=self.body)
        result, _ = self.run_with([response])
        self.assertFalse(result["ok"])
        self.assertEqual(result["error"], "content_length_mismatch")

    def test_wrong_hash_is_rejected(self):
        with patch.object(SMOKE, "EXPECTED_SHA256", "0" * 64):
            response = FakeResponse(headers={"Content-Type": "video/mp4", "Content-Length": str(len(self.body))}, body=self.body)
            result, _ = self.run_with([response])
        self.assertFalse(result["ok"])
        self.assertEqual(result["error"], "asset_sha256_mismatch")

    def test_cross_origin_and_nonstandard_port_redirects_are_blocked(self):
        for location in ("https://evil.example/video.mp4", "https://sydomega.com:0/video.mp4"):
            with self.subTest(location=location):
                redirect = FakeResponse(status=302, headers={"Location": location})
                result, session = self.run_with([redirect])
                self.assertFalse(result["ok"])
                self.assertEqual(result["error"], "cross_origin_redirect_blocked")
                self.assertEqual(len(session.calls), 1)
                self.assertTrue(redirect.closed)

    def test_same_origin_redirect_is_followed(self):
        redirect = FakeResponse(status=302, headers={"Location": "/assets/large/agents/agents-showreel.mp4"})
        final = FakeResponse(headers={"Content-Type": "video/mp4", "Content-Length": str(len(self.body))}, body=self.body)
        result, session = self.run_with([redirect, final])
        self.assertTrue(result["ok"], result)
        self.assertEqual(len(session.calls), 2)
        self.assertTrue(redirect.closed)

    def test_only_the_two_production_hosts_are_accepted(self):
        for unsafe in ("https://evil.example", "https://sydomega.com/untrusted-path"):
            with self.subTest(url=unsafe):
                result, session = self.run_with([], unsafe)
                self.assertFalse(result["ok"])
                self.assertEqual(result["error"], "media base URL must be an approved HTTPS production hostname")
                self.assertEqual(session.calls, [])

    def test_workflow_runs_the_media_integrity_gate(self):
        workflow = (ROOT / ".github/workflows/cloudflare-production-verify.yml").read_text(encoding="utf-8")
        self.assertIn("cloudflare-lfs-asset-smoke.py", workflow)
        self.assertIn("--alias-url", workflow)


if __name__ == "__main__":
    unittest.main()
