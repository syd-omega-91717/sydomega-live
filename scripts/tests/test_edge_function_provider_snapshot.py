#!/usr/bin/env python3
"""Validate the checked-in Supabase Edge Function provider/source snapshot."""
from __future__ import annotations

import hashlib
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SNAPSHOT = ROOT / "docs/runtime/supabase-edge-functions-live.json"
FUNCTIONS = ROOT / "supabase/functions"


class EdgeFunctionProviderSnapshotTests(unittest.TestCase):
    def test_all_configured_functions_are_active_and_source_matched(self) -> None:
        snapshot = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
        self.assertEqual(snapshot.get("provider_project_id"), "ydqhzvvoyufiiqvzcjns")
        self.assertEqual(snapshot.get("provider_function_count"), 22)
        source_tree_commit = snapshot.get("source_tree_commit")
        self.assertIsInstance(source_tree_commit, str)
        self.assertRegex(source_tree_commit, r"^[0-9a-f]{40}$")
        self.assertTrue(snapshot.get("captured_at"))

        rows = snapshot.get("functions", {})
        deployed = {slug: row for slug, row in rows.items() if row.get("state") == "DEPLOYED"}
        pending = {slug: row for slug, row in rows.items() if row.get("state") == "PENDING_DEPLOY"}
        local_only = {slug: row for slug, row in rows.items() if row.get("state") == "LOCAL_ONLY"}
        self.assertEqual(len(rows), 27, "expected 22 deployed and five explicitly local-only functions")
        # PENDING_DEPLOY = provider-ACTIVE but running an older build than the repo source; blob SHAs
        # track the repo source, live_sha256 still describes the provider's build.
        self.assertEqual(len(deployed) + len(pending), 22)
        for slug, row in pending.items():
            self.assertTrue(row.get("pending_note"), f"{slug}: PENDING_DEPLOY must say why")
            self.assertEqual(row.get("provider_status"), "ACTIVE")
            self.assertEqual(row.get("source_parity"), "SOURCE_AHEAD_OF_PROVIDER")
            deployed[slug] = row
        self.assertEqual(len(local_only), 5)

        for slug, row in sorted(deployed.items()):
            with self.subTest(function=slug):
                self.assertEqual(row.get("provider_status"), "ACTIVE")
                if row.get("state") == "DEPLOYED":
                    self.assertEqual(row.get("source_parity"), "EXACT_ENTRYPOINT_MATCH")
                self.assertIsInstance(row.get("verify_jwt"), bool)
                self.assertRegex(row.get("live_sha256", ""), r"^[0-9a-f]{64}$")
                self.assertEqual(row.get("provider_observed_at"), snapshot.get("captured_at"))

                entrypoint = FUNCTIONS / slug / "index.ts"
                self.assertTrue(entrypoint.is_file(), f"missing local entrypoint: {entrypoint}")
                content = entrypoint.read_bytes()
                blob = b"blob " + str(len(content)).encode("ascii") + b"\0" + content
                actual_blob_sha = hashlib.sha1(blob).hexdigest()
                self.assertEqual(
                    row.get("repository_blob_sha"),
                    actual_blob_sha,
                    f"{slug}: provider parity snapshot points at a stale repository blob",
                )
                for relative, expected in row.get("repository_files_blob_sha", {}).items():
                    dependency = (entrypoint.parent / relative).resolve()
                    self.assertTrue(dependency.is_file(), f"{slug}: missing dependency {relative}")
                    dependency_content = dependency.read_bytes()
                    dependency_blob = (
                        b"blob " + str(len(dependency_content)).encode("ascii") + b"\0" + dependency_content
                    )
                    self.assertEqual(
                        expected,
                        hashlib.sha1(dependency_blob).hexdigest(),
                        f"{slug}: provider parity snapshot points at a stale dependency blob ({relative})",
                    )

        for slug, row in local_only.items():
            with self.subTest(function=slug):
                self.assertEqual(row.get("provider_status"), "NOT_LISTED")
                self.assertEqual(row.get("source_parity"), "NOT_DEPLOYED")
                self.assertNotIn("live_sha256", row)


if __name__ == "__main__":
    unittest.main()
