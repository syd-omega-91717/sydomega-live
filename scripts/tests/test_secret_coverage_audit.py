#!/usr/bin/env python3
"""Tests for the static Edge Function secret-name coverage audit."""

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "secret-coverage-audit.py"
SPEC = importlib.util.spec_from_file_location("secret_coverage_audit", SCRIPT)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError(f"cannot load {SCRIPT}")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class SecretCoverageAuditTests(unittest.TestCase):
    def make_repo(self, root: Path) -> None:
        (root / "supabase/functions/_shared").mkdir(parents=True)
        (root / "supabase/functions/concierge").mkdir(parents=True)
        (root / "scripts").mkdir(parents=True)
        (root / "supabase/functions/concierge/index.ts").write_text(
            'const url = Deno.env.get("SUPABASE_URL");\n'
            'const keyName = provider === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENAI_API_KEY";\n',
            encoding="utf-8",
        )
        (root / "supabase/functions/_shared/provider.ts").write_text(
            "const key = (p: string, s: string) => 'OMEGA_PROVIDER_' + p + '_' + s;\n"
            "const secret = Deno.env.get(key(provider, 'SECRET'));\n"
            'const worker = Deno.env.get("OMEGA_PROVIDER_WORKER_SECRET");\n'
            'const platform = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");\n'
            'const platformKeys = Deno.env.get("SUPABASE_SECRET_KEYS");\n',
            encoding="utf-8",
        )
        (root / "scripts/check-secrets.sh").write_text(
            'REQUIRED["concierge"]="ANTHROPIC_API_KEY"\n',
            encoding="utf-8",
        )

    def test_detects_missing_names_and_dynamic_provider_family(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_repo(root)
            result = MODULE.audit(root)
        self.assertEqual(result["status"], "FAIL")
        self.assertIn("OPENAI_API_KEY", result["uncovered_secret_names"])
        self.assertIn("OMEGA_PROVIDER_WORKER_SECRET", result["uncovered_secret_names"])
        self.assertEqual(
            result["dynamic_secret_patterns"][0]["pattern"],
            "OMEGA_PROVIDER_*_SECRET",
        )
        self.assertNotIn(
            "SUPABASE_SERVICE_ROLE_KEY",
            result["uncovered_secret_names"],
        )
        self.assertIn("SUPABASE_SECRET_KEYS", result["source_secret_names"])
        self.assertIn("SUPABASE_SECRET_KEYS", result["platform_managed_excluded_from_checker_gap"])
        self.assertNotIn("SUPABASE_SECRET_KEY", result["source_secret_names"])

    def test_checker_coverage_is_read_from_declarations(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_repo(root)
            (root / "scripts/check-secrets.sh").write_text(
                'REQUIRED["concierge"]="ANTHROPIC_API_KEY"\n'
                'OPTIONAL["concierge"]="OPENAI_API_KEY"\n'
                'REQUIRED["worker"]="OMEGA_PROVIDER_WORKER_SECRET"\n'
                'OPTIONAL["worker"]="OMEGA_EMBEDDING_GATEWAY_SECRET"\n',
                encoding="utf-8",
            )
            result = MODULE.audit(root)
        self.assertIn("OPENAI_API_KEY", result["checker_secret_names"])
        self.assertIn("OMEGA_PROVIDER_WORKER_SECRET", result["checker_secret_names"])
        self.assertIn("OPENAI_API_KEY", result["optional_checker_secret_names"])
        self.assertIn("OMEGA_EMBEDDING_GATEWAY_SECRET", result["optional_checker_secret_names"])
        self.assertIn("OMEGA_PROVIDER_WORKER_SECRET", result["required_checker_secret_names"])
        self.assertNotIn("OPENAI_API_KEY", result["required_checker_secret_names"])
        self.assertNotIn("OPENAI_API_KEY", result["uncovered_secret_names"])

    def test_missing_checker_is_reported_without_crashing(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "supabase/functions").mkdir(parents=True)
            (root / "supabase/functions/index.ts").write_text(
                'const key = Deno.env.get("EXAMPLE_API_KEY");', encoding="utf-8"
            )
            result = MODULE.audit(root)
        self.assertEqual(result["status"], "FAIL")
        self.assertTrue(result["issues"])

    def test_json_mode_never_claims_secret_access(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_repo(root)
            with patch("sys.argv", [
                "secret-coverage-audit.py", "--root", str(root), "--json"
            ]), patch("builtins.print") as printer:
                exit_code = MODULE.main()
        self.assertEqual(exit_code, 1)
        payload = json.loads(printer.call_args.args[0])
        self.assertFalse(payload["secret_values_read"])
        self.assertFalse(payload["provider_calls_made"])
        self.assertIn("uncovered_secret_names", payload)

    def test_live_repository_inventory_runs_and_reports_names_only(self):
        result = MODULE.audit(ROOT)
        self.assertGreater(result["function_source_files_scanned"], 0)
        self.assertIn(result["status"], {"PASS", "PARTIAL", "FAIL"})
        self.assertFalse(result["secret_values_read"])
        self.assertFalse(result["provider_calls_made"])
        self.assertIsInstance(result["source_secret_names"], list)
        self.assertIn("SUPABASE_SECRET_KEYS", result["source_secret_names"])
        self.assertIn("SUPABASE_SECRET_KEYS", result["platform_managed_excluded_from_checker_gap"])
        self.assertIsInstance(result["uncovered_secret_names"], list)
        self.assertIn("OPENAI_API_KEY", result["optional_checker_secret_names"])
        self.assertIn("OMEGA_EMBEDDING_GATEWAY_SECRET", result["optional_checker_secret_names"])
        self.assertIn("OMEGA_MEDIA_PROVIDER_SECRET", result["optional_checker_secret_names"])
        self.assertIn("OMEGA_PROVIDER_WORKER_SECRET", result["required_checker_secret_names"])
        resolved_files = {item["file"] for item in result["resolved_dynamic_reads"]}
        self.assertIn("supabase/functions/_shared/omega-model-router.ts", resolved_files)
        self.assertFalse(any("omega-model-router.ts" in item for item in result["unresolved_dynamic_reads"]))
        print(
            "Live secret-name coverage inventory (no values): "
            f"status={result['status']} "
            f"source_files={result['function_source_files_scanned']} "
            f"source_names={len(result['source_secret_names'])} "
            f"checker_names={len(result['checker_secret_names'])} "
            f"uncovered_names={len(result['uncovered_secret_names'])} "
            f"uncovered_name_list={','.join(result['uncovered_secret_names']) or 'none'} "
            f"dynamic_families={','.join(item['pattern'] for item in result['dynamic_secret_patterns']) or 'none'} "
            f"resolved_reads={len(result['resolved_dynamic_reads'])} "
            f"unresolved_reads={','.join(result['unresolved_dynamic_reads']) or 'none'}"
        )

    def test_model_router_dynamic_reader_is_resolved_only_with_static_key_mapping(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_repo(root)
            router = root / "supabase/functions/_shared/omega-model-router.ts"
            router.write_text(
                "readEnv: EnvReader = (name) => Deno.env.get(name);\n"
                'const keyName = provider === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENAI_API_KEY";\n'
                "const apiKey = readEnv(keyName);\n",
                encoding="utf-8",
            )
            self.assertEqual(router.relative_to(root).as_posix(), "supabase/functions/_shared/omega-model-router.ts")
            fixture_source = router.read_text(encoding="utf-8")
            self.assertIn("Deno.env.get(name)", fixture_source)
            self.assertIn("readEnv(keyName)", fixture_source)
            self.assertIn('keyName = provider === "anthropic"', fixture_source)
            result = MODULE.audit(root)
        self.assertEqual(result["unresolved_dynamic_reads"], [])
        self.assertEqual(len(result["resolved_dynamic_reads"]), 1)
        self.assertEqual(
            result["resolved_dynamic_reads"][0]["file"],
            "supabase/functions/_shared/omega-model-router.ts",
        )

    def test_model_router_reader_stays_unresolved_without_expected_key_branch(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.make_repo(root)
            router = root / "supabase/functions/_shared/omega-model-router.ts"
            router.write_text(
                "readEnv: EnvReader = (name) => Deno.env.get(name);\n"
                'const keyName = provider === "custom" ? "CUSTOM_PROVIDER_SECRET" : "OTHER_SECRET";\n'
                "const apiKey = readEnv(keyName);\n",
                encoding="utf-8",
            )
            result = MODULE.audit(root)
        self.assertEqual(result["resolved_dynamic_reads"], [])
        self.assertEqual(
            result["unresolved_dynamic_reads"],
            ["supabase/functions/_shared/omega-model-router.ts: Deno.env.get(name)"],
        )

    def test_unrecognized_dynamic_reader_remains_unresolved(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "supabase/functions/unknown").mkdir(parents=True)
            (root / "supabase/functions/unknown/index.ts").write_text(
                "const value = Deno.env.get(name);\n",
                encoding="utf-8",
            )
            result = MODULE.audit(root)
        self.assertEqual(result["resolved_dynamic_reads"], [])
        self.assertEqual(
            result["unresolved_dynamic_reads"],
            ["supabase/functions/unknown/index.ts: Deno.env.get(name)"],
        )

    def test_help_is_available(self):
        with patch("sys.argv", ["secret-coverage-audit.py", "--help"]):
            with self.assertRaises(SystemExit) as raised:
                MODULE.main()
        self.assertEqual(raised.exception.code, 0)


if __name__ == "__main__":
    unittest.main()
