#!/usr/bin/env python3
"""Regression tests for native command dispatch in the unified contract runner."""
import importlib.util
import os
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("contract_suite", ROOT / "scripts" / "contract-suite.py")
SUITE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SUITE)


class ContractSuiteRunnerTests(unittest.TestCase):
    def test_python_gate_uses_current_python(self):
        with tempfile.TemporaryDirectory() as tmp:
            script = Path(tmp) / "gate.py"
            script.write_text("print('PYTHON_GATE=PASS')\\n", encoding="utf-8")
            code, output = SUITE.run_gate([str(script)])
        self.assertEqual(code, 0, output)
        self.assertIn("PYTHON_GATE=PASS", output)

    def test_node_gate_runs_with_native_executable(self):
        code, output = SUITE.run_gate(["node", "-e", "process.stdout.write('NODE_GATE=PASS\\n')"])
        self.assertEqual(code, 0, output)
        self.assertIn("NODE_GATE=PASS", output)

    def test_missing_native_executable_is_reported_as_gate_failure(self):
        code, output = SUITE.run_gate(["omega-command-that-does-not-exist-91717"])
        self.assertEqual(code, 127)
        self.assertIn("could not execute", output)


if __name__ == "__main__":
    unittest.main()
