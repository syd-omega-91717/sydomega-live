#!/usr/bin/env python3
"""Regression tests for the Omega asset provenance inventory."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = Path(__file__).resolve().parents[1] / "omega-asset-provenance-audit.py"


class AssetProvenanceAuditTests(unittest.TestCase):
    def test_hashes_local_media_and_marks_rights_unverified(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "assets").mkdir()
            payload = b"example image bytes"
            (root / "assets" / "planet.webp").write_bytes(payload)
            (root / "world.html").write_text(
                '<img src="/assets/planet.webp" alt="Planet">', encoding="utf-8"
            )
            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--root", str(root)],
                check=True, capture_output=True, text=True,
            )
            report = json.loads(result.stdout)
            self.assertEqual(report["summary"]["local_asset_count"], 1)
            asset = report["assets"][0]
            self.assertEqual(asset["path"], "assets/planet.webp")
            self.assertEqual(asset["sha256"], hashlib.sha256(payload).hexdigest())
            self.assertEqual(asset["asset_type"], "image")
            self.assertEqual(asset["reference_count"], 1)
            self.assertEqual(asset["rights_state"], "UNVERIFIED")
            self.assertEqual(asset["ownership_state"], "UNVERIFIED")

    def test_classifies_video_and_remote_references_without_claiming_live(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "media").mkdir()
            (root / "media" / "intro.mp4").write_bytes(b"video")
            (root / "media.html").write_text(
                '<video src="/media/intro.mp4"></video>'
                '<source src="https://cdn.example.test/clip.mp4">', encoding="utf-8"
            )
            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--root", str(root)],
                check=True, capture_output=True, text=True,
            )
            report = json.loads(result.stdout)
            self.assertEqual(report["summary"]["video_count"], 1)
            self.assertEqual(report["remote_references"][0]["source_state"], "REMOTE_REFERENCE_ONLY")
            self.assertEqual(report["remote_references"][0]["availability_state"], "UNVERIFIED")
            self.assertIn("does_not_prove", report["remote_references"][0]["truth_rule"].lower())

    def test_byte_signatures_distinguish_matching_and_mislabeled_extensions(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            assets = root / "assets"
            assets.mkdir()
            png = b"\x89PNG\r\n\x1a\n" + b"fixture-png"
            (assets / "correct.png").write_bytes(png)
            (assets / "mislabelled.jpg").write_bytes(png)
            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--root", str(root)],
                check=True, capture_output=True, text=True,
            )
            report = json.loads(result.stdout)
            rows = {row["path"]: row for row in report["assets"]}
            self.assertEqual(rows["assets/correct.png"]["signature_state"], "MATCH")
            self.assertEqual(rows["assets/correct.png"]["signature_detected_mime"], "image/png")
            self.assertEqual(rows["assets/mislabelled.jpg"]["signature_state"], "MISMATCH")
            self.assertEqual(report["summary"]["signature_match_count"], 1)
            self.assertEqual(report["summary"]["signature_mismatch_count"], 1)

    def test_unknown_bytes_remain_undetermined_not_assumed_safe_or_invalid(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "opaque.webp").write_bytes(b"not a recognized WebP signature")
            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--root", str(root)],
                check=True, capture_output=True, text=True,
            )
            report = json.loads(result.stdout)
            self.assertEqual(report["assets"][0]["signature_state"], "UNDETERMINED")
            self.assertEqual(report["summary"]["signature_undetermined_count"], 1)

    def test_recognizes_common_vector_video_and_model_signatures(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "mark.svg").write_text(
                '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"></svg>',
                encoding="utf-8",
            )
            (root / "clip.mp4").write_bytes(b"\x00\x00\x00\x18ftypisom\x00\x00\x00\x00")
            (root / "clip.webm").write_bytes(b"\x1a\x45\xdf\xa3" + b"fixture")
            (root / "scene.gltf").write_text(
                json.dumps({"asset": {"version": "2.0"}}), encoding="utf-8"
            )
            (root / "mesh.obj").write_text(
                "v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n",
                encoding="utf-8",
            )
            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--root", str(root)],
                check=True, capture_output=True, text=True,
            )
            rows = {row["path"]: row for row in json.loads(result.stdout)["assets"]}
            for name in ("mark.svg", "clip.mp4", "clip.webm", "scene.gltf", "mesh.obj"):
                with self.subTest(asset=name):
                    self.assertEqual(rows[name]["signature_state"], "MATCH")
    def test_live_repository_asset_signature_inventory_is_complete(self):
        with tempfile.TemporaryDirectory() as temp:
            output = Path(temp) / "asset-inventory.json"
            result = subprocess.run(
                [
                    sys.executable, str(SCRIPT),
                    "--root", str(ROOT),
                    "--output", str(output),
                ],
                check=True, capture_output=True, text=True,
            )
            self.assertEqual(result.returncode, 0)
            report = json.loads(output.read_text(encoding="utf-8"))
        summary = report["summary"]
        total = summary["local_asset_count"]
        classified = (
            summary["signature_match_count"]
            + summary["signature_mismatch_count"]
            + summary["signature_undetermined_count"]
        )
        self.assertGreater(total, 0)
        self.assertEqual(classified, total)
        print(
            "ASSET_SIGNATURE_INVENTORY "
            f"local_assets={total} "
            f"match={summary['signature_match_count']} "
            f"mismatch={summary['signature_mismatch_count']} "
            f"undetermined={summary['signature_undetermined_count']} "
            f"rights_unverified={summary['rights_unverified_count']}"
        )

    def test_output_file_is_valid_json(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            out = root / "reports" / "assets.json"
            subprocess.run(
                [sys.executable, str(SCRIPT), "--root", str(root), "--output", str(out)],
                check=True, capture_output=True, text=True,
            )
            self.assertEqual(json.loads(out.read_text(encoding="utf-8"))["schema_version"], 1)


if __name__ == "__main__":
    unittest.main()
