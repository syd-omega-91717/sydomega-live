"""Export includes Personal Context, and deleting an entry never leaves its AI-readable copy behind."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# Runs the real omega-life-core.js against a fake client that records every query.
HARNESS = r"""
const fs = require('fs'), vm = require('vm');
const [core, mode] = process.argv.slice(1);
const calls = [], said = [], files = [], handlers = {};
const rows = { omega_personal_context_items: Array.from({ length: 1201 }, (_, i) => ({ id: 'n' + i })), member_goals: [{ id: 'g1' }] };
function query(table) {
  const q = { table, ops: [] }; calls.push(q);
  const chain = new Proxy({}, { get: (_, k) => k === 'then' ? undefined : k === 'result' ? null : (...a) => { q.ops.push([k, a]); return next(); } });
  function next() {
    const last = q.ops[q.ops.length - 1][0];
    const fail = mode === 'fail' && table === 'omega_personal_context_items';
    const range = q.ops.find((o) => o[0] === 'range');
    const all = rows[table] || [];
    const data = range ? all.slice(range[1][0], range[1][1] + 1) : [{ id: 'x' }];
    if (last === 'range' || (last === 'select' && q.ops.some((o) => o[0] === 'delete'))) return Promise.resolve(fail ? { error: { message: 'no' } } : { data, error: null });
    return chain;
  }
  return chain;
}
const node = () => ({ style: {}, classList: { add() {} }, appendChild() {}, remove() {}, click() {}, setAttribute() {}, addEventListener(t, f) { handlers[this.id] = f; } });
const els = {};
const document = { readyState: 'complete', body: node(), createElement: node, getElementById: (id) => { if (!els[id]) { els[id] = node(); els[id].id = id; Object.defineProperty(els[id], 'textContent', { set: (t) => said.push(t), get: () => '' }); } return els[id]; } };
const window = { OmegaSB: { get: async () => ({ from: query, auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) } }) } };
vm.runInNewContext(fs.readFileSync(core, 'utf8'), { window, document, setTimeout: () => 0, confirm: () => true, console,
  Blob: class { constructor(p) { files.push(p[0]); } }, URL: { createObjectURL: () => 'u', revokeObjectURL() {} } });
(async () => {
  let result = null;
  if (mode === 'one') result = await window.OmegaLife.removeCopies('member_goals', 'g1');
  else if (mode === 'fail-remove' ) result = await window.OmegaLife.removeCopies('member_goals', 'g1');
  else { handlers['lc-export'](); await new Promise((r) => setImmediate(r)); for (let i = 0; i < 50; i++) await new Promise((r) => setImmediate(r)); }
  console.log(JSON.stringify({ result, calls, said, files: files.map((f) => JSON.parse(f)) }));
})();
"""


@unittest.skipUnless(shutil.which("node"), "node is not installed")
class LifeCopies(unittest.TestCase):
    def run_core(self, mode):
        out = subprocess.run(["node", "-e", HARNESS, str(ROOT / "omega-life-core.js"), mode], capture_output=True, text=True, timeout=60)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_remove_copies_is_scoped_to_the_member_and_the_entry(self):
        r = self.run_core("one")
        self.assertEqual(r["result"], {"ok": True, "count": 1})
        ops = dict((name, args) for name, args in r["calls"][0]["ops"])
        self.assertEqual(ops["eq"], ["user_id", "me"])
        self.assertEqual(ops["contains"], ["metadata", {"origin": "my-life", "table": "member_goals", "row_id": "g1"}])

    def test_export_includes_every_context_row_past_one_page(self):
        r = self.run_core("export")
        context = r["files"][0]["personal_context"]
        self.assertEqual(len(context["items"]), 1201)
        self.assertEqual(sorted(context), ["consent_history", "consent_settings", "items", "links"])

    def test_export_writes_no_file_when_a_read_fails(self):
        r = self.run_core("fail")
        self.assertEqual(r["files"], [])
        self.assertIn("Nothing was exported", r["said"][-1])

    def test_every_delete_removes_the_copy_first(self):
        for name, table in (("omega-life-sky.js", "s.table"), ("omega-mylife.js", "'member_profile_items'"), ("omega-dreams.js", "'member_goals'")):
            src = (ROOT / name).read_text(encoding="utf-8")
            first = src.index("removeCopies(%s" % table)
            self.assertLess(first, src.index(".delete().eq('id'", first - 400), name)
        for page in ("dashboard.html", "mylife.html", "dreams.html"):
            self.assertIn('src="/omega-life-core.js"', (ROOT / page).read_text(encoding="utf-8"), page)


if __name__ == "__main__":
    unittest.main()
