"""The private context map on the Life page."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class LifeConstellation(unittest.TestCase):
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

    def test_life_page_has_unique_ids_and_a_real_upload_accept_attribute(self):
        html = read('life.html')
        ids = re.findall(r'id="([^"]+)"', html)
        self.assertEqual(len(ids), len(set(ids)), 'Life page contains duplicate DOM IDs')
        self.assertEqual(html.count('id="pc-constellation"'), 1)
        self.assertLess(html.index('id="pc-constellation"'), html.index('id="life-context-fold"'))
        upload = re.search(r'<input[^>]*id="pc-file"[^>]*>', html)
        self.assertIsNotNone(upload, 'personal-context upload must be a real input element')
        self.assertIn('accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"', upload.group(0))

    def test_personal_context_address_still_opens_the_controls(self):
        self.assertIn('<section id="personal-context" class="life-section" aria-labelledby="pc-heading">', read('life.html'))
    def test_relationship_titles_are_never_drawn(self):
        self.assertIn("['relationship','family_context','friend_context'", read('omega-personal-context-constellation.js'))

    def test_constellation_labels_exist_in_all_languages(self):
        keys = ['pc_constellation_sign_in', 'pc_constellation_unavailable', 'pc_constellation_empty', 'pc_constellation_add', 'pc_constellation_private_view', 'pc_constellation_heading', 'pc_constellation_edit', 'pc_constellation_aria', 'pc_constellation_records', 'pc_constellation_connections', 'pc_constellation_showing']
        for path in ('i18n.js', 'i18n/ar.json', 'i18n/fr.json', 'i18n/es.json', 'i18n/nl.json', 'i18n/zh.json', 'i18n/hi.json'):
            for key in keys:
                self.assertIn('"%s"' % key, read(path), path)


if __name__ == "__main__":
    unittest.main()
