#!/usr/bin/env python3
"""Download GitHub Actions probe artifacts with gh and evaluate sampled evidence.

Read-only: uses GitHub CLI to list completed main-branch workflow runs and download
their named artifacts into a temporary directory. It never probes production,
writes telemetry, or prints credentials. Requires an authenticated gh CLI session.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable, Sequence

import importlib.util

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = "syd-omega-91717/sydomega-live"
WORKFLOW = "production-http-evidence.yml"
WORKFLOW_PATH = ".github/workflows/production-http-evidence.yml"
ARTIFACT_PREFIX = "production-http-evidence-"
EVALUATOR_PATH = ROOT / "scripts" / "production-slo-evaluator.py"

SPEC = importlib.util.spec_from_file_location("production_slo_evaluator", EVALUATOR_PATH)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load SLO evaluator: {EVALUATOR_PATH}")
EVALUATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(EVALUATOR)


def parse_timestamp(value: str | None, label: str) -> datetime:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label} must be a timezone-aware ISO-8601 timestamp")
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"{label} is not valid ISO-8601") from exc
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError(f"{label} must include a timezone")
    return parsed.astimezone(timezone.utc)


def gh_json(
    args: list[str],
    *,
    runner: Callable[..., Any] = subprocess.run,
    timeout: int = 90,
) -> Any:
    if not shutil.which("gh"):
        raise ValueError("GitHub CLI (gh) is required and must be available on PATH")
    try:
        result = runner(
            ["gh", *args],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise ValueError("GitHub CLI operation timed out") from exc
    if result.returncode != 0:
        # Do not echo raw CLI output: it may contain account or repository metadata.
        raise ValueError(f"GitHub CLI operation failed with exit code {result.returncode}")
    try:
        return json.loads(result.stdout)
    except json.JSONDecodeError as exc:
        raise ValueError("GitHub CLI returned invalid JSON") from exc


def list_evidence_runs(
    start: datetime,
    end: datetime,
    *,
    runner: Callable[..., Any] = subprocess.run,
) -> list[dict[str, Any]]:
    runs = gh_json(
        [
            "run", "list",
            "--repo", REPOSITORY,
            "--workflow", WORKFLOW,
            "--branch", "main",
            "--limit", "1000",
            "--json", "databaseId,createdAt,status,conclusion,headSha,runAttempt",
        ],
        runner=runner,
    )
    if not isinstance(runs, list):
        raise ValueError("GitHub CLI run list is not an array")
    selected: list[dict[str, Any]] = []
    for run in runs:
        if not isinstance(run, dict) or run.get("status") != "completed":
            continue
        if run.get("conclusion") == "cancelled":
            continue
        run_id = run.get("databaseId")
        head_sha = run.get("headSha")
        attempt = run.get("runAttempt")
        if not isinstance(run_id, int) or isinstance(run_id, bool):
            raise ValueError("GitHub run is missing a numeric databaseId")
        if not isinstance(head_sha, str) or len(head_sha) != 40:
            raise ValueError(f"GitHub run {run_id} has an invalid head SHA")
        if not isinstance(attempt, int) or isinstance(attempt, bool) or attempt < 1:
            raise ValueError(f"GitHub run {run_id} has an invalid run attempt")
        created_at = parse_timestamp(run.get("createdAt"), f"GitHub run {run_id} createdAt")
        if start <= created_at <= end:
            selected.append({
                "id": run_id,
                "created_at": created_at,
                "head_sha": head_sha.lower(),
                "workflow_run_attempt": str(attempt),
                "conclusion": run.get("conclusion"),
            })
    return sorted(selected, key=lambda item: (item["created_at"], item["id"]))


def download_artifact(
    run: dict[str, Any],
    destination: Path,
    *,
    runner: Callable[..., Any] = subprocess.run,
) -> Path | None:
    run_id = run["id"]
    target = destination / str(run_id)
    target.mkdir(parents=True, exist_ok=True)
    if not shutil.which("gh"):
        raise ValueError("GitHub CLI (gh) is required and must be available on PATH")
    try:
        result = runner(
            [
                "gh", "run", "download", str(run_id),
                "--repo", REPOSITORY,
                "--name", f"{ARTIFACT_PREFIX}{run_id}",
                "--dir", str(target),
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=120,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise ValueError(f"artifact download timed out for run {run_id}") from exc
    if result.returncode != 0:
        return None

    candidates = sorted(target.rglob("production-http-evidence.json"))
    if len(candidates) != 1:
        raise ValueError(
            f"run {run_id} artifact must contain exactly one production-http-evidence.json"
        )
    try:
        payload = json.loads(candidates[0].read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError(f"run {run_id} artifact is unreadable or invalid JSON") from exc
    if not isinstance(payload, dict):
        raise ValueError(f"run {run_id} artifact root must be an object")
    evidence = payload.get("evidence")
    if not isinstance(evidence, dict):
        raise ValueError(f"run {run_id} artifact is missing evidence provenance")
    if evidence.get("source") != "github-actions":
        raise ValueError(f"run {run_id} artifact is not marked as GitHub Actions evidence")
    if evidence.get("source_workflow") != WORKFLOW_PATH:
        raise ValueError(f"run {run_id} artifact names an unexpected source workflow")
    if str(evidence.get("workflow_run_id")) != str(run_id):
        raise ValueError(f"run {run_id} artifact workflow run ID does not match")
    if str(evidence.get("workflow_run_attempt")) != run["workflow_run_attempt"]:
        raise ValueError(f"run {run_id} artifact workflow run attempt does not match")
    if str(evidence.get("commit_sha", "")).lower() != run["head_sha"]:
        raise ValueError(f"run {run_id} artifact commit SHA does not match GitHub run")
    return candidates[0]


def collect(
    *,
    as_of: datetime | None = None,
    window_hours: float = EVALUATOR.DEFAULT_WINDOW_HOURS,
    sample_interval_hours: float = EVALUATOR.DEFAULT_SAMPLE_INTERVAL_HOURS,
    max_age_hours: float = EVALUATOR.DEFAULT_MAX_AGE_HOURS,
    min_coverage: float = EVALUATOR.DEFAULT_MIN_COVERAGE,
    runner: Callable[..., Any] = subprocess.run,
) -> dict[str, Any]:
    if window_hours <= 0 or sample_interval_hours <= 0 or max_age_hours <= 0:
        raise ValueError("window, sample interval, and maximum age must be positive")
    if not 0 < min_coverage <= 1:
        raise ValueError("minimum coverage must be greater than 0 and at most 1")
    end = as_of or datetime.now(timezone.utc)
    if end.tzinfo is None or end.utcoffset() is None:
        raise ValueError("evaluation time must include a timezone")
    end = end.astimezone(timezone.utc)
    start = end - timedelta(hours=window_hours)
    runs = list_evidence_runs(start, end, runner=runner)
    if not runs:
        raise ValueError("no completed production HTTP evidence runs found in the requested window")

    with tempfile.TemporaryDirectory(prefix="omega-slo-evidence-") as temporary:
        directory = Path(temporary)
        paths: list[Path] = []
        missing_artifacts: list[int] = []
        for run in runs:
            path = download_artifact(run, directory, runner=runner)
            if path is None:
                missing_artifacts.append(run["id"])
            else:
                paths.append(path)
        if not paths:
            raise ValueError("no production HTTP evidence artifacts could be downloaded")
        report = EVALUATOR.evaluate(
            paths,
            as_of=end,
            window_hours=window_hours,
            sample_interval_hours=sample_interval_hours,
            max_age_hours=max_age_hours,
            min_coverage=min_coverage,
        )
        report["collection"] = {
            "repository": REPOSITORY,
            "workflow": WORKFLOW_PATH,
            "runs_in_window": len(runs),
            "artifacts_downloaded": len(paths),
            "artifacts_missing": len(missing_artifacts),
            "missing_run_ids": missing_artifacts,
            "source": "authenticated GitHub CLI; read-only artifact download",
            "artifact_provenance": "run ID, workflow path, and commit SHA matched; no cryptographic artifact signature is asserted",
            "production_services_touched": False,
            "telemetry_written": False,
        }
        return report


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--window-hours", type=float, default=EVALUATOR.DEFAULT_WINDOW_HOURS)
    parser.add_argument("--sample-interval-hours", type=float, default=EVALUATOR.DEFAULT_SAMPLE_INTERVAL_HOURS)
    parser.add_argument("--max-age-hours", type=float, default=EVALUATOR.DEFAULT_MAX_AGE_HOURS)
    parser.add_argument("--min-coverage", type=float, default=EVALUATOR.DEFAULT_MIN_COVERAGE)
    parser.add_argument("--as-of", help="timezone-aware ISO-8601 evaluation time")
    parser.add_argument("--json", action="store_true", help="emit machine-readable JSON")
    args = parser.parse_args(argv)
    try:
        as_of = parse_timestamp(args.as_of, "--as-of") if args.as_of else None
        report = collect(
            as_of=as_of,
            window_hours=args.window_hours,
            sample_interval_hours=args.sample_interval_hours,
            max_age_hours=args.max_age_hours,
            min_coverage=args.min_coverage,
        )
    except ValueError as exc:
        print(f"PRODUCTION_SLO_COLLECTION_ERROR: {exc}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(report, indent=2, sort_keys=True))
    else:
        print("SYD OMEGA — sampled production evidence")
        print(f"Window: {report['window']['start']} to {report['window']['end']}")
        print(
            f"Runs: {report['collection']['runs_in_window']} "
            f"artifacts: {report['collection']['artifacts_downloaded']} "
            f"missing: {report['collection']['artifacts_missing']}"
        )
        for origin, result in report["origins"].items():
            rate = result["sample_success_rate"]
            rendered = f"{rate:.2%}" if rate is not None else "unavailable"
            print(
                f"{result['status']} {origin} "
                f"samples={result['samples']}/{result['expected_samples']} "
                f"sampled_success={rendered}"
            )
        print("Interpretation: sampled evidence only; not continuous uptime or an SLA.")
        print("Production services touched: no; telemetry written: no")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
