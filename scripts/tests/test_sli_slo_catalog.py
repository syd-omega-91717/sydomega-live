"""Tests for SLI/SLO evidence completeness and truthful unavailable states."""

import copy
import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location(
    "validate_sli_slo_catalog", ROOT / "scripts" / "validate-sli-slo-catalog.py"
)
VALIDATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(VALIDATOR)


class SliSloCatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = VALIDATOR.load_catalog()

    def test_repository_catalog_is_complete_and_valid(self):
        issues = VALIDATOR.validate_catalog(self.catalog, ROOT)
        self.assertEqual(issues, [])

    def test_unavailable_sli_cannot_claim_zero_or_a_numeric_target(self):
        catalog = copy.deepcopy(self.catalog)
        item = next(x for x in catalog["slis"] if x["state"] == "UNAVAILABLE")
        item["target"]["value"] = 0
        issues = VALIDATOR.validate_catalog(catalog, ROOT)
        self.assertTrue(any("unavailable evidence cannot have a numeric" in issue for issue in issues))

    def test_observed_evidence_cannot_be_marked_enforced(self):
        catalog = copy.deepcopy(self.catalog)
        item = next(x for x in catalog["slis"] if x["state"] == "OBSERVED_NOT_AGGREGATED")
        item["target"]["state"] = "ENFORCED"
        issues = VALIDATOR.validate_catalog(catalog, ROOT)
        self.assertTrue(any("cannot claim an enforced SLO" in issue for issue in issues))

    def test_missing_formula_window_or_owner_fails(self):
        catalog = copy.deepcopy(self.catalog)
        catalog["slis"][0]["owner"] = ""
        catalog["slis"][0]["formula"] = ""
        catalog["slis"][0]["window"] = ""
        issues = VALIDATOR.validate_catalog(catalog, ROOT)
        self.assertTrue(any(".owner is required" in issue for issue in issues))
        self.assertTrue(any(".formula is required" in issue for issue in issues))
        self.assertTrue(any(".window is required" in issue for issue in issues))

    def test_duplicate_sli_ids_fail(self):
        catalog = copy.deepcopy(self.catalog)
        catalog["slis"][1]["id"] = catalog["slis"][0]["id"]
        issues = VALIDATOR.validate_catalog(catalog, ROOT)
        self.assertTrue(any("duplicate SLI id" in issue for issue in issues))

    def test_observed_source_must_reference_a_real_workflow(self):
        catalog = copy.deepcopy(self.catalog)
        catalog["slis"][0]["source"]["workflow"] = ".github/workflows/not-a-real-workflow.yml"
        issues = VALIDATOR.validate_catalog(catalog, ROOT)
        self.assertTrue(any(".source.workflow must reference an existing workflow" in issue for issue in issues))

    def test_unknown_and_stale_evidence_never_count_as_healthy(self):
        self.assertFalse(self.catalog["policy"]["unknown_is_healthy"])
        states = self.catalog["policy"]["freshness_states"]
        self.assertEqual(states["expired"], "STALE")
        self.assertEqual(states["missing"], "UNAVAILABLE")

    def test_percentile_slo_requires_a_minimum_sample_count(self):
        catalog = copy.deepcopy(self.catalog)
        catalog["policy"]["percentile_minimum_samples"] = 1
        issues = VALIDATOR.validate_catalog(catalog, ROOT)
        self.assertTrue(any("percentile_minimum_samples must be at least 20" in issue for issue in issues))


if __name__ == "__main__":
    unittest.main()
