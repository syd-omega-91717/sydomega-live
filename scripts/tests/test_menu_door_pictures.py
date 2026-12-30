"""Every door picture the menu asks for is a file in the repo (the phone drawer asked for a missing intel.webp)."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
NAV = (ROOT / "nav.js").read_text(encoding="utf-8")


class DoorPictures(unittest.TestCase):
    def test_the_phone_drawer_asks_only_for_pictures_that_exist(self):
        self.assertIn("img.src='/assets/nav/'+key+(key==='intel'?'.svg':'.webp')", NAV)
        keys = re.findall(r"'([a-z]+)'", re.search(r"var DOOR_ORDER=\[(.*?)\];", NAV).group(1))
        for key in keys:
            name = key + (".svg" if key == "intel" else ".webp")
            self.assertTrue((ROOT / "assets" / "nav" / name).is_file(), name)


if __name__ == "__main__":
    unittest.main()
