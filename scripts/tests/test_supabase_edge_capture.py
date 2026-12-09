#!/usr/bin/env python3
"""Offline contract for scripts/supabase-edge-capture.py (fake provider, no network)."""
from __future__ import annotations
import importlib.util, json, shutil, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("edge_capture", ROOT / "scripts/supabase-edge-capture.py")
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
SNAP = json.loads((ROOT / "docs/runtime/supabase-edge-functions-live.json").read_text())


def fake_provider(tmp: Path, mutate=None):
    """Copy the repo's function tree as the 'provider' copy and list every non-local function."""
    dst = tmp / "supabase" / "functions"
    shutil.copytree(ROOT / "supabase/functions", dst)
    listing = [
        {"slug": s, "version": r["version"] + 1, "verify_jwt": r["verify_jwt"], "status": "ACTIVE",
         "updated_at": 1796000000000, "ezbr_sha256": "a" * 64}
        for s, r in SNAP["functions"].items() if r["state"] != "LOCAL_ONLY"
    ]
    if mutate: mutate(dst, listing)
    return listing


class EdgeCapture(unittest.TestCase):
    def run_capture(self, mutate=None):
        with tempfile.TemporaryDirectory() as t:
            tmp = Path(t)
            listing = fake_provider(tmp, mutate)
            return mod.capture(SNAP, listing, tmp, "2026-12-10T00:00:00.000Z", "f" * 40)

    def test_byte_identical_provider_is_deployed_with_fresh_provider_facts(self):
        proposed, _, problems = self.run_capture()
        self.assertEqual(problems, [])
        ci = proposed["functions"]["content-ingest"]
        self.assertEqual(ci["state"], "DEPLOYED")
        self.assertEqual(ci["source_parity"], "EXACT_ENTRYPOINT_MATCH")
        self.assertNotIn("pending_note", ci)
        self.assertEqual(ci["version"], SNAP["functions"]["content-ingest"]["version"] + 1)
        self.assertEqual(ci["provider_observed_at"], "2026-12-10T00:00:00.000Z")
        self.assertEqual(proposed["source_tree_commit"], "f" * 40)

    def test_differing_provider_copy_stays_pending_never_deployed(self):
        def mutate(dst, _):
            p = dst / "content-ingest" / "index.ts"; p.write_text(p.read_text() + "\n// older build\n")
        proposed, _, _ = self.run_capture(mutate)
        ci = proposed["functions"]["content-ingest"]
        self.assertEqual(ci["state"], "PENDING_DEPLOY")
        self.assertEqual(ci["source_parity"], "SOURCE_AHEAD_OF_PROVIDER")
        self.assertIn("index.ts=DIFFERS", ci["pending_note"])

    def test_missing_provider_dependency_is_unverified_not_parity(self):
        def mutate(dst, _):
            (dst / "_shared" / "content-validation.mjs").unlink()
        proposed, _, _ = self.run_capture(mutate)
        ci = proposed["functions"]["content-ingest"]
        self.assertEqual(ci["state"], "PENDING_DEPLOY")
        self.assertIn("UNVERIFIED", ci["pending_note"])

    def test_function_missing_from_provider_is_a_problem(self):
        def mutate(_, listing):
            listing[:] = [f for f in listing if f["slug"] != "rankings"]
        _, _, problems = self.run_capture(mutate)
        self.assertTrue(any(p.startswith("rankings:") for p in problems))

    def test_unclassified_provider_function_is_a_problem(self):
        def mutate(_, listing):
            listing.append({"slug": "surprise", "version": 1, "verify_jwt": True, "status": "ACTIVE", "updated_at": 1, "ezbr_sha256": "b" * 64})
        _, _, problems = self.run_capture(mutate)
        self.assertTrue(any("surprise" in p for p in problems))

    def test_capture_never_mutates_the_input_snapshot(self):
        before = json.dumps(SNAP, sort_keys=True)
        self.run_capture()
        self.assertEqual(json.dumps(SNAP, sort_keys=True), before)


if __name__ == "__main__":
    unittest.main()
