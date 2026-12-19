"""On a phone the calm dashboard hero must not push the doors (the navigation) below the first screen."""
import pathlib, re, unittest

CSS = (pathlib.Path(__file__).resolve().parents[2] / "css" / "omega-calm.css").read_text(encoding="utf-8")


def phone_block():
    start = CSS.index("@media (max-width:700px){\n  .calm-doors{grid-template-columns:repeat(2")
    return CSS[start:CSS.index("\n}\n", start)]


class PhoneHero(unittest.TestCase):
    def test_jargon_pills_and_repeat_sentence_are_hidden_on_phones_only(self):
        block = phone_block()
        self.assertIn(".oeh-hero .calm-chips{display:none}", block)
        self.assertIn(".oeh-hero .oeh-sub{display:none}", block)
        self.assertNotRegex(CSS.replace(block, ""), r"\.oeh-hero \.(calm-chips|oeh-sub)\{display:none")

    def test_art_is_kept_but_capped(self):
        self.assertRegex(phone_block(), r"\.oeh-art\{height:110px;min-height:0;overflow:hidden\}")

    def test_pills_still_render_on_desktop(self):
        self.assertIn(".calm-chips{display:flex;", CSS)


if __name__ == "__main__":
    unittest.main()
