"""Static guard for the dated Supabase live/source reconciliation snapshot."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = json.loads((ROOT / "docs/runtime/supabase-edge-functions-live.json").read_text(encoding="utf-8"))
AUTH = json.loads((ROOT / "config/omega-edge-function-auth.json").read_text(encoding="utf-8"))
CONFIG = (ROOT / "supabase/config.toml").read_text(encoding="utf-8")


class SupabaseLiveReconciliation(unittest.TestCase):
    def test_live_inventory_and_auth_registry_are_aligned(self):
        functions = MANIFEST["functions"]
        deployed = {name: item for name, item in functions.items() if item["state"] == "DEPLOYED"}
        expected_local_only = {
            "checkout", "event-ingest", "graphify-ai-ingest",
            "graphify-ai-query", "weekly-digest",
        }
        local_only = {name for name, item in functions.items() if item["state"] == "LOCAL_ONLY"}
        self.assertEqual(len(deployed), 22)
        self.assertEqual(MANIFEST["provider_function_count"], 22)
        self.assertEqual(local_only, expected_local_only)
        self.assertEqual(MANIFEST["inventory_summary"]["provider_active_count"], 22)
        self.assertEqual(MANIFEST["inventory_summary"]["local_only_count"], 5)
        self.assertEqual(set(deployed), set(AUTH["functions"]))
        config_names = {line[len("[functions."): -1] for line in CONFIG.splitlines() if line.startswith("[functions.") and line.endswith("]")}
        self.assertEqual(config_names, set(deployed))
        for name, item in deployed.items():
            self.assertEqual(item["provider_status"], "ACTIVE", name)
            self.assertEqual(item["source_parity"], "EXACT_ENTRYPOINT_MATCH", name)
            self.assertIn(item["verification_scope"], {"ENTRYPOINT_ONLY", "ENTRYPOINT_AND_DECLARED_DEPENDENCIES"}, name)
            self.assertEqual(item["verify_jwt"], AUTH["functions"][name]["verify_jwt"], name)
            self.assertTrue((ROOT / "supabase/functions" / name / "index.ts").is_file(), name)
            block = CONFIG.split(f"[functions.{name}]", 1)[1].split("[functions.", 1)[0]
            self.assertIn(f"verify_jwt = {str(item['verify_jwt']).lower()}", block, name)

    def test_repository_and_live_migration_inventory_have_exact_parity(self):
        migration_count = len(list((ROOT / "supabase/migrations").glob("*.sql")))
        inventory = MANIFEST["migration_inventory"]
        self.assertEqual(migration_count, inventory["repository_migration_count"])
        self.assertEqual(inventory["repository_migration_count"], 450)
        self.assertEqual(inventory["provider_applied_migration_count"], 450)
        self.assertEqual(inventory["repository_only_versions"], [])
        self.assertEqual(inventory["provider_only_versions"], [])
        self.assertEqual(inventory["status"], "EXACT_PARITY")

    def test_unconfigured_providers_and_held_flags_are_not_misreported_as_live(self):
        providers = MANIFEST["provider_registry_inventory"]
        self.assertEqual(providers["count"], 13)
        self.assertEqual(providers["configured"], 0)
        self.assertEqual(providers["unconfigured"], 13)
        self.assertFalse(MANIFEST["feature_flags"]["graphify_ai_enabled"])
        self.assertFalse(MANIFEST["feature_flags"]["payments_enabled"])
        self.assertFalse(MANIFEST["feature_flags"]["weekly_digest_enabled"])
        self.assertFalse(MANIFEST["feature_flags"]["kyc_intake_enabled"])
        self.assertFalse(MANIFEST["feature_flags"]["life_profile_people_enabled"])


if __name__ == "__main__":
    unittest.main()
