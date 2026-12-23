#!/usr/bin/env python3
"""
The progression pages are tabs of ladder.html. The menu opens them there, using
its own list (nav.js LADDER_TABS). If the two lists differ, a menu entry lands on
the Ladder with no tab open, or a tab has no menu route.

Run: python3 -m unittest scripts/tests/test_ladder_tabs.py -v
"""
import json
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f:
        return f.read()


TABS = json.loads(re.search(r"data-omega-panels='([^']+)'", read("ladder.html")).group(1))


class LadderTabs(unittest.TestCase):
    def test_menu_list_matches_the_tabs(self):
        listed = re.search(r"var LADDER_TABS=\[([^\]]+)\]", read("nav.js")).group(1)
        self.assertEqual(re.findall(r"'([\w-]+)'", listed), [t[0] for t in TABS])

    def test_every_tab_names_a_real_file_and_a_group(self):
        for key, _label, src, group in TABS:
            self.assertEqual(src, "/%s.html" % key)
            self.assertTrue(os.path.isfile(os.path.join(ROOT, key + ".html")), key)
            self.assertTrue(group, key)

    def test_the_four_named_designs_have_their_own_tabs(self):
        keys = {t[0] for t in TABS}
        self.assertLessEqual({"grades", "levels", "phases", "ascension"}, keys)


if __name__ == "__main__":
    unittest.main()
