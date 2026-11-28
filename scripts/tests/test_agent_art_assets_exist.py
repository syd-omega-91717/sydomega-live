"""Every painted agent portrait that omega-agent-characters.js names must ship as a real file.

The module maps agent name -> base file under /assets/agents/ and builds `<base>-640.webp` and
`<base>-960.webp` in JavaScript, so ci's broken-asset gate (which reads static src=/href=) cannot see a
typo there. This test reads the ART map out of the module and checks both widths exist, that the
ensemble banner files characters.html references exist, and that no painting is claimed for an agent
that is not in omega-agents.json (a name with no roster entry would render nothing).
"""
import json
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return fh.read()


class AgentArtAssets(unittest.TestCase):
    def art_map(self):
        src = read("omega-agent-characters.js")
        m = re.search(r"var ART = \{([^}]*)\}", src)
        self.assertIsNotNone(m, "ART map not found in omega-agent-characters.js")
        pairs = dict(re.findall(r"(\w+)\s*:\s*'([a-z0-9-]+)'", m.group(1)))
        self.assertTrue(pairs, "ART map is empty")
        return pairs

    def test_each_painting_has_both_widths(self):
        for name, base in self.art_map().items():
            for w in (640, 960):
                path = os.path.join(ROOT, "assets", "agents", "%s-%d.webp" % (base, w))
                self.assertTrue(os.path.isfile(path), "%s: missing %s" % (name, path))

    def test_painted_agents_are_in_the_roster(self):
        roster = {a["name"] for a in json.loads(read("omega-agents.json"))["agents"]}
        for name in self.art_map():
            self.assertIn(name, roster, "%s has a painting but no roster entry" % name)

    def test_every_roster_agent_can_be_drawn(self):
        # An agent with no painted file gets portrait(), which draws its GEAR. No gear = a blank portrait.
        src = read("omega-agent-characters.js")
        gear = set(re.findall(r"^    (\w+): function \(c\)", src, re.M))
        roster = {a["name"] for a in json.loads(read("omega-agents.json"))["agents"]}
        self.assertEqual(roster - gear, set(), "agents with no gear to draw: %s" % sorted(roster - gear))

    def test_both_kinds_of_portrait_are_labelled(self):
        # AI-generated images must never pass for hand or code work, and vice versa.
        src = read("omega-agent-characters.js")
        self.assertIn("'AI-painted concept'", src)
        self.assertIn("'Drawn in code'", src)

    def test_banner_files_referenced_by_characters_page_exist(self):
        html = read("characters.html")
        refs = set(re.findall(r"/assets/agents/[a-z0-9-]+\.webp", html))
        self.assertTrue(refs, "characters.html no longer references the banner")
        for ref in refs:
            self.assertTrue(os.path.isfile(os.path.join(ROOT, ref.lstrip("/"))), "missing " + ref)

    def test_no_count_is_claimed_about_the_ensemble(self):
        # The ensemble image has 13 figures, not 12. Its caption must not assert a number of agents.
        html = read("characters.html")
        m = re.search(r"CONCEPT KEY ART[^<]*", html)
        self.assertIsNotNone(m)
        self.assertNotRegex(m.group(0).lower(), r"twelve|\b12\b|thirteen|\b13\b")


if __name__ == "__main__":
    unittest.main()
