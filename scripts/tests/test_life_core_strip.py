"""LIFE shows Origin, Relearn and Stamina together, from data the page already reads, and invents nothing."""
import pathlib, re, unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = (ROOT / "life.html").read_text(encoding="utf-8")
JS = (ROOT / "omega-life.js").read_text(encoding="utf-8")
CSS = (ROOT / "omega-life.css").read_text(encoding="utf-8")


class LifeCoreStrip(unittest.TestCase):
    def test_strip_has_three_linked_tiles_above_the_daily_log(self):
        strip = HTML.index('id="life-core"')
        self.assertLess(strip, HTML.index("data-omega-life-log"))
        for key in ("origin", "relearn", "stamina"):
            self.assertIn('data-core="%s"' % key, HTML)
            self.assertIn('id="core-%s"' % key, HTML)

    def test_tiles_link_to_ids_that_exist(self):
        for target in re.findall(r'class="life-core-tile" href="#([a-z-]+)"', HTML):
            self.assertIn('id="%s"' % target, HTML)

    def test_values_come_from_the_existing_reads_and_fall_back_to_a_dash(self):
        self.assertIn("set('core-origin',[profile.sign,profile.element]", JS)
        self.assertIn("mana?mana.total+'/100':'—'", JS)
        self.assertNotIn("Math.random", JS.split("core strip")[1].split("var sigil")[0] if "core strip" in JS else JS)

    def test_tiles_meet_the_tap_target_floor_and_wrap_on_phones(self):
        self.assertRegex(CSS, r"\.life-core-tile\{[^}]*min-height:64px")
        self.assertIn("@media(max-width:700px){.life-core{", CSS)


if __name__ == "__main__":
    unittest.main()
