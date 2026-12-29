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

    def test_home_doors_use_verified_art_and_minimal_labels(self):
        home = read('omega-calm-home.js')
        css = read('css/omega-calm.css')
        nav = read('nav.js')
        assets = re.findall(r"img:'([^']+)'", home)
        self.assertEqual(len(assets), 7)
        self.assertEqual(len(assets), len(set(assets)))
        for asset in assets:
            self.assertTrue((ROOT / asset.lstrip('/')).is_file(), asset)
        self.assertIn("var art = el('img', 'calm-door-art')", home)
        self.assertIn("a.appendChild(art); a.appendChild(title); a.appendChild(go);", home)
        self.assertIn("title.setAttribute('data-i18n',d.lk)", home)
        self.assertIn("a.setAttribute('data-i18n-aria-label',d.lk)", home)
        self.assertIn("window.OmegaI18n.translate(window.OmegaI18n.getLang())", home)
        self.assertNotIn("calm-door-d', d.d", home)
        self.assertIn(".calm-door-art{", css)
        self.assertIn("object-fit:cover", css)
        self.assertNotIn(".calm-doors-head,.calm-doors{display:none}", css)
        self.assertIn("@media(prefers-reduced-motion:reduce)", css)
        order = re.search(r"var DOOR_ORDER=\[([^]]+)\]", nav)
        self.assertIsNotNone(order)
        self.assertEqual(len(re.findall(r"'([^']+)'", order.group(1))), 8)
        self.assertIn("media:'nav_door_studios'", nav)
        self.assertIn("media:'/media.html'", nav)

    def test_navigation_door_art_resolves_for_all_eight_destinations(self):
        nav = read('nav.js')
        order = re.search(r"var DOOR_ORDER=\[([^]]+)\]", nav)
        self.assertIsNotNone(order)
        keys = re.findall(r"'([^']+)'", order.group(1))
        self.assertEqual(len(keys), 8)
        art_block = re.search(r"var DOOR_ART=\{([^}]+)\}", nav)
        self.assertIsNotNone(art_block)
        art = dict(re.findall(r"([a-zA-Z0-9_-]+):'([^']+)'", art_block.group(1)))
        self.assertIn("var artName=DOOR_ART[x.key]", nav)
        for key in keys:
            if key == 'intel':
                path = 'assets/nav/intel.svg'
            else:
                path = 'assets/agents/' + art[key] + '-640.webp' if key in art else 'assets/nav/' + key + '.webp'
            self.assertTrue((ROOT / path).is_file(), path)
        self.assertIn("x.key==='intel'?'/assets/nav/intel.svg'", nav)

    def test_private_context_constellation_is_local_and_truthful(self):
        html = read('life.html')
        js = read('omega-personal-context-constellation.js')
        css = read('omega-personal-context.css')
        self.assertIn('id="pc-constellation"', html)
        self.assertIn('omega-personal-context-constellation.js', html)
        self.assertIn('api.listMetadata()', js)
        self.assertIn('api.listLinkMetadata()', js)
        self.assertIn('state.dataAvailable', js)
        self.assertIn('all.slice(0,LIMIT)', js)
        self.assertIn('LIMIT=24', js)
        self.assertIn('ADD YOUR FIRST CONTEXT RECORD TO BEGIN', js)
        self.assertNotIn('fetch(', js.lower())
        self.assertNotIn('innerhtml', js.lower())
        self.assertIn('prefers-reduced-motion:reduce', css)
        personal = read('omega-personal-context.js')
        self.assertIn("data-context-item-id", personal)
        self.assertIn("omega:personal-context:focus-item", personal)
        self.assertIn("item.user_confirmed===true", personal)
        self.assertIn("role:'button',tabindex:0,class:'pc-node-hit'", js)
        self.assertIn("event.key==='Enter'||event.key===' '", js)
        self.assertIn(".pc-node-hit:focus-visible", css)
        self.assertLess(html.index('id="pc-constellation"'), html.index('id="life-context-fold"'))
        self.assertIn('data-open-context', html)
        self.assertIn('accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json" data-omega-task-id="personal-context.import"', html)
        self.assertIn("filter(function(item){return item.user_confirmed===true;})", js)
        self.assertIn("filter(function(link){return link.user_confirmed===true;})", js)
        self.assertIn("item.sensitivity!=='standard'", js)
        self.assertIn("masked?t('pc_constellation_private_view','PRIVATE CONTEXT')", js)
        self.assertIn("group.appendChild(svg('title',{},safeLabel+' · '+t('pc_constellation_edit'", js)
        self.assertIn("'family_context','friend_context','health_context','financial_context'", js)
        migration = read('supabase/migrations/20261022120000_omega_personal_context_graph_20261022.sql')
        for sensitivity in ("'standard'", "'sensitive'", "'highly_sensitive'"):
            self.assertIn(sensitivity, migration)
        self.assertIn("data-i18n-aria-label", js)
        self.assertIn("window.OmegaI18n.translate(api.getLang())", js)


    def test_private_context_constellation_labels_exist_in_all_languages(self):
        keys = [
            'pc_constellation_sign_in', 'pc_constellation_unavailable',
            'pc_constellation_empty', 'pc_constellation_add',
            'pc_constellation_private_view', 'pc_constellation_heading',
            'pc_constellation_edit', 'pc_constellation_aria',
            'pc_constellation_records', 'pc_constellation_connections',
            'pc_constellation_showing', 'pc_kind_family_context',
            'pc_kind_friend_context', 'pc_kind_health_context',
            'pc_kind_financial_context',
        ]
        for path in ('i18n.js', 'i18n/ar.json', 'i18n/fr.json', 'i18n/es.json',
                     'i18n/nl.json', 'i18n/zh.json', 'i18n/hi.json'):
            content = read(path)
            for key in keys:
                self.assertIn(key, content, path)

    def test_life_import_input_has_a_valid_accept_attribute(self):
        html = read('life.html')
        self.assertIn('id="pc-file" type="file" accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"', html)
        self.assertNotIn('data-omega-task-id="personal-context.import"> accept=', html)

    def test_life_page_has_unique_ids_and_a_real_upload_accept_attribute(self):
        html = read('life.html')
        ids = re.findall(r'id="([^"]+)"', html)
        self.assertEqual(len(ids), len(set(ids)), 'Life page contains duplicate DOM IDs')
        self.assertEqual(html.count('id="pc-constellation"'), 1)
        self.assertLess(html.index('id="pc-constellation"'), html.index('id="life-context-fold"'))
        upload = re.search(r'<input[^>]*id="pc-file"[^>]*>', html)
        self.assertIsNotNone(upload, 'personal-context upload must be a real input element')
        self.assertIn('accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"', upload.group(0))

    def test_studios_hero_is_cinematic_and_keeps_rights_truth_visible(self):
        media = read('media.html')
        self.assertIn("background:url('/assets/agents/beacon-sagittarius-640.webp')", media)
        self.assertIn('MEDIA RIGHTS: UNREVIEWED', media)
        self.assertIn('not released films or completed games', media)
        self.assertIn('@media(prefers-reduced-motion:reduce)', media)

    def test_hubs_do_not_frame_pages_the_headers_forbid(self):
        if '"DENY"' not in read('vercel.json'):
            self.skipTest('framing is allowed')
        self.assertIn('var HUB_FRAMING=false;', read('nav.js'))
        hub_runtime = read('omega-domain-hubs.js')
        self.assertIn('ensureOmegaPanels()', hub_runtime)
        self.assertNotIn("document.createElement('iframe')", hub_runtime)


if __name__ == '__main__':
    unittest.main()
