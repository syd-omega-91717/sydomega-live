#!/usr/bin/env python3
"""Real Chromium smoke test for the canonical service-worker registration path.

Runs only when OMEGA_REQUIRE_BROWSER=1. It serves the repository's real
omega-sw-register.js and sw.js from localhost, then verifies registration,
root scope, controller activation, offline navigation fallback, update API
delegation, and the explicit unregister/cache-clear escape hatch.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
REQUIRED_ENV = "OMEGA_REQUIRE_BROWSER"

NODE_TEST = r"""
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[1];

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    let mainFrameNavigations = 0;
    let controllerReloadResolve;
    const controllerReload = new Promise(resolve => { controllerReloadResolve = resolve; });
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) {
        mainFrameNavigations += 1;
        if (mainFrameNavigations >= 2) controllerReloadResolve();
      }
    });
    await page.goto(base, { waitUntil: 'domcontentloaded' });

    await page.waitForFunction(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.length === 1 && !!registrations[0].active;
    }, null, { timeout: 20000 });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 });
    await Promise.race([
      controllerReload,
      new Promise((_, reject) => setTimeout(() => reject(new Error('service-worker controllerchange reload did not complete')), 20000))
    ]);
    await page.waitForLoadState('load');
    await page.waitForFunction(
      () => !!navigator.serviceWorker.controller && !!(window.OmegaSW && window.OmegaSW.reg),
      null,
      { timeout: 20000 }
    );

    const registration = await page.evaluate(async () => {
      const all = await navigator.serviceWorker.getRegistrations();
      return {
        count: all.length,
        scope: all[0].scope,
        scriptURL: all[0].active.scriptURL,
        controller: navigator.serviceWorker.controller.scriptURL,
        apiReady: !!(window.OmegaSW && window.OmegaSW.reg),
      };
    });
    assert.equal(registration.count, 1, 'exactly one registration must exist');
    assert.equal(registration.scope, new URL('/', base).href, 'registration must own root scope');
    assert.equal(registration.scriptURL, new URL('/sw.js', base).href);
    assert.equal(registration.controller, new URL('/sw.js', base).href);
    assert.equal(registration.apiReady, true, 'canonical module must expose the registration API');

    await page.waitForFunction(async () => {
      const names = await caches.keys();
      const current = names.find(name => name.indexOf('omega-91717-') === 0);
      if (!current) return false;
      const cache = await caches.open(current);
      return !!(await cache.match(location.href));
    }, null, { timeout: 15000 });

    const cacheState = await page.evaluate(async () => {
      const names = await caches.keys();
      const current = names.find(name => name.indexOf('omega-91717-') === 0);
      if (!current) return { names, current: null, rootCached: false };
      const cache = await caches.open(current);
      return { names, current, rootCached: !!(await cache.match(location.href)) };
    });
    assert.ok(cacheState.current, 'the active worker cache should be present');
    assert.equal(cacheState.rootCached, true, 'network-first navigation should populate the offline fallback');

    const updateDelegated = await page.evaluate(() => {
      let calls = 0;
      window.OmegaSW.reg.update = () => { calls += 1; return Promise.resolve(); };
      window.OmegaSW.update();
      return calls;
    });
    assert.equal(updateDelegated, 1, 'OmegaSW.update must delegate to registration.update');

    await context.setOffline(true);
    const offlineResponse = await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 15000 });
    assert.ok(offlineResponse && offlineResponse.status() === 200, 'cached navigation must work offline');
    assert.equal(await page.locator('h1').textContent(), 'Service worker browser fixture');
    await context.setOffline(false);
    await page.waitForLoadState('load');
    await page.waitForFunction(
      () => !!(window.OmegaSW && window.OmegaSW.reg),
      null,
      { timeout: 20000 }
    );

    await page.evaluate(async () => window.OmegaSW.nuke());
    await page.waitForFunction(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const names = await caches.keys();
      return registrations.length === 0 && names.length === 0;
    }, null, { timeout: 15000 });
    process.stdout.write('SERVICE_WORKER_BROWSER=PASS registration=1 scope=root offline=PASS update_api=PASS nuke=PASS\n');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error && error.stack ? error.stack : String(error));
  process.exitCode = 1;
});
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, _format: str, *_args) -> None:
        return


@unittest.skipUnless(os.environ.get(REQUIRED_ENV) == "1", "requires the fail-closed Chromium regression runner")
class ServiceWorkerBrowserRegressionTests(unittest.TestCase):
    def test_canonical_registration_update_offline_and_nuke_in_chromium(self):
        with TemporaryDirectory(prefix="omega-sw-browser-") as temp:
            root = Path(temp)
            registration = (ROOT / "omega-sw-register.js").read_text(encoding="utf-8")
            worker = (ROOT / "sw.js").read_text(encoding="utf-8")
            (root / "omega-sw-register.js").write_text(registration, encoding="utf-8")
            (root / "sw.js").write_text(worker, encoding="utf-8")
            (root / "index.html").write_text(
                "<!doctype html><html><head><title>SW test</title>"
                '<script src="/omega-sw-register.js"></script></head>'
                "<body><h1>Service worker browser fixture</h1></body></html>",
                encoding="utf-8",
            )

            assets_match = re.search(r"var CORE_ASSETS\s*=\s*\[(.*?)\];", worker, re.S)
            self.assertIsNotNone(assets_match, "service-worker core asset list must remain discoverable")
            for raw_path in re.findall(r"""['"](/[^'"]+)['"]""", assets_match.group(1)):
                target = root / raw_path.lstrip("/")
                target.parent.mkdir(parents=True, exist_ok=True)
                if raw_path.endswith(".html"):
                    target.write_text("<!doctype html><title>offline shell</title>", encoding="utf-8")
                elif raw_path.endswith(".json"):
                    target.write_text(json.dumps({"name": "SYD OMEGA browser fixture"}), encoding="utf-8")
                else:
                    target.write_bytes(b"fixture asset")

            handler = partial(QuietHandler, directory=str(root))
            server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            base = f"http://localhost:{server.server_port}/"
            try:
                result = subprocess.run(
                    ["node", "-e", NODE_TEST, base],
                    cwd=ROOT,
                    env=dict(os.environ),
                    capture_output=True,
                    text=True,
                    timeout=90,
                    check=False,
                )
                self.assertEqual(
                    result.returncode,
                    0,
                    msg=(result.stdout + "\n" + result.stderr)[-8000:],
                )
                self.assertIn("SERVICE_WORKER_BROWSER=PASS", result.stdout)
            finally:
                server.shutdown()
                server.server_close()
                thread.join(timeout=5)


if __name__ == "__main__":
    unittest.main()
