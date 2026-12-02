import importlib.util
import json
import pathlib
import tempfile
import unittest
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "production_slo_evaluator", ROOT / "production-slo-evaluator.py"
)
EVALUATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(EVALUATOR)

AS_OF = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)
ORIGIN = "https://sydomega.com"
ROUTE = "/account.html"


def artifact(observed_at, *, passed=True, route_passed=True, latency=100.0):
    route_id = "account"
    checks = [
        {"name": "root_http", "passed": passed},
        {"name": "root_omega_identity", "passed": passed},
        {"name": f"critical_route_{route_id}_http", "passed": route_passed},
        {"name": f"critical_route_{route_id}_https", "passed": route_passed},
        {"name": f"critical_route_{route_id}_host", "passed": route_passed},
        {"name": f"critical_route_{route_id}_html", "passed": route_passed},
        {"name": f"critical_route_{route_id}_identity", "passed": route_passed},
    ]
    return {
        "schema_version": 1,
        "observed_at": observed_at,
        "probe": EVALUATOR.PROBE_NAME,
        "read_only": True,
        "origins_checked": 1,
        "passed": passed and route_passed,
        "results": [{
            "origin": ORIGIN,
            "passed": passed and route_passed,
            "checks": checks,
            "root_latency_ms": latency,
            "route_latency_ms": {ROUTE: latency + 10},
        }],
    }


class ProductionSloEvidenceTests(unittest.TestCase):
    def write_artifact(self, directory, name, payload):
        path = pathlib.Path(directory) / name
        path.write_text(json.dumps(payload), encoding="utf-8")
        return path

    def test_full_window_reports_observed_sampled_evidence_and_percentiles(self):
        with tempfile.TemporaryDirectory() as tmp:
            paths = []
            for index, timestamp in enumerate((
                "2026-11-29T12:00:00Z",
                "2026-11-29T18:00:00Z",
                "2026-11-30T00:00:00Z",
                "2026-11-30T06:00:00Z",
            )):
                paths.append(self.write_artifact(
                    tmp, f"sample-{index}.json",
                    artifact(timestamp, latency=(index + 1) * 100),
                ))
            result = EVALUATOR.evaluate(
                paths, as_of=AS_OF, window_hours=24,
                sample_interval_hours=6, max_age_hours=24, min_coverage=1.0,
            )
        origin = result["origins"][ORIGIN]
        self.assertEqual(origin["status"], "OBSERVED")
        self.assertEqual(origin["samples"], 4)
        self.assertEqual(origin["sample_success_rate"], 1.0)
        self.assertIsNone(origin["root_latency_ms"]["p50"])
        self.assertIsNone(origin["root_latency_ms"]["p95"])
        self.assertEqual(origin["root_latency_ms"]["minimum_samples"], 20)
        self.assertEqual(origin["critical_routes"][ROUTE]["sample_success_rate"], 1.0)
        self.assertIn("not continuous uptime", result["interpretation"])

    def test_percentiles_are_available_only_at_the_minimum_sample_count(self):
        self.assertIsNone(EVALUATOR.percentile(list(range(1, 20)), 0.50, 20))
        values = list(range(1, 21))
        self.assertEqual(EVALUATOR.percentile(values, 0.50, 20), 10.0)
        self.assertEqual(EVALUATOR.percentile(values, 0.95, 20), 19.0)

    def test_failed_route_is_counted_without_calling_origin_healthy(self):
        with tempfile.TemporaryDirectory() as tmp:
            paths = [
                self.write_artifact(
                    tmp, f"sample-{index}.json",
                    artifact(timestamp, route_passed=index != 3, latency=100),
                )
                for index, timestamp in enumerate((
                    "2026-11-29T12:00:00Z",
                    "2026-11-29T18:00:00Z",
                    "2026-11-30T00:00:00Z",
                    "2026-11-30T06:00:00Z",
                ))
            ]
            result = EVALUATOR.evaluate(
                paths, as_of=AS_OF, window_hours=24,
                sample_interval_hours=6, max_age_hours=24, min_coverage=1.0,
            )
        origin = result["origins"][ORIGIN]
        self.assertEqual(origin["failed_samples"], 1)
        self.assertEqual(origin["sample_success_rate"], 0.75)
        self.assertEqual(origin["critical_routes"][ROUTE]["successful_samples"], 3)

    def test_low_sample_coverage_is_insufficient_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            paths = [
                self.write_artifact(tmp, "one.json", artifact("2026-11-30T00:00:00Z")),
                self.write_artifact(tmp, "two.json", artifact("2026-11-30T06:00:00Z")),
            ]
            result = EVALUATOR.evaluate(
                paths, as_of=AS_OF, window_hours=24,
                sample_interval_hours=6, max_age_hours=24, min_coverage=0.8,
            )
        self.assertEqual(result["origins"][ORIGIN]["status"], "INSUFFICIENT_DATA")

    def test_stale_latest_sample_is_not_reported_as_observed(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = self.write_artifact(
                tmp, "stale.json", artifact("2026-11-29T00:00:00Z")
            )
            result = EVALUATOR.evaluate(
                [path], as_of=AS_OF, window_hours=48,
                sample_interval_hours=6, max_age_hours=24, min_coverage=0.1,
            )
        self.assertEqual(result["origins"][ORIGIN]["status"], "STALE")

    def test_duplicate_origin_timestamp_is_counted_once(self):
        with tempfile.TemporaryDirectory() as tmp:
            paths = [
                self.write_artifact(tmp, "a.json", artifact("2026-11-30T06:00:00Z")),
                self.write_artifact(tmp, "b.json", artifact("2026-11-30T06:00:00Z")),
            ]
            result = EVALUATOR.evaluate(
                paths, as_of=AS_OF, window_hours=24,
                sample_interval_hours=6, max_age_hours=24, min_coverage=0.1,
            )
        self.assertEqual(result["duplicate_origin_samples_ignored"], 1)
        self.assertEqual(result["origins"][ORIGIN]["samples"], 1)

    def test_origin_must_be_a_bare_credential_free_https_origin(self):
        invalid_origins = (
            "http://sydomega.com",
            "https://user:pass@sydomega.com",
            "https://sydomega.com/private/path",
            "https://sydomega.com?debug=1",
            "https://sydomega.com#fragment",
            "https://sydomega.com:8443",
            "https://",
        )
        for origin in invalid_origins:
            with self.subTest(origin=origin), tempfile.TemporaryDirectory() as tmp:
                payload = artifact("2026-11-30T06:00:00Z")
                payload["results"][0]["origin"] = origin
                path = self.write_artifact(tmp, "invalid-origin.json", payload)
                with self.assertRaisesRegex(ValueError, "invalid HTTPS origin"):
                    EVALUATOR.evaluate(
                        [path], as_of=AS_OF, window_hours=24,
                        sample_interval_hours=6, max_age_hours=24,
                    )

    def test_empty_check_evidence_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            payload = artifact("2026-11-30T06:00:00Z")
            payload["results"][0]["checks"] = []
            path = self.write_artifact(tmp, "empty-checks.json", payload)
            with self.assertRaisesRegex(ValueError, "checks do not match the evidence contract"):
                EVALUATOR.evaluate(
                    [path], as_of=AS_OF, window_hours=24,
                    sample_interval_hours=6, max_age_hours=24,
                )

    def test_passed_flag_must_match_all_individual_checks(self):
        with tempfile.TemporaryDirectory() as tmp:
            payload = artifact("2026-11-30T06:00:00Z", route_passed=False)
            payload["results"][0]["passed"] = True
            path = self.write_artifact(tmp, "inconsistent.json", payload)
            with self.assertRaisesRegex(ValueError, "passed flag conflicts with individual checks"):
                EVALUATOR.evaluate(
                    [path], as_of=AS_OF, window_hours=24,
                    sample_interval_hours=6, max_age_hours=24,
                )

    def test_duplicate_check_names_are_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            payload = artifact("2026-11-30T06:00:00Z")
            payload["results"][0]["checks"].append(
                dict(payload["results"][0]["checks"][0])
            )
            path = self.write_artifact(tmp, "duplicate-check.json", payload)
            with self.assertRaisesRegex(ValueError, "duplicate check names"):
                EVALUATOR.evaluate(
                    [path], as_of=AS_OF, window_hours=24,
                    sample_interval_hours=6, max_age_hours=24,
                )

    def test_conflicting_duplicate_origin_timestamp_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            good = self.write_artifact(
                tmp, "good.json", artifact("2026-11-30T06:00:00Z")
            )
            failed = self.write_artifact(
                tmp, "failed.json",
                artifact("2026-11-30T06:00:00Z", route_passed=False),
            )
            with self.assertRaisesRegex(ValueError, "conflicting duplicate sample"):
                EVALUATOR.evaluate(
                    [good, failed], as_of=AS_OF, window_hours=24,
                    sample_interval_hours=6, max_age_hours=24,
                )

    def test_samples_outside_window_are_ignored(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = self.write_artifact(
                tmp, "old.json", artifact("2026-11-20T00:00:00Z")
            )
            result = EVALUATOR.evaluate(
                [path], as_of=AS_OF, window_hours=24,
                sample_interval_hours=6, max_age_hours=24,
            )
        self.assertEqual(result["ignored_outside_window_origin_samples"], 1)
        self.assertEqual(result["origins"], {})

    def test_naive_timestamp_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = self.write_artifact(
                tmp, "naive.json", artifact("2026-11-30T06:00:00")
            )
            with self.assertRaisesRegex(ValueError, "must include a timezone"):
                EVALUATOR.evaluate([path], as_of=AS_OF)

    def test_failed_route_request_is_counted_without_latency(self):
        with tempfile.TemporaryDirectory() as tmp:
            payload = artifact("2026-11-30T06:00:00Z", passed=False)
            result = payload["results"][0]
            result["checks"] = [
                item for item in result["checks"]
                if not item["name"].startswith("critical_route_account_")
            ]
            result["checks"].append({
                "name": "critical_route_account_request",
                "passed": False,
            })
            result["route_latency_ms"] = {}
            path = self.write_artifact(tmp, "request-failure.json", payload)
            report = EVALUATOR.evaluate(
                [path], as_of=AS_OF, window_hours=24,
                sample_interval_hours=6, max_age_hours=24, min_coverage=0.1,
            )
        route = report["origins"][ORIGIN]["critical_routes"][ROUTE]
        self.assertEqual(route["samples"], 1)
        self.assertEqual(route["successful_samples"], 0)
        self.assertIsNone(route["latency_ms"]["p95"])

    def test_naive_evaluation_time_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "evaluation time must include a timezone"):
            EVALUATOR.evaluate(
                [pathlib.Path("unused.json")],
                as_of=datetime(2026, 11, 30, 12, 0),
            )

    def test_invalid_probe_contract_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            payload = artifact("2026-11-30T06:00:00Z")
            payload["read_only"] = False
            path = self.write_artifact(tmp, "invalid.json", payload)
            with self.assertRaisesRegex(ValueError, "unsupported or untrusted"):
                EVALUATOR.evaluate([path], as_of=AS_OF)

    def test_invalid_thresholds_fail_closed(self):
        with self.assertRaisesRegex(ValueError, "minimum coverage"):
            EVALUATOR.evaluate(
                [pathlib.Path("unused.json")], as_of=AS_OF, min_coverage=0
            )


if __name__ == "__main__":
    unittest.main()
