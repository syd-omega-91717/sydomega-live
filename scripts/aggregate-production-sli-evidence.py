#!/usr/bin/env python3
"""Aggregate retained production HTTP evidence into sampled, non-enforced SLIs.

The tool is offline and read-only. It consumes JSON artifacts downloaded from
production-http-evidence.yml; it never contacts production, reads credentials,
or writes to a database. Sparse six-hour samples are not continuous uptime.
"""

from __future__ import annotations

import argparse
import json
import math
import re
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CATALOG = ROOT / "config" / "monitoring-sli-slo.json"
SOURCE_WORKFLOW = ".github/workflows/production-http-evidence.yml"
PROBE_NAME = "SYD OMEGA 91717 independent production evidence"
EXPECTED_ORIGINS = (
    "https://sydomega.com",
    "https://www.sydomega.com",
    "https://sydomega.pages.dev",
)
CRITICAL_ROUTES = (
    "/account.html",
    "/profile.html",
    "/world.html",
    "/news.html",
    "/media.html",
    "/privacy.html",
    "/terms.html",
    "/vault.html",
)
REQUIRED_HEADER_CHECKS = (
    "header_content_security_policy",
    "header_strict_transport_security",
    "header_x_content_type_options",
    "header_x_frame_options",
    "header_referrer_policy",
)
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
CADENCE_SECONDS = 21_600
FRESHNESS_TTL_SECONDS = 43_200


def parse_utc(value: Any, label: str) -> datetime:
    """Parse a timezone-aware ISO timestamp and normalize it to UTC."""
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label} is missing")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"{label} is not valid ISO-8601") from exc
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError(f"{label} must be timezone-aware")
    if parsed.utcoffset() != timedelta(0):
        raise ValueError(f"{label} must be UTC")
    return parsed.astimezone(timezone.utc)


def canonical_origin(value: Any) -> str:
    """Accept only a bare HTTPS origin without path, query, fragment, or userinfo."""
    if not isinstance(value, str):
        raise ValueError("origin must be a string")
    parsed = urlparse(value)
    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError("origin port is invalid") from exc
    if (
        parsed.scheme != "https"
        or port not in (None, 443)
        or not parsed.hostname
        or parsed.username
        or parsed.password
        or parsed.path not in ("", "/")
        or parsed.params
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError("origin must be a bare HTTPS origin")
    return f"https://{parsed.hostname.lower()}"


def _check_map(result: dict[str, Any]) -> dict[str, bool]:
    checks = result.get("checks")
    if not isinstance(checks, list) or not checks:
        raise ValueError("origin checks must be a non-empty array")
    mapped: dict[str, bool] = {}
    for item in checks:
        if not isinstance(item, dict):
            raise ValueError("check entry must be an object")
        name = item.get("name")
        passed = item.get("passed")
        if not isinstance(name, str) or not name or not isinstance(passed, bool):
            raise ValueError("check entry requires name and boolean passed")
        if name in mapped:
            raise ValueError(f"duplicate check name: {name}")
        mapped[name] = passed
    return mapped


def validate_artifact(
    report: Any,
    filename: str,
    expected_origins: tuple[str, ...] = EXPECTED_ORIGINS,
) -> dict[str, Any]:
    """Validate provenance and normalize one artifact without copying raw payloads."""
    if not isinstance(report, dict):
        raise ValueError("report must be an object")
    if report.get("schema_version") != 1 or report.get("probe") != PROBE_NAME:
        raise ValueError("unsupported production probe schema or identity")
    if report.get("read_only") is not True:
        raise ValueError("report is not explicitly read-only")
    if not isinstance(report.get("passed"), bool):
        raise ValueError("report passed state must be boolean")
    evidence = report.get("evidence")
    if not isinstance(evidence, dict):
        raise ValueError("evidence provenance is missing")
    if evidence.get("source") != "github-actions":
        raise ValueError("only GitHub Actions artifacts are accepted")
    if evidence.get("source_workflow") != SOURCE_WORKFLOW:
        raise ValueError("unexpected evidence workflow")
    if evidence.get("environment") != "production":
        raise ValueError("evidence is not labelled production")
    if evidence.get("freshness_state_at_creation") != "FRESH":
        raise ValueError("evidence was not fresh when created")
    if evidence.get("freshness_ttl_seconds") != FRESHNESS_TTL_SECONDS:
        raise ValueError("unexpected evidence freshness TTL")
    commit_sha = evidence.get("commit_sha")
    if not isinstance(commit_sha, str) or not SHA_RE.fullmatch(commit_sha.lower()):
        raise ValueError("evidence commit SHA is invalid")
    correlation_id = evidence.get("correlation_id")
    if not isinstance(correlation_id, str) or not correlation_id.startswith("github-actions:"):
        raise ValueError("evidence correlation ID is invalid")
    if not evidence.get("workflow_run_id") or not evidence.get("workflow_run_attempt"):
        raise ValueError("workflow run ID and attempt are required")

    observed = parse_utc(evidence.get("observed_at_utc"), "evidence.observed_at_utc")
    fresh_until = parse_utc(evidence.get("fresh_until_utc"), "evidence.fresh_until_utc")
    if abs((fresh_until - observed).total_seconds() - FRESHNESS_TTL_SECONDS) > 1:
        raise ValueError("evidence freshness expiry does not match its TTL")
    report_observed = parse_utc(report.get("observed_at"), "report.observed_at")
    if abs((report_observed - observed).total_seconds()) > 1:
        raise ValueError("report and provenance observation timestamps disagree")

    results = report.get("results")
    if not isinstance(results, list) or not results:
        raise ValueError("origin results are missing")
    normalized_results: dict[str, dict[str, Any]] = {}
    for result in results:
        if not isinstance(result, dict):
            raise ValueError("origin result must be an object")
        origin = canonical_origin(result.get("origin"))
        if origin not in expected_origins:
            raise ValueError("artifact contains an unapproved production origin")
        if origin in normalized_results:
            raise ValueError(f"duplicate origin result: {origin}")
        if not isinstance(result.get("passed"), bool):
            raise ValueError(f"{origin} passed state must be boolean")
        checks = _check_map(result)
        if result["passed"] != all(checks.values()):
            raise ValueError(f"{origin} passed state disagrees with check results")
        manifest = result.get("manifest")
        manifest_sha = None
        if isinstance(manifest, dict):
            candidate_sha = manifest.get("commit_sha")
            if isinstance(candidate_sha, str) and SHA_RE.fullmatch(candidate_sha.lower()):
                manifest_sha = candidate_sha.lower()
        root_latency = result.get("root_latency_ms")
        if root_latency is not None and (
            not isinstance(root_latency, (int, float))
            or isinstance(root_latency, bool)
            or not math.isfinite(root_latency)
            or root_latency < 0
        ):
            raise ValueError(f"{origin} root latency is invalid")
        route_latencies = result.get("route_latency_ms", {})
        if not isinstance(route_latencies, dict):
            raise ValueError(f"{origin} route latency map is invalid")
        for route, latency in route_latencies.items():
            if route not in CRITICAL_ROUTES or not isinstance(latency, (int, float)) or isinstance(latency, bool) or not math.isfinite(latency) or latency < 0:
                raise ValueError(f"{origin} route latency entry is invalid")
        normalized_results[origin] = {
            "passed": result["passed"],
            "checks": checks,
            "manifest_sha": manifest.get("commit_sha") if isinstance(manifest, dict) else None,
            "root_latency_ms": root_latency,
            "route_latency_ms": route_latencies,
        }

    if report.get("origins_checked") != len(normalized_results):
        raise ValueError("origins_checked does not match result count")
    if report["passed"] != all(item["passed"] for item in normalized_results.values()):
        raise ValueError("report passed state disagrees with origin results")

    return {
        "filename": Path(filename).name,
        "observed_at": observed,
        "fresh_until": fresh_until,
        "commit_sha": commit_sha.lower(),
        "correlation_id": correlation_id,
        "results": normalized_results,
    }


def _nearest_rank_p95(values: list[float]) -> float | None:
    if len(values) < 20:
        return None
    ordered = sorted(values)
    index = max(0, math.ceil(0.95 * len(ordered)) - 1)
    return round(ordered[index], 1)



def load_catalog(path: Path = DEFAULT_CATALOG) -> dict[str, Any]:
    """Load and minimally validate the SLI/SLO catalog."""
    catalog = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(catalog, dict) or not isinstance(catalog.get("slis"), list):
        raise ValueError("SLI/SLO catalog must contain a slis array")
    return catalog

def _target(catalog: dict[str, Any], identifier: str) -> dict[str, Any]:
    for item in catalog.get("slis", []):
        if isinstance(item, dict) and item.get("id") == identifier:
            target = item.get("target")
            if isinstance(target, dict):
                return {"state": target.get("state"), "operator": target.get("operator"), "value": target.get("value"), "unit": target.get("unit")}
    return {"state": "UNAVAILABLE", "operator": None, "value": None, "unit": None}


def aggregate(
    input_dir: Path,
    catalog: dict[str, Any],
    now: datetime | None = None,
    window_days: int = 30,
    expected_origins: tuple[str, ...] = EXPECTED_ORIGINS,
) -> dict[str, Any]:
    """Aggregate validated production artifacts into sampled, non-enforced evidence."""
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None or current.utcoffset() != timedelta(0):
        raise ValueError("aggregation time must be timezone-aware UTC")
    if window_days < 1 or window_days > 30:
        raise ValueError("window_days must be between 1 and 30")
    start = current - timedelta(days=window_days)
    expected_slots = math.ceil(window_days * 86_400 / CADENCE_SECONDS)

    files = sorted(input_dir.rglob("*.json")) if input_dir.is_dir() else []
    valid: list[dict[str, Any]] = []
    rejected: list[dict[str, str]] = []
    for path in files:
        try:
            parsed = json.loads(path.read_text(encoding="utf-8"))
            sample = validate_artifact(parsed, path.name, expected_origins)
            if sample["observed_at"] > current + timedelta(minutes=5):
                raise ValueError("artifact observation is in the future")
            if sample["observed_at"] >= start:
                valid.append(sample)
        except (OSError, json.JSONDecodeError, ValueError) as exc:
            rejected.append({"file": path.name, "reason": str(exc)})

    by_correlation: dict[str, dict[str, Any]] = {}
    duplicate_conflicts: list[str] = []
    conflicted_ids: set[str] = set()
    for sample in valid:
        key = sample["correlation_id"]
        if key in conflicted_ids:
            continue
        previous = by_correlation.get(key)
        if previous is None:
            by_correlation[key] = sample
        elif (
            previous["observed_at"] != sample["observed_at"]
            or previous["commit_sha"] != sample["commit_sha"]
            or previous["results"] != sample["results"]
        ):
            duplicate_conflicts.append(key)
            conflicted_ids.add(key)
            by_correlation.pop(key, None)
        # Exact duplicates are intentionally deduplicated.

    samples = sorted(by_correlation.values(), key=lambda item: item["observed_at"])
    latest = samples[-1] if samples else None
    freshness_state = (
        "UNAVAILABLE" if latest is None
        else "FRESH" if current <= latest["fresh_until"]
        else "STALE"
    )
    sample_count = len(samples)
    artifact_coverage_pct = round(min(sample_count / expected_slots, 1.0) * 100, 2) if expected_slots else 0.0

    # Per-origin availability: a completed sample requires root HTTP plus all
    # eight critical route HTTP checks. Missing checks never count as success.
    origin_availability = {}
    for origin in expected_origins:
        completed = 0
        succeeded = 0
        incomplete = 0
        for sample in samples:
            result = sample["results"].get(origin)
            if result is None:
                incomplete += 1
                continue
            checks = result["checks"]
            # A root request exception ends the origin probe early, but it is
            # still an observed failed attempt and must remain in the denominator.
            if "root_request" in checks:
                completed += 1
                continue
            if "root_http" not in checks:
                incomplete += 1
                continue
            route_results = []
            missing_route_attempt = False
            for route in CRITICAL_ROUTES:
                route_id = route.strip("/").removesuffix(".html").replace("-", "_")
                http_name = f"critical_route_{route_id}_http"
                request_name = f"critical_route_{route_id}_request"
                if http_name in checks:
                    route_results.append(checks[http_name])
                elif request_name in checks:
                    route_results.append(False)
                else:
                    missing_route_attempt = True
            if missing_route_attempt:
                incomplete += 1
                continue
            completed += 1
            if checks["root_http"] and all(route_results):
                succeeded += 1
        origin_availability[origin] = {
            "completed_runs": completed,
            "successful_runs": succeeded,
            "incomplete_runs": incomplete,
            "expected_slots": expected_slots,
            "sample_coverage_percent": round(completed / expected_slots * 100, 2) if expected_slots else 0.0,
            "sampled_availability_percent": round(succeeded / completed * 100, 3) if completed else None,
            "interpretation": "sampled evidence only; not continuous uptime",
        }

    minimum_origin_coverage_pct = min(
        (item["sample_coverage_percent"] for item in origin_availability.values()),
        default=0.0,
    )

    # Critical route identity is measured per route and origin, with missing
    # check entries excluded from the denominator and reported as incomplete.
    route_identity = {}
    for origin in expected_origins:
        route_identity[origin] = {}
        for route in CRITICAL_ROUTES:
            route_id = route.strip("/").removesuffix(".html").replace("-", "_")
            name = f"critical_route_{route_id}_identity"
            attempted = passed = 0
            for sample in samples:
                result = sample["results"].get(origin)
                if result and name in result["checks"]:
                    attempted += 1
                    passed += int(result["checks"][name])
            route_identity[origin][route] = {
                "attempted": attempted,
                "expected_slots": expected_slots,
                "coverage_percent": round(attempted / expected_slots * 100, 2) if expected_slots else 0.0,
                "passed": passed,
                "identity_percent": round(passed / attempted * 100, 3) if attempted else None,
            }

    # Release freshness is successful only when every expected origin has a
    # manifest matching the checked-out commit SHA recorded in the artifact.
    manifest_runs = matched_runs = 0
    for sample in samples:
        manifests = [sample["results"].get(origin, {}).get("manifest_sha") for origin in expected_origins]
        if all(manifests):
            manifest_runs += 1
            matched_runs += int(all(sha == sample["commit_sha"] for sha in manifests))
    release_freshness = {
        "valid_manifest_runs": manifest_runs,
        "missing_manifest_runs": sample_count - manifest_runs,
        "matching_runs": matched_runs,
        "parity_percent": round(matched_runs / manifest_runs * 100, 3) if manifest_runs else None,
    }

    # Required headers are checked on the root response for each origin.
    header_runs = header_passes = 0
    for sample in samples:
        for origin in expected_origins:
            result = sample["results"].get(origin)
            if not result:
                continue
            checks = result["checks"]
            if all(name in checks for name in REQUIRED_HEADER_CHECKS):
                header_runs += 1
                header_passes += int(all(checks[name] for name in REQUIRED_HEADER_CHECKS))
    transport_headers = {
        "attempted": header_runs,
        "missing": sample_count * len(expected_origins) - header_runs,
        "passed": header_passes,
        "all_required_headers_percent": round(header_passes / header_runs * 100, 3) if header_runs else None,
    }

    # Latency p95 includes only successful HTTP responses. Fewer than 20
    # observations remains UNAVAILABLE per the catalog policy.
    latency_values: list[float] = []
    for sample in samples:
        for origin in expected_origins:
            result = sample["results"].get(origin)
            if not result:
                continue
            checks = result["checks"]
            if checks.get("root_http") and result["root_latency_ms"] is not None:
                latency_values.append(float(result["root_latency_ms"]))
            for route in CRITICAL_ROUTES:
                route_id = route.strip("/").removesuffix(".html").replace("-", "_")
                if checks.get(f"critical_route_{route_id}_http"):
                    latency = result["route_latency_ms"].get(route)
                    if latency is not None:
                        latency_values.append(float(latency))
    latency = {
        "observation_count": len(latency_values),
        "minimum_observations": 20,
        "p95_ms": _nearest_rank_p95(latency_values),
        "state": "OBSERVED_NOT_ENFORCED" if len(latency_values) >= 20 else "UNAVAILABLE",
    }

    slis = [
        {
            "id": "public_origin_availability",
            "state": "AGGREGATED_NOT_ENFORCED" if any(item["completed_runs"] for item in origin_availability.values()) else "UNAVAILABLE",
            "target": _target(catalog, "public_origin_availability"),
            "by_origin": origin_availability,
        },
        {
            "id": "critical_route_identity",
            "state": "AGGREGATED_NOT_ENFORCED" if any(
                item["attempted"] for routes in route_identity.values() for item in routes.values()
            ) else "UNAVAILABLE",
            "target": _target(catalog, "critical_route_identity"),
            "by_origin_and_route": route_identity,
        },
        {
            "id": "release_freshness",
            "state": "AGGREGATED_NOT_ENFORCED" if manifest_runs else "UNAVAILABLE",
            "target": _target(catalog, "release_freshness"),
            **release_freshness,
        },
        {
            "id": "transport_security_headers",
            "state": "AGGREGATED_NOT_ENFORCED" if header_runs else "UNAVAILABLE",
            "target": _target(catalog, "transport_security_headers"),
            **transport_headers,
        },
        {
            "id": "synthetic_http_latency_p95",
            "state": latency["state"],
            "target": _target(catalog, "synthetic_http_latency_p95"),
            **latency,
        },
    ]

    has_unavailable_sli = any(item["state"] == "UNAVAILABLE" for item in slis)
    if not samples:
        status = "PARTIAL" if rejected or duplicate_conflicts else "UNAVAILABLE"
    elif (
        rejected
        or duplicate_conflicts
        or freshness_state != "FRESH"
        or minimum_origin_coverage_pct < 100
        or has_unavailable_sli
    ):
        status = "PARTIAL"
    else:
        status = "AGGREGATED_NOT_ENFORCED"

    return {
        "audit": "production-sli-evidence-aggregation",
        "status": status,
        "read_only": True,
        "live_services_touched": False,
        "window_days": window_days,
        "window_start_utc": start.isoformat().replace("+00:00", "Z"),
        "window_end_utc": current.isoformat().replace("+00:00", "Z"),
        "expected_cadence_seconds": CADENCE_SECONDS,
        "expected_sample_slots_per_origin": expected_slots,
        "unique_sample_count": sample_count,
        "artifact_sample_coverage_percent": artifact_coverage_pct,
        "minimum_origin_probe_coverage_percent": minimum_origin_coverage_pct,
        "latest_observation_utc": latest["observed_at"].isoformat().replace("+00:00", "Z") if latest else None,
        "latest_evidence_freshness": freshness_state,
        "rejected_artifacts": rejected,
        "duplicate_conflicts": sorted(set(duplicate_conflicts)),
        "slis": slis,
        "limitations": [
            "Six-hour samples are not continuous uptime monitoring.",
            "Proposed targets are not enforced SLOs.",
            "No authenticated journeys, backend denominators, alert acknowledgements, or restore drills are measured here.",
            "Missing artifacts reduce coverage and are never counted as healthy samples.",
        ],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True, help="directory containing downloaded production evidence JSON artifacts")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    parser.add_argument("--window-days", type=int, default=30)
    parser.add_argument("--now", help="UTC ISO timestamp override for deterministic runs")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args(argv)
    try:
        catalog = load_catalog(args.catalog)
        now = parse_utc(args.now, "--now") if args.now else datetime.now(timezone.utc)
        result = aggregate(args.input_dir, catalog, now, args.window_days)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(f"PRODUCTION_SLI_AGGREGATION=FAIL {type(exc).__name__}: {exc}")
        return 1
    if args.json:
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print(
            f"PRODUCTION_SLI_AGGREGATION={result['status']} "
            f"samples={result['unique_sample_count']} "
            f"min_origin_coverage={result['minimum_origin_probe_coverage_percent']}% "
            f"freshness={result['latest_evidence_freshness']}"
        )
        for sli in result["slis"]:
            print(f"  {sli['id']}: {sli['state']}")
        for item in result["rejected_artifacts"]:
            print(f"  REJECTED {item['file']}: {item['reason']}")
        print("LIVE_SERVICES_TOUCHED=NO")
    return 0 if result["status"] == "AGGREGATED_NOT_ENFORCED" else 2


if __name__ == "__main__":
    raise SystemExit(main())
