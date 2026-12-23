"""A hub's "Start here" strip must not offer one page twice under two names (Cosmos showed Houses twice)."""
import unittest
from pathlib import Path

SRC = (Path(__file__).resolve().parents[2] / "omega-calm-hubs.js").read_text(encoding="utf-8")


class CalmHubTilesUnique(unittest.TestCase):
    def test_links_and_buttons_are_deduplicated_by_destination(self):
        body = SRC[SRC.index("function collect()"):SRC.index("function accent()")]
        self.assertIn("seen[key] || shown[to]", body)
        self.assertEqual(body.count("shown[to] = 1"), 2)  # anchors and #hub-tools buttons

    def test_module_query_and_plain_route_are_one_destination(self):
        self.assertIn("searchParams.get('omega_module')", SRC)


if __name__ == "__main__":
    unittest.main()
