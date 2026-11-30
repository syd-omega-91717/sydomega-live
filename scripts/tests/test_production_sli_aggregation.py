"""Tests for offline, freshness-aware production SLI aggregation."""
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "aggregate-production-sli-evidence.py"
SPEC = importlib.util.spec_from_file_location("aggregate_production_sli_evidence", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
AGG = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(AGG)
ORIGINS = AGG.EXPECTED_ORIGINS
NOW = datetime(2026, 11, 30, 21, 0, tzinfo=timezone.utc)
SHA = "a" * 40


def stamp(value):
    return value.isoformat(timespec="seconds").replace("+00:00", "Z")


def sample(observed, run_id, failed=None, route_latencies=True):
    results = []
    for origin_index, origin in enumerate(ORIGINS):
        checks = {
            "root_http": True,
            "root_omega_identity": True,
            "header_content_security_policy": True,
            "header_strict_transport_security": True,
            "header_x_content_type_options": True,
            "header_x_frame_options": True,
            "header_referrer_policy": True,
            "manifest_http": True,
            "manifest_redirect_stays_https": True,
            "manifest_redirect_host_allowed": True,
            "manifest_json": True,
            "manifest_not_cached": True,
            "manifest_schema": True,
            "expected_release_sha": True,
        }
        route_times = {}
        for route in AGG.CRITICAL_ROUTES:
            route_id = route.strip("/").removesuffix(".html").replace("-", "_")
            checks[f"critical_route_{route_id}_http"] = True
            checks[f"critical_route_{route_id}_identity"] = True
            if route_latencies:
                route_times[route] = 120.0 + origin_index
        if failed and origin_index == 0:
            checks[failed] = False
        results.append({
            "origin": origin,
            "passed": all(checks.values()),
            "checks": [{"name": name, "passed": passed} for name, passed in checks.items()],
            "manifest": {"commit_sha": SHA, "ref": "main", "source": "cloudflare-pages"},
            "root_latency_ms": 100.0 + origin_index,
            "route_latency_ms": route_times,
        })
    observed_s = stamp(observed)
    return {
        "schema_version": 1,
        "probe": AGG.PROBE_NAME,
        "read_only": True,
        "observed_at": observed_s,
        "origins_checked": len(results),
        "passed": all(item["passed"] for item in results),
        "evidence": {
            "source": "github-actions",
            "source_workflow": AGG.SOURCE_WORKFLOW,
            "environment": "production",
            "observed_at_utc": observed_s,
            "fresh_until_utc": stamp(observed + timedelta(seconds=AGG.FRESHNESS_TTL_SECONDS)),
            "freshness_ttl_seconds": AGG.FRESHNESS_TTL_SECONDS,
            "freshness_state_at_creation": "FRESH",
            "commit_sha": SHA,
            "correlation_id": f"github-actions:{run_id}:1",
            "workflow_run_id": str(run_id),
            "workflow_run_attempt": "1",
        },
        "results": results,
    }


class ProductionSliAggregationTests(unittest.TestCase):
    def write(self, root, name, value):
        path = root / name
        path.write_text(json.dumps(value), encoding="utf-8")

    def aggregate_one(self, report, now=NOW):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.write(root, "sample.json", report)
            return AGG.aggregate(root, AGG.load_catalog(), now)

    def test_samples_aggregate_without_enforcing_proposed_targets(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.write(root, "one.json", sample(NOW - timedelta(hours=1), "1"))
            self.write(root, "two.json", sample(NOW - timedelta(hours=7), "2"))
            result = AGG.aggregate(root, AGG.load_catalog(), NOW)
        self.assertEqual(result["unique_sample_count"], 2)
        self.assertEqual(result["latest_evidence_freshness"], "FRESH")
        self.assertEqual(result["status"], "PARTIAL")
        self.assertFalse(result["live_services_touched"])
        public = next(x for x in result["slis"] if x["id"] == "public_origin_availability")
        self.assertEqual(public["target"]["state"], "PROPOSED")
        self.assertEqual(public["by_origin"][ORIGINS[0]]["sampled_availability_percent"], 100.0)
        latency = next(x for x in result["slis"] if x["id"] == "synthetic_http_latency_p95")
        self.assertGreaterEqual(latency["observation_count"], 20)
        self.assertIsNotNone(latency["p95_ms"])

    def test_failed_http_check_stays_in_denominator(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.write(root, "good.json", sample(NOW - timedelta(hours=1), "1"))
            self.write(root, "bad.json", sample(NOW - timedelta(hours=2), "2", "critical_route_account_http"))
            result = AGG.aggregate(root, AGG.load_catalog(), NOW)
        public = next(x for x in result["slis"] if x["id"] == "public_origin_availability")
        origin = public["by_origin"][ORIGINS[0]]
        self.assertEqual(origin["completed_runs"], 2)
        self.assertEqual(origin["successful_runs"], 1)
        self.assertEqual(origin["sampled_availability_percent"], 50.0)

    def test_root_request_exception_counts_as_completed_failure(self):
        report = sample(NOW - timedelta(hours=1), "root-failure")
        result = report["results"][0]
        result["checks"] = [
            {"name": "origin_url", "passed": True},
            {"name": "root_request", "passed": False},
        ]
        result["passed"] = False
        result["manifest"] = None
        result.pop("root_latency_ms", None)
        result.pop("route_latency_ms", None)
        report["passed"] = False
        aggregate = self.aggregate_one(report)
        public = next(x for x in aggregate["slis"] if x["id"] == "public_origin_availability")
        origin = public["by_origin"][ORIGINS[0]]
        self.assertEqual(origin["completed_runs"], 1)
        self.assertEqual(origin["successful_runs"], 0)
        self.assertEqual(origin["incomplete_runs"], 0)

    def test_route_request_exception_counts_as_completed_failure(self):
        report = sample(NOW - timedelta(hours=1), "route-failure")
        result = report["results"][0]
        result["checks"] = [
            check for check in result["checks"]
            if check["name"] not in {"critical_route_account_http", "critical_route_account_identity"}
        ]
        result["checks"].append({"name": "critical_route_account_request", "passed": False})
        result["passed"] = False
        report["passed"] = False
        aggregate = self.aggregate_one(report)
        public = next(x for x in aggregate["slis"] if x["id"] == "public_origin_availability")
        origin = public["by_origin"][ORIGINS[0]]
        self.assertEqual(origin["completed_runs"], 1)
        self.assertEqual(origin["successful_runs"], 0)
        self.assertEqual(origin["incomplete_runs"], 0)

    def test_missing_samples_reduce_coverage_not_failure_rate(self):
        result = self.aggregate_one(sample(NOW - timedelta(hours=1), "1"))
        self.assertLess(result["minimum_origin_probe_coverage_percent"], 1.0)
        self.assertIn("not continuous uptime", result["slis"][0]["by_origin"][ORIGINS[0]]["interpretation"])

    def test_stale_latest_sample_is_retained_as_history(self):
        result = self.aggregate_one(sample(NOW - timedelta(hours=13), "1"))
        self.assertEqual(result["unique_sample_count"], 1)
        self.assertEqual(result["latest_evidence_freshness"], "STALE")
        self.assertEqual(result["status"], "PARTIAL")

    def test_exact_duplicate_is_deduplicated(self):
        report = sample(NOW - timedelta(hours=1), "same")
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.write(root, "one.json", report)
            self.write(root, "two.json", report)
            result = AGG.aggregate(root, AGG.load_catalog(), NOW)
        self.assertEqual(result["unique_sample_count"], 1)
        self.assertEqual(result["duplicate_conflicts"], [])

    def test_conflicting_duplicate_is_excluded(self):
        first = sample(NOW - timedelta(hours=1), "same")
        second = sample(NOW - timedelta(hours=1), "same")
        second["results"][0]["root_latency_ms"] = 999.0
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.write(root, "one.json", first)
            self.write(root, "two.json", second)
            result = AGG.aggregate(root, AGG.load_catalog(), NOW)
        self.assertEqual(result["unique_sample_count"], 0)
        self.assertEqual(result["status"], "PARTIAL")
        self.assertEqual(result["duplicate_conflicts"], ["github-actions:same:1"])

    def test_manifest_sha_mismatch_is_measured_without_erasing_http_availability(self):
        report = sample(NOW - timedelta(hours=1), "sha-mismatch")
        for result in report["results"]:
            result["manifest"]["commit_sha"] = "b" * 40
            for check in result["checks"]:
                if check["name"] == "expected_release_sha":
                    check["passed"] = False
            result["passed"] = False
        report["passed"] = False
        aggregate = self.aggregate_one(report)
        release = next(x for x in aggregate["slis"] if x["id"] == "release_freshness")
        self.assertEqual(release["valid_manifest_runs"], 1)
        self.assertEqual(release["matching_runs"], 0)
        self.assertEqual(release["parity_percent"], 0.0)
        public = next(x for x in aggregate["slis"] if x["id"] == "public_origin_availability")
        self.assertEqual(public["by_origin"][ORIGINS[0]]["sampled_availability_percent"], 100.0)

    def test_invalid_manifest_does_not_discard_http_evidence(self):
        report = sample(NOW - timedelta(hours=1), "1")
        report["results"][0]["manifest"] = {"commit_sha": "invalid"}
        for item in report["results"]:
            checks = {check["name"]: check["passed"] for check in item["checks"]}
            checks.pop("cross_origin_release_parity", None)
            item["checks"] = [{"name": name, "passed": value} for name, value in checks.items()]
        report["results"][0]["checks"] = [
            {"name": check["name"], "passed": False if check["name"] in {"manifest_schema", "expected_release_sha"} else check["passed"]}
            for check in report["results"][0]["checks"]
        ]
        report["results"][0]["passed"] = False
        report["passed"] = False
        result = self.aggregate_one(report)
        self.assertEqual(result["unique_sample_count"], 1)
        public = next(x for x in result["slis"] if x["id"] == "public_origin_availability")
        self.assertEqual(public["by_origin"][ORIGINS[0]]["sampled_availability_percent"], 100.0)
        release = next(x for x in result["slis"] if x["id"] == "release_freshness")
        self.assertEqual(release["valid_manifest_runs"], 0)
        self.assertEqual(release["missing_manifest_runs"], 1)

    def test_latency_p95_requires_twenty_observations(self):
        result = self.aggregate_one(sample(NOW - timedelta(hours=1), "1", route_latencies=False))
        latency = next(x for x in result["slis"] if x["id"] == "synthetic_http_latency_p95")
        self.assertEqual(latency["observation_count"], 3)
        self.assertIsNone(latency["p95_ms"])
        self.assertEqual(latency["state"], "UNAVAILABLE")

    def test_unapproved_origin_is_rejected(self):
        report = sample(NOW - timedelta(hours=1), "1")
        report["results"][0]["origin"] = "https://unapproved.example"
        result = self.aggregate_one(report)
        self.assertEqual(result["unique_sample_count"], 0)
        self.assertTrue(result["rejected_artifacts"])

    def test_non_default_https_port_is_rejected(self):
        with self.assertRaises(ValueError):
            AGG.canonical_origin("https://sydomega.com:8443")

    def test_future_artifact_is_rejected(self):
        result = self.aggregate_one(sample(NOW + timedelta(hours=1), "1"))
        self.assertEqual(result["unique_sample_count"], 0)
        self.assertIn("future", result["rejected_artifacts"][0]["reason"])

    def test_no_artifacts_is_unavailable_not_zero_percent(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = AGG.aggregate(Path(tmp), AGG.load_catalog(), NOW)
        self.assertEqual(result["status"], "UNAVAILABLE")
        self.assertEqual(result["unique_sample_count"], 0)
        self.assertIsNone(result["latest_observation_utc"])

    def test_unknown_input_fields_are_not_echoed(self):
        report = sample(NOW - timedelta(hours=1), "1")
        report["untrusted_debug"] = "SYNTHETIC_SECRET_SHOULD_NOT_LEAK"
        result = self.aggregate_one(report)
        self.assertNotIn("SYNTHETIC_SECRET_SHOULD_NOT_LEAK", json.dumps(result))
        self.assertFalse(result["live_services_touched"])

    def test_help_is_available(self):
        result = subprocess.run([sys.executable, str(SCRIPT), "--help"], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("read-only", result.stdout)


if __name__ == "__main__":
    unittest.main()
