"""Member-collapsible panels (omega-collapse.js, blueprint 168 / intake I19).

Density here is the member's own choice, made one panel at a time. This pins the restraints: nothing starts collapsed, nothing is built from data, a hidden panel always leaves its heading
so it can be reopened, the choice is stored only if storage accepted it, and the preference stays out of the server mirror (it is a layout preference of one browser, like omega_text).
"""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = (ROOT / "omega-collapse.js").read_text(encoding="utf-8")
JS = re.sub(r"/\*.*?\*/", "", RAW, flags=re.S)
JS = re.sub(r"(?m)^\s*//.*$", "", JS)
HTML = (ROOT / "dashboard.html").read_text(encoding="utf-8")
STATE = (ROOT / "omega-member-state.js").read_text(encoding="utf-8")


class Collapse(unittest.TestCase):
    def test_no_markup_is_built_from_data(self):
        for bad in ("innerHTML", "insertAdjacentHTML", "outerHTML", "document.write", "eval(", "new Function"):
            self.assertNotIn(bad, JS, bad)
        self.assertNotRegex(JS, r"\bon[a-z]+\s*=\s*['\"]")

    def test_nothing_starts_collapsed(self):
        self.assertNotRegex(HTML, r'data-collapsed="true"')
        self.assertIn("apply(box, read()[id] === true)", JS)

    def test_a_collapsed_panel_always_keeps_its_heading(self):
        self.assertIn('[data-collapsible][data-collapsed="true"]>:not(.oclp-head){display:none!important}', JS)
        self.assertIn("head.classList.add('oclp-head')", JS)

    def test_the_state_is_stored_only_if_storage_accepted_it(self):
        self.assertRegex(JS, r"if \(!write\(map\)\) return;\s*//[^\n]*\n\s*apply\(box, next\)")

    def test_only_collapsed_panels_are_recorded_and_an_empty_map_is_removed(self):
        self.assertIn("localStorage.removeItem(KEY)", JS)
        self.assertIn("if (next) map[id] = true; else delete map[id];", JS)

    def test_storage_failures_never_throw(self):
        self.assertGreaterEqual(len(re.findall(r"try \{", JS)), 3)

    def test_the_button_is_a_real_labelled_toggle_and_not_a_covert_adapter(self):
        self.assertIn("b.type = 'button'", JS)
        self.assertIn("setAttribute('aria-expanded'", JS)
        self.assertIn("setAttribute('aria-label'", JS)
        self.assertNotRegex(JS, r"Math\.random|IntersectionObserver|MutationObserver|setInterval")

    def test_the_label_never_contains_the_buttons_own_glyph(self):
        self.assertIn("childNodes[i].nodeType === 3", JS)

    def test_the_button_hangs_out_of_flow_and_is_a_44px_target(self):
        self.assertRegex(JS, r"\.oclp-btn\{position:absolute;[^}]*width:44px;height:44px")

    def test_type_floor(self):
        sizes = [int(x) for x in re.findall(r"font-size:(\d+)px", JS)]
        self.assertTrue(sizes and all(s >= 12 for s in sizes), sizes)

    def test_every_marked_panel_has_a_heading_child_and_a_unique_id(self):
        ids = re.findall(r'data-collapsible="([a-z0-9-]+)"', HTML)
        self.assertEqual(len(ids), 13)
        self.assertEqual(len(ids), len(set(ids)))
        for m in re.finditer(r'<div class="(?:oeh|ocw)-box"[^>]*data-collapsible="[^"]+"[^>]*>\s*<h[23]\b', HTML):
            pass
        marked = re.findall(r'<div class="(?:oeh|ocw)-box"[^>]*data-collapsible="[^"]+"[^>]*>\s*<h[23]\b', HTML)
        self.assertEqual(len(marked), 13)

    def test_the_hero_and_the_profile_box_are_not_collapsible(self):
        self.assertNotRegex(HTML, r'oeh-hero"[^>]*data-collapsible')
        self.assertNotRegex(HTML, r'<div class="oeh-box"[^>]*data-collapsible="[^"]*"[^>]*>\s*<div data-oeh="profile"')

    def test_the_script_is_loaded_by_the_page_that_has_the_markup(self):
        self.assertIn('<script src="/omega-collapse.js" defer></script>', HTML)

    def test_the_preference_stays_out_of_the_server_mirror(self):
        self.assertIn("omega_collapsed: 1", STATE[STATE.index("var SKIP"):STATE.index("var NO_MIRROR")])

    def test_it_declares_itself_once(self):
        self.assertIn("if (window.OmegaCollapse) return;", JS)
        self.assertEqual(len(re.findall(r"window\.OmegaCollapse\s*=", JS)), 1)


if __name__ == "__main__":
    unittest.main()
