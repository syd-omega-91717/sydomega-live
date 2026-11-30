#!/usr/bin/env python3
"""Aggregate downloaded, read-only production probe artifacts without inventing uptime.

The evaluator computes sampled evidence ratios and latency distributions. It does
not claim continuous availability, apply an approved SLO target, write telemetry,
or connect to production services.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

PROBE_NAME = "SYD OMEGA 91717 independent production evidence"
DEFAULT_WINDOW_HOURS = 720
DEFAULT_SAMPLE_INTERVAL_HOURS = 6
DEFAULT_MAX_AGE_HOURS = 24
DEFAULT_MIN_COVERAGE = 0.8


def parse_timestamp(value: Any, source: str) -> datetime:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{source}: observed_at is missing")
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"{source}: observed_at is not valid ISO-8601") from exc
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError(f"{source}: observed_at must include a timezone")
    return parsed.astimezone(timezone.utc)


def percentile(values: list[float], quantile: float) -> float | None:
    if not values:
        return None
    ordered = sorted(values)
    index = max(0, math.ceil(quantile * len(ordered)) - 1)
    return round(ordered[index], 1)


def numeric(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value >= 0


def load_artifact(path: Path) -> tuple[datetime, list[dict[str, Any]]]:
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError(f"{path}: unable to read valid JSON") from exc
    if not isinstance(payload, dict):
        raise ValueError(f"{path}: report root must be an object")
    if payload.get("schema_version") != 1 or payload.get("probe") != PROBE_NAME or payload.get("read_only") is not True:
        raise ValueError(f"{path}: unsupported or untrusted probe report contract")
    observed_at = parse_timestamp(payload.get("observed_at"), str(path))
    results = payload.get("results")
    if not isinstance(results, list) or not results:
        raise ValueError(f"{path}: results must be a non-empty array")
    validated: list[dict[str, Any]] = []
    for index, result in enumerate(results):
        label = f"{path}: results[{index}]"
        if not isinstance(result, dict):
            raise ValueError(f"{label} must be an object")
        origin = result.get("origin")
        if not isinstance(origin, str):
            raise ValueError(f"{label} has an invalid HTTPS origin")
        try:
            parsed_origin = urlsplit(origin)
            valid_origin = (
                parsed_origin.scheme == "https"
                and bool(parsed_origin.hostname)
                and parsed_origin.username is None
                and parsed_origin.password is None
                and parsed_origin.path in ("", "/")
                and not parsed_origin.query
                and not parsed_origin.fragment
                and parsed_origin.port in (None, 443)
            )
        except ValueError:
            valid_origin = False
        if not valid_origin:
            raise ValueError(f"{label} has an invalid HTTPS origin")
        if not isinstance(result.get("passed"), bool):
            raise ValueError(f"{label} passed must be boolean")
        checks = result.get("checks")
        if not isinstance(checks, list) or not checks or any(
            not isinstance(item, dict)
            or not isinstance(item.get("name"), str)
            or not item.get("name").strip()
            or not isinstance(item.get("passed"), bool)
            for item in checks
        ):
            raise ValueError(f"{label} checks do not match the evidence contract")
        check_names = [item["name"] for item in checks]
        if len(check_names) != len(set(check_names)):
            raise ValueError(f"{label} contains duplicate check names")
        if result["passed"] != all(item["passed"] for item in checks):
            raise ValueError(f"{label} passed flag conflicts with individual checks")
        root_latency = result.get("root_latency_ms")
        if root_latency is not None and not numeric(root_latency):
            raise ValueError(f"{label} root_latency_ms must be a non-negative number")
        route_latency = result.get("route_latency_ms", {})
        if not isinstance(route_latency, dict) or any(
            not isinstance(route, str) or not numeric(value)
            for route, value in route_latency.items()
        ):
            raise ValueError(f"{label} route_latency_ms is invalid")
        validated.append(result)
    return observed_at, validated


def evaluate(
    paths: list[Path],
    *,
    as_of: datetime | None = None,
    window_hours: float = DEFAULT_WINDOW_HOURS,
    sample_interval_hours: float = DEFAULT_SAMPLE_INTERVAL_HOURS,
    max_age_hours: float = DEFAULT_MAX_AGE_HOURS,
    min_coverage: float = DEFAULT_MIN_COVERAGE,
) -> dict[str, Any]:
    if not paths:
        raise ValueError("at least one production probe artifact is required")
    if window_hours <= 0 or sample_interval_hours <= 0 or max_age_hours <= 0:
        raise ValueError("window, sample interval, and maximum age must be positive")
    if not 0 < min_coverage <= 1:
        raise ValueError("minimum coverage must be greater than 0 and at most 1")
    selected_as_of = as_of or datetime.now(timezone.utc)
    if selected_as_of.tzinfo is None or selected_as_of.utcoffset() is None:
        raise ValueError("evaluation time must include a timezone")
    end = selected_as_of.astimezone(timezone.utc)
    start = end - timedelta(hours=window_hours)
    expected_samples = math.ceil(window_hours / sample_interval_hours)
    required_samples = math.ceil(expected_samples * min_coverage)

    samples: dict[str, dict[str, dict[str, Any]]] = defaultdict(dict)
    ignored_outside_window = 0
    duplicate_samples = 0
    for path in paths:
        observed_at, results = load_artifact(path)
        if observed_at > end or observed_at < start:
            ignored_outside_window += len(results)
            continue
        timestamp_key = observed_at.isoformat()
        for result in results:
            origin = result["origin"]
            candidate = {
                "observed_at": observed_at,
                "passed": result["passed"],
                "checks": {item["name"]: item["passed"] for item in result["checks"]},
                "root_latency_ms": result.get("root_latency_ms"),
                "route_latency_ms": result.get("route_latency_ms", {}),
                "failure_names": sorted({
                    item["name"] for item in result["checks"] if not item["passed"]
                }),
            }
            existing = samples[origin].get(timestamp_key)
            if existing is not None:
                if any(
                    existing[key] != candidate[key]
                    for key in ("passed", "checks", "root_latency_ms", "route_latency_ms", "failure_names")
                ):
                    raise ValueError(
                        f"{path}: conflicting duplicate sample for {origin} at {timestamp_key}"
                    )
                duplicate_samples += 1
                continue
            samples[origin][timestamp_key] = candidate

    origins: dict[str, Any] = {}
    for origin, indexed in sorted(samples.items()):
        records = sorted(indexed.values(), key=lambda item: item["observed_at"])
        count = len(records)
        coverage = min(count / expected_samples, 1.0)
        newest = records[-1]["observed_at"] if records else None
        if not records:
            status = "NO_DATA"
        elif newest < end - timedelta(hours=max_age_hours):
            status = "STALE"
        elif count < required_samples:
            status = "INSUFFICIENT_DATA"
        else:
            status = "OBSERVED"

        root_latencies = [
            float(item["root_latency_ms"])
            for item in records
            if item["root_latency_ms"] is not None
        ]
        route_names = {
            route for item in records for route in item["route_latency_ms"]
        }
        # Include failed requests even when no latency could be measured.
        for item in records:
            for check_name in item["checks"]:
                if not check_name.startswith("critical_route_"):
                    continue
                suffix = next((
                    value for value in ("_request", "_http", "_https", "_host", "_html", "_identity")
                    if check_name.endswith(value)
                ), None)
                if suffix:
                    route_id = check_name[len("critical_route_"):-len(suffix)]
                    route_names.add("/" + route_id.replace("_", "-") + ".html")
        routes: dict[str, Any] = {}
        for route in sorted(route_names):
            route_id = route.strip("/").removesuffix(".html").replace("-", "_")
            required_checks = (
                f"critical_route_{route_id}_http",
                f"critical_route_{route_id}_https",
                f"critical_route_{route_id}_host",
                f"critical_route_{route_id}_html",
                f"critical_route_{route_id}_identity",
            )
            request_check = f"critical_route_{route_id}_request"
            observed = [
                item for item in records
                if request_check in item["checks"]
                or any(name in item["checks"] for name in required_checks)
            ]
            complete = [
                item for item in observed
                if request_check not in item["checks"]
                and all(item["checks"].get(name) is True for name in required_checks)
            ]
            latencies = [
                float(item["route_latency_ms"][route])
                for item in records
                if route in item["route_latency_ms"]
            ]
            routes[route] = {
                "status": "OBSERVED" if observed else "NOT_COLLECTED",
                "samples": len(observed),
                "successful_samples": len(complete),
                "sample_success_rate": round(len(complete) / len(observed), 4) if observed else None,
                "latency_ms": {
                    "p50": percentile(latencies, 0.50),
                    "p95": percentile(latencies, 0.95),
                    "max": round(max(latencies), 1) if latencies else None,
                },
            }

        failure_counts: dict[str, int] = defaultdict(int)
        for record in records:
            for name in record["failure_names"]:
                failure_counts[name] += 1
        passed_count = sum(1 for item in records if item["passed"])
        origins[origin] = {
            "status": status,
            "samples": count,
            "expected_samples": expected_samples,
            "required_samples_for_observation": required_samples,
            "coverage_ratio": round(coverage, 4),
            "successful_samples": passed_count,
            "failed_samples": count - passed_count,
            "sample_success_rate": round(passed_count / count, 4) if count else None,
            "newest_observed_at": newest.isoformat().replace("+00:00", "Z") if newest else None,
            "root_latency_ms": {
                "p50": percentile(root_latencies, 0.50),
                "p95": percentile(root_latencies, 0.95),
                "max": round(max(root_latencies), 1) if root_latencies else None,
            },
            "routes": routes,
            "failure_check_counts": dict(sorted(failure_counts.items())),
        }

    return {
        "schema_version": 1,
        "evaluation": "SYD OMEGA sampled production probe evidence",
        "read_only": True,
        "interpretation": "sampled probe success is not continuous uptime, an SLA, or a platform-wide health claim",
        "window": {
            "start": start.isoformat().replace("+00:00", "Z"),
            "end": end.isoformat().replace("+00:00", "Z"),
            "hours": window_hours,
            "sample_interval_hours": sample_interval_hours,
            "max_age_hours": max_age_hours,
            "minimum_coverage_ratio": min_coverage,
        },
        "expected_samples_per_origin": expected_samples,
        "ignored_outside_window_origin_samples": ignored_outside_window,
        "duplicate_origin_samples_ignored": duplicate_samples,
        "origins": origins,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("artifacts", nargs="+", type=Path, help="downloaded production-http-evidence JSON artifacts")
    parser.add_argument("--window-hours", type=float, default=DEFAULT_WINDOW_HOURS)
    parser.add_argument("--sample-interval-hours", type=float, default=DEFAULT_SAMPLE_INTERVAL_HOURS)
    parser.add_argument("--max-age-hours", type=float, default=DEFAULT_MAX_AGE_HOURS)
    parser.add_argument("--min-coverage", type=float, default=DEFAULT_MIN_COVERAGE)
    parser.add_argument("--as-of", help="timezone-aware ISO-8601 evaluation time (for reproducible audits)")
    parser.add_argument("--json", action="store_true", help="emit machine-readable JSON")
    args = parser.parse_args(argv)
    try:
        as_of = parse_timestamp(args.as_of, "--as-of") if args.as_of else None
        report = evaluate(
            args.artifacts,
            as_of=as_of,
            window_hours=args.window_hours,
            sample_interval_hours=args.sample_interval_hours,
            max_age_hours=args.max_age_hours,
            min_coverage=args.min_coverage,
        )
    except ValueError as exc:
        print(f"PRODUCTION_SLO_EVIDENCE_ERROR: {exc}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(report, indent=2, sort_keys=True))
    else:
        for origin, data in report["origins"].items():
            rate = data["sample_success_rate"]
            rendered_rate = f"{rate:.2%}" if rate is not None else "unavailable"
            print(
                f"{data['status']} {origin} samples={data['samples']}/"
                f"{data['expected_samples']} sampled_success={rendered_rate}"
            )
        print(
            "SAMPLED_EVIDENCE_ONLY — not continuous uptime, an SLA, "
            "or a platform-wide health claim"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
