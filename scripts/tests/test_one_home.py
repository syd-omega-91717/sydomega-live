"""bg.js sends a tabbed page's own address to its hub tab. The table it uses must
name only pages that really are tabs there, or a member lands on a hub without
the page they asked for."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def redirect_table():
    bg = read('bg.js')
    block = bg[bg.index('ONE HOME PER PAGE'):]
    block = block[block.index('var H={'):block.index('};')]
    return {hub: keys.split() for hub, keys in re.findall(r"(\w+):'([^']*)'", block)}


def tabs():
    src = read('omega-single-page-workspaces.js')
    block = src[src.index('var PANELS'):src.index('window.OmegaWorkspaces')]
    out = {hub: keys.split() for hub, keys in re.findall(r"'/([\w-]+)\.html':'([^']*)'", block)}
    out['life'] = re.findall(r'\["[\w-]+","[^"]+","/([\w-]+)\.html"', read('life.html'))
    return out


class OneHomeTest(unittest.TestCase):
    def test_primary_workspace_count_is_eight(self):
        src = read('omega-single-page-workspaces.js')
        block = src[src.index('var WORKSPACES={'):src.index('};', src.index('var WORKSPACES={'))]
        hubs = re.findall(r"'(/[a-z-]+\\.html)':\\[", block)
        self.assertEqual(len(hubs), 8, 'the member-facing workspace map must have eight primary hubs')

    def test_workspace_modules_are_unique(self):
        src = read('omega-single-page-workspaces.js')
        block = src[src.index('var WORKSPACES={'):src.index('};', src.index('var WORKSPACES={'))]
        pages = re.findall(r"'([^']+)'", block)
        seen = set()
        duplicates = []
        for page in pages:
            if page.endswith('.html'):
                continue
            if page in seen:
                duplicates.append(page)
            seen.add(page)
        self.assertEqual(duplicates, [])

    def test_every_redirect_lands_on_a_real_tab(self):
        have = tabs()
        for hub, keys in redirect_table().items():
            self.assertEqual([k for k in keys if k not in have[hub]], [], hub)

    def test_every_tab_has_one_home(self):
        table = redirect_table()
        moved = [k for keys in table.values() for k in keys]
        self.assertEqual(len(moved), len(set(moved)), 'a page has two homes')
        self.assertEqual(set(moved), {k for keys in tabs().values() for k in keys})

    def test_no_hub_moves_and_files_stay(self):
        table = redirect_table()
        for keys in table.values():
            for k in keys:
                self.assertNotIn(k, table)
                self.assertTrue((ROOT / (k + '.html')).is_file(), k)

    def test_full_page_link_in_a_tab_is_not_redirected(self):
        self.assertIn("full.search = '?full=1'", read('omega-panels.js'))

    def test_hubs_do_not_frame_pages_the_headers_forbid(self):
        if '"DENY"' not in read('vercel.json'):
            self.skipTest('framing is allowed')
        for name in ('nav.js', 'omega-domain-hubs.js'):
            self.assertIn('var HUB_FRAMING=false;', read(name), name)


if __name__ == '__main__':
    unittest.main()
