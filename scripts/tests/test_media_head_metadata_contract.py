"""Guard the Media page document head against literal escaped line breaks."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "media.html").read_text(encoding="utf-8")
HEAD = HTML.split("</head>", 1)[0]


class MediaHeadMetadataContract(unittest.TestCase):
    def test_description_is_a_real_metadata_element_after_the_title(self):
        self.assertIn("</title>\n<meta name=\"description\"", HEAD)
        self.assertNotIn(r"\n<meta name=\"description\"", HEAD)

    def test_description_remains_inside_the_document_head(self):
        self.assertIn('<meta name="description" content="Ω SYD OMEGA 91717 media realm', HEAD)
        self.assertLess(HEAD.index("</title>"), HEAD.index('<meta name="description"'))


if __name__ == "__main__":
    unittest.main()
