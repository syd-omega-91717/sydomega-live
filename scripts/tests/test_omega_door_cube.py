"""The door-cube countdown counts real calendar days to the next 9 September."""
import json, shutil, subprocess, unittest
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


if __name__ == "__main__":
    unittest.main()
