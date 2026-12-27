"""The People, Intel, Govern, Grow, Achieve and Archive hubs are picture doors: artwork plus one name per destination."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
DOORS = {"order": 10, "intel": 19, "govern": 16, "ascend": 19, "achieve": 17, "archive": 10}


class PictureDoors(unittest.TestCase):
    def test_every_destination_keeps_its_door_with_real_art(self):
        for page, count in DOORS.items():
            html = (ROOT / (page + ".html")).read_text(encoding="utf-8")
            doors = re.findall(r'<a class="odoor" href="([^"]+)" title="[^"]+"><img src="([^"]+)"[^>]*><span>([^<]+)</span>', html)
            self.assertEqual(len(doors), count, page)
            for href, art, name in doors:
                self.assertTrue((ROOT / href.lstrip("/").split("#")[0]).is_file(), "%s: %s" % (page, href))
                self.assertTrue((ROOT / art.lstrip("/")).is_file(), "%s: %s" % (page, art))

    def test_a_hub_of_doors_does_not_repeat_them_as_an_orb_row(self):
        js = (ROOT / "omega-calm-hubs.js").read_text(encoding="utf-8")
        self.assertIn("!!document.querySelector('.odoors')", js)

    def test_a_hub_without_a_shell_starts_beside_the_rail_on_a_phone(self):
        css = (ROOT / "css" / "omega-system.css").read_text(encoding="utf-8")
        self.assertIn("body > aside#omega-side + main { display: flow-root; width: auto !important; }", css)


if __name__ == "__main__":
    unittest.main()
