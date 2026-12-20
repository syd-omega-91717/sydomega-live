"""LIFE's verified-learning count comes from an exact count query, not from the 20-row list slice (Codex P2 on the core strip)."""
import pathlib, unittest

JS = (pathlib.Path(__file__).resolve().parents[2] / "omega-life.js").read_text(encoding="utf-8")


class RelearnExactCount(unittest.TestCase):
    def test_an_exact_count_query_for_points_above_zero_exists(self):
        self.assertIn("select('id',{count:'exact',head:true}).eq('user_id',uid).gt('points_earned',0)", JS)

    def test_both_readings_use_the_exact_total_and_never_the_slice_length(self):
        self.assertIn("set('relearn-count',verifiedTotal==null?'—':String(verifiedTotal));", JS)
        self.assertIn("set('core-relearn',verifiedTotal==null?'—':verifiedTotal?verifiedTotal+' verified':'none yet');", JS)
        self.assertNotIn("String(verifiedLearning.length)", JS)
        self.assertNotIn("verifiedLearning.length+' verified'", JS)

    def test_a_failed_count_is_a_dash_not_a_made_up_number(self):
        self.assertIn("(!results[5].error&&Number.isFinite(results[5].count))?results[5].count:null", JS)


if __name__ == "__main__":
    unittest.main()
