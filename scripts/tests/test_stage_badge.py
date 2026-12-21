"""N238's low-risk slice: the member's named stage (OmegaCharacterCard.stageOf), shown on the dashboard home.

The nine stages are the canon's first nine gate names, and a stage begins when the gate before it is passed (stage = gates passed + 1, held at 9).
ascension.html already applies that rule to the same authority score in its own hand-typed STAGES table, so this file pins the two against each other
(CLAUDE.md 8.1 class 8, two divergent copies of one canon table) and pins the honesty contract: no authority, no stage; no stage table in the home module;
the stage line is a text node. Awarding the honors badge and issuing the certificate on a promotion is NOT built (the certificate is an owner-only RPC)."""
import json
import pathlib
import re
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
CARD = (ROOT / "omega-character-card.js").read_text(encoding="utf-8")
HOME = (ROOT / "omega-ecosystem-home.js").read_text(encoding="utf-8")
ASC = (ROOT / "ascension.html").read_text(encoding="utf-8")
CANON = json.loads((ROOT / "omega-canon.json").read_text(encoding="utf-8"))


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


def run_stage(auth):
    """Run the card's own gatesPassed + stageOf (extracted verbatim) on the canon, in node."""
    code = (
        "var STAGE_COUNT = 9;\n" + fn(CARD, "gatesPassed") + "\n" + fn(CARD, "stageOf") + "\n"
        "var canon = {authority: " + json.dumps(CANON["authority"]) + "};\n"
        "var auth = " + ("null" if auth is None else repr(auth)) + ";\n"
        "var g = gatesPassed(auth, canon);\nconsole.log(JSON.stringify({g: g, s: stageOf(g, canon)}));"
    )
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def asc_stages():
    return [(int(n), t, float(m)) for n, t, m in re.findall(r"\{n:(\d),title:'(\w+)',\s*min:([\d.]+)", ASC)]


class StageBadge(unittest.TestCase):
    def test_ascension_table_was_parsed(self):
        st = asc_stages()
        self.assertEqual([n for n, _, _ in st], list(range(1, 10)))

    def test_same_stage_as_ascension_at_every_boundary(self):
        for n, title, lo in asc_stages():
            for auth in (lo, lo + 0.0001):
                r = run_stage(auth)
                self.assertEqual((r["s"]["n"], r["s"]["name"]), (n, title), f"auth {auth}")
            if lo > 0:
                r = run_stage(lo - 0.0001)
                self.assertEqual(r["s"]["n"], n - 1, f"just under stage {n}")

    def test_stage_names_are_the_canons_not_a_copy(self):
        names = CANON["authority"]["gate_names"][:9]
        self.assertEqual([t for _, t, _ in asc_stages()], names)
        self.assertEqual(run_stage(0.5)["s"]["name"], names[0])

    def test_apex_holds_at_nine_and_never_overruns(self):
        r = run_stage(CANON["authority"]["apex"])
        self.assertEqual((r["g"]["passed"], r["s"]["n"], r["s"]["of"]), (12, 9, 9))

    def test_no_authority_no_stage(self):
        r = run_stage(None)
        self.assertIsNone(r["g"])
        self.assertIsNone(r["s"])

    def test_home_holds_no_stage_table_and_reads_the_card(self):
        for name in CANON["authority"]["gate_names"]:
            self.assertNotIn("'" + name + "'", HOME, f"a hand-typed stage name {name}")
        self.assertIn("C.stageOf(gates, canon)", HOME)
        self.assertNotRegex(re.sub(r"/\*.*?\*/", "", HOME, flags=re.S), r"passed\s*\+\s*1")

    def test_stage_line_is_text_only_and_follows_the_gate_line_rule(self):
        body = HOME[HOME.index("function renderAscension"):HOME.index("/* ── boot")]
        self.assertIn("if (stage)", body)
        self.assertIn("'STAGE ' + stage.n + ' OF ' + stage.of + ' · ' + stage.name", body)
        for bad in ("innerHTML", "insertAdjacentHTML"):
            self.assertNotIn(bad, body)

    def test_the_old_claim_that_none_is_measured_is_gone(self):
        self.assertNotIn("No stage progress is measured", HOME)
        self.assertNotIn("none is measured", HOME)

    def test_certificate_issue_is_not_wired(self):
        for src in (CARD, HOME):
            self.assertNotIn("omega_issue_certificate", src)
            self.assertNotRegex(src, r"\.rpc\('[a-z_]*(?:certificate|achievement)")


if __name__ == "__main__":
    unittest.main()
