"""Restricted invoker read models fail closed until least-privilege access is approved."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]


class ReadModelAccessGate(unittest.TestCase):
    def test_product_reality_adapter_fails_before_any_view_query(self):
        source = (ROOT / "omega-product-reality.js").read_text()
        guard = source.index("if(root.__OMEGA_READ_MODEL_ACCESS!==true)")
        query = source.index("sb.from(view).select('*')")
        self.assertLess(guard, query)
        self.assertIn("READ_MODEL_ACCESS_PENDING", source)

    def test_life_surface_does_not_query_the_restricted_projection_by_default(self):
        source = (ROOT / "omega-life-surface.js").read_text()
        guard = source.index("if(window.__OMEGA_READ_MODEL_ACCESS!==true)")
        query = source.index("sb.from('omega_member_life_surface')")
        self.assertLess(guard, query)
        self.assertIn("UNAVAILABLE · READ MODEL ACCESS PENDING", source)

    def test_observatory_uses_explicit_unavailable_state_without_client_grants(self):
        source = (ROOT / "omega-data-observatory.js").read_text()
        guard = source.index("if(window.__OMEGA_READ_MODEL_ACCESS!==true)")
        query = source.index("sb.from('omega_platform_product_reality')")
        self.assertLess(guard, query)
        self.assertIn("RLS-safe platform projection has not been approved", source)
        self.assertNotIn("SECURITY DEFINER", source.upper())

    def test_intelligence_fabric_keeps_other_sources_and_gates_only_platform_projection(self):
        source = (ROOT / "omega-intel-fabric.js").read_text()
        self.assertIn("sb.from('omega_member_knowledge_loom')", source)
        self.assertIn("sb.from('omega_platform_evidence')", source)
        self.assertIn("sb.from('omega_platform_events')", source)
        self.assertIn("window.__OMEGA_READ_MODEL_ACCESS===true", source)
        self.assertIn("READ_MODEL_ACCESS_PENDING", source)


if __name__ == "__main__":
    unittest.main()
