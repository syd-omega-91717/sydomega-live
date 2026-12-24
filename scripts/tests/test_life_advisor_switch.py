"""The advisor switch never allows AI without the account agreement and never destroys a copy the member edited."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# The real omega-life-core.js against an in-memory database that records every write.
HARNESS = r"""
const fs = require('fs'), vm = require('vm');
const [core, script] = process.argv.slice(1);
const db = { member_goals: [{ id: 'g1', kind: 'goal', title: 'Run', note: 'n', status: 'active' }], member_profile_items: [{ id: 'c1', section: 'concern', title: 'Sleep', status: 'active' }],
  omega_personal_context_items: [], omega_personal_context_preferences: [] };
const writes = [], fail = {};
let seq = 0;
const match = (r, f) => f.every(([k, col, v]) => k === 'eq' ? r[col] === v : Object.entries(v).every(([a, b]) => r.metadata && r.metadata[a] === b));
function query(table) {
  const q = { op: 'select', body: null, f: [], one: false };
  const run = () => {
    if (fail[table + ':' + q.op]) return { data: null, error: { message: 'no' } };
    const rows = db[table] || [];
    let out = rows.filter((r) => match(r, q.f));
    if (q.op === 'insert') { out = [Object.assign({ id: 'n' + (++seq), updated_at: 't0' }, q.body)]; rows.push(out[0]); }
    if (q.op === 'update') out.forEach((r) => Object.assign(r, q.body));
    if (q.op === 'delete') db[table] = rows.filter((r) => !out.includes(r));
    if (q.op !== 'select') writes.push([table, q.op]);
    return { data: q.one ? out[0] || null : out.map((r) => Object.assign({}, r)), error: null };
  };
  const chain = { then: (ok, no) => Promise.resolve(run()).then(ok, no), select: () => chain, order: () => chain, limit: () => chain,
    eq: (c, v) => { q.f.push(['eq', c, v]); return chain; }, contains: (c, v) => { q.f.push(['contains', c, v]); return chain; },
    maybeSingle: () => { q.one = true; return chain; },
    insert: (b) => { q.op = 'insert'; q.body = b; return chain; }, update: (b) => { q.op = 'update'; q.body = b; return chain; }, delete: () => { q.op = 'delete'; return chain; } };
  return chain;
}
const window = { OmegaSB: { get: async () => ({ from: query, rpc: async () => ({ data: true, error: null }), auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) } }) } };
const document = { readyState: 'complete', getElementById: () => null, createElement: () => ({}) };
vm.runInNewContext(fs.readFileSync(core, 'utf8'), { window, document, console });
(async () => {
  const L = window.OmegaLife, out = await eval('(async () => {' + script + '})()');
  console.log(JSON.stringify({ out, db, writes }));
})();
"""

AGREE = "db.omega_personal_context_preferences.push({ user_id: 'me', ai_personalization_enabled: true, sensitive_data_processing_enabled: false });"
ITEMS = "omega_personal_context_items"


@unittest.skipUnless(shutil.which("node"), "node is not installed")
class AdvisorSwitch(unittest.TestCase):
    def run_core(self, script):
        out = subprocess.run(["node", "-e", HARNESS, str(ROOT / "omega-life-core.js"), script], capture_output=True, text=True, timeout=60)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_nothing_is_written_without_the_account_agreement(self):
        r = self.run_core("return await L.advisorOn('goals', 'g1');")
        self.assertEqual(r["out"], {"ok": False, "need": {"ai": True, "sensitive": False}})
        self.assertEqual(r["writes"], [])

    def test_a_concern_needs_the_second_permission(self):
        r = self.run_core(AGREE + "return await L.advisorOn('items', 'c1');")
        self.assertEqual(r["out"]["need"], {"ai": False, "sensitive": True})
        self.assertEqual(r["writes"], [])

    def test_agreeing_only_switches_on_what_was_asked(self):
        r = self.run_core("await L.advisorConsent({ ai: true, sensitive: false }); return await L.advisorOn('goals', 'g1');")
        prefs = r["db"]["omega_personal_context_preferences"][0]
        self.assertTrue(prefs["ai_personalization_enabled"])
        self.assertNotIn("sensitive_data_processing_enabled", prefs)
        self.assertTrue(r["db"][ITEMS][0]["ai_processing_allowed"])

    def test_off_deletes_an_untouched_copy(self):
        r = self.run_core(AGREE + "await L.advisorOn('goals', 'g1'); return await L.advisorOff('goals', 'g1');")
        self.assertEqual(r["out"], {"ok": True, "kept": False})
        self.assertEqual(r["db"][ITEMS], [])

    def test_off_keeps_an_edited_copy_with_ai_off(self):
        r = self.run_core(AGREE + "await L.advisorOn('goals', 'g1'); db[%r][0].content = 'mine'; return await L.advisorOff('goals', 'g1');" % ITEMS)
        self.assertEqual(r["out"], {"ok": True, "kept": True})
        self.assertEqual(r["db"][ITEMS][0]["content"], "mine")
        self.assertFalse(r["db"][ITEMS][0]["ai_processing_allowed"])

    def test_an_edit_to_any_field_keeps_the_copy(self):
        for field, value in (("title", "'mine'"), ("sensitivity", "'standard'"), ("tags", "['x']"), ("context_kind", "'other'")):
            r = self.run_core(AGREE + "await L.advisorOn('goals', 'g1'); db[%r][0].%s = %s; return await L.advisorOff('goals', 'g1');" % (ITEMS, field, value))
            self.assertEqual(r["out"], {"ok": True, "kept": True}, field)

    def test_off_withdraws_every_copy(self):
        r = self.run_core(AGREE + "await L.advisorOn('goals', 'g1'); db[%r].push(Object.assign({}, db[%r][0], { id: 'dup' })); return await L.advisorOff('goals', 'g1');" % (ITEMS, ITEMS))
        self.assertTrue(r["out"]["ok"])
        self.assertEqual(r["db"][ITEMS], [])

    def test_each_permission_is_asked_on_its_own(self):
        src = (ROOT / "omega-life-sky.js").read_text(encoding="utf-8")
        self.assertIn("advisorConsent(step)", src)
        self.assertIn("need.ai ? { ai: true, sensitive: false }", src)

    def test_a_status_change_refreshes_only_an_untouched_copy(self):
        r = self.run_core(AGREE + "await L.advisorOn('goals', 'g1'); db.member_goals[0].status = 'done'; return await L.syncCopy('member_goals', 'g1');")
        copy = r["db"][ITEMS][0]
        self.assertIn("Status: done.", copy["content"])
        self.assertTrue(copy["ai_processing_allowed"])
        r = self.run_core(AGREE + "await L.advisorOn('goals', 'g1'); db[%r][0].content = 'mine'; db.member_goals[0].status = 'done'; return await L.syncCopy('member_goals', 'g1');" % ITEMS)
        self.assertEqual(r["db"][ITEMS][0]["content"], "mine")

    def test_a_failed_lookup_is_never_read_as_no_copy(self):
        r = self.run_core(AGREE + "fail['%s:select'] = 1; return [await L.advisorOn('goals', 'g1'), await L.advisorOff('goals', 'g1'), await L.advisorState('goals', 'g1')];" % ITEMS)
        self.assertEqual([x["ok"] for x in r["out"]], [False, False, False])
        self.assertEqual(r["writes"], [])

    def test_consent_text_is_never_folded(self):
        src = (ROOT / "omega-life-sky.js").read_text(encoding="utf-8")
        self.assertIn("panel.setAttribute('data-no-clamp'", src)

    def test_ships_dormant(self):
        """No migration seeds the flag: a missing row reads as false, so it is off until the owner writes it on."""
        for path in (ROOT / "supabase" / "migrations").glob("*.sql"):
            self.assertNotIn("life_advisor_switch_enabled", path.read_text(encoding="utf-8", errors="ignore"), path.name)
        self.assertIn("flagOn(ADVISOR_FLAG)", (ROOT / "omega-life-core.js").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
