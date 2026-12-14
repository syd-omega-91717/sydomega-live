"""The authority-formula ratchet must FIND a planted violation, not just report zero.

CLAUDE.md 8.4: a "0 findings" result is only believed after a run that must find one. This builds a tiny tree with a
canon, a baseline and planted files, and asserts the gate passes a clean tree, fails a new hand-rolled copy, fails a
typo'd constant, and accepts more digits of the same constant.
"""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "authority-formula-ratchet.py"
CANON = {"structure": {"authority_phi": 1.6180339887, "authority_e": 2.7182818285, "authority_apex": 27.836687}}
COPY = "var a=Math.sqrt(Math.pow(x,3)+Math.pow(y,3)+Math.pow(z,3))*1.6180339887/2.7182818285;\n"


def run(root, *args):
    r = subprocess.run([sys.executable, str(SCRIPT), "--root", str(root), *args], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


class Ratchet(unittest.TestCase):
    def tree(self, files, baseline):
        d = Path(tempfile.mkdtemp())
        (d / "omega-canon.json").write_text(json.dumps(CANON))
        (d / "config").mkdir()
        (d / "config" / "authority-formula-baseline.json").write_text(json.dumps(baseline))
        for n, t in files.items():
            (d / n).write_text(t)
        return d

    def test_clean_tree_passes(self):
        d = self.tree({"a.js": COPY}, {"a.js": 1})
        self.assertEqual(run(d)[0], 0)

    def test_a_new_copy_is_found(self):
        d = self.tree({"a.js": COPY, "b.js": COPY}, {"a.js": 1})
        code, out = run(d)
        self.assertEqual(code, 1, out)
        self.assertIn("b.js", out)

    def test_a_typod_constant_is_found(self):
        d = self.tree({"a.js": COPY.replace("1.6180339887", "1.6180339")}, {"a.js": 1})
        code, out = run(d)
        self.assertEqual(code, 1, out)
        self.assertIn("phi", out)

    def test_a_wrong_apex_is_found(self):
        d = self.tree({"a.js": "var APEX=27.8367457;\n"}, {})
        self.assertEqual(run(d)[0], 1)

    def test_more_digits_of_the_same_constant_pass(self):
        d = self.tree({"a.js": "var PHI=1.6180339887498948,EU=2.7182818284590452;\n"}, {})
        self.assertEqual(run(d)[0], 0)

    def test_rounded_prose_passes(self):
        d = self.tree({"a.html": "<p>phi = 1.618, e = 2.718, apex 27.8367</p>\n"}, {})
        self.assertEqual(run(d)[0], 0)

    def test_update_refuses_to_raise_the_baseline(self):
        d = self.tree({"a.js": COPY, "b.js": COPY}, {"a.js": 1})
        self.assertEqual(run(d, "--update")[0], 1)


if __name__ == "__main__":
    unittest.main()
