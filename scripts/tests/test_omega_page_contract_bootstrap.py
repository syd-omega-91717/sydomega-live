#!/usr/bin/env python3
"""Regression tests for the evidence-only page contract bootstrap."""

import json
import os
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

class BootstrapContractTest(unittest.TestCase):
    def test_help_is_fast_and_descriptive(self):
        path = ROOT / "scripts" / "omega-page-contract-bootstrap.py"
        p = subprocess.run(
            [sys.executable, str(path), "--help"],
            cwd=ROOT, capture_output=True, text=True, timeout=5
        )
        self.assertEqual(p.returncode, 0)
        self.assertIn("evidence-only bootstrap inventory", p.stdout)

    def test_promote_preserves_reviewed_contract_and_redirect_semantics(self):
        import importlib.util
        import tempfile
        from unittest.mock import patch

        path = ROOT / "scripts" / "omega-page-contract-bootstrap.py"
        spec = importlib.util.spec_from_file_location("omega_page_contract_bootstrap_test", path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)

        with tempfile.TemporaryDirectory() as directory:
            temp = Path(directory)
            contracts_path = temp / "omega-page-contracts.json"
            tasks_path = temp / "omega-page-review-tasks.json"
            cores_path = temp / "page-cores.json"
            contracts_path.write_text(json.dumps({
                "contracts": [{
                    "page_id": "graph-anomalies",
                    "purpose": "Legacy compatibility route redirects to /insight.html?lens=anomaly; canonical graph experience lives in INSIGHT.",
                    "domain": "Intelligence",
                    "primary_role": "Member graph exploration",
                    "data_sources": {"supabase_tables": [], "supabase_rpcs": []},
                    "capabilities": ["UNVERIFIED"],
                    "authorization": "MEMBER",
                    "truth_states": ["LIVE", "UNAVAILABLE"],
                    "asset_requirements": "UNVERIFIED",
                    "events": ["page_view"],
                    "failure_paths": ["redirect_failure"],
                    "accessibility": "WCAG AA review pending",
                    "responsive": "responsive",
                    "tasks": {"state": "READY", "ids": ["PAGE::graph-anomalies::REVIEW"]},
                    "traceability": {"data_evidence": "none — compatibility redirect only"},
                    "evidence": {"reviewed_by": "test"},
                }]
            }), encoding="utf-8")
            tasks_path.write_text(json.dumps({
                "tasks": [{
                    "task_id": "PAGE::graph-anomalies::REVIEW",
                    "state": "COMPLETED",
                    "owner": "S.Y.D",
                    "evidence_status": "VERIFIED",
                }]
            }), encoding="utf-8")
            cores_path.write_text(json.dumps({
                "redirects": {"graph-anomalies": "/insight.html?lens=anomaly"}
            }), encoding="utf-8")

            row = {
                "page_id": "graph-anomalies",
                "path": "graph-anomalies.html",
                "candidate_capabilities": [],
                "candidate_domains": [],
                "evidence": {
                    "title": "Graph Anomalies Route",
                    "h1": [],
                    "scripts": ["/bg.js"],
                    "supabase_tables": [],
                    "supabase_rpcs": [],
                    "interactive_counts": {"buttons": 0},
                    "media_counts": {"images": 0},
                },
            }
            with patch.object(module, "CONTRACTS_OUT", contracts_path), \
                 patch.object(module, "TASKS_OUT", tasks_path), \
                 patch.object(module, "PAGE_CORES", cores_path):
                module.promote([row])

            contract = json.loads(contracts_path.read_text(encoding="utf-8"))["contracts"][0]
            task = json.loads(tasks_path.read_text(encoding="utf-8"))["tasks"][0]
            self.assertIn("/insight.html?lens=anomaly", contract["purpose"])
            self.assertEqual(contract["data_sources"], {"supabase_tables": [], "supabase_rpcs": []})
            self.assertEqual(contract["traceability"]["data_evidence"], "none — compatibility redirect only")
            self.assertEqual(contract["authorization"], "MEMBER")
            self.assertEqual(contract["truth_states"], ["LIVE", "UNAVAILABLE"])
            self.assertEqual(contract["accessibility"], "WCAG AA review pending")
            self.assertEqual(contract["tasks"]["state"], "READY")
            self.assertEqual(contract["evidence"]["reviewed_by"], "test")
            self.assertEqual(task["state"], "COMPLETED")
            self.assertEqual(task["owner"], "S.Y.D")
            self.assertEqual(task["evidence_status"], "VERIFIED")

    def test_output_is_not_the_authoritative_registry(self):
        path = ROOT / "config" / "omega-page-contract-bootstrap.json"
        if not path.exists():
            subprocess.run(
                [sys.executable, str(ROOT / "scripts" / "omega-page-contract-bootstrap.py")],
                cwd=ROOT, check=True
            )
        report = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(
            report["authority"],
            "evidence-only; does not populate config/omega-page-contracts.json",
        )
        self.assertGreater(report["page_count"], 0)
        for row in report["pages"]:
            self.assertFalse(row["authoritative_contract_present"])
            self.assertEqual(row["contract_state"], "BOOTSTRAP_OPEN")
            self.assertEqual(
                len(row["remediation_tasks"]),
                len(set(row["remediation_tasks"])),
            )
            self.assertEqual(row["truth_rule"], "SOURCE_EVIDENCE_ONLY")

if __name__ == "__main__":
    unittest.main()
