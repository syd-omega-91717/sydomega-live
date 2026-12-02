import importlib.util
import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "collect_production_slo_evidence",
    ROOT / "collect-production-slo-evidence.py",
)
COLLECTOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(COLLECTOR)

AS_OF = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)
RUN_ID = 123456
SHA = "a" * 40


def probe_artifact(*, run_id=RUN_ID, commit_sha=SHA, attempt="1", observed_at="2026-11-30T11:00:00Z"):
    checks = [
        {"name": "root_http", "passed": True},
        {"name": "root_omega_identity", "passed": True},
    ]
    return {
        "schema_version": 1,
        "observed_at": observed_at,
        "probe": "SYD OMEGA 91717 independent production evidence",
        "read_only": True,
        "evidence": {
            "schema_version": 1,
            "source": "github-actions",
            "source_workflow": ".github/workflows/production-http-evidence.yml",
            "environment": "production",
            "observed_at_utc": observed_at,
            "fresh_until_utc": (
                datetime.fromisoformat(observed_at.replace("Z", "+00:00"))
                + timedelta(seconds=43_200)
            ).isoformat(timespec="seconds").replace("+00:00", "Z"),
            "freshness_ttl_seconds": 43_200,
            "freshness_state_at_creation": "FRESH",
            "correlation_id": f"github-actions:{run_id}:{attempt}",
            "workflow_run_id": str(run_id),
            "workflow_run_attempt": str(attempt),
            "commit_sha": commit_sha,
        },
        "results": [{
            "origin": "https://sydomega.com",
            "passed": True,
            "checks": checks,
            "root_latency_ms": 120.0,
            "route_latency_ms": {},
        }],
    }


class CollectProductionSloEvidenceTests(unittest.TestCase):
    def setUp(self):
        self.run = {
            "databaseId": RUN_ID,
            "createdAt": "2026-11-30T11:05:00Z",
            "status": "completed",
            "conclusion": "success",
            "headSha": SHA,
            "runAttempt": 1,
        }

    def fake_runner(self, payload=None):
        payload = probe_artifact() if payload is None else payload

        def runner(command, **kwargs):
            if command[1:3] == ["run", "list"]:
                return type("Result", (), {
                    "returncode": 0,
                    "stdout": json.dumps([self.run]),
                    "stderr": "",
                })()
            if command[1:4] == ["run", "download", str(RUN_ID)]:
                target = Path(command[command.index("--dir") + 1])
                target.mkdir(parents=True, exist_ok=True)
                (target / "production-http-evidence.json").write_text(
                    json.dumps(payload), encoding="utf-8"
                )
                return type("Result", (), {
                    "returncode": 0,
                    "stdout": "",
                    "stderr": "",
                })()
            self.fail(f"unexpected gh command: {command}")
        return runner

    def test_collect_downloads_only_matching_run_artifact_and_evaluates(self):
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            report = COLLECTOR.collect(
                as_of=AS_OF,
                window_hours=6,
                sample_interval_hours=6,
                max_age_hours=6,
                min_coverage=1.0,
                runner=self.fake_runner(),
            )
        self.assertEqual(report["collection"]["runs_in_window"], 1)
        self.assertEqual(report["collection"]["artifacts_downloaded"], 1)
        self.assertEqual(report["collection"]["artifacts_missing"], 0)
        self.assertFalse(report["collection"]["production_services_touched"])
        self.assertFalse(report["collection"]["telemetry_written"])
        self.assertIn("no cryptographic artifact signature", report["collection"]["artifact_provenance"])
        self.assertEqual(report["origins"]["https://sydomega.com"]["status"], "OBSERVED")

    def test_artifact_run_attempt_must_match_github_run(self):
        payload = probe_artifact(attempt="2")
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            with self.assertRaisesRegex(ValueError, "workflow run attempt does not match"):
                COLLECTOR.collect(
                    as_of=AS_OF,
                    window_hours=6,
                    sample_interval_hours=6,
                    max_age_hours=6,
                    min_coverage=1.0,
                    runner=self.fake_runner(payload),
                )

    def test_artifact_commit_must_match_github_run(self):
        payload = probe_artifact(commit_sha="b" * 40)
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            with self.assertRaisesRegex(ValueError, "commit SHA does not match"):
                COLLECTOR.collect(
                    as_of=AS_OF,
                    window_hours=6,
                    sample_interval_hours=6,
                    max_age_hours=6,
                    min_coverage=1.0,
                    runner=self.fake_runner(payload),
                )

    def test_artifact_run_id_must_match_github_run(self):
        payload = probe_artifact(run_id=RUN_ID + 1)
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            with self.assertRaisesRegex(ValueError, "workflow run ID does not match"):
                COLLECTOR.collect(
                    as_of=AS_OF,
                    window_hours=6,
                    sample_interval_hours=6,
                    max_age_hours=6,
                    min_coverage=1.0,
                    runner=self.fake_runner(payload),
                )

    def test_cancelled_and_incomplete_runs_are_not_selected(self):
        payload = [
            self.run,
            {**self.run, "databaseId": RUN_ID + 1, "status": "in_progress"},
            {**self.run, "databaseId": RUN_ID + 2, "conclusion": "cancelled"},
        ]
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            with patch.object(COLLECTOR, "gh_json", return_value=payload):
                runs = COLLECTOR.list_evidence_runs(
                    datetime(2026, 11, 30, 10, 0, tzinfo=timezone.utc),
                    AS_OF,
                )
        self.assertEqual([item["id"] for item in runs], [RUN_ID])

    def test_missing_artifact_is_reported_but_not_fabricated(self):
        def runner(command, **kwargs):
            if command[1:3] == ["run", "list"]:
                return type("Result", (), {
                    "returncode": 0,
                    "stdout": json.dumps([self.run]),
                    "stderr": "",
                })()
            return type("Result", (), {
                "returncode": 1,
                "stdout": "",
                "stderr": "artifact not found",
            })()
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            with self.assertRaisesRegex(ValueError, "no production HTTP evidence artifacts"):
                COLLECTOR.collect(
                    as_of=AS_OF,
                    window_hours=6,
                    sample_interval_hours=6,
                    max_age_hours=6,
                    min_coverage=1.0,
                    runner=runner,
                )

    def test_missing_gh_cli_fails_closed(self):
        with patch.object(COLLECTOR.shutil, "which", return_value=None):
            with self.assertRaisesRegex(ValueError, "GitHub CLI"):
                COLLECTOR.gh_json(["run", "list"])

    def test_invalid_collection_parameters_fail_before_gh_access(self):
        with patch.object(COLLECTOR.shutil, "which") as which:
            with self.assertRaisesRegex(ValueError, "window, sample interval"):
                COLLECTOR.collect(window_hours=0)
            with self.assertRaisesRegex(ValueError, "minimum coverage"):
                COLLECTOR.collect(min_coverage=0)
            which.assert_not_called()

    def test_timezone_naive_as_of_is_rejected(self):
        with patch.object(COLLECTOR.shutil, "which", return_value="/usr/bin/gh"):
            with self.assertRaisesRegex(ValueError, "timezone"):
                COLLECTOR.collect(
                    as_of=datetime(2026, 11, 30, 12, 0),
                    runner=self.fake_runner(),
                )


if __name__ == "__main__":
    unittest.main()
