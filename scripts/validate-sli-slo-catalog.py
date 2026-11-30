#!/usr/bin/env python3
"""Validate the explicit SLI/SLO catalog and its evidence-state boundaries."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "config" / "monitoring-sli-slo.json"
OBSERVED = "OBSERVED_NOT_AGGREGATED"
UNAVAILABLE = "UNAVAILABLE"
TARGET_STATES = {"PROPOSED", "ENFORCED", UNAVAILABLE}


def load_catalog(path: Path = CATALOG) -> dict[str, Any]:
    """Load the SLI/SLO catalog from a known path."""
    return json.loads(path.read_text(encoding="utf-8"))


def validate_catalog(catalog: dict[str, Any], root: Path = ROOT) -> list[str]:
    """Return deterministic validation findings; never contact live services."""
    issues: list[str] = []
    policy = catalog.get("policy")
    if not isinstance(policy, dict):
        return ["policy must be an object"]

    if policy.get("unknown_is_healthy") is not False:
        issues.append("policy.unknown_is_healthy must be false")
    if policy.get("freshness_ttl_seconds", 0) <= 0:
        issues.append("policy.freshness_ttl_seconds must be positive")
    freshness = policy.get("freshness_states", {})
    if freshness.get("fresh") != "FRESH":
        issues.append("freshness state must map to FRESH")
    if freshness.get("expired") != "STALE":
        issues.append("expired freshness state must map to STALE")
    if freshness.get("missing") != UNAVAILABLE:
        issues.append("missing freshness state must map to UNAVAILABLE")
    if policy.get("percentile_minimum_samples", 0) < 20:
        issues.append("percentile_minimum_samples must be at least 20")

    slis = catalog.get("slis")
    if not isinstance(slis, list) or not slis:
        return issues + ["slis must be a non-empty array"]

    seen: set[str] = set()
    for index, sli in enumerate(slis):
        prefix = f"slis[{index}]"
        if not isinstance(sli, dict):
            issues.append(f"{prefix} must be an object")
            continue
        identifier = sli.get("id")
        if not isinstance(identifier, str) or not identifier.strip():
            issues.append(f"{prefix}.id is required")
        elif identifier in seen:
            issues.append(f"duplicate SLI id: {identifier}")
        else:
            seen.add(identifier)

        for field in ("name", "formula", "window", "owner"):
            if not isinstance(sli.get(field), str) or not sli[field].strip():
                issues.append(f"{prefix}.{field} is required")

        state = sli.get("state")
        source = sli.get("source")
        target = sli.get("target")
        if not isinstance(source, dict):
            issues.append(f"{prefix}.source must be an object")
            continue
        if not isinstance(target, dict):
            issues.append(f"{prefix}.target must be an object")
            continue

        for field in ("kind", "aggregation_status", "limitations"):
            if not isinstance(source.get(field), str) or not source[field].strip():
                issues.append(f"{prefix}.source.{field} is required")

        target_state = target.get("state")
        if target_state not in TARGET_STATES:
            issues.append(f"{prefix}.target.state must be one of {sorted(TARGET_STATES)}")
            continue
        if not isinstance(target.get("unit"), str) or not target["unit"].strip():
            issues.append(f"{prefix}.target.unit is required")

        if state == OBSERVED:
            if source.get("aggregation_status") != "NOT_AGGREGATED":
                issues.append(f"{prefix}: observed-only evidence must be marked NOT_AGGREGATED")
            workflow = source.get("workflow")
            if not isinstance(workflow, str) or not (root / workflow).is_file():
                issues.append(f"{prefix}.source.workflow must reference an existing workflow")
            if not isinstance(source.get("artifact"), str) or not source["artifact"].strip():
                issues.append(f"{prefix}.source.artifact is required")
            cadence = source.get("cadence_seconds")
            if not isinstance(cadence, (int, float)) or isinstance(cadence, bool) or cadence <= 0:
                issues.append(f"{prefix}.source.cadence_seconds must be positive")
            if target_state != "PROPOSED":
                issues.append(f"{prefix}: observed-only evidence cannot claim an enforced SLO")
            value = target.get("value")
            if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value):
                issues.append(f"{prefix}.target.value must be a finite proposed threshold")
            if target.get("operator") not in {">=", "<=", "=="}:
                issues.append(f"{prefix}.target.operator is invalid")
        elif state == UNAVAILABLE:
            if source.get("aggregation_status") != UNAVAILABLE:
                issues.append(f"{prefix}: unavailable SLI must declare unavailable aggregation")
            if target_state != UNAVAILABLE or target.get("value") is not None or target.get("operator") is not None:
                issues.append(f"{prefix}: unavailable evidence cannot have a numeric or active target")
            if source.get("cadence_seconds") is not None:
                issues.append(f"{prefix}: unavailable evidence cannot claim a measurement cadence")
        elif state == "ENFORCED":
            if target_state != "ENFORCED" or source.get("aggregation_status") != "ENFORCED":
                issues.append(f"{prefix}: enforced SLI requires enforced source and target evidence")
        else:
            issues.append(f"{prefix}.state is unsupported: {state!r}")

    if catalog.get("status") == "LIVE" and any(sli.get("state") != "ENFORCED" for sli in slis if isinstance(sli, dict)):
        issues.append("catalog cannot be LIVE while any SLI is not enforced")
    return issues


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", type=Path, default=CATALOG)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args(argv)
    try:
        catalog = load_catalog(args.catalog)
    except (OSError, json.JSONDecodeError) as exc:
        print(f"SLI_SLO_CATALOG=FAIL {type(exc).__name__}: {exc}")
        return 1

    issues = validate_catalog(catalog, ROOT)
    result = {
        "audit": "sli-slo-catalog-validation",
        "status": "FAIL" if issues else "PASS",
        "catalog_status": catalog.get("status"),
        "sli_count": len(catalog.get("slis", [])),
        "unavailable_count": sum(
            1 for item in catalog.get("slis", [])
            if isinstance(item, dict) and item.get("state") == UNAVAILABLE
        ),
        "issues": issues,
        "live_services_touched": False,
    }
    if args.json:
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print(
            f"SLI_SLO_CATALOG={result['status']} "
            f"slis={result['sli_count']} unavailable={result['unavailable_count']} "
            f"catalog_status={result['catalog_status']}"
        )
        for issue in issues:
            print(f"  ERROR: {issue}")
        print("LIVE_SERVICES_TOUCHED=NO")
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
