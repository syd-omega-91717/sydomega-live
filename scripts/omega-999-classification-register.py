#!/usr/bin/env python3
"""Generate the governed 999-point classification register.

The source register preserves verbatim point-bullet text and line provenance.
The concept registry supplies the separately governed disposition (ledger_status
and evidence). Candidate source triage is retained as a separate field and is
never promoted to an approval or implementation claim.

Usage:
  python3 scripts/omega-999-classification-register.py
  python3 scripts/omega-999-classification-register.py --check
"""
from __future__ import annotations

import argparse
import csv
import io
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "OMEGA_999_POINT_SOURCE_REGISTER.json"
REGISTRY = ROOT / "docs" / "OMEGA_999_CONCEPT_REGISTRY.json"
OUTPUT = ROOT / "docs" / "OMEGA_999_POINT_CLASSIFICATION_REGISTER_20261202.csv"
STATUSES = {
    "SHIPPED", "PARTIAL", "PROPOSED", "NEEDS_DECISION",
    "DECIDED", "RND_OR_LORE", "REJECTED",
}
FIELDS = (
    "record_type", "registry_id", "point_number", "occurrence_index",
    "source_line", "section", "subsection", "source_text",
    "source_triage", "ledger_status", "ledger_evidence",
)


def build_rows() -> tuple[list[dict], dict]:
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    entries = registry.get("entries")
    points = source.get("points")
    if not isinstance(entries, list) or not isinstance(points, list):
        raise ValueError("source points and concept registry entries must be arrays")

    by_identity: dict[tuple[int, str], list[dict]] = defaultdict(list)
    for entry in entries:
        by_identity[(int(entry["point"]), str(entry["source_text"]))].append(entry)

    used: set[int] = set()
    occurrences: Counter[int] = Counter()
    rows: list[dict] = []

    for point in points:
        number = int(point["point"])
        text = str(point["text"])
        matches = by_identity.get((number, text), [])
        if len(matches) != 1:
            raise ValueError(
                f"point {number} at source line {point.get('source_line')} "
                f"must map to exactly one concept-registry entry; found {len(matches)}"
            )
        entry = matches[0]
        identity = id(entry)
        if identity in used:
            raise ValueError(f"concept-registry entry reused for point {number}")
        used.add(identity)
        status = entry.get("ledger_status")
        evidence = str(entry.get("evidence") or "").strip()
        if status not in STATUSES or not evidence:
            raise ValueError(f"point {number} has no valid governed disposition/evidence")

        occurrences[number] += 1
        rows.append({
            "record_type": "POINT_BULLET",
            "registry_id": entry.get("id") or f"P{number:03d}",
            "point_number": number,
            "occurrence_index": occurrences[number],
            "source_line": point.get("source_line", ""),
            "section": point.get("section") or "",
            "subsection": point.get("subsection") or "",
            "source_text": text,
            "source_triage": point.get("classification") or "UNCLASSIFIED_CANDIDATE",
            "ledger_status": status,
            "ledger_evidence": evidence,
        })

    appendix = [entry for entry in entries if str(entry.get("id", "")).startswith("N")]
    if len(appendix) != 14:
        raise ValueError(f"expected 14 appendix nodes, found {len(appendix)}")
    for entry in appendix:
        if id(entry) in used:
            raise ValueError(f"appendix registry entry reused: {entry.get('id')}")
        used.add(id(entry))
        status = entry.get("ledger_status")
        evidence = str(entry.get("evidence") or "").strip()
        if status not in STATUSES or not evidence:
            raise ValueError(f"appendix node {entry.get('id')} has no valid disposition/evidence")
        rows.append({
            "record_type": "APPENDIX_NODE",
            "registry_id": entry["id"],
            "point_number": entry["point"],
            "occurrence_index": "",
            "source_line": "",
            "section": "",
            "subsection": "",
            "source_text": entry["source_text"],
            "source_triage": "APPENDIX_NODE",
            "ledger_status": status,
            "ledger_evidence": evidence,
        })

    if len(used) != len(entries):
        raise ValueError(
            f"{len(entries) - len(used)} concept-registry entries are not represented "
            "by an explicit source bullet or appendix node"
        )

    unique = {int(point["point"]) for point in points}
    duplicate_numbers = sorted(
        number for number, count in occurrences.items() if count > 1
    )
    missing_numbers = sorted(set(range(1, 1000)) - unique)
    summary = {
        "source_bullet_occurrences": len(points),
        "unique_point_numbers": len(unique),
        "duplicate_point_numbers": duplicate_numbers,
        "missing_numbers_1_to_999": missing_numbers,
        "appendix_nodes": len(appendix),
        "register_rows": len(rows),
        "registry_entries": len(entries),
    }
    return rows, summary


def render(rows: list[dict]) -> str:
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(
        buffer, fieldnames=FIELDS, lineterminator="\n", quoting=csv.QUOTE_ALL
    )
    writer.writeheader()
    writer.writerows(rows)
    return buffer.getvalue()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if the committed CSV is stale")
    args = parser.parse_args()
    rows, summary = build_rows()
    generated = render(rows)
    if args.check:
        current_text = OUTPUT.read_text(encoding="utf-8") if OUTPUT.is_file() else ""
        current_rows = []
        current_fields = []
        parsed_rows = []
        expected_rows = []
        try:
            reader = csv.DictReader(io.StringIO(current_text, newline=""))
            current_rows = list(reader)
            current_fields = reader.fieldnames or []
            expected_rows = [
                {field: str(row.get(field, "") if row.get(field) is not None else "") for field in FIELDS}
                for row in rows
            ]
            parsed_rows = [
                {field: str(row.get(field, "") if row.get(field) is not None else "") for field in FIELDS}
                for row in current_rows
            ]
            matches = current_fields == list(FIELDS) and parsed_rows == expected_rows
        except (csv.Error, UnicodeError, ValueError):
            current_rows = []
            matches = False
        print("BLUEPRINT_CLASSIFICATION_REGISTER=" + ("PASS" if matches else "FAIL"))
        if not matches:
            print(f"expected_rows={summary['register_rows']}")
            print(f"actual_rows={len(current_rows)}")
            if current_fields != list(FIELDS):
                print("mismatch=CSV header/schema")
            else:
                for index, (expected, actual) in enumerate(zip(expected_rows, parsed_rows), start=1):
                    if expected != actual:
                        differing = [field for field in FIELDS if expected[field] != actual[field]]
                        print(f"first_mismatch_row={index}")
                        print("differing_fields=" + ",".join(differing))
                        break
                else:
                    if len(parsed_rows) != len(expected_rows):
                        print("mismatch=CSV row count")
            print("action=run python3 scripts/omega-999-classification-register.py")
        return 0 if matches else 1

    OUTPUT.write_text(generated, encoding="utf-8", newline="")
    print("BLUEPRINT_CLASSIFICATION_REGISTER=GENERATED")
    print(f"source_bullet_occurrences={summary['source_bullet_occurrences']}")
    print(f"unique_point_numbers={summary['unique_point_numbers']}")
    print(f"duplicate_point_numbers={len(summary['duplicate_point_numbers'])}")
    print(f"missing_numbers_1_to_999={len(summary['missing_numbers_1_to_999'])}")
    print(f"appendix_nodes={summary['appendix_nodes']}")
    print(f"register_rows={summary['register_rows']}")
    print("note=source triage is candidate classification; ledger status is the governed disposition")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
