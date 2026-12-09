#!/usr/bin/env python3
"""Audit Edge Function secret-name coverage against scripts/check-secrets.sh.

This is a static source audit only. It reads repository source and checker
declarations; it never reads process environment variables, contacts providers,
or prints secret values. Run: python3 scripts/secret-coverage-audit.py [--json]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from typing import Iterable

SECRET_NAME_RE = re.compile(
    r"(?:API_KEY|_SECRET(?:_KEYS?|S)?|_TOKEN|_PASSWORD|_PRIVATE_KEY|"
    r"_SERVICE_ROLE_KEY|_CREDENTIALS?)$",
    re.IGNORECASE,
)
STRING_NAME_RE = re.compile(r"""(?P<quote>["'`])(?P<name>[A-Z][A-Z0-9_]{2,})(?P=quote)""")
DENO_ENV_DYNAMIC_RE = re.compile(
    r'''Deno\.env\.get\s*\(\s*([^)'"]+)'''
)
PROVIDER_SECRET_RE = re.compile(
    r"""Deno\.env\.get\s*\(\s*key\s*\([^,]+,\s*(['"])SECRET\1\s*\)\s*\)"""
)
CHECKER_ENTRY_RE = re.compile(
    r"""^\s*(?P<kind>REQUIRED|OPTIONAL)\["(?P<function>[^"]+)"\]="(?P<names>[^"]*)"\s*(?:#.*)?$"""
)

# These are supplied by the Supabase runtime/key migration, not app-managed
# third-party credentials. Their presence is still inventoried, but they are
# excluded from the checker-coverage gap so the report does not demand that
# operators duplicate platform-managed configuration.
PLATFORM_MANAGED_SECRET_NAMES = {
    "SUPABASE_SECRET_KEYS",
    "SUPABASE_SERVICE_ROLE_KEY",
}

# Public/runtime identifiers are intentionally not classified as secrets.
NON_SECRET_ENV_NAMES = {
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_PUBLISHABLE_KEYS",
    "SUPABASE_SECRET_KEY",  # secrets-health probe label, not an environment variable
    "SB_EXECUTION_ID",
}


def is_secret_name(name: str) -> bool:
    """Return whether an environment-variable name has a secret-shaped suffix."""
    return bool(SECRET_NAME_RE.search(name)) and name not in NON_SECRET_ENV_NAMES


def _source_files(root: Path) -> list[Path]:
    functions = root / "supabase" / "functions"
    if not functions.is_dir():
        return []
    return sorted(
        path for path in functions.rglob("*")
        if path.is_file() and path.suffix.lower() in {".ts", ".js", ".mjs"}
    )


def _read_checker(
    root: Path,
) -> tuple[dict[str, set[str]], dict[str, set[str]], list[str]]:
    path = root / "scripts" / "check-secrets.sh"
    if not path.is_file():
        return {}, {}, ["scripts/check-secrets.sh is missing"]
    required: dict[str, set[str]] = defaultdict(set)
    optional: dict[str, set[str]] = defaultdict(set)
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        match = CHECKER_ENTRY_RE.match(line)
        if not match:
            continue
        target = required if match.group("kind") == "REQUIRED" else optional
        target[match.group("function")].update(match.group("names").split())
    return dict(required), dict(optional), []


def audit(root: Path) -> dict[str, object]:
    """Return source-backed secret-name coverage without accessing secret values."""
    files = _source_files(root)
    source_locations: dict[str, set[str]] = defaultdict(set)
    dynamic_patterns: dict[str, set[str]] = defaultdict(set)
    unresolved_dynamic_reads: list[str] = []
    resolved_dynamic_reads: dict[str, set[str]] = defaultdict(set)

    for path in files:
        relative = path.relative_to(root).as_posix()
        source = path.read_text(encoding="utf-8", errors="replace")

        # Uppercase string constants capture names passed through small helper
        # layers (for example, model-router readEnv(keyName)) as well as direct
        # Deno.env.get("NAME") calls. Only secret-shaped names are retained.
        for match in STRING_NAME_RE.finditer(source):
            name = match.group("name")
            if is_secret_name(name):
                source_locations[name].add(relative)

        # Resolve the provider worker's key(provider_key, "SECRET") family as a
        # wildcard. Provider keys are database data, so the concrete env names
        # cannot be enumerated statically without reading live registry rows.
        for _ in PROVIDER_SECRET_RE.finditer(source):
            dynamic_patterns["OMEGA_PROVIDER_*_SECRET"].add(relative)

        # Record non-literal env reads for manual review. Two known helper
        # patterns are intentionally mapped above/from their literal arguments:
        # keys.ts reads names supplied to fromJson()/resolve(); secrets-health
        # iterates its fixed PROBES map.
        for match in DENO_ENV_DYNAMIC_RE.finditer(source):
            argument = match.group(1).strip()
            if argument.startswith(("key(", "varName", "name")):
                if "key(" in argument:
                    continue
                if path.name == "keys.ts" and "fromJson(" in source:
                    continue
                if path.name == "index.ts" and path.parent.name == "secrets-health" and "PROBES" in source:
                    continue
                # omega-model-router injects Deno.env.get(name) as a reader,
                # but its provider selector is statically bounded to the two
                # literal names collected above. Do not report this known,
                # source-resolved indirection as an unknown dynamic read.
                if (
                    relative == "supabase/functions/_shared/omega-model-router.ts"
                    and argument == "name"
                    and "Deno.env.get(name)" in source
                    and "readEnv(keyName)" in source
                    and 'keyName = provider === "anthropic"' in source
                    and "ANTHROPIC_API_KEY" in source
                    and "OPENAI_API_KEY" in source
                ):
                    resolved_dynamic_reads[relative].add(
                        "Deno.env.get(name) bounded to ANTHROPIC_API_KEY or OPENAI_API_KEY"
                    )
                    continue
                unresolved_dynamic_reads.append(f"{relative}: Deno.env.get({argument[:48]})")

    required_entries, optional_entries, checker_issues = _read_checker(root)
    required_names = {
        name for names in required_entries.values() for name in names
        if is_secret_name(name)
    }
    optional_names = {
        name for names in optional_entries.values() for name in names
        if is_secret_name(name)
    }
    checker_names = required_names | optional_names
    source_names = set(source_locations)
    app_managed_source_names = source_names - PLATFORM_MANAGED_SECRET_NAMES
    uncovered = sorted(app_managed_source_names - checker_names)

    dynamic_report = [
        {"pattern": pattern, "files": sorted(locations)}
        for pattern, locations in sorted(dynamic_patterns.items())
    ]
    if uncovered:
        status = "FAIL"
    elif dynamic_report or unresolved_dynamic_reads or checker_issues:
        status = "PARTIAL"
    else:
        status = "PASS"

    return {
        "audit": "edge-function-secret-coverage",
        "status": status,
        "scope": "static source and checker declarations only",
        "secret_values_read": False,
        "provider_calls_made": False,
        "function_source_files_scanned": len(files),
        "source_secret_names": sorted(source_names),
        "source_name_files": {
            name: sorted(locations) for name, locations in sorted(source_locations.items())
        },
        "platform_managed_excluded_from_checker_gap": sorted(
            source_names & PLATFORM_MANAGED_SECRET_NAMES
        ),
        "required_checker_functions": {
            function: sorted(names) for function, names in sorted(required_entries.items())
        },
        "optional_checker_functions": {
            function: sorted(names) for function, names in sorted(optional_entries.items())
        },
        "required_checker_secret_names": sorted(required_names),
        "optional_checker_secret_names": sorted(optional_names),
        "checker_secret_names": sorted(checker_names),
        "uncovered_secret_names": uncovered,
        "dynamic_secret_patterns": dynamic_report,
        "resolved_dynamic_reads": [
            {"file": path, "review": sorted(reviews)}
            for path, reviews in sorted(resolved_dynamic_reads.items())
        ],
        "unresolved_dynamic_reads": sorted(set(unresolved_dynamic_reads)),
        "issues": checker_issues,
    }


def main(argv: Iterable[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "--root", type=Path, default=Path(__file__).resolve().parents[1],
        help="repository root (defaults to the parent of scripts/)",
    )
    parser.add_argument("--json", action="store_true", help="emit machine-readable JSON")
    args = parser.parse_args(argv)

    result = audit(args.root.resolve())
    if args.json:
        print(json.dumps(result, indent=2, sort_keys=True))
    else:
        print("SYD OMEGA — Edge Function secret coverage audit")
        print(f"Status: {result['status']}")
        print(f"Function source files scanned: {result['function_source_files_scanned']}")
        print(f"Source secret names: {len(result['source_secret_names'])}")
        print(f"Checker secret names: {len(result['checker_secret_names'])}")
        print(f"Uncovered secret names: {len(result['uncovered_secret_names'])}")
        for name in result["uncovered_secret_names"]:
            print(f"  MISSING CHECKER COVERAGE: {name}")
        for item in result["dynamic_secret_patterns"]:
            print(f"  DYNAMIC SECRET FAMILY: {item['pattern']} ({len(item['files'])} file(s))")
        for item in result["unresolved_dynamic_reads"]:
            print(f"  REVIEW DYNAMIC READ: {item}")
        for issue in result["issues"]:
            print(f"  ERROR: {issue}")
        print("Secret values read: no")
        print("Provider calls made: no")

    if result["status"] == "FAIL":
        return 1
    if result["status"] == "PARTIAL":
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
