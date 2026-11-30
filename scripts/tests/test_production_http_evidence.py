import importlib.util
import json
import pathlib
from datetime import datetime, timezone
import unittest
from unittest.mock import patch
from urllib.error import URLError

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "production_http_evidence", ROOT / "production-http-evidence.py"
)
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)

SHA_A = "a" * 40
SHA_B = "b" * 40


def response(url, *, status=200, headers=None, body=b""):
    return status, headers or {}, body, url


class ProductionHttpEvidenceTests(unittest.TestCase):
    def setUp(self):
        self.manifest = json.dumps({
            "schema_version": 1,
            "project": "SYD OMEGA 91717",
            "commit_sha": SHA_A,
            "ref": "main",
            "source": "cloudflare-pages-git",
        }).encode()
        self.root_headers = {
            "content-type": "text/html; charset=utf-8",
            "content-security-policy": "default-src 'self'",
            "strict-transport-security": "max-age=63072000",
            "x-content-type-options": "nosniff",
            "x-frame-options": "DENY",
            "referrer-policy": "strict-origin-when-cross-origin",
        }
        self.manifest_headers = {
            "content-type": "application/json",
            "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
        }

    def opener_for(self, root_headers=None, manifest_body=None, manifest_headers=None, manifest_status=200):
        root_headers = self.root_headers if root_headers is None else root_headers
        manifest_body = self.manifest if manifest_body is None else manifest_body
        manifest_headers = self.manifest_headers if manifest_headers is None else manifest_headers

        def opener(url):
            if url.endswith("/"):
                return response(
                    url,
                    headers=root_headers,
                    body=b"<!doctype html><html><head><title>SYD OMEGA 91717</title></head></html>",
                )
            if any(url.endswith(route) for route in probe.CRITICAL_ROUTES):
                return response(
                    url,
                    headers={"content-type": "text/html; charset=utf-8"},
                    body=b"<!doctype html><html><head><title>SYD OMEGA 91717</title></head></html>",
                )
            return response(url, status=manifest_status, headers=manifest_headers, body=manifest_body)
        return opener

    def test_report_contains_utc_observation_timestamp_and_bounded_timeout(self):
        import datetime

        fetch_calls = []
        def fake_fetch(url, **kwargs):
            fetch_calls.append(kwargs)
            return self.opener_for()(url)

        with patch.object(probe.sys, "argv", ["production-http-evidence.py", "--base-url", "https://example.test", "--json", "--skip-public-edge-feed"]):
            with patch.object(probe, "fetch", side_effect=fake_fetch):
                with patch("builtins.print") as output:
                    self.assertEqual(probe.main(), 0)
        report = json.loads(output.call_args.args[0])
        observed_at = report["observed_at"]
        self.assertTrue(observed_at.endswith("Z"))
        parsed = datetime.datetime.fromisoformat(observed_at.replace("Z", "+00:00"))
        self.assertEqual(parsed.tzinfo, datetime.timezone.utc)
        self.assertTrue(fetch_calls)
        self.assertTrue(all(call["timeout"] == 8.0 for call in fetch_calls))

    def feed_opener(self, payload, *, status=200, content_type="application/json", final_url=None):
        body = json.dumps(payload).encode("utf-8")
        headers = {"content-type": content_type, "cache-control": "public, max-age=300", "access-control-allow-origin": "*"}
        def opener(url):
            return response(final_url or url, status=status, headers=headers, body=body)
        return opener

    def valid_feed_payload(self, fetched_at="2026-11-30T11:55:00Z"):
        return {
            "fetched_at": fetched_at,
            "items": [{
                "title": "OpenAI releases a new research system",
                "url": "https://news.ycombinator.com/item?id=123",
                "points": 100,
                "comments": 25,
                "source": "Hacker News",
                "age_h": 2,
            }],
        }

    def test_live_public_edge_feed_requires_fresh_valid_hn_items(self):
        result = probe.audit_public_edge_feed(
            opener=self.feed_opener(self.valid_feed_payload()),
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertTrue(result["passed"], result["failures"])
        self.assertEqual(result["truth_state"], "LIVE")
        self.assertEqual(result["item_count"], 1)
        self.assertEqual(result["fresh_items_count"], 1)
        self.assertEqual(result["newest_item_age_h"], 2.0)
        self.assertEqual(result["age_seconds"], 300.0)

    def test_empty_but_healthy_public_feed_is_not_mislabeled_live(self):
        result = probe.audit_public_edge_feed(
            opener=self.feed_opener({"fetched_at": "2026-11-30T11:55:00Z", "items": []}),
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertTrue(result["passed"], result["failures"])
        self.assertEqual(result["truth_state"], "UNAVAILABLE")
        self.assertEqual(result["item_count"], 0)

    def test_public_edge_feed_requires_browser_cors(self):
        opener = self.feed_opener(self.valid_feed_payload())
        def without_cors(url):
            status, headers, body, final_url = opener(url)
            headers.pop("access-control-allow-origin", None)
            return status, headers, body, final_url
        result = probe.audit_public_edge_feed(
            opener=without_cors,
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertFalse(result["passed"])
        self.assertIn("feed_cors", {item["name"] for item in result["failures"]})

    def test_old_but_valid_feed_is_partial_not_live(self):
        payload = self.valid_feed_payload()
        payload["items"][0]["age_h"] = 24
        result = probe.audit_public_edge_feed(
            opener=self.feed_opener(payload),
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertTrue(result["passed"], result["failures"])
        self.assertEqual(result["truth_state"], "PARTIAL")
        self.assertEqual(result["fresh_items_count"], 0)
        self.assertEqual(result["newest_item_age_h"], 24.0)

    def test_stale_public_edge_feed_fails_freshness(self):
        result = probe.audit_public_edge_feed(
            opener=self.feed_opener(self.valid_feed_payload("2026-11-30T11:40:00Z")),
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertFalse(result["passed"])
        self.assertEqual(result["truth_state"], "UNAVAILABLE")
        self.assertIn("feed_freshness", {item["name"] for item in result["failures"]})

    def test_invalid_item_url_and_source_fail_closed(self):
        payload = self.valid_feed_payload()
        payload["items"][0]["url"] = "javascript:alert(1)"
        payload["items"][0]["source"] = "Unknown"
        result = probe.audit_public_edge_feed(
            opener=self.feed_opener(payload),
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertFalse(result["passed"])
        self.assertIn("feed_item_schema", {item["name"] for item in result["failures"]})

    def test_public_feed_rejects_boolean_fractional_and_nonfinite_metrics(self):
        payload = self.valid_feed_payload()
        payload["items"][0]["points"] = True
        payload["items"][0]["comments"] = 1.5
        payload["items"][0]["age_h"] = float("nan")
        result = probe.audit_public_edge_feed(
            opener=self.feed_opener(payload),
            now=datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc),
        )
        self.assertFalse(result["passed"])
        failures = {item["detail"] for item in result["failures"]}
        self.assertTrue(any("item_0_points" in detail for detail in failures))
        self.assertTrue(any("item_0_comments" in detail for detail in failures))
        self.assertTrue(any("item_0_age_h" in detail for detail in failures))

    def test_public_feed_rejects_non_json_and_non_200_responses(self):
        now = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)
        non_json = probe.audit_public_edge_feed(
            opener=self.feed_opener(self.valid_feed_payload(), content_type="text/html"),
            now=now,
        )
        self.assertFalse(non_json["passed"])
        self.assertIn("feed_json", {item["name"] for item in non_json["failures"]})
        unavailable = probe.audit_public_edge_feed(
            opener=self.feed_opener({}, status=502),
            now=now,
        )
        self.assertFalse(unavailable["passed"])
        self.assertIn("feed_http", {item["name"] for item in unavailable["failures"]})

    def test_public_feed_rejects_naive_timestamp_and_untrusted_redirect(self):
        now = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)
        naive = probe.audit_public_edge_feed(
            opener=self.feed_opener(self.valid_feed_payload("2026-11-30T11:55:00")),
            now=now,
        )
        self.assertFalse(naive["passed"])
        self.assertIn("feed_freshness", {item["name"] for item in naive["failures"]})
        redirected = probe.audit_public_edge_feed(
            opener=self.feed_opener(self.valid_feed_payload(), final_url="https://untrusted.example/feed"),
            now=now,
        )
        self.assertFalse(redirected["passed"])
        self.assertIn("feed_redirect_host", {item["name"] for item in redirected["failures"]})

    def test_main_includes_public_edge_feed_evidence_by_default(self):
        fetched_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        feed_payload = self.valid_feed_payload(fetched_at)
        calls = []

        def fake_fetch(url, **kwargs):
            calls.append(url)
            if url.endswith("/functions/v1/intel-feed"):
                return response(
                    url,
                    headers={"content-type": "application/json", "access-control-allow-origin": "*"},
                    body=json.dumps(feed_payload).encode("utf-8"),
                )
            return self.opener_for()(url)

        with patch.object(probe.sys, "argv", [
            "production-http-evidence.py", "--base-url", "https://example.test", "--json"
        ]):
            with patch.object(probe, "fetch", side_effect=fake_fetch):
                with patch("builtins.print") as output:
                    self.assertEqual(probe.main(), 0)
        report = json.loads(output.call_args.args[0])
        self.assertEqual(report["public_edge_feeds_checked"], 1)
        self.assertEqual(report["public_edge_feeds"][0]["truth_state"], "LIVE")
        self.assertTrue(any(url.endswith("/functions/v1/intel-feed") for url in calls))

    def test_evidence_metadata_has_source_environment_correlation_and_expiry(self):
        observed = datetime(2026, 11, 30, 21, 0, 0, tzinfo=timezone.utc)
        metadata = probe.build_evidence_metadata(
            ["https://sydomega.com", "https://www.sydomega.com"],
            SHA_A,
            {"GITHUB_RUN_ID": "12345", "GITHUB_RUN_ATTEMPT": "2", "GITHUB_SHA": SHA_A},
            observed,
        )
        self.assertEqual(metadata["source"], "github-actions")
        self.assertEqual(metadata["environment"], "production")
        self.assertEqual(metadata["correlation_id"], "github-actions:12345:2")
        self.assertEqual(metadata["commit_sha"], SHA_A)
        self.assertEqual(metadata["observed_at_utc"], "2026-11-30T21:00:00Z")
        self.assertEqual(metadata["fresh_until_utc"], "2026-12-01T09:00:00Z")
        self.assertEqual(metadata["freshness_state_at_creation"], "FRESH")

    def test_custom_local_probe_is_not_mislabeled_as_production(self):
        observed = datetime(2026, 11, 30, 21, 0, 0, tzinfo=timezone.utc)
        metadata = probe.build_evidence_metadata(
            ["https://example.test"], None, {}, observed
        )
        self.assertEqual(metadata["source"], "local-cli")
        self.assertEqual(metadata["environment"], "custom")
        self.assertIsNone(metadata["workflow_run_id"])
        self.assertTrue(metadata["correlation_id"].startswith("local-cli:"))

    def test_evidence_metadata_rejects_naive_timestamps(self):
        with self.assertRaises(ValueError):
            probe.build_evidence_metadata(
                ["https://sydomega.com"], SHA_A, {}, datetime(2026, 11, 30)
            )

    def test_valid_origin_and_expected_release_pass(self):
        result = probe.audit_origin(
            "https://example.test", expected_sha=SHA_A, opener=self.opener_for()
        )
        self.assertTrue(result["passed"], result["failures"])
        self.assertEqual(result["manifest"]["commit_sha"], SHA_A)

    def test_wrong_html_page_with_http_200_fails_root_identity(self):
        base = self.opener_for()

        def opener(url):
            if url.endswith("/"):
                return response(
                    url,
                    headers=self.root_headers,
                    body=b"<!doctype html><html><head><title>Provider Error</title></head></html>",
                )
            return base(url)

        result = probe.audit_origin("https://example.test", opener=opener)
        self.assertFalse(result["passed"])
        self.assertIn("root_omega_identity", {item["name"] for item in result["failures"]})

    def test_brand_marker_outside_title_does_not_prove_root_identity(self):
        base = self.opener_for()

        def opener(url):
            if url.endswith("/"):
                return response(
                    url,
                    headers=self.root_headers,
                    body=b"<!doctype html><html><head><title>Provider Error</title></head><body>SYD OMEGA 91717</body></html>",
                )
            return base(url)

        result = probe.audit_origin("https://example.test", opener=opener)
        self.assertFalse(result["passed"])
        self.assertIn("root_omega_identity", {item["name"] for item in result["failures"]})

    def test_wrong_html_page_with_http_200_fails_critical_route_identity(self):
        base = self.opener_for()

        def opener(url):
            if url.endswith("/account.html"):
                return response(
                    url,
                    headers={"content-type": "text/html"},
                    body=b"<!doctype html><html><head><title>Wrong Site</title></head></html>",
                )
            return base(url)

        result = probe.audit_origin("https://example.test", opener=opener)
        self.assertFalse(result["passed"])
        self.assertIn(
            "critical_route_account_identity",
            {item["name"] for item in result["failures"]},
        )

    def test_missing_critical_route_fails_even_when_root_is_healthy(self):
        base = self.opener_for()

        def opener(url):
            if url.endswith("/vault.html"):
                return response(
                    url,
                    status=404,
                    headers={"content-type": "text/html"},
                    body=b"<!doctype html><html><head><title>SYD OMEGA 91717</title></head></html>",
                )
            return base(url)

        result = probe.audit_origin("https://example.test", opener=opener)
        self.assertFalse(result["passed"])
        self.assertIn(
            "critical_route_vault_http",
            {item["name"] for item in result["failures"]},
        )

    def test_root_and_route_latency_are_recorded_as_observations(self):
        result = probe.audit_origin(
            "https://example.test", opener=self.opener_for()
        )
        self.assertIsInstance(result["root_latency_ms"], float)
        self.assertEqual(set(result["route_latency_ms"]), set(probe.CRITICAL_ROUTES))

    def test_expected_commit_mismatch_fails(self):
        result = probe.audit_origin(
            "https://example.test", expected_sha=SHA_B, opener=self.opener_for()
        )
        self.assertFalse(result["passed"])
        self.assertIn("expected_release_sha", {item["name"] for item in result["failures"]})

    def test_missing_security_header_fails(self):
        headers = dict(self.root_headers)
        headers.pop("content-security-policy")
        result = probe.audit_origin(
            "https://example.test", opener=self.opener_for(root_headers=headers)
        )
        self.assertFalse(result["passed"])
        self.assertIn("header_content_security_policy", {item["name"] for item in result["failures"]})

    def test_cacheable_release_manifest_fails(self):
        headers = {"content-type": "application/json", "cache-control": "public, max-age=3600"}
        result = probe.audit_origin(
            "https://example.test", opener=self.opener_for(manifest_headers=headers)
        )
        self.assertFalse(result["passed"])
        self.assertIn("manifest_not_cached", {item["name"] for item in result["failures"]})

    def test_invalid_manifest_fails(self):
        result = probe.audit_origin(
            "https://example.test", opener=self.opener_for(manifest_body=b"{broken")
        )
        self.assertFalse(result["passed"])
        self.assertIn("manifest_schema", {item["name"] for item in result["failures"]})

    def test_manifest_transport_error_is_recorded_without_masking_exception(self):
        def opener(url):
            if url.endswith("/"):
                return response(url, headers=self.root_headers, body=b"<!doctype html><html></html>")
            raise URLError("simulated manifest transport failure")

        result = probe.audit_origin("https://example.test", opener=opener)
        self.assertFalse(result["passed"])
        manifest_failure = next(
            item for item in result["failures"] if item["name"] == "manifest_request"
        )
        self.assertIn("URLError", manifest_failure["detail"])

    def test_http_timeout_is_bounded_for_scheduled_probe_budget(self):
        source = (ROOT / "production-http-evidence.py").read_text(encoding="utf-8")
        self.assertIn("timeout: float = 8.0", source)

    def test_transport_uses_verified_tls_and_allowlisted_https_redirects(self):
        source = (ROOT / "production-http-evidence.py").read_text(encoding="utf-8")
        self.assertIn("context=ssl.create_default_context()", source)
        self.assertIn('parsed.scheme != "https"', source)
        self.assertIn("parsed.hostname.lower() not in permitted_hosts", source)
        self.assertIn("raise ValueError(\"too many HTTPS redirects\")", source)

    def test_non_https_origin_is_rejected_without_network(self):
        result = probe.audit_origin("http://example.test", opener=lambda _: self.fail("network must not run"))
        self.assertFalse(result["passed"])
        self.assertEqual(result["failures"][0]["name"], "origin_url")

    def test_redirect_to_unlisted_host_fails(self):
        def opener(url):
            final = "https://untrusted.example/"
            if url.endswith("/"):
                return response(final, headers=self.root_headers, body=b"<!doctype html><html></html>")
            return response(final, headers=self.manifest_headers, body=self.manifest)
        result = probe.audit_origin(
            "https://example.test",
            opener=opener,
            allowed_hosts={"example.test"},
        )
        self.assertFalse(result["passed"])
        names = {item["name"] for item in result["failures"]}
        self.assertIn("redirect_host_allowed", names)
        self.assertIn("manifest_redirect_host_allowed", names)

    def test_unexpected_http_status_fails(self):
        def opener(url):
            if url.endswith("/"):
                return response(url, status=503, headers=self.root_headers, body=b"")
            return response(url, headers=self.manifest_headers, body=self.manifest)
        result = probe.audit_origin("https://example.test", opener=opener)
        self.assertFalse(result["passed"])
        self.assertIn("root_http", {item["name"] for item in result["failures"]})


if __name__ == "__main__":
    unittest.main()
