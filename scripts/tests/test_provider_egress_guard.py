"""Provider egress guard tests: exact destinations, bounded JSON, and worker wiring."""

import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HELPER = ROOT / "supabase" / "functions" / "_shared" / "provider-egress.mjs"
PROVIDER_WORKER = ROOT / "supabase" / "functions" / "omega-provider-worker" / "index.ts"
EMBEDDING_WORKER = ROOT / "supabase" / "functions" / "omega-knowledge-embedding-worker" / "index.ts"


@unittest.skipIf(shutil.which("node") is None, "node not available")
class ProviderEgressGuardTests(unittest.TestCase):
    def test_shared_egress_primitives(self):
        module_url = json.dumps(HELPER.as_uri())
        script = f"""
import assert from "node:assert/strict";
import {{
  parseProviderHostAllowlist,
  parseExactHostAllowlist,
  validateHttpsProviderUrl,
  isJsonContentType,
  parseJsonObject,
  readBoundedText
}} from {module_url};

const providerHosts = parseProviderHostAllowlist(
  JSON.stringify({{ runway: ["api.provider.com", "*.provider.com", "127.0.0.1", "localhost"] }}),
  "runway"
);
assert.deepEqual([...providerHosts], ["api.provider.com"]);
assert.equal(parseProviderHostAllowlist("{{", "runway").size, 0);

const exactHosts = parseExactHostAllowlist("api.provider.com, *.provider.com, 127.0.0.1, metadata.google.internal");
assert.deepEqual([...exactHosts], ["api.provider.com"]);
assert.equal(
  validateHttpsProviderUrl("https://api.provider.com/v1/jobs", exactHosts).hostname,
  "api.provider.com"
);
for (const url of [
  "http://api.provider.com/v1",
  "https://user:password@api.provider.com/v1",
  "https://api.provider.com/v1?token=secret",
  "https://api.provider.com/v1#fragment",
  "https://api.provider.com:8443/v1",
  "https://127.0.0.1/v1",
  "https://localhost/v1",
  "https://metadata.google.internal/v1",
  "https://unlisted.provider.com/v1"
]) {{
  assert.throws(
    () => validateHttpsProviderUrl(url, exactHosts),
    (error) => error.message === "provider_destination_not_allowed",
    url
  );
}}

assert.equal(isJsonContentType("application/json; charset=utf-8"), true);
assert.equal(isJsonContentType("application/problem+json"), true);
assert.equal(isJsonContentType("text/plain"), false);
assert.deepEqual(parseJsonObject('{{"ok":true}}'), {{ok:true}});
assert.throws(() => parseJsonObject("[]"), /provider_response_invalid_json/);

const validResponse = new Response('{{"ok":true}}', {{
  headers: {{"content-length": "11", "content-type": "application/json"}}
}});
assert.equal(await readBoundedText(validResponse, 11), '{{"ok":true}}');

const declaredOversize = new Response("123456789012", {{
  headers: {{"content-length": "12"}}
}});
await assert.rejects(
  () => readBoundedText(declaredOversize, 10),
  /provider_response_too_large/
);

const streamedOversize = new Response(new ReadableStream({{
  start(controller) {{
    controller.enqueue(new TextEncoder().encode("123456"));
    controller.enqueue(new TextEncoder().encode("789012"));
    controller.close();
  }}
}}));
await assert.rejects(
  () => readBoundedText(streamedOversize, 10),
  /provider_response_too_large/
);
console.log("PASS provider egress primitives");
"""
        result = subprocess.run(
            [shutil.which("node"), "--input-type=module", "-e", script],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )
        self.assertEqual(result.returncode, 0, f"{result.stdout}{result.stderr}")
        self.assertIn("PASS provider egress primitives", result.stdout)

    def test_both_workers_use_exact_allowlists_redirect_error_and_bounded_json(self):
        for path in (PROVIDER_WORKER, EMBEDDING_WORKER):
            with self.subTest(worker=path.name):
                source = path.read_text(encoding="utf-8")
                self.assertIn("../_shared/provider-egress.mjs", source)
                self.assertIn("validateHttpsProviderUrl", source)
                self.assertIn("isJsonContentType", source)
                self.assertIn("readBoundedText", source)
                self.assertIn("redirect:'error'", source)
                self.assertNotIn("await r.text()", source)
                self.assertNotIn("await response.text()", source)
                self.assertNotIn("result:body", source)
                self.assertNotIn("result: body", source)

    def test_provider_worker_requires_per_provider_host_allowlist(self):
        source = PROVIDER_WORKER.read_text(encoding="utf-8")
        self.assertIn("OMEGA_PROVIDER_HOST_ALLOWLIST", source)
        self.assertIn("parseProviderHostAllowlist", source)
        self.assertIn("provider_destination_not_allowed", source)

    def test_embedding_worker_requires_exact_gateway_host_allowlist_and_dimension_cap(self):
        source = EMBEDDING_WORKER.read_text(encoding="utf-8")
        self.assertIn("OMEGA_EMBEDDING_GATEWAY_ALLOWED_HOSTS", source)
        self.assertIn("parseExactHostAllowlist", source)
        self.assertIn("job.dimensions>8192", source)
        self.assertIn("1024*1024", source)


if __name__ == "__main__":
    unittest.main()
