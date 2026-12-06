import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    "omega_page_action_audit", ROOT / "scripts" / "omega-page-action-audit.py"
)
module = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(module)
ActionParser = module.ActionParser


class PageActionNavigationTests(unittest.TestCase):
    def parse(self, html, source=""):
        parser = ActionParser(source=source)
        parser.feed(html)
        self.assertEqual(len(parser.actions), 1)
        return parser.actions[0]

    def test_local_location_navigation_is_non_mutating(self):
        action = self.parse("<button onclick=\"location.href='world.html'\">World</button>")
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")
        self.assertEqual(action["evidence"]["navigation_target"], "world.html")

    def test_window_open_local_html_is_non_mutating(self):
        action = self.parse("<button onclick=\"window.open('wallet.html')\">Wallet</button>")
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")
        self.assertEqual(action["evidence"]["navigation_target"], "wallet.html")

    def test_mutating_handler_remains_unmapped(self):
        action = self.parse("<button onclick=\"saveRecord(); location.href='done.html'\">Save</button>")
        self.assertEqual(action["state"], "UNMAPPED")
        self.assertIsNone(action["evidence"]["navigation_target"])

    def test_registered_capability_marker_governs(self):
        action = self.parse("<input type=\"file\" data-omega-capability-id=\"import-export\">")
        self.assertEqual(action["state"], "GOVERNED")
        self.assertTrue(action["evidence"]["capability_registered"])

    def test_unknown_capability_marker_does_not_govern(self):
        action = self.parse("<input type=\"file\" data-omega-capability-id=\"made-up-capability\">")
        self.assertEqual(action["state"], "UNMAPPED")
        self.assertFalse(action["evidence"]["capability_registered"])

    def test_same_page_dom_only_tab_handler_is_non_mutating(self):
        source = """
        <script>
        function setTab(name) {
          document.querySelectorAll('.tab-btn').forEach(function (button) {
            button.classList.toggle('active', button.dataset.tab === name);
            button.setAttribute('aria-selected', button.dataset.tab === name ? 'true' : 'false');
          });
        }
        </script>
        """
        action = self.parse('<button type="button" onclick="setTab(\'science\')">Science</button>', source)
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")
        self.assertEqual(action["evidence"]["non_mutating_handler"], "setTab")

    def test_dom_only_handler_inside_form_requires_explicit_button_type(self):
        source = "<script>function setTab(name){document.getElementById('tab-'+name).classList.add('active');}</script>"
        parser = ActionParser(source=source)
        parser.feed('<form><button onclick="setTab(\'science\')">Science</button></form>')
        self.assertEqual(parser.actions[-1]["state"], "UNMAPPED")
        parser = ActionParser(source=source)
        parser.feed('<form><button type="button" onclick="setTab(\'science\')">Science</button></form>')
        self.assertEqual(parser.actions[-1]["state"], "AVAILABLE_WITHOUT_MUTATION")


    def test_template_expression_side_effect_is_not_hidden_by_source_masking(self):
        source = """
        <script>
        function setTab(name) {
          const label = `${fetch('/side-effect')}`;
          document.getElementById('tab').classList.add('active');
        }
        </script>
        """
        action = self.parse("<button type=\"button\" onclick=\"setTab('science')\">Science</button>", source)
        self.assertEqual(action["state"], "UNMAPPED")


    def test_pure_template_value_interpolation_is_allowed_for_dom_only_tabs(self):
        source = "<script>function setTab(name){document.getElementById(" + chr(96) + "tab-" + chr(36) + "{name}" + chr(96) + ").classList.add('active');}</script>"
        action = self.parse("<button type=\"button\" onclick=\"setTab('science')\">Science</button>", source)
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")

    def test_non_dom_object_attribute_mutator_is_not_assumed_safe(self):
        source = """
        <script>
        function setTab(name) {
          taskStore.setAttribute('aria-label', name);
          document.getElementById('tab').classList.add('active');
        }
        </script>
        """
        action = self.parse("<button type=\"button\" onclick=\"setTab('science')\">Science</button>", source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_non_dom_object_mutator_is_not_assumed_safe(self):
        source = """
        <script>
        function setTab(name) {
          taskStore.add(name);
          document.getElementById('tab').classList.add('active');
        }
        </script>
        """
        action = self.parse("<button type=\"button\" onclick=\"setTab('science')\">Science</button>", source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_persistent_or_network_side_effect_keeps_handler_unmapped(self):
        source = """
        <script>
        function setTab(name) {
          localStorage.setItem('active-tab', name);
          document.getElementById('tab-'+name).classList.add('active');
        }
        </script>
        """
        action = self.parse('<button type="button" onclick="setTab(\'science\')">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")
        self.assertIsNone(action["evidence"]["non_mutating_handler"])

    def test_custom_helper_call_keeps_handler_unmapped(self):
        source = """
        <script>
        function setTab(name) {
          persistTab(name);
          document.getElementById('tab-'+name).classList.add('active');
        }
        function persistTab(name) { localStorage.setItem('active-tab', name); }
        </script>
        """
        action = self.parse('<button type="button" onclick="setTab(\'science\')">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_missing_or_commented_out_function_is_not_evidence(self):
        source = "<script>// function setTab(name){document.getElementById('tab-'+name).classList.add('active');}</script>"
        action = self.parse('<button type="button" onclick="setTab(\'science\')">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_module_scoped_function_is_not_global_handler_evidence(self):
        source = '<script type="module">function setTab(name){document.getElementById("tab").classList.add("active");}</script>'
        action = self.parse('<button type="button" onclick="setTab(1)">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_nested_function_is_not_global_handler_evidence(self):
        source = '<script>function initialize(){function setTab(name){document.getElementById("tab").classList.add("active");}}</script>'
        action = self.parse('<button type="button" onclick="setTab(1)">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_dynamic_attribute_write_is_not_dom_only_evidence(self):
        source = '<script>function setTab(name){document.getElementById("tab").setAttribute(name, "x");document.getElementById("tab").classList.add("active");}</script>'
        action = self.parse('<button type="button" onclick="setTab(1)">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_delegated_data_tab_handler_is_proven_dom_only(self):
        source = """
        <script>
        function setTab(name) {
          document.querySelectorAll('.tab-panel').forEach(function(panel) {
            panel.classList.toggle('active', panel.id === name);
          });
        }
        document.querySelectorAll('.tab-btn').forEach(function(button) {
          button.addEventListener('click', function() {
            setTab(button.dataset.tab);
          });
        });
        </script>
        """
        action = self.parse('<button class="tab-btn" data-tab="science">Science</button>', source)
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")
        self.assertEqual(action["evidence"]["non_mutating_handler"], "delegated:setTab")

    def test_delegated_inline_dom_only_callback_is_proven(self):
        source = """
        <script>
        document.querySelectorAll('.lt').forEach(function(button) {
          button.addEventListener('click', function() {
            document.querySelectorAll('.lt').forEach(function(item) { item.classList.remove('active'); });
            button.classList.add('active');
          });
        });
        </script>
        """
        action = self.parse('<button class="lt" data-tab="identity">Identity</button>', source)
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")
        self.assertEqual(action["evidence"]["non_mutating_handler"], "delegated:DOM_ONLY_CLICK")

    def test_module_script_delegated_dom_only_tab_is_proven(self):
        source = """
        <script type="module">
        document.querySelectorAll('.lt').forEach(function(button) {
          button.addEventListener('click', function() {
            document.querySelectorAll('.lt').forEach(function(item) { item.classList.remove('active'); });
            button.classList.add('active');
          });
        });
        </script>
        """
        action = self.parse('<button class="lt" data-tab="identity">Identity</button>', source)
        self.assertEqual(action["state"], "AVAILABLE_WITHOUT_MUTATION")


    def test_delegated_listener_in_comment_is_not_evidence(self):
        source = """
        <script>
        /* document.querySelectorAll('.tab-btn').forEach(function(button) {
             button.addEventListener('click', function() { setTab(button.dataset.tab); });
           }); */
        </script>
        """
        action = self.parse('<button class="tab-btn" data-tab="science">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_delegated_listener_in_string_is_not_evidence(self):
        source = """
        <script>
        const example = "document.querySelectorAll('.tab-btn').forEach(function(button) {
          button.addEventListener('click', function() { setTab(button.dataset.tab); });
        });";
        </script>
        """
        action = self.parse('<button class="tab-btn" data-tab="science">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_delegated_data_tab_with_persistent_helper_stays_unmapped(self):
        source = """
        <script>
        function saveTab(name) { localStorage.setItem('active-tab', name); }
        document.querySelectorAll('.tab-btn').forEach(function(button) {
          button.addEventListener('click', function() { saveTab(button.dataset.tab); });
        });
        </script>
        """
        action = self.parse('<button class="tab-btn" data-tab="science">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_delegated_listener_selector_must_match_the_control(self):
        source = """
        <script>
        document.querySelectorAll('.other-tab').forEach(function(button) {
          button.addEventListener('click', function() { button.classList.toggle('active'); });
        });
        </script>
        """
        action = self.parse('<button class="tab-btn" data-tab="science">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_academy_data_tabs_have_dom_only_click_evidence(self):
        from pathlib import Path
        html = Path("academy.html").read_text(encoding="utf-8")
        parser = ActionParser(source=html)
        parser.feed(html)
        tabs = [item for item in parser.actions if item["identity"].get("data-tab")]
        self.assertEqual(len(tabs), 4)
        self.assertTrue(all(item["state"] == "AVAILABLE_WITHOUT_MUTATION" for item in tabs))

    def test_account_data_tabs_have_dom_only_click_evidence(self):
        from pathlib import Path
        html = Path("account.html").read_text(encoding="utf-8")
        parser = ActionParser(source=html)
        parser.feed(html)
        tabs = [item for item in parser.actions if item["identity"].get("data-tab")]
        self.assertEqual(len(tabs), 4)
        self.assertTrue(all(item["state"] == "AVAILABLE_WITHOUT_MUTATION" for item in tabs))

    def test_dashboard_tabs_have_a_mouse_click_handler(self):
        from pathlib import Path
        html = Path("dashboard.html").read_text(encoding="utf-8")
        parser = ActionParser(source=html)
        parser.feed(html)
        tabs = [item for item in parser.actions if item["identity"].get("data-tab-action")]
        self.assertEqual(len(tabs), 6)
        self.assertTrue(all(item["state"] == "GOVERNED" for item in tabs))
        self.assertTrue(all(item["capability_id"] == "dashboard-workspace-navigation" for item in tabs))

    def test_handler_arguments_must_not_invoke_other_functions(self):
        source = "<script>function setTab(name){document.getElementById('tab-'+name).classList.add('active');}</script>"
        action = self.parse('<button type="button" onclick="setTab(loadTab())">Science</button>', source)
        self.assertEqual(action["state"], "UNMAPPED")

    def test_new_unmapped_control_fails_below_global_ceiling(self):
        baseline = {"actions": [{
            "page": "wallet", "state": "UNMAPPED", "action_id": 1,
            "kind": "button", "task_id": None, "capability_id": None,
        }]}
        current = {"actions": baseline["actions"] + [{
            "page": "wallet", "state": "UNMAPPED", "action_id": 2,
            "kind": "form", "task_id": None, "capability_id": None,
            "path": "wallet.html",
        }]}
        self.assertEqual(len(module.unmapped_page_delta(current, baseline)), 1)
        self.assertLess(1258, module.UNMAPPED_CEILING)

    def test_same_count_replacement_is_detected_by_dom_identity(self):
        baseline = {"actions": [{
            "page": "wallet", "state": "UNMAPPED", "action_id": 1,
            "kind": "button", "identity": {"id": "save"},
        }]}
        current = {"actions": [{
            "page": "wallet", "state": "UNMAPPED", "action_id": 1,
            "kind": "button", "identity": {"id": "delete"},
            "path": "wallet.html",
        }]}
        self.assertEqual(len(module.unmapped_page_delta(current, baseline)), 1)

    def test_identity_match_preserves_id_when_descriptive_text_changes(self):
        baseline = {"identity": {"id": "save"}}
        current = {"identity": {"id": "save", "text": "Save changes"}}
        self.assertTrue(module._identity_compatible(baseline, current))

    def test_identity_match_distinguishes_shared_action_with_different_arguments(self):
        left = {"identity": {"data-action": "setFilter", "data-arg": "all"}}
        right = {"identity": {"data-action": "setFilter", "data-arg": "pending"}}
        self.assertFalse(module._identity_compatible(left, right))

    def test_identity_match_distinguishes_shared_handler_with_different_labels(self):
        left = {"identity": {"onclick": "openAddModal()", "text": "+ NODE"}}
        right = {"identity": {"onclick": "openAddModal()", "text": "+ ADD NODE"}}
        self.assertFalse(module._identity_compatible(left, right))

    def test_text_only_match_does_not_merge_controls_with_different_semantics(self):
        left = {"identity": {"role": "tab", "data-tab": "add", "text": "LOG CONTRIBUTION"}}
        right = {"identity": {"onclick": "addContrib()", "text": "LOG CONTRIBUTION"}}
        self.assertFalse(module._identity_compatible(left, right))

    def test_validate_rejects_unmapped_controls_without_identity(self):
        data = {
            "schema_version": 1, "name": "test", "status": "SOURCE_EVIDENCE_ONLY",
            "page_count": 1, "action_count": 1, "counts": {"UNMAPPED": 1},
            "actions": [{"page": "wallet", "state": "UNMAPPED", "action_id": 1,
                         "kind": "button", "identity": {}}],
        }
        with self.assertRaises(SystemExit):
            module.validate(data)

    def test_validate_rejects_text_only_unmapped_identity(self):
        data = {
            "schema_version": 1, "name": "test", "status": "SOURCE_EVIDENCE_ONLY",
            "page_count": 1, "action_count": 1, "counts": {"UNMAPPED": 1},
            "actions": [{"page": "wallet", "state": "UNMAPPED", "action_id": 1,
                         "kind": "button", "identity": {"text": "Save"}}],
        }
        with self.assertRaises(SystemExit):
            module.validate(data)

    def test_validate_rejects_ambiguous_unmapped_identities(self):
        data = {
            "schema_version": 1, "name": "test", "status": "SOURCE_EVIDENCE_ONLY",
            "page_count": 1, "action_count": 2, "counts": {"UNMAPPED": 2},
            "actions": [
                {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
                 "kind": "button", "identity": {"id": "save"}},
                {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
                 "kind": "button", "identity": {"id": "save"}},
            ],
        }
        with self.assertRaises(SystemExit):
            module.validate(data)

    def test_validate_accepts_unique_unmapped_identities(self):
        data = {
            "schema_version": 1, "name": "test", "status": "SOURCE_EVIDENCE_ONLY",
            "page_count": 1, "action_count": 2, "counts": {"UNMAPPED": 2},
            "actions": [
                {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
                 "kind": "button", "identity": {"id": "save"}},
                {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
                 "kind": "button", "identity": {"id": "delete"}},
            ],
        }
        self.assertEqual(module.validate(data), 0)

    def test_semantic_and_explicit_action_attributes_are_captured(self):
        action = self.parse(
            '<button data-arg="members" data-i18n="tab_members" '
            'data-go-tab="status" data-tier-request="starter" '
            'data-omega-action-id="atlas-delete-panel" '
            'onclick="deleteSelected()">Open</button>'
        )
        identity = action["identity"]
        self.assertEqual(identity["data-arg"], "members")
        self.assertEqual(identity["data-i18n"], "tab_members")
        self.assertEqual(identity["data-go-tab"], "status")
        self.assertEqual(identity["data-tier-request"], "starter")
        self.assertEqual(identity["data-omega-action-id"], "atlas-delete-panel")
        self.assertEqual(identity["onclick"], "deleteSelected()")
        self.assertEqual(
            self.parse('<button data-tab-action="rules" data-filter-agent="sentinel" '
                       'data-mins="25" data-lang="ar" data-tx="all">Rules</button>')["identity"],
            {"data-tab-action": "rules", "data-filter-agent": "sentinel",
             "data-mins": "25", "data-lang": "ar", "data-tx": "all", "text": "Rules"},
        )

    def test_button_text_is_captured_as_stable_identity(self):
        action = self.parse('<button onclick="save()"><span>EXPORT</span> BACKUP</button>')
        self.assertEqual(action["identity"]["text"], "EXPORT BACKUP")

    def test_unique_identity_replacement_is_detected_per_control(self):
        baseline = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "identity": {"id": "save"}},
            {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
             "kind": "button", "task_id": None, "capability_id": None,
             "identity": {}},
        ]}
        current = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "identity": {"id": "delete"}},
            {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
             "kind": "button", "task_id": None, "capability_id": None,
             "identity": {}},
        ]}
        delta = module.unmapped_page_delta(current, baseline)
        self.assertEqual(len(delta), 1)
        self.assertEqual(delta[0]["actions"][0]["identity"], {"id": "delete"})

    def test_unique_identity_survives_source_order_change(self):
        baseline = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "identity": {"id": "save"}},
            {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
             "kind": "button", "identity": {"id": "delete"}},
        ]}
        current = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "identity": {"id": "delete"}},
            {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
             "kind": "button", "identity": {"id": "save"}},
        ]}
        self.assertEqual(module.unmapped_page_delta(current, baseline), [])

    def test_duplicate_identity_uses_legacy_fallback(self):
        baseline = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "identity": {"text": "Open"}},
            {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
             "kind": "button", "identity": {"text": "Open"}},
        ]}
        current = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "identity": {"text": "Open"}},
            {"page": "wallet", "state": "UNMAPPED", "action_id": 2,
             "kind": "button", "identity": {"text": "Open"}},
        ]}
        self.assertEqual(module.unmapped_page_delta(current, baseline), [])

    def test_unmapped_delta_identifies_page_and_control(self):
        baseline = {"actions": [
            {"page": "wallet", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "task_id": None, "capability_id": None},
            {"page": "home", "state": "UNMAPPED", "action_id": 1,
             "kind": "button", "task_id": None, "capability_id": None},
        ]}
        current = {"actions": baseline["actions"] + [{
            "page": "wallet", "state": "UNMAPPED", "action_id": 2,
            "kind": "form", "task_id": None, "capability_id": None,
            "path": "wallet.html", "evidence": {"onsubmit": True},
        }]}
        delta = module.unmapped_page_delta(current, baseline)
        self.assertEqual(len(delta), 1)
        self.assertEqual(delta[0]["page"], "wallet")
        self.assertEqual(delta[0]["delta"], 1)
        self.assertEqual([row["action_id"] for row in delta[0]["actions"]], [2])

    def test_html_documents_have_no_content_after_closing_html(self):
        for path in sorted(ROOT.glob("*.html")):
            source = path.read_text(encoding="utf-8", errors="ignore")
            closing = source.lower().find("</html>")
            self.assertGreaterEqual(closing, 0, f"{path.name} has no closing html tag")
            trailing = source[closing + len("</html>"):].strip()
            self.assertEqual(trailing, "", f"{path.name} has content after </html>")

    def test_estate_is_within_the_unmapped_ceiling(self):
        data = module.audit_estate()
        self.assertLessEqual(data["counts"].get("UNMAPPED", 0), module.UNMAPPED_CEILING)



    def test_audited_page_controls_have_registered_capabilities(self):
        expected = {
            ("elements", "elements-tab-elements"): "elemental-canon-navigation",
            ("elements", "elements-tab-gates"): "elemental-canon-navigation",
            ("elements", "elements-tab-kings"): "elemental-canon-navigation",
            ("elements", "elements-tab-science"): "elemental-canon-navigation",
            ("elements", "er-compose"): "elemental-resonance-composer",
            ("elements", "er-clear"): "elemental-resonance-composer",
            ("elements", "er-export"): "elemental-resonance-composer",
            ("media", "media-tab-catalog"): "media-catalog-navigation",
            ("media", "media-tab-universe"): "media-catalog-navigation",
            ("media", "media-tab-saga"): "media-catalog-navigation",
            ("media", "media-tab-science"): "media-catalog-navigation",
            ("media", "media-filter-all"): "media-catalog-navigation",
            ("media", "media-filter-film"): "media-catalog-navigation",
            ("media", "media-filter-series"): "media-catalog-navigation",
            ("media", "media-filter-fire"): "media-catalog-navigation",
            ("media", "media-filter-water"): "media-catalog-navigation",
            ("media", "media-filter-sky"): "media-catalog-navigation",
            ("media", "media-filter-earth"): "media-catalog-navigation",
            ("media", "media-filter-wind"): "media-catalog-navigation",
            ("media", "media-filter-metal"): "media-catalog-navigation",
            ("trailers", "trailers-tab-trailers"): "media-catalog-navigation",
            ("trailers", "trailers-tab-reels"): "media-catalog-navigation",
            ("trailers", "trailers-tab-science"): "media-catalog-navigation",
            ("world", "ow-realm-rescan"): "world-route-scan",
            ("dashboard", "tab-today"): "dashboard-workspace-navigation",
            ("dashboard", "tab-genesis"): "dashboard-workspace-navigation",
            ("dashboard", "tab-overview"): "dashboard-workspace-navigation",
            ("dashboard", "tab-personal"): "dashboard-workspace-navigation",
            ("dashboard", "tab-platform"): "dashboard-workspace-navigation",
            ("dashboard", "tab-science"): "dashboard-workspace-navigation",
        }
        data = module.audit_estate()
        found = {}
        for action in data["actions"]:
            identity = action.get("identity") or {}
            key = (action.get("page"), identity.get("id"))
            if key in expected:
                found[key] = action
        self.assertEqual(set(found), set(expected))
        for key, capability_id in expected.items():
            action = found[key]
            self.assertEqual(action["state"], "GOVERNED", key)
            self.assertEqual(action["capability_id"], capability_id, key)
            self.assertIn(capability_id, module.KNOWN_CAPABILITIES)

if __name__ == "__main__":
    unittest.main()
