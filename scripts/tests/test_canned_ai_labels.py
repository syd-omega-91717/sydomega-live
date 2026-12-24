"""A pre-written reply shown where the advisor's would be must say it is not the AI's."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class CannedLabels(unittest.TestCase):
    def test_copilot_guide_answer_is_labelled(self):
        src = read("omega-copilot.js")
        self.assertIn("cannedNote()+'\\n\\n'+localReply(userMsg)", src)
        self.assertEqual(len(re.findall(r"localReply\(userMsg\)", src)), 1)

    def test_every_ready_made_reading_is_labelled(self):
        lines = [l for l in read("cosmos.html").splitlines() if "The celestial alignment speaks" in l]
        self.assertEqual(len(lines), 2)
        for line in lines:
            self.assertIn("readyMade(", line)


if __name__ == "__main__":
    unittest.main()
