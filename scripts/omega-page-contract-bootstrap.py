#!/usr/bin/env python3
"""Build an evidence-only bootstrap inventory for every HTML page.

The output is NOT the authoritative page-contract registry. It records direct
source evidence, explicit capability entrypoint matches, and deterministic
OPEN_TASK remediation IDs for fields that cannot be proven from source.

Usage:
  python3 scripts/omega-page-contract-bootstrap.py
  python3 scripts/omega-page-contract-bootstrap.py --help
  python3 scripts/omega-page-contract-bootstrap.py --promote
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAPABILITIES = ROOT / "docs" / "capabilities" / "registry.json"
DOMAIN_DOC = ROOT / "docs" / "OMEGA_DOMAIN_REGISTRY.md"
OUT = ROOT / "config" / "omega-page-contract-bootstrap.json"
CONTRACTS_OUT = ROOT / "config" / "omega-page-contracts.json"
TASKS_OUT = ROOT / "config" / "omega-page-review-tasks.json"
PAGE_CORES = ROOT / "config" / "page-cores.json"
REQUIRED = [
    "page_id", "path", "workspace", "domain", "primary_role", "purpose",
    "data_sources", "capabilities", "tasks", "authorization", "truth_states",
    "asset_requirements", "events", "failure_paths", "accessibility",
    "responsive", "traceability", "evidence",
]


def norm(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def load_domains() -> list[dict]:
    rows = []
    for line in DOMAIN_DOC.read_text(encoding="utf-8", errors="replace").splitlines():
        m = re.match(r"^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|", line)
        if m and m.group(1).strip().lower() != "domain":
            rows.append({
                "domain": m.group(1).strip(),
                "primary_role": m.group(2).strip(),
            })
    return rows


def load_capabilities() -> list[dict]:
    return json.loads(CAPABILITIES.read_text(encoding="utf-8"))["capabilities"]


def scan_page(path: Path, capabilities: list[dict], domains: list[dict]) -> dict:
    text = path.read_text(encoding="utf-8", errors="ignore")
    title = re.findall(r"<title[^>]*>(.*?)</title>", text, re.I | re.S)
    h1 = re.findall(r"<h1\b[^>]*>(.*?)</h1>", text, re.I | re.S)
    clean = lambda s: re.sub(r"<[^>]+>", " ", s).strip()
    tables = sorted(set(re.findall(r"\.from\([\"']([^\"']+)", text)))
    rpcs = sorted(set(re.findall(r"\.rpc\([\"']([^\"']+)", text)))
    scripts = sorted(set(re.findall(r"<script[^>]+src=[\"']([^\"']+)", text, re.I)))
    capabilities_hit = []
    for cap in capabilities:
        entrypoints = [str(x) for x in cap.get("entrypoints", [])]
        if path.name in entrypoints or path.as_posix() in entrypoints:
            capabilities_hit.append(cap["id"])

    domain_candidates = []
    haystack = norm(path.stem)
    for domain in domains:
        token = norm(domain["domain"])
        if token and (token == haystack or token in haystack or haystack in token):
            domain_candidates.append(domain)

    evidence = {
        "title": clean(title[0]) if title else "",
        "h1": [clean(x) for x in h1],
        "scripts": scripts,
        "supabase_tables": tables,
        "supabase_rpcs": rpcs,
        "capability_candidates": capabilities_hit,
        "domain_candidates": domain_candidates,
        "interactive_counts": {
            "buttons": len(re.findall(r"<button\b", text, re.I)),
            "forms": len(re.findall(r"<form\b", text, re.I)),
            "inputs": len(re.findall(r"<(?:input|textarea|select)\b", text, re.I)),
            "links": len(re.findall(r"<a\b", text, re.I)),
        },
        "media_counts": {
            "images": len(re.findall(r"<img\b", text, re.I)),
            "video": len(re.findall(r"<video\b", text, re.I)),
            "audio": len(re.findall(r"<audio\b", text, re.I)),
            "iframes": len(re.findall(r"<iframe\b", text, re.I)),
        },
    }

    missing = [
        field for field in REQUIRED
        if field not in {"page_id", "path", "data_sources", "capabilities", "evidence"}
    ]
    if not tables and not rpcs:
        missing.append("data_sources")
    missing = sorted(set(missing))
    tasks = [
        f"PAGE::{path.stem}::MISSING::{field.upper()}"
        for field in missing
    ]

    return {
        "page_id": path.stem,
        "path": path.relative_to(ROOT).as_posix(),
        "contract_state": "BOOTSTRAP_OPEN",
        "authoritative_contract_present": False,
        "evidence": evidence,
        "candidate_capabilities": capabilities_hit,
        "candidate_domains": domain_candidates,
        "missing_contract_fields": missing,
        "remediation_tasks": tasks,
        "truth_rule": "SOURCE_EVIDENCE_ONLY",
    }


def load_redirects() -> dict[str, str]:
    if not PAGE_CORES.is_file():
        return {}
    try:
        return json.loads(PAGE_CORES.read_text(encoding="utf-8")).get("redirects", {})
    except (OSError, json.JSONDecodeError):
        return {}


def promote(rows: list[dict]) -> None:
    """Materialize observed evidence without erasing reviewed contract decisions."""
    existing = {}
    if CONTRACTS_OUT.is_file():
        try:
            old_report = json.loads(CONTRACTS_OUT.read_text(encoding="utf-8"))
            existing = {c.get("page_id"): c for c in old_report.get("contracts", [])}
        except (OSError, json.JSONDecodeError):
            existing = {}

    existing_tasks = {}
    if TASKS_OUT.is_file():
        try:
            old_task_report = json.loads(TASKS_OUT.read_text(encoding="utf-8"))
            existing_tasks = {t.get("task_id"): t for t in old_task_report.get("tasks", [])}
        except (OSError, json.JSONDecodeError):
            existing_tasks = {}

    redirects = load_redirects()
    contracts = []
    tasks = []
    for row in rows:
        ev = row["evidence"]
        page_id = row["page_id"]
        old = existing.get(page_id, {})
        old_trace = old.get("traceability") if isinstance(old.get("traceability"), dict) else {}
        old_evidence = old.get("evidence") if isinstance(old.get("evidence"), dict) else {}
        redirect_target = redirects.get(page_id)

        observed_tables = ev["supabase_tables"]
        observed_rpcs = ev["supabase_rpcs"]
        old_sources = old.get("data_sources")
        if redirect_target:
            data = {"supabase_tables": [], "supabase_rpcs": []}
            data_evidence = "none — compatibility redirect only"
        elif observed_tables or observed_rpcs:
            old_sources = old_sources if isinstance(old_sources, dict) else {}
            old_tables = old_sources.get("supabase_tables", [])
            old_rpcs = old_sources.get("supabase_rpcs", [])
            old_tables = old_tables if isinstance(old_tables, list) else []
            old_rpcs = old_rpcs if isinstance(old_rpcs, list) else []
            data = {
                **old_sources,
                "supabase_tables": sorted(set(old_tables) | set(observed_tables)),
                "supabase_rpcs": sorted(set(old_rpcs) | set(observed_rpcs)),
            }
            data_evidence = data
        else:
            # No direct HTML query is not evidence that a reviewed contract has
            # no data source; preserve the prior value rather than erase it.
            data = old_sources if old_sources is not None else "UNVERIFIED"
            data_evidence = old_trace.get("data_evidence", data)

        candidate_caps = row["candidate_capabilities"]
        old_caps = old.get("capabilities")
        if candidate_caps:
            caps = sorted(set((old_caps if isinstance(old_caps, list) else []) + candidate_caps) - {"UNVERIFIED"})
        else:
            caps = old_caps or ["UNVERIFIED"]

        domains = row["candidate_domains"]
        domain = old.get("domain") or (domains[0]["domain"] if domains else "UNVERIFIED")
        role = old.get("primary_role") or (domains[0]["primary_role"] if domains else "UNVERIFIED")

        old_purpose = old.get("purpose")
        if redirect_target:
            if old_purpose and old_purpose != "UNVERIFIED":
                purpose = old_purpose if redirect_target in old_purpose else f"{old_purpose} Compatibility redirect to {redirect_target}."
            else:
                purpose = f"Compatibility redirect to {redirect_target}"
        else:
            # A page title is presentation evidence, not a proven product purpose.
            purpose = old_purpose or "UNVERIFIED"

        task_id = f"PAGE::{page_id}::REVIEW"
        contract_tasks = old.get("tasks") if isinstance(old.get("tasks"), dict) else {"state": "OPEN_TASK", "ids": [task_id]}
        traceability = {
            **old_trace,
            "page_source": row["path"],
            "source_content_audited": True,
            "script_evidence": ev["scripts"],
            "data_evidence": data_evidence,
            "capability_registry_matches": candidate_caps,
            "domain_candidates": domains,
        }
        if redirect_target:
            traceability["redirect_to"] = redirect_target

        contract = {
            **old,
            "page_id": page_id,
            "path": row["path"],
            "contract_state": old.get("contract_state", "EVIDENCE_CONTRACT"),
            "authority": old.get("authority", "REPOSITORY_SOURCE_EVIDENCE_ONLY"),
            "workspace": old.get("workspace", "UNVERIFIED"),
            "domain": domain,
            "primary_role": role,
            "purpose": purpose,
            "data_sources": data,
            "capabilities": caps,
            "tasks": contract_tasks,
            "authorization": old.get("authorization", "UNVERIFIED"),
            "truth_states": old.get("truth_states", ["UNVERIFIED"]),
            "asset_requirements": old.get("asset_requirements", "UNVERIFIED"),
            "events": old.get("events", "UNVERIFIED"),
            "failure_paths": old.get("failure_paths", "UNVERIFIED"),
            "accessibility": old.get("accessibility", "UNVERIFIED"),
            "responsive": old.get("responsive", "UNVERIFIED"),
            "traceability": traceability,
            "evidence": {
                **old_evidence,
                "filesystem_present": True,
                "source_content_audited": True,
                "source_audited_at": "CI_RUNTIME",
                "method": old_evidence.get("method", "direct HTML source inspection"),
                "interactive_evidence": ev["interactive_counts"],
                "media_evidence": ev["media_counts"],
            },
        }
        contracts.append(contract)

        old_task = existing_tasks.get(task_id, {})
        old_task = old_task if isinstance(old_task, dict) else {}
        tasks.append({
            **old_task,
            "task_id": task_id,
            "task_type": old_task.get("task_type", "AUDIT"),
            "page": page_id,
            "path": row["path"],
            "state": old_task.get("state", "OPEN"),
            "role": old_task.get("role", role),
            "capability": old_task.get("capability", caps),
            "authorization": old_task.get("authorization", old.get("authorization", "UNVERIFIED")),
            "truth_state": old_task.get("truth_state", old.get("truth_states", ["UNVERIFIED"])),
            "evidence_required": old_task.get("evidence_required", True),
            "evidence_status": old_task.get("evidence_status", "PENDING_SEMANTIC_AUTHORIZATION_TRUTH_AUDIT"),
            "owner": old_task.get("owner", "UNASSIGNED"),
            "blocker": old_task.get(
                "blocker",
                "Source evidence exists, but semantic role, authorization, production truth, assets, events, failure paths and accessibility remain unverified.",
            ),
            "next_action": old_task.get(
                "next_action",
                "Review direct source evidence and populate only independently proven contract fields.",
            ),
        })

    report = {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "name": "Ω Page Contract Registry",
        "version": 4,
        "status": "EVIDENCE_CONTRACT",
        "source_of_truth": "Repository source evidence plus canonical capability/domain registries; semantic gaps remain explicit UNVERIFIED.",
        "contract_policy": {
            "unknown_is_not_production_truth": True,
            "source_content_audited": True,
            "production_complete_requires_authorization_and_evidence": True,
        },
        "page_count": len(contracts),
        "contracts": contracts,
        "audit_summary": {
            "page_count": len(contracts),
            "source_audited_pages": len(contracts),
            "remaining_source_audit_pages": 0,
            "truth_and_authorization_still_unverified": True,
        },
    }
    CONTRACTS_OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    task_report = {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "name": "Ω Page Review Task Registry",
        "version": 2,
        "status": "OPEN_AUDIT_QUEUE",
        "principle": "EVERY_PAGE_HAS_AUDIT_WORK",
        "task_contract": "config/omega-task-contract.json",
        "task_count": len(tasks),
        "states": ["OPEN","READY","AUTHORIZED","RUNNING","VERIFYING","COMPLETED","FAILED","BLOCKED","CANCELLED"],
        "tasks": tasks,
    }
    TASKS_OUT.write_text(json.dumps(task_report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

def main() -> int:
    if "-h" in sys.argv[1:] or "--help" in sys.argv[1:]:
        print(__doc__.strip())
        return 0
    capabilities = load_capabilities()
    domains = load_domains()
    pages = sorted(ROOT.glob("*.html"))
    rows = [scan_page(p, capabilities, domains) for p in pages]
    if "--promote" in sys.argv[1:]:
        promote(rows)
    task_count = sum(len(r["remediation_tasks"]) for r in rows)
    report = {
        "version": 1,
        "generated_by": "scripts/omega-page-contract-bootstrap.py",
        "authority": "evidence-only; does not populate config/omega-page-contracts.json",
        "page_count": len(rows),
        "open_task_count": task_count,
        "pages": rows,
    }
    OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"PAGES={len(rows)}")
    print(f"OPEN_TASKS={task_count}")
    print(f"CAPABILITY_CANDIDATES={sum(bool(r['candidate_capabilities']) for r in rows)}")
    print(f"DOMAIN_CANDIDATES={sum(bool(r['candidate_domains']) for r in rows)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
