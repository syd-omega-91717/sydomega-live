"""The door-cube countdown counts real calendar days to the next 9 September."""
import json, re, shutil, subprocess, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

JS = """
global.window={};global.document={readyState:'x',querySelector:()=>null};
require(process.argv[1]);
const c=(y,m,d)=>window.OmegaDoorCube.countdown(new Date(y,m,d,23,59));
console.log(JSON.stringify([c(2026,11,30),c(2027,8,8),c(2027,8,9),c(2027,8,10)].map(r=>[r.days,r.year])));
"""


@unittest.skipUnless(shutil.which("node"), "node not installed")
class DoorCubeCountdown(unittest.TestCase):
    def test_days_to_nine_nine(self):
        out = subprocess.check_output(["node", "-e", JS, str(ROOT / "omega-door-cube.js")], text=True)
        self.assertEqual(json.loads(out), [[253, 2027], [1, 2027], [0, 2027], [365, 2028]])


class DoorCubeForwards(unittest.TestCase):
    def test_every_redirecting_menu_page_is_skipped(self):
        nav = (ROOT / "nav.js").read_text(encoding="utf-8")
        listed = set(re.findall(r"'/([a-z0-9-]+)\.html'", nav))
        forwards = {n for n in listed if (ROOT / (n + ".html")).exists()
                    and 'http-equiv="refresh"' in (ROOT / (n + ".html")).read_text(encoding="utf-8")}
        src = (ROOT / "omega-door-cube.js").read_text(encoding="utf-8")
        block = re.search(r"var FORWARDS = \[(.*?)\];", src).group(1)
        self.assertEqual(set(re.findall(r"'([a-z0-9-]+)'", block)), forwards)


if __name__ == "__main__":
    unittest.main()
