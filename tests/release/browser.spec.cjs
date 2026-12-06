const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const BASE_URL = process.env.OMEGA_BASE_URL || 'https://sydomega.com';
// PR previews can carry provider-level headers distinct from the published
// artifact. Verify the exact generated Pages artifact locally with Wrangler;
// production runs leave this unset and verify the live production response.
const CSP_BASE_URL = process.env.OMEGA_CSP_BASE_URL || BASE_URL;

function parseCspDirectives(policy) {
  return Object.fromEntries(String(policy || '').split(';').map((part) => {
    const tokens = part.trim().split(/\s+/);
    return tokens.length ? [tokens[0], tokens.slice(1)] : [];
  }).filter((entry) => entry.length));
}

// A signed-out visitor is sent on by a client-side redirect (bg.js's approval
// guard, e.g. dashboard.html -> account.html) shortly after DOMContentLoaded.
// Evaluating during that hop throws "Execution context was destroyed", which
// failed this suite on every run without measuring anything. Measure the page
// the visitor actually lands on: wait until the URL stops changing.
async function settle(page) {
  let last = page.url();
  for (let i = 0; i < 20; i++) {
    await page.waitForLoadState('load').catch(() => {});
    await page.waitForTimeout(500);
    if (page.url() === last) return;
    last = page.url();
  }
}

// goto, tolerating the abort a client redirect causes, then settle.
async function visit(page, url, waitUntil = 'domcontentloaded') {
  try {
    await page.goto(url, { waitUntil });
  } catch (e) {
    if (!/ERR_ABORTED|interrupted by another navigation/.test(String(e))) throw e;
  }
  await settle(page);
}

// Run fn against the settled page; a late redirect gets one more settle.
async function onSettled(page, fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= 2 || !/Execution context was destroyed|navigat/i.test(String(e))) throw e;
      await settle(page);
    }
  }
}

const MODULE_ROUTES = [
  ['/dashboard.html', 'CORE'],
  ['/consultancy.html', 'CONSULTANCY'],
  ['/gaming.html', 'GAMING'],
  ['/honors.html', 'ACHIEVEMENTS'],
  ['/family.html', 'FAMILY'],
  ['/media.html', 'MEDIA'],
  ['/blockchain.html', 'BLOCKCHAIN'],
  ['/social.html', 'COMMUNICATION'],
  ['/horoscope.html', 'HOROSCOPE'],
  ['/news.html', 'NEWS'],
  ['/heritage.html', 'HERITAGE'],
  ['/evolution.html', 'PROGRESS'],
  ['/profile.html#passport', 'PASSPORT'],
  ['/compliance.html', 'LEGAL'],
  ['/elements.html', 'ELEMENTS'],
  ['/investment.html', 'INVESTMENT'],
  ['/intelligence.html', 'INTELLIGENCE'],
  ['/governance.html', 'HIERARCHY'],
];

test.describe('Omega production release surface', () => {
  test('homepage loads without a server error', async ({ page }) => {
    const response = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response.status()).toBeLessThan(500);
    await expect(page.locator('body')).toBeVisible();
  });

  test('all 18 governed module routes are reachable', async ({ page }) => {
    test.setTimeout(150000); // 18 routes, each settled past its redirect
    for (const [route, moduleName] of MODULE_ROUTES) {
      const url = new URL(route, BASE_URL).toString();
      // Reachability is the server's answer, read without a client redirect racing it.
      const response = await page.request.get(url);
      expect([200, 401, 403], moduleName + ' status').toContain(response.status());
      await visit(page, url);
      await expect(page.locator('body')).toBeVisible();
    }
  });

  test('page-world manifest navigation aborts do not become runtime errors', async ({ page }) => {
    const membraneErrors = [];
    page.on('console', (message) => {
      if (message.text().includes('[Omega] page world membrane unavailable')) {
        membraneErrors.push(message.text());
      }
    });
    await visit(page, BASE_URL);
    await page.waitForFunction(
      () => Boolean(window.OmegaPageWorld && window.OmegaPageWorld.getManifest()),
      null,
      { timeout: 10000 },
    );
    await page.waitForTimeout(900);
    expect(membraneErrors).toEqual([]);
  });

  test('signed-out navigation does not write member interest signals', async ({ page }) => {
    const writes = [];
    page.on('request', (request) => {
      if (request.url().includes('/rest/v1/rpc/record_interest_signal')) {
        writes.push(request.url());
      }
    });
    await visit(page, BASE_URL);
    await page.goto('about:blank');
    await page.waitForTimeout(250);
    expect(writes).toEqual([]);
  });

  test('Cloudflare runtime does not request disabled Vercel telemetry', async ({ page }) => {
    const providerRequests = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (
        url.pathname.startsWith('/_vercel/insights/')
        || url.pathname.startsWith('/_vercel/speed-insights/')
      ) providerRequests.push(url.pathname);
    });
    await visit(page, BASE_URL);
    expect(providerRequests).toEqual([]);
  });

  test('CSP parser tokenizes directive names and source expressions', async () => {
    const directives = parseCspDirectives(
      "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self'"
    );
    expect(directives['default-src']).toEqual(["'self'"]);
    expect(directives['script-src']).toContain("'self'");
    expect(directives['script-src']).toContain('https://static.cloudflareinsights.com');
    expect(directives['connect-src']).toEqual(["'self'"]);
  });

  test('Cloudflare Web Analytics CSP is narrowly permitted', async ({ request }) => {
    const response = await request.get(new URL('/account.html', CSP_BASE_URL).toString());
    expect(response.status()).toBeLessThan(400);
    const policy = response.headers()['content-security-policy'] || '';
    const directives = parseCspDirectives(policy);
    expect(directives['script-src'] || [], 'Production CSP is missing the Cloudflare Analytics script origin. Received: ' + (policy || '<missing CSP header>')).toContain('https://static.cloudflareinsights.com');
    expect(directives['connect-src'] || []).toContain("'self'");
    expect(directives['default-src'] || []).toContain("'self'");
  });

  test('payment boundary is reachable without initiating a charge', async ({ page }) => {
    for (const route of ['/subscriptions.html']) {
      const url = new URL(route, BASE_URL).toString();
      const response = await page.request.get(url);
      expect([200, 401, 403]).toContain(response.status());
      await visit(page, url);
      await expect(page.locator('body')).toBeVisible();
      const body = await onSettled(page, () => page.locator('body').innerText());
      expect(body).not.toMatch(/payment successful|charge successful|purchase complete/i);
    }
  });

  test('unauthenticated browser state does not expose a fake LIVE balance', async ({ page }) => {
    await visit(page, new URL('/dashboard.html', BASE_URL).toString());
    const body = await onSettled(page, () => page.locator('body').innerText());
    expect(body).not.toMatch(/balance\s*[:=]\s*\$?\s*0\.00\s*(USD|EUR)?/i);
    // A signed-out visitor lands on the account page, whose real prompt is "LOG IN";
    // `login` never matched it -- the test passed only because the ticker/value banner
    // happened to print "LIVE", and calm mode (default since 2026-10-04) hides those.
    expect(body).toMatch(/UNAVAILABLE|PARTIAL|LIVE|CALCULATED|SIMULATED|sign\s*in|log\s*in|authenticate/i);
  });

  test('shared live pulse is a keyboard-operable status button', async ({ page }) => {
    await visit(page, new URL('/dashboard.html', BASE_URL).toString());
    const pulse = page.locator('#omega-pulse');
    await expect(pulse).toBeVisible();
    await expect(pulse).toHaveAttribute('type', 'button');
    await expect(pulse).toHaveAttribute('aria-label', /Live data status:/);
    const box = await pulse.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThanOrEqual(36);
    expect(box.height).toBeGreaterThanOrEqual(36);
    await pulse.evaluate((el) => {
      window.__omegaPulseKeyboardActivations = 0;
      el.addEventListener('click', () => { window.__omegaPulseKeyboardActivations += 1; });
    });
    await pulse.focus();
    await expect(pulse).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => window.__omegaPulseKeyboardActivations)).toBe(1);
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window.__omegaPulseKeyboardActivations)).toBe(2);
  });

  for (const [route] of MODULE_ROUTES.slice(0, 5)) {
    test('accessibility: ' + route, async ({ page }) => {
      await visit(page, new URL(route, BASE_URL).toString());
      const results = await onSettled(page, () => new AxeBuilder({ page }).analyze());
      const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
    });
  }

  test('canonical service worker registers once and serves the offline shell', async ({ page, context }) => {
    test.setTimeout(60000);
    await visit(page, BASE_URL);

    await page.waitForFunction(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.length === 1 && !!registrations[0].active;
    }, null, { timeout: 25000 });
    await page.waitForFunction(
      () => {
        const controller = navigator.serviceWorker.controller;
        if (!controller) return false;
        const script = new URL(controller.scriptURL);
        return script.origin === location.origin && script.pathname === '/sw.js';
      },
      null,
      { timeout: 25000 },
    );

    const registration = await page.evaluate(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      return {
        count: registrations.length,
        scope: registrations[0]?.scope || null,
        scriptURL: registrations[0]?.active?.scriptURL || null,
        controllerURL: navigator.serviceWorker.controller?.scriptURL || null,
        omegaApiReady: Boolean(window.OmegaSW && window.OmegaSW.reg),
      };
    });
    const productionOrigin = new URL(page.url()).origin;
    expect(registration.count).toBe(1);
    expect(registration.scope).toBe(new URL('/', productionOrigin).href);
    for (const scriptURL of [registration.scriptURL, registration.controllerURL]) {
      const script = new URL(scriptURL);
      expect(script.origin).toBe(productionOrigin);
      expect(script.pathname).toBe('/sw.js');
      const expectedSha = process.env.OMEGA_EXPECTED_SHA || process.env.GITHUB_SHA;
      if (expectedSha) {
        expect(script.searchParams.get('v')).toBe(expectedSha.slice(0, 12));
      }
    }
    expect(registration.omegaApiReady).toBe(true);

    await page.waitForFunction(async () => {
      const names = await caches.keys();
      const current = names.find((name) => name.startsWith('omega-91717-'));
      if (!current) return false;
      const cache = await caches.open(current);
      return Boolean(await cache.match(new URL('/offline.html', location.origin).href));
    }, null, { timeout: 15000 });

    // Exercise the cached shell from the already-controlled client. A brand-new
    // tab created after the browser is forced offline is not a valid control:
    // it may have no service-worker controller yet and can fail before fetch
    // dispatch, even though the active worker has the offline asset cached.
    await context.setOffline(true);
    try {
      const offlineShell = await page.evaluate(async () => {
        const response = await fetch('/offline.html', { cache: 'no-store' });
        return { status: response.status, body: await response.text() };
      });
      expect(offlineShell.status).toBe(200);
      expect(offlineShell.body).toContain('OFFLINE');
    } finally {
      await context.setOffline(false);
    }

    // nuke() affects only this disposable Playwright browser context.
    await page.evaluate(async () => window.OmegaSW.nuke());
    await page.waitForFunction(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const names = await caches.keys();
      return registrations.length === 0 && names.length === 0;
    }, null, { timeout: 15000 });
  });

  test('production CSP runtime observations are captured on critical routes', async ({ browser }) => {
    test.setTimeout(150000);
    const context = await browser.newContext();
    const routes = ['/', '/dashboard.html', '/news.html', '/media.html', '/marketplace.html'];
    const summaries = [];
    try {
      for (const route of routes) {
        const page = await context.newPage();
        await page.addInitScript(() => {
          window.__omegaCspViolations = [];
          document.addEventListener('securitypolicyviolation', (event) => {
            let blockedOrigin = 'inline-or-opaque';
            try {
              const blocked = new URL(event.blockedURI);
              blockedOrigin = blocked.origin;
            } catch {
              if (event.blockedURI === 'eval') blockedOrigin = 'eval';
            }
            window.__omegaCspViolations.push({
              directive: event.effectiveDirective || event.violatedDirective || 'unknown',
              disposition: event.disposition || 'unknown',
              blockedOrigin,
            });
          });
        });

        try {
          await visit(page, new URL(route, CSP_BASE_URL).toString());
          const response = await page.request.get(page.url());
          expect(response.status()).toBeLessThan(400);
          expect(response.headers()['content-security-policy']).toBeTruthy();
          await page.waitForTimeout(750);
          const summary = await onSettled(page, () => page.evaluate(() => {
            const entries = window.__omegaCspViolations || [];
            const counts = {};
            for (const entry of entries) {
              const key = [entry.directive, entry.disposition, entry.blockedOrigin].join('|');
              counts[key] = (counts[key] || 0) + 1;
            }
            return {
              finalPath: location.pathname,
              violationCount: entries.length,
              violations: counts,
              blockedOrigins: [...new Set(entries.map((entry) => entry.blockedOrigin))],
            };
          }));
          expect(summary.blockedOrigins).not.toContain('https://static.cloudflareinsights.com');
          summaries.push({ requestedRoute: route, ...summary });
          console.log('CSP_RUNTIME_OBSERVATION ' + JSON.stringify(summaries[summaries.length - 1]));
        } finally {
          await page.close();
        }
      }
    } finally {
      await context.close();
    }
    expect(summaries).toHaveLength(routes.length);
  });

  test('homepage performance stays within release thresholds', async ({ page }) => {
    await visit(page, BASE_URL, 'load');
    const metrics = await onSettled(page, () => page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
      const layoutShifts = performance.getEntriesByType('layout-shift').filter((e) => !e.hadRecentInput);
      return {
        domContentLoaded: nav ? nav.domContentLoadedEventEnd : null,
        load: nav ? nav.loadEventEnd : null,
        lcp: lcpEntries.length ? lcpEntries[lcpEntries.length - 1].startTime : null,
        cls: layoutShifts.reduce((sum, e) => sum + e.value, 0),
      };
    }));
    expect(metrics.domContentLoaded).not.toBeNull();
    expect(metrics.load).not.toBeNull();
    expect(metrics.domContentLoaded).toBeLessThan(5000);
    expect(metrics.load).toBeLessThan(8000);
    if (metrics.lcp !== null) expect(metrics.lcp).toBeLessThan(4000);
    expect(metrics.cls).toBeLessThan(0.25);
  });

  test('reduced-motion context is honored by the browser', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await context.close();
  });
});
