#!/usr/bin/env python3
"""Aggregate downloaded production probe artifacts without inventing uptime.

The evaluator computes sampled evidence ratios and latency distributions. It
validates production provenance, does not claim continuous availability, does
not enforce proposed SLO targets, and never connects to production services.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CATALOG = ROOT / "config" / "monitoring-sli-slo.json"
PROBE_NAME = "SYD OMEGA 91717 independent production evidence"
SOURCE_WORKFLOW = ".github/workflows/production-http-evidence.yml"
DEFAULT_WINDOW_HOURS = 720
DEFAULT_SAMPLE_INTERVAL_HOURS = 6
DEFAULT_MAX_AGE_HOURS = 12
DEFAULT_MIN_PERCENTILE_SAMPLES = 20
DEFAULT_MIN_COVERAGE = 0.8
FRESHNESS_TTL_SECONDS = 43_200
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


def parse_timestamp(value: Any, source: str, *, require_utc: bool = False) -> datetime:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{source}: timestamp is missing")
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"{source}: timestamp is not valid ISO-8601") from exc
    if parsed.tzinfo is None or parsed.utcoffset() is None:
        raise ValueError(f"{source}: timestamp must include a timezone")
    if require_utc and parsed.utcoffset() != timedelta(0):
        raise ValueError(f"{source}: timestamp must be UTC")
    return parsed.astimezone(timezone.utc)


def canonical_origin(value: Any, source: str) -> str:
    if not isinstance(value, str):
        raise ValueError(f"{source}: origin must be a string")
    from urllib.parse import urlparse

    parsed = urlparse(value)
    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError(f"{source}: origin port is invalid") from exc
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
        raise ValueError(f"{source}: origin must be a bare approved HTTPS origin")
    origin = f"https://{parsed.hostname.lower()}"
    if origin not in EXPECTED_ORIGINS:
        raise ValueError(f"{source}: origin is not in the production allowlist")
    return origin


def percentile(values: list[float], quantile: float, *, min_samples: int = 1) -> float | None:
    if len(values) < min_samples:
def percentile(
    values: list[float],
    quantile: float,
    minimum_samples: int = DEFAULT_MIN_PERCENTILE_SAMPLES,
) -> float | None:
    if len(values) < minimum_samples:
        return None
    ordered = sorted(values)
    index = max(0, math.ceil(quantile * len(ordered)) - 1)
    return round(ordered[index], 1)


def numeric(value: Any) -> bool:
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
        and value >= 0
    )


def load_artifact(path: Path) -> tuple[datetime, list[dict[str, Any]], dict[str, Any]]:
def load_artifact(
    path: Path,
    *,
    legacy_max_age_hours: float = DEFAULT_MAX_AGE_HOURS,
) -> tuple[datetime, list[dict[str, Any]], dict[str, Any]]:
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError(f"{path}: unable to read valid JSON") from exc
    if not isinstance(payload, dict):
        raise ValueError(f"{path}: report root must be an object")
    if (
        type(payload.get("schema_version")) is not int
        or payload.get("schema_version") != 1
        or payload.get("probe") != PROBE_NAME
        or payload.get("read_only") is not True
    ):
        raise ValueError(f"{path}: unsupported or untrusted probe report contract")
    if not isinstance(payload.get("passed"), bool):
        raise ValueError(f"{path}: report passed state must be boolean")

    observed_at = parse_timestamp(payload.get("observed_at"), str(path), require_utc=True)
    evidence = payload.get("evidence")
    if not isinstance(evidence, dict):
        raise ValueError(f"{path}: production evidence provenance is missing")
    if (
        evidence.get("source") != "github-actions"
        or evidence.get("source_workflow") != SOURCE_WORKFLOW
        or evidence.get("environment") != "production"
        or evidence.get("freshness_state_at_creation") != "FRESH"
        or evidence.get("freshness_ttl_seconds") != FRESHNESS_TTL_SECONDS
    ):
        raise ValueError(f"{path}: evidence provenance or freshness contract is invalid")

    evidence_observed = parse_timestamp(
        evidence.get("observed_at_utc"), f"{path}: evidence.observed_at_utc", require_utc=True
    )
    fresh_until = parse_timestamp(
        evidence.get("fresh_until_utc"), f"{path}: evidence.fresh_until_utc", require_utc=True
    )
    if abs((evidence_observed - observed_at).total_seconds()) > 1:
        raise ValueError(f"{path}: report and evidence observation timestamps disagree")
    if abs((fresh_until - evidence_observed).total_seconds() - FRESHNESS_TTL_SECONDS) > 1:
        raise ValueError(f"{path}: evidence freshness expiry does not match its TTL")

    commit_sha = evidence.get("commit_sha")
    if not isinstance(commit_sha, str) or not SHA_RE.fullmatch(commit_sha.lower()):
        raise ValueError(f"{path}: evidence commit SHA is invalid")
    correlation_id = evidence.get("correlation_id")
    if not isinstance(correlation_id, str) or not correlation_id.startswith("github-actions:"):
        raise ValueError(f"{path}: evidence correlation ID is invalid")
    if not evidence.get("workflow_run_id") or not evidence.get("workflow_run_attempt"):
        raise ValueError(f"{path}: workflow run ID and attempt are required")
    observed_at = parse_timestamp(payload.get("observed_at"), str(path))
    evidence = payload.get("evidence")
    if evidence is None:
        # Older retained artifacts predate the provenance envelope. Keep them
        # usable, but apply the explicit legacy age fallback and label them.
        evidence_metadata = {
            "fresh_until": observed_at + timedelta(hours=legacy_max_age_hours),
            "source": "legacy-artifact",
            "environment": "legacy-unknown",
            "correlation_id": None,
            "commit_sha": None,
            "freshness_ttl_seconds": int(legacy_max_age_hours * 3600),
            "metadata_status": "LEGACY_FALLBACK",
        }
    else:
        if not isinstance(evidence, dict) or evidence.get("schema_version") != 1:
            raise ValueError(f"{path}: evidence provenance envelope is invalid")
        evidence_observed = parse_timestamp(evidence.get("observed_at_utc"), f"{path}: evidence.observed_at_utc")
        fresh_until = parse_timestamp(evidence.get("fresh_until_utc"), f"{path}: evidence.fresh_until_utc")
        ttl = evidence.get("freshness_ttl_seconds")
        if not isinstance(ttl, int) or isinstance(ttl, bool) or ttl <= 0:
            raise ValueError(f"{path}: evidence freshness_ttl_seconds must be a positive integer")
        if abs((evidence_observed - observed_at).total_seconds()) > 1.5:
            raise ValueError(f"{path}: evidence timestamp does not match the probe timestamp")
        if abs((fresh_until - evidence_observed).total_seconds() - ttl) > 1.5:
            raise ValueError(f"{path}: evidence freshness expiry does not match its TTL")
        if fresh_until <= evidence_observed or evidence.get("freshness_state_at_creation") != "FRESH":
            raise ValueError(f"{path}: evidence freshness state is invalid")
        source = evidence.get("source")
        environment = evidence.get("environment")
        correlation_id = evidence.get("correlation_id")
        if source not in {"github-actions", "local-cli"}:
            raise ValueError(f"{path}: evidence source is unsupported")
        if environment != "production":
            raise ValueError(f"{path}: custom-environment evidence cannot enter production SLO evaluation")
        if not isinstance(correlation_id, str) or not correlation_id.strip():
            raise ValueError(f"{path}: evidence correlation_id is required")
        run_id = evidence.get("workflow_run_id")
        attempt = evidence.get("workflow_run_attempt")
        if source == "github-actions":
            if evidence.get("source_workflow") != ".github/workflows/production-http-evidence.yml":
                raise ValueError(f"{path}: evidence source workflow is invalid")
            if not isinstance(run_id, str) or not run_id or not isinstance(attempt, str) or not attempt:
                raise ValueError(f"{path}: GitHub Actions evidence requires run ID and attempt")
            if correlation_id != f"github-actions:{run_id}:{attempt}":
                raise ValueError(f"{path}: evidence correlation_id does not match the workflow run")
        elif not correlation_id.startswith("local-cli:") or run_id is not None or attempt is not None:
            raise ValueError(f"{path}: local evidence correlation metadata is invalid")
        commit_sha = evidence.get("commit_sha")
        if commit_sha is not None and (
            not isinstance(commit_sha, str) or not re.fullmatch(r"[a-fA-F0-9]{40}", commit_sha)
        ):
            raise ValueError(f"{path}: evidence commit_sha must be a 40-character SHA")
        evidence_metadata = {
            "fresh_until": fresh_until,
            "source": source,
            "environment": environment,
            "correlation_id": correlation_id,
            "commit_sha": commit_sha,
            "freshness_ttl_seconds": ttl,
            "metadata_status": "VALIDATED",
        }

    results = payload.get("results")
    if not isinstance(results, list) or not results:
        raise ValueError(f"{path}: results must be a non-empty array")
    if payload.get("origins_checked") != len(results):
        raise ValueError(f"{path}: origins_checked does not match result count")

    validated: list[dict[str, Any]] = []
    seen_origins: set[str] = set()
    for index, result in enumerate(results):
        label = f"{path}: results[{index}]"
        if not isinstance(result, dict):
            raise ValueError(f"{label} must be an object")
        origin = canonical_origin(result.get("origin"), label)
        if origin in seen_origins:
            raise ValueError(f"{label} duplicates an origin")
        seen_origins.add(origin)
        if not isinstance(result.get("passed"), bool):
            raise ValueError(f"{label} passed must be boolean")
        checks = result.get("checks")
        if not isinstance(checks, list) or not checks:
            raise ValueError(f"{label} checks must be a non-empty array")
        check_map: dict[str, bool] = {}
        for item in checks:
            if (
                not isinstance(item, dict)
                or not isinstance(item.get("name"), str)
                or not item.get("name")
                or not isinstance(item.get("passed"), bool)
            ):
                raise ValueError(f"{label} checks do not match the evidence contract")
            name = item["name"]
            if name in check_map:
                raise ValueError(f"{label} contains duplicate check name: {name}")
            check_map[name] = item["passed"]
        if result["passed"] != all(check_map.values()):
            raise ValueError(f"{label} passed state disagrees with its checks")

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

        manifest = result.get("manifest")
        manifest_sha = None
        if isinstance(manifest, dict):
            candidate_sha = manifest.get("commit_sha")
            if isinstance(candidate_sha, str) and SHA_RE.fullmatch(candidate_sha.lower()):
                manifest_sha = candidate_sha.lower()

        validated.append({
            "origin": origin,
            "passed": result["passed"],
            "checks": check_map,
            "root_latency_ms": root_latency,
            "route_latency_ms": route_latency,
            "manifest_sha": manifest_sha,
            "failure_names": sorted(name for name, passed in check_map.items() if not passed),
        })

    if payload["passed"] != all(item["passed"] for item in validated):
        raise ValueError(f"{path}: report passed state disagrees with origin results")

    provenance = {
        "commit_sha": commit_sha.lower(),
        "correlation_id": correlation_id,
        "fresh_until": fresh_until,
    }
    return observed_at, validated, provenance


def load_catalog(path: Path = DEFAULT_CATALOG) -> dict[str, Any]:
    try:
        catalog = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"unable to load SLI/SLO catalog: {path}") from exc
    if not isinstance(catalog, dict) or not isinstance(catalog.get("slis"), list):
        raise ValueError("SLI/SLO catalog must contain a slis array")
    return catalog


def target_for(catalog: dict[str, Any], identifier: str) -> dict[str, Any]:
    for item in catalog.get("slis", []):
        if isinstance(item, dict) and item.get("id") == identifier:
            target = item.get("target")
            if isinstance(target, dict):
                return {
                    "state": target.get("state"),
                    "operator": target.get("operator"),
                    "value": target.get("value"),
                    "unit": target.get("unit"),
                }
    return {"state": "UNAVAILABLE", "operator": None, "value": None, "unit": None}


def _route_id(route: str) -> str:
    return route.strip("/").removesuffix(".html").replace("-", "_")


def _availability_attempt(checks: dict[str, bool]) -> tuple[bool, bool]:
    """Return (completed, successful); request exceptions count as failed attempts."""
    if "root_request" in checks:
        return True, False
    if "root_http" not in checks:
        return False, False
    route_results = []
    for route in CRITICAL_ROUTES:
        route_id = _route_id(route)
        http_name = f"critical_route_{route_id}_http"
        request_name = f"critical_route_{route_id}_request"
        if http_name in checks:
            route_results.append(checks[http_name])
        elif request_name in checks:
            route_results.append(False)
        else:
            return False, False
    return True, bool(checks["root_http"] and all(route_results))
        validated.append(result)
    return observed_at, validated, evidence_metadata


def latency_summary(values: list[float], minimum_samples: int) -> dict[str, Any]:
    return {
        "status": "OBSERVED" if len(values) >= minimum_samples else "INSUFFICIENT_DATA",
        "samples": len(values),
        "minimum_samples": minimum_samples,
        "p50": percentile(values, 0.50, minimum_samples),
        "p95": percentile(values, 0.95, minimum_samples),
        "max": round(max(values), 1) if values else None,
    }


def evaluate(
    paths: list[Path],
    *,
    as_of: datetime | None = None,
    window_hours: float = DEFAULT_WINDOW_HOURS,
    sample_interval_hours: float = DEFAULT_SAMPLE_INTERVAL_HOURS,
    max_age_hours: float = DEFAULT_MAX_AGE_HOURS,
    min_coverage: float = DEFAULT_MIN_COVERAGE,
    catalog_path: Path = DEFAULT_CATALOG,
    min_percentile_samples: int = DEFAULT_MIN_PERCENTILE_SAMPLES,
) -> dict[str, Any]:
    if not paths:
        raise ValueError("at least one production probe artifact is required")
    if window_hours <= 0 or sample_interval_hours <= 0 or max_age_hours <= 0:
        raise ValueError("window, sample interval, and maximum age must be positive")
    if not 0 < min_coverage <= 1:
        raise ValueError("minimum coverage must be greater than 0 and at most 1")
    if not isinstance(min_percentile_samples, int) or isinstance(min_percentile_samples, bool) or min_percentile_samples < 20:
        raise ValueError("minimum percentile sample count must be an integer of at least 20")
    selected_as_of = as_of or datetime.now(timezone.utc)
    if selected_as_of.tzinfo is None or selected_as_of.utcoffset() is None:
        raise ValueError("evaluation time must include a timezone")
    end = selected_as_of.astimezone(timezone.utc)
    start = end - timedelta(hours=window_hours)
    expected_samples = math.ceil(window_hours / sample_interval_hours)
    required_samples = math.ceil(expected_samples * min_coverage)
    catalog = load_catalog(catalog_path)

    run_artifacts: dict[str, dict[str, Any]] = {}
    conflicted_runs: set[str] = set()
    rejected_artifacts: list[str] = []
    ignored_outside_window = 0
    duplicate_artifacts = 0
    for path in paths:
        try:
            observed_at, results, provenance = load_artifact(path)
        except ValueError as exc:
            rejected_artifacts.append(str(exc))
            continue
        if observed_at > end or observed_at < start:
            ignored_outside_window += len(results)
            continue
        correlation_id = provenance["correlation_id"]
        record = {
            "observed_at": observed_at,
            "commit_sha": provenance["commit_sha"],
            "fresh_until": provenance["fresh_until"],
            "results": {item["origin"]: item for item in results},
        }
        if correlation_id in conflicted_runs:
            continue
        previous = run_artifacts.get(correlation_id)
        if previous is None:
            run_artifacts[correlation_id] = record
        elif previous == record:
            duplicate_artifacts += 1
        else:
            conflicted_runs.add(correlation_id)
            run_artifacts.pop(correlation_id, None)

    samples: dict[str, dict[str, dict[str, Any]]] = defaultdict(dict)
    conflicted_slots: set[tuple[str, str]] = set()
    duplicate_origin_samples = 0
    duplicate_origin_conflicts: list[str] = []
    for correlation_id, run in run_artifacts.items():
        timestamp_key = run["observed_at"].isoformat()
        for origin, result in run["results"].items():
            slot = (origin, timestamp_key)
            if slot in conflicted_slots:
                continue
            record = {
                "observed_at": run["observed_at"],
        observed_at, results, evidence = load_artifact(
            path, legacy_max_age_hours=max_age_hours
        )
        if observed_at > end or observed_at < start:
            ignored_outside_window += len(results)
            continue
        timestamp_key = observed_at.isoformat()
        for result in results:
            origin = result["origin"]
            candidate = {
                "observed_at": observed_at,
                "fresh_until": evidence["fresh_until"],
                "evidence": {
                    "source": evidence["source"],
                    "environment": evidence["environment"],
                    "correlation_id": evidence["correlation_id"],
                    "commit_sha": evidence["commit_sha"],
                    "metadata_status": evidence["metadata_status"],
                },
                "passed": result["passed"],
                "checks": result["checks"],
                "root_latency_ms": result["root_latency_ms"],
                "route_latency_ms": result["route_latency_ms"],
                "manifest_sha": result["manifest_sha"],
                "commit_sha": run["commit_sha"],
                "correlation_id": correlation_id,
                "failure_names": result["failure_names"],
            }
            previous = samples[origin].get(timestamp_key)
            if previous is None:
                samples[origin][timestamp_key] = record
            elif previous == record:
                duplicate_origin_samples += 1
            else:
                samples[origin].pop(timestamp_key, None)
                conflicted_slots.add(slot)
                duplicate_origin_conflicts.append(f"{origin}@{timestamp_key}")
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
    all_root_and_route_latencies: list[float] = []
    for origin in EXPECTED_ORIGINS:
        indexed = samples.get(origin, {})
        records = sorted(indexed.values(), key=lambda item: item["observed_at"])
        count = len(records)
        coverage = min(count / expected_samples, 1.0)
        newest_record = records[-1] if records else None
        newest = newest_record["observed_at"] if newest_record else None
        fresh_until = newest_record["fresh_until"] if newest_record else None
        if not records:
            status = "NO_DATA"
            freshness_state = "UNAVAILABLE"
        elif fresh_until < end:
            status = "STALE"
            freshness_state = "STALE"
        elif count < required_samples:
            status = "INSUFFICIENT_DATA"
            freshness_state = "FRESH"
        else:
            status = "OBSERVED"
            freshness_state = "FRESH"

        root_latencies = [
            float(item["root_latency_ms"])
            for item in records
            if item["checks"].get("root_http") is True and item["root_latency_ms"] is not None
        ]
        all_root_and_route_latencies.extend(root_latencies)
        route_names = set(CRITICAL_ROUTES)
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
            route_id = _route_id(route)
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
                if item["checks"].get(f"critical_route_{route_id}_http") is True
                and route in item["route_latency_ms"]
            ]
            all_root_and_route_latencies.extend(latencies)
            routes[route] = {
                "status": "OBSERVED" if observed else "NOT_COLLECTED",
                "samples": len(observed),
                "successful_samples": len(complete),
                "sample_success_rate": round(len(complete) / len(observed), 4) if observed else None,
                "latency_ms": {
                    "p50": percentile(latencies, 0.50),
                    "p95": percentile(latencies, 0.95, min_samples=20),
                    "max": round(max(latencies), 1) if latencies else None,
                },
                "latency_ms": latency_summary(latencies, min_percentile_samples),
            }

        header_names = sorted({
            name for item in records for name in item["checks"]
            if name.startswith("header_")
        })
        header_observations = [
            item for item in records
            if header_names and all(name in item["checks"] for name in header_names)
        ]
        header_successes = [
            item for item in header_observations
            if all(item["checks"].get(name) is True for name in header_names)
        ]
        release_observations = [
            item for item in records if "expected_release_sha" in item["checks"]
        ]
        release_successes = [
            item for item in release_observations
            if item["checks"]["expected_release_sha"] is True
        ]

        failure_counts: dict[str, int] = defaultdict(int)
        for record in records:
            for name in record["failure_names"]:
                failure_counts[name] += 1
        passed_count = sum(1 for item in records if item["passed"])
        newest_evidence = newest_record["evidence"] if newest_record else {}
        origins[origin] = {
            "status": status,
            "freshness_state": freshness_state,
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
                "p95": percentile(root_latencies, 0.95, min_samples=20),
                "max": round(max(root_latencies), 1) if root_latencies else None,
            "newest_fresh_until": fresh_until.isoformat().replace("+00:00", "Z") if fresh_until else None,
            "newest_evidence": newest_evidence,
            "root_latency_ms": latency_summary(root_latencies, min_percentile_samples),
            "critical_routes": routes,
            "security_headers": {
                "status": "OBSERVED" if header_observations else "NOT_COLLECTED",
                "header_names": header_names,
                "samples": len(header_observations),
                "successful_samples": len(header_successes),
                "sample_success_rate": round(len(header_successes) / len(header_observations), 4) if header_observations else None,
            },
            "release_freshness": {
                "status": "OBSERVED" if release_observations else "NOT_COLLECTED",
                "samples": len(release_observations),
                "successful_samples": len(release_successes),
                "sample_success_rate": round(len(release_successes) / len(release_observations), 4) if release_observations else None,
            },
            "failure_check_counts": dict(sorted(failure_counts.items())),
        }

    public_availability: dict[str, Any] = {}
    route_identity: dict[str, Any] = {}
    transport_headers: dict[str, Any] = {}
    for origin in EXPECTED_ORIGINS:
        records = list(samples.get(origin, {}).values())
        completed = successful = incomplete = 0
        header_attempts = header_passes = 0
        route_identity[origin] = {}
        for record in records:
            attempted, passed = _availability_attempt(record["checks"])
            if attempted:
                completed += 1
                successful += int(passed)
            else:
                incomplete += 1
            checks = record["checks"]
            if all(name in checks for name in REQUIRED_HEADER_CHECKS):
                header_attempts += 1
                header_passes += int(all(checks[name] for name in REQUIRED_HEADER_CHECKS))
        public_availability[origin] = {
            "completed_runs": completed,
            "successful_runs": successful,
            "incomplete_runs": incomplete,
            "expected_samples": expected_samples,
            "coverage_ratio": round(completed / expected_samples, 4) if expected_samples else 0.0,
            "sampled_availability_percent": round(successful / completed * 100, 3) if completed else None,
            "interpretation": "sampled evidence only; not continuous uptime",
        }
        transport_headers[origin] = {
            "attempted": header_attempts,
            "missing": count - header_attempts,
            "passed": header_passes,
            "all_required_headers_percent": round(header_passes / header_attempts * 100, 3) if header_attempts else None,
        }
        for route in CRITICAL_ROUTES:
            route_id = _route_id(route)
            name = f"critical_route_{route_id}_identity"
            attempted = sum(1 for item in records if name in item["checks"])
            passed = sum(1 for item in records if item["checks"].get(name) is True)
            route_identity[origin][route] = {
                "attempted": attempted,
                "expected_samples": expected_samples,
                "coverage_ratio": round(attempted / expected_samples, 4) if expected_samples else 0.0,
                "passed": passed,
                "identity_percent": round(passed / attempted * 100, 3) if attempted else None,
            }

    manifest_runs = matched_runs = 0
    for run in run_artifacts.values():
        manifests = [run["results"].get(origin, {}).get("manifest_sha") for origin in EXPECTED_ORIGINS]
        if all(manifests):
            manifest_runs += 1
            matched_runs += int(all(sha == run["commit_sha"] for sha in manifests))
    release_freshness = {
        "valid_manifest_runs": manifest_runs,
        "missing_manifest_runs": len(run_artifacts) - manifest_runs,
        "matching_runs": matched_runs,
        "parity_percent": round(matched_runs / manifest_runs * 100, 3) if manifest_runs else None,
    }

    header_attempts = sum(item["attempted"] for item in transport_headers.values())
    header_passes = sum(item["passed"] for item in transport_headers.values())
    latency_p95 = percentile(all_root_and_route_latencies, 0.95, min_samples=20)
    latency_sli = {
        "observation_count": len(all_root_and_route_latencies),
        "minimum_observations": 20,
        "p95_ms": latency_p95,
        "state": "OBSERVED_NOT_ENFORCED" if latency_p95 is not None else "UNAVAILABLE",
    }

    slis = [
        {
            "id": "public_origin_availability",
            "state": "AGGREGATED_NOT_ENFORCED" if any(item["completed_runs"] for item in public_availability.values()) else "UNAVAILABLE",
            "target": target_for(catalog, "public_origin_availability"),
            "by_origin": public_availability,
        },
        {
            "id": "critical_route_identity",
            "state": "AGGREGATED_NOT_ENFORCED" if any(
                item["attempted"] for routes in route_identity.values() for item in routes.values()
            ) else "UNAVAILABLE",
            "target": target_for(catalog, "critical_route_identity"),
            "by_origin_and_route": route_identity,
        },
        {
            "id": "release_freshness",
            "state": "AGGREGATED_NOT_ENFORCED" if manifest_runs else "UNAVAILABLE",
            "target": target_for(catalog, "release_freshness"),
            **release_freshness,
        },
        {
            "id": "transport_security_headers",
            "state": "AGGREGATED_NOT_ENFORCED" if header_attempts else "UNAVAILABLE",
            "target": target_for(catalog, "transport_security_headers"),
            "attempted": header_attempts,
            "passed": header_passes,
            "all_required_headers_percent": round(header_passes / header_attempts * 100, 3) if header_attempts else None,
            "by_origin": transport_headers,
        },
        {
            "id": "synthetic_http_latency_p95",
            "target": target_for(catalog, "synthetic_http_latency_p95"),
            **latency_sli,
        },
    ]

    latest_observation = max(
        (record["observed_at"] for records in samples.values() for record in records.values()),
        default=None,
    )
    latest_fresh_until = max(
        (run["fresh_until"] for run in run_artifacts.values()),
        default=None,
    )
    latest_freshness = (
        "UNAVAILABLE" if latest_observation is None
        else "FRESH" if latest_fresh_until is not None and end <= latest_fresh_until
        else "STALE"
    )
    any_origin_not_observed = any(item["status"] != "OBSERVED" for item in origins.values())
    any_sli_unavailable = any(item["state"] == "UNAVAILABLE" for item in slis)
    if not run_artifacts:
        aggregation_status = "UNAVAILABLE"
    elif (
        rejected_artifacts
        or conflicted_runs
        or duplicate_origin_conflicts
        or latest_freshness != "FRESH"
        or any_origin_not_observed
        or any_sli_unavailable
    ):
        aggregation_status = "PARTIAL"
    else:
        aggregation_status = "AGGREGATED_NOT_ENFORCED"

    return {
        "schema_version": 1,
        "evaluation": "SYD OMEGA sampled production probe evidence",
        "read_only": True,
        "interpretation": "sampled probe success is not continuous uptime, an SLA, or a platform-wide health claim",
        "sli_aggregation_status": aggregation_status,
        "sli_targets_enforced": False,
        "window": {
            "start": start.isoformat().replace("+00:00", "Z"),
            "end": end.isoformat().replace("+00:00", "Z"),
            "hours": window_hours,
            "sample_interval_hours": sample_interval_hours,
            "max_age_hours": max_age_hours,
            "minimum_coverage_ratio": min_coverage,
            "minimum_percentile_samples": min_percentile_samples,
        },
        "freshness_policy": {
            "artifact_metadata_expiry_is_authoritative": True,
            "legacy_artifact_fallback_max_age_hours": max_age_hours,
            "unknown_is_healthy": False,
        },
        "expected_samples_per_origin": expected_samples,
        "ignored_outside_window_origin_samples": ignored_outside_window,
        "duplicate_artifact_runs_ignored": duplicate_artifacts,
        "duplicate_origin_samples_ignored": duplicate_origin_samples,
        "duplicate_conflicts": sorted(conflicted_runs) + sorted(duplicate_origin_conflicts),
        "rejected_artifacts": rejected_artifacts,
        "origins": origins,
        "slis": slis,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("artifacts", nargs="+", type=Path, help="downloaded production-http-evidence JSON artifacts")
    parser.add_argument("--window-hours", type=float, default=DEFAULT_WINDOW_HOURS)
    parser.add_argument("--sample-interval-hours", type=float, default=DEFAULT_SAMPLE_INTERVAL_HOURS)
    parser.add_argument("--max-age-hours", type=float, default=DEFAULT_MAX_AGE_HOURS)
    parser.add_argument("--min-coverage", type=float, default=DEFAULT_MIN_COVERAGE)
    parser.add_argument("--as-of", help="timezone-aware ISO-8601 evaluation time (for reproducible audits)")
    parser.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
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
            catalog_path=args.catalog,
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
        for sli in report["slis"]:
            print(f"{sli['state']} {sli['id']}")
        print(
            "SAMPLED_EVIDENCE_ONLY — not continuous uptime, an SLA, "
            "or a platform-wide health claim"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
