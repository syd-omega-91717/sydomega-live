"""The menu is seven picture doors. Sections grouped under a door are reached from that door's page."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
NAV = (ROOT / "nav.js").read_text(encoding="utf-8")


class MenuDoors(unittest.TestCase):
    def keys(self, name):
        return re.findall(r"'([a-z]+)'", re.search(r"var %s=\[(.*?)\];" % name, NAV).group(1))

    def test_every_door_and_grouped_section_has_its_picture(self):
        grouped = re.findall(r"([a-z]+):'([a-z]+)'", re.search(r"var GROUP_OF=\{(.*?)\};", NAV, re.S).group(1))
        merged = [src for src, dst in grouped if src != dst]
        self.assertEqual(len(self.keys("CORE_SECTIONS")), 8)
        for key in self.keys("CORE_SECTIONS") + merged:
            self.assertTrue(any((ROOT / "assets" / "nav" / (key + ext)).is_file() for ext in (".webp", ".svg")), key)

    def test_a_door_has_no_hover_list_and_the_phone_list_waits_behind_more(self):
        self.assertIn("#omega-side .on-door .on-tip{display:none}", NAV)
        self.assertIn("#omega-drawer:not(.ds-all) .drawer-sections{display:none}", NAV)

    def test_grouped_sections_stay_reachable_from_the_door_page(self):
        self.assertIn("function injectGroupedDoors(){", NAV)
        self.assertIn("injectGroupedDoors();\n", NAV)


class DoorPagePictures(unittest.TestCase):
    def test_every_door_page_picture_exists(self):
        body = re.search(r"var DOOR_ART=\{(.*?)\};", NAV, re.S).group(1)
        art = re.findall(r"([a-z]+):'([a-z-]+)'", body)
        self.assertEqual(len(art), 13)
        for _, name in art:
            self.assertTrue((ROOT / "assets" / "agents" / (name + "-640.webp")).is_file(), name)
        self.assertIn("injectDoorPicture();\n", NAV)

    def test_module_pages_get_the_strip_and_home_does_not(self):
        self.assertIn("var NO_PIC={'':1,index:1,dashboard:1", NAV)
        self.assertIn(".nd-pic.nd-sm{", NAV)
        self.assertIn("if(side&&el.contains(side))continue;", NAV)


if __name__ == "__main__":
    unittest.main()
