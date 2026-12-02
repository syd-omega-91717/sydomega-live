#!/usr/bin/env python3
"""Regression tests for the source-to-disposition 999-point register."""
import csv
import json
import subprocess
import sys
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "omega-999-classification-register.py"
OUTPUT = ROOT / "docs" / "OMEGA_999_POINT_CLASSIFICATION_REGISTER_20261202.csv"
SOURCE = ROOT / "docs" / "OMEGA_999_POINT_SOURCE_REGISTER.json"
REGISTRY = ROOT / "docs" / "OMEGA_999_CONCEPT_REGISTRY.json"


class Omega999ClassificationRegisterTests(unittest.TestCase):
    def test_committed_register_is_fresh(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--check"],
            check=False, capture_output=True, text=True,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_all_occurrences_and_appendix_nodes_are_preserved(self):
        with OUTPUT.open(encoding="utf-8", newline="") as handle:
            rows = list(csv.DictReader(handle))
        counts = Counter(row["record_type"] for row in rows)
        self.assertEqual(counts["POINT_BULLET"], 399)
        self.assertEqual(counts["APPENDIX_NODE"], 14)
        self.assertEqual(len(rows), 413)

    def test_duplicate_occurrences_have_distinct_registry_ids(self):
        with OUTPUT.open(encoding="utf-8", newline="") as handle:
            rows = [row for row in csv.DictReader(handle) if row["record_type"] == "POINT_BULLET"]
        by_point = {}
        for row in rows:
            by_point.setdefault(row["point_number"], []).append(row)
        duplicates = {number: group for number, group in by_point.items() if len(group) > 1}
        self.assertEqual(sorted(map(int, duplicates)), [100, 101, 102, 103, 104, 112, 113, 133])
        for number, group in duplicates.items():
            self.assertEqual(len(group), 2, number)
            self.assertEqual(len({row["registry_id"] for row in group}), 2, number)
            self.assertEqual(sorted(int(row["occurrence_index"]) for row in group), [1, 2])

    def test_every_row_has_a_separate_governed_disposition(self):
        allowed = {"SHIPPED", "PARTIAL", "PROPOSED", "NEEDS_DECISION", "DECIDED", "RND_OR_LORE", "REJECTED"}
        with OUTPUT.open(encoding="utf-8", newline="") as handle:
            rows = list(csv.DictReader(handle))
        for row in rows:
            self.assertIn(row["ledger_status"], allowed, row["registry_id"])
            self.assertTrue(row["ledger_evidence"].strip(), row["registry_id"])
            self.assertTrue(row["source_text"].strip(), row["registry_id"])

    def test_missing_point_numbers_are_not_fabricated_as_requirements(self):
        source = json.loads(SOURCE.read_text(encoding="utf-8"))
        registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
        present = {int(row["point"]) for row in source["points"]}
        missing = set(range(1, 1000)) - present
        self.assertEqual(len(missing), 608)
        with OUTPUT.open(encoding="utf-8", newline="") as handle:
            rows = list(csv.DictReader(handle))
        self.assertFalse(any(int(row["point_number"]) in missing for row in rows if row["record_type"] == "POINT_BULLET"))
        self.assertEqual(len(registry["entries"]), 413)


if __name__ == "__main__":
    unittest.main()
