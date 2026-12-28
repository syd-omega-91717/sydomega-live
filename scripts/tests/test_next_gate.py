"""I21: distance to the next gate on the dashboard home (OmegaCharacterCard.nextGate).

nextGate is a subtraction of two recorded numbers: the member's authority and the first canon gate above it. This file runs the card's own
function (extracted verbatim) in node against omega-canon.json at every gate boundary and pins the honesty contract: no authority, no distance;
every gate passed, no next gate; the stage a crossing begins is the canon's name, never a copy; the home draws it as a text node and never
inside a stage table."""
import json
import pathlib
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
CARD = (ROOT / "omega-character-card.js").read_text(encoding="utf-8")
HOME = (ROOT / "omega-ecosystem-home.js").read_text(encoding="utf-8")
CANON = json.loads((ROOT / "omega-canon.json").read_text(encoding="utf-8"))
GATES = CANON["authority"]["gates"]
NAMES = CANON["authority"]["gate_names"]


def fn(src, name):
    i = src.index("function " + name + "(")
    depth, j = 0, src.index("{", i)
    k = j
    while True:
        if src[k] == "{":
            depth += 1
        elif src[k] == "}":
            depth -= 1
            if depth == 0:
                return src[i:k + 1]
        k += 1


def run(auth):
    code = (
        "var STAGE_COUNT = 9;\n" + fn(CARD, "nextGate") + "\n"
        "var canon = {authority: " + json.dumps(CANON["authority"]) + "};\n"
        "var auth = " + ("null" if auth is None else repr(auth)) + ";\nconsole.log(JSON.stringify(nextGate(auth, canon)));"
    )
    return json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)


class NextGate(unittest.TestCase):
    def test_every_boundary(self):
        for i, g in enumerate(GATES):
            under = run(g - 0.0001)
            self.assertEqual(under["n"], i + 1, f"just under gate {i + 1}")
            self.assertAlmostEqual(under["gap"], 0.0001, places=6)
            if i + 1 < len(GATES):
                self.assertEqual(run(g)["n"], i + 2, f"exactly on gate {i + 1} has passed it")

    def test_zero_authority_points_at_the_first_gate(self):
        r = run(0)
        self.assertEqual((r["n"], r["at"]), (1, GATES[0]))
        self.assertAlmostEqual(r["gap"], GATES[0])

    def test_all_gates_passed_means_no_next_gate(self):
        self.assertIsNone(run(CANON["authority"]["apex"]))

    def test_no_authority_no_distance(self):
        self.assertIsNone(run(None))

    def test_begun_stage_is_the_canons_name_and_stops_at_nine(self):
        self.assertEqual(run(0)["stage"], {"n": 2, "name": NAMES[1]})
        self.assertEqual(run(GATES[6] + 0.01)["stage"]["n"], 9)
        self.assertIsNone(run(GATES[7] + 0.01)["stage"], "no tenth stage")

    def test_home_draws_it_as_text_and_reads_the_card(self):
        self.assertIn("C.nextGate(auth, canon)", HOME)
        self.assertIn("if (next)", HOME)
        body = HOME[HOME.index("function renderAscension"):HOME.index("/* ── boot")]
        self.assertNotIn("innerHTML", body)
        for n in NAMES:
            self.assertNotIn("'" + n + "'", HOME, f"hand-typed gate/stage name {n}")


if __name__ == "__main__":
    unittest.main()
