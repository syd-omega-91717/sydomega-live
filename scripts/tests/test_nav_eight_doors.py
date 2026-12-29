"""The dock, its tooltips and the phone drawer group the 15 nav sections into 8 doors.

Only the grouping changed (nav.js GROUPS). PS, SECTIONS, OmegaAxis, the full launcher, search and the owner deck
still use the 15 sections, so every page keeps its accent and URL. These tests keep the grouping honest:
every section lands in exactly one door, merged tooltips stay short, and the dock renders from GROUPS.
"""
import pathlib
import re
import unittest

SRC = (pathlib.Path(__file__).resolve().parents[2] / "nav.js").read_text(encoding="utf-8")
# LIFE became its own door on 2026-12-19 so the dock matches the dashboard cards (docs/fixes/2026-12-19-dock-doors-match-dashboard-cards.md).
DOORS = {"command", "identity", "life", "intel", "cosmos", "order", "vault", "media", "archive"}


def section_keys():
    return re.findall(r"\{key:'([a-z]+)'", SRC)


def group_of():
    body = re.search(r"var GROUP_OF=\{(.*?)\};", SRC, re.S).group(1)
    return dict(re.findall(r"([a-z]+):'([a-z]+)'", body))


class NavEightDoors(unittest.TestCase):
    def test_fifteen_sections_become_nine_doors(self):
        keys = section_keys()
        self.assertEqual(len(keys), 15)
        g = group_of()
        doors = {g.get(k, k) for k in keys}
        self.assertEqual(doors, DOORS)

    def test_every_merge_targets_a_real_door_and_a_real_section(self):
        keys = set(section_keys())
        for src, dst in group_of().items():
            self.assertIn(src, keys, src)
            self.assertIn(dst, DOORS, dst)
            self.assertIn(dst, keys, dst)

    def test_merged_tooltips_stay_short(self):
        body = re.search(r"var GROUP_COMPACT=\{(.*?)\n  \};", SRC, re.S).group(1)
        lists = re.findall(r"([a-z]+):\[(.*?)\]", body)
        self.assertEqual({k for k, _ in lists}, {"identity", "life", "intel", "cosmos", "vault", "order", "media"})
        for door, items in lists:
            self.assertLessEqual(len(re.findall(r"'[^']+'", items)), 5, door)

    def test_eight_primary_doors_keep_archive_secondary(self):
        core = re.search(r"var CORE_SECTIONS=\[(.*?)\];", SRC).group(1)
        core = set(re.findall(r"'([a-z]+)'", core))
        self.assertEqual(core, {"command", "identity", "life", "intel", "vault", "order", "cosmos", "media"})
        self.assertTrue(core <= DOORS)

    def test_dock_order_is_the_dashboard_card_order(self):
        """The dock and the dashboard's "Where to?" cards are one vocabulary: same doors, same order (HOME is where you are)."""
        order = re.search(r"var DOOR_ORDER=\[(.*?)\];", SRC).group(1)
        order = re.findall(r"'([a-z]+)'", order)
        home = (pathlib.Path(__file__).resolve().parents[2] / "omega-calm-home.js").read_text(encoding="utf-8")
        cards = re.findall(r"\{ t: '([A-Za-z]+)',", re.search(r"var DOORS = \[(.*?)\n  \];", home, re.S).group(1))
        label = dict(re.findall(r"([a-z]+):'([A-Z]+)'", re.search(r"var DOOR_LABEL=\{(.*?)\};", SRC).group(1)))
        self.assertEqual(order[0], "command")
        self.assertEqual([label[k].capitalize() for k in order[1:]], cards)

    def test_every_core_door_says_what_it_is_for(self):
        """Brand names (COMMAND, VAULT, ORDER) made a newcomer click to learn what a door holds."""
        body = re.search(r"var DOOR_LABEL=\{(.*?)\};", SRC).group(1)
        labels = dict(re.findall(r"([a-z]+):'([A-Z]+)'", body))
        self.assertEqual(labels, {"command": "HOME", "identity": "SOVEREIGN", "life": "LIFE", "intel": "INTELLIGENCE",
                                  "vault": "WEALTH", "order": "NETWORK", "cosmos": "UNIVERSE", "media": "STUDIOS"})
        keys = dict(re.findall(r"([a-z]+):'(nav_[a-z_]+)'", re.search(r"var DOOR_I18N=\{(.*?)\};", SRC).group(1)))
        self.assertEqual(set(keys), set(labels))
        root = pathlib.Path(__file__).resolve().parents[2]
        en = (root / "i18n.js").read_text(encoding="utf-8")
        for door, key in keys.items():
            self.assertIn('"%s":"%s"' % (key, labels[door].capitalize()), en, key)
            for pack in sorted((root / "i18n").glob("*.json")):
                self.assertIn('"%s"' % key, pack.read_text(encoding="utf-8"), "%s lacks %s" % (pack.name, key))
        # the dock, the tooltip heading and the drawer all read the door's key, never nav_sec_<key> directly
        self.assertEqual(SRC.count("data-i18n=\"'+sec.lk+'\""), 3)

    def test_a_door_lists_at_most_five_links_and_the_drawer_keeps_the_rest_one_tap_away(self):
        body = re.search(r"var GROUP_COMPACT=\{(.*?)\n  \};", SRC, re.S).group(1)
        for door, items in re.findall(r"([a-z]+):\[(.*?)\]", body):
            self.assertLessEqual(len(re.findall(r"'[^']+'", items)), 5, door)
        self.assertIn("(lk[3]?' ds-extra':'')", SRC)
        self.assertIn("#omega-drawer:not(.ds-all) .ds-link.ds-extra{display:none}", SRC)

    def test_the_trail_and_the_hub_pages_use_the_door_name(self):
        """The dock said GROW while the breadcrumb said ASCEND and the page said ASCEND WORKSPACE."""
        self.assertIn("home.textContent='Ω '+door.label;", SRC)
        self.assertNotIn("home.textContent='Ω '+sec.label;", SRC)
        self.assertIn("function doorOf(secKey){", SRC)
        for old in ("'COMMAND BRIDGE'", "'ASCEND WORKSPACE'", "'COSMOS HUB'", "'SOVEREIGN VAULT'", "'ORDER WORKSPACE'"):
            self.assertNotIn(old, SRC, old)
        root = pathlib.Path(__file__).resolve().parents[2]
        for page, text in (("dashboard", "HOME &middot; COMMAND BRIDGE"), ("intel", "INTELLIGENCE SUBSTRATE"),
                           ("cosmos", "UNIVERSE &middot; COSMOS HUB"), ("vault", "<h1"),
                           ("order", '<h1 class="title">PEOPLE</h1>'), ("media", "CINEMATIC UNIVERSE")):
            self.assertIn(text, (root / (page + ".html")).read_text(encoding="utf-8"), page)

    def test_home_has_no_chip_strip_and_the_other_hubs_keep_theirs(self):
        root = pathlib.Path(__file__).resolve().parents[2]
        js = (root / "omega-single-page-workspaces.js").read_text(encoding="utf-8")
        skip = js.index("if(location.pathname==='/dashboard.html'){")
        self.assertLess(skip, js.index("var picker=document.createElement('nav')"))
        self.assertLess(js.index("location.replace(route(k0))"), skip, "old #module= links must still redirect on HOME")
        # HOME is the only page that drops the whole strip (it returns before the picker is built); LIFE only
        # leaves out the nine chips its own daily log already links to (test_life_opens_on_the_log.py).
        self.assertEqual(js.count("location.pathname==='/dashboard.html'"), 1, "only HOME drops the strip")
        self.assertEqual(js.count("location.pathname==='/"), 2, "HOME drops the strip; LIFE trims nine chips")

    def test_phone_bottom_bar_uses_the_same_door_words_as_the_dock(self):
        bar = re.search(r"var MOB5=\[(.*?)\];", SRC, re.S).group(1)
        for key in ("command", "life", "intel", "vault"):
            self.assertIn("label:DOOR_LABEL.%s,lk:DOOR_I18N.%s" % (key, key), bar, key)
        for old in ("'ASCEND'", "'VAULT'", "'COSMOS'"):
            self.assertNotIn("label:" + old, bar)
        self.assertIn("label:'MENU'", bar)
        order = [bar.index("key:'%s'" % k) for k in ("command", "life", "intel", "vault", "menu")]
        self.assertEqual(order, sorted(order), "bar order must match the dock: HOME, LIFE, INTELLIGENCE, WEALTH, MENU")
        self.assertNotIn("key:'cosmos'", bar, "six items do not fit 360px; UNIVERSE is in MENU")

    def test_dock_and_drawer_render_from_groups_not_sections(self):
        self.assertIn("GROUPS.forEach(function(sec){\n    var isAct=sec.key===ACTIVE_GROUP;", SRC)
        self.assertIn("var DRAWER_SECTIONS=GROUPS.map(", SRC)
        # the full launcher, search and the owner deck must keep every section
        self.assertIn("for(var si=0;si<SECTIONS.length;si++){", SRC)


if __name__ == "__main__":
    unittest.main()


class HubsHaveADock(unittest.TestCase):
    """order, archive and govern had no <aside id="omega-side">, so nav.js (which returns early without it)
    rendered no dock on three workspace hubs a member can reach from the menu. main needs min-width:0 beside
    the dock or the module-picker row props the page open and it scrolls sideways (measured on govern)."""

    def test_the_three_hubs_have_the_dock_element_and_the_flex_fix(self):
        root = pathlib.Path(__file__).resolve().parents[2]
        for slug in ("order", "archive", "govern"):
            html = (root / (slug + ".html")).read_text(encoding="utf-8")
            self.assertIn('<aside id="omega-side" data-page="%s"></aside>' % slug, html, slug)
            self.assertRegex(html, r"main\{max-width:1240px;margin:(?:auto|0 auto);padding:[^}]*;min-width:0\}", slug)
            # bg.js injects nav.js; the page's own tag (after the non-deferred bg.js) made a second copy -> duplicate ids
            self.assertNotIn('<script src="/nav.js"></script>', html, slug)
        gov = (root / "govern.html").read_text(encoding="utf-8")
        self.assertEqual(gov.count('<script src="/bg.js"></script>'), 1)
        self.assertEqual(gov.count('<script src="/omega-product-reality.js"></script>'), 1)

    def test_section_home_pages_map_to_their_own_section(self):
        for page in ("order", "intel"):
            self.assertIn("%s:'%s'" % (page, page), SRC, page)
