const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const BASE_URL = process.env.OMEGA_BASE_URL || 'https://sydomega.com';


async function installApprovedPreviewSession(page) {
  await page.addInitScript(() => {
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      email: 'media-preview@example.invalid',
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      created_at: '2026-12-06T00:00:00.000Z',
    };
    const session = {
      access_token: 'preview-only-no-network-token',
      refresh_token: 'preview-only-no-network-refresh',
      expires_at: 4102444800,
      expires_in: 3600,
      token_type: 'bearer',
      user,
    };
    const profile = {
      id: user.id,
      is_owner: false,
      access_approved: true,
      is_trial: false,
      trial_expires_at: null,
      sign: 'Aries',
      terms_accepted: true,
      axis_a: 9,
      axis_b: 9,
      axis_c: 9,
    };
    const from = (table) => {
      const data = table === 'profiles' ? profile : [];
      const query = {
        select() { return query; },
        eq() { return query; },
        neq() { return query; },
        not() { return query; },
        is() { return query; },
        order() { return query; },
        limit() { return query; },
        range() { return query; },
        maybeSingle() { return Promise.resolve({ data: table === 'profiles' ? profile : null, error: null }); },
        single() { return Promise.resolve({ data: table === 'profiles' ? profile : null, error: null }); },
        insert() { return query; },
        update() { return query; },
        upsert() { return query; },
        delete() { return query; },
        then(resolve, reject) { return Promise.resolve({ data, error: null }).then(resolve, reject); },
      };
      return query;
    };
    window.__omegaSb = {
      auth: {
        getSession: async () => ({ data: { session }, error: null }),
        getUser: async () => ({ data: { user }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        signOut: async () => ({ error: null }),
      },
      from,
      rpc: async () => ({ data: null, error: null }),
      storage: { from: () => ({ getPublicUrl: (path) => ({ data: { publicUrl: path } }) }) },
    };
    window.OmegaSB = { get: async () => window.__omegaSb };
  });
}

test.describe('Media catalog and prototype discovery', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (testInfo.title !== 'signed-out visitors are redirected to the account gate') {
      await installApprovedPreviewSession(page);
    }
  });

  test('signed-out visitors are redirected to the account gate', async ({ page }) => {
    await page.addInitScript(() => {
      const client = { auth: { getSession: async () => ({ data: { session: null }, error: null }) } };
      window.__omegaSb = client;
      window.OmegaSB = { get: async () => client };
    });
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/account(?:\.html)?$/);
  });
  test('renders local concept art and a rights-labelled procedural video preview', async ({ page }) => {
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#media-catalog-search')).toBeVisible();
    await expect(page.locator('.media-rights-notice')).toContainText('UNREVIEWED');
    await expect(page.locator('.media-featured-video')).toHaveAttribute('preload', 'none');
    await expect(page.locator('.media-featured-video')).not.toHaveAttribute('autoplay', '');
    await expect(page.locator('.media-featured-video source')).toHaveAttribute('src', '/assets/series/houses-s1-ep01.mp4');
    await expect(page.locator('.media-featured-video')).toHaveAttribute('data-rights-status', 'UNREVIEWED');

    const posterCount = await page.locator('#media-grid .media-poster-art').count();
    expect(posterCount).toBe(12);

    const reels = page.locator('#media-grid .media-concept-reel');
    await expect(reels).toHaveCount(12);
    const reelContracts = await reels.evaluateAll((videos) => videos.map((video) => ({
      preload: video.getAttribute('preload'),
      autoplay: video.hasAttribute('autoplay'),
      rights: video.getAttribute('data-rights-status'),
      source: video.querySelector('source')?.getAttribute('src') || '',
      poster: video.getAttribute('poster') || '',
    })));
    expect(reelContracts.every((item) =>
      item.preload === 'none' &&
      !item.autoplay &&
      item.rights === 'UNREVIEWED' &&
      /^\/assets\/movies\/franchise-\d{2}\.mp4$/.test(item.source) &&
      /^\/assets\/movies\/franchise-\d{2}-640\.webp$/.test(item.poster)
    )).toBe(true);

    const mediaSources = [
      await page.locator('.media-featured-video source').getAttribute('src'),
      ...await reels.locator('source').evaluateAll((sources) => sources.map((source) => source.getAttribute('src'))),
    ];
    const mediaResponses = await Promise.all(mediaSources.map(async (src) => {
      const response = await page.request.head(new URL(src, BASE_URL).toString());
      return { status: response.status(), contentType: response.headers()['content-type'] || '' };
    }));
    expect(mediaResponses.every((response) =>
      response.status === 200 && response.contentType.toLowerCase().includes('video/mp4')
    )).toBe(true);

    const featuredVideo = page.locator('.media-featured-video');
    await featuredVideo.evaluate((video) => { video.preload = 'metadata'; video.load(); });
    await expect.poll(() => featuredVideo.evaluate((video) =>
      Number.isFinite(video.duration) && video.duration > 0 && video.videoWidth > 0 && video.videoHeight > 0
    ), { timeout: 20000 }).toBe(true);
    const imageStates = await page.locator('#media-grid .media-poster-art').evaluateAll(async (images) => {
      return Promise.all(images.map(async (image) => {
        image.loading = 'eager';
        try { await image.decode(); return image.naturalWidth > 0 && image.naturalHeight > 0; }
        catch (_) { return false; }
      }));
    });
    expect(imageStates.every(Boolean)).toBe(true);

    await page.screenshot({
      path: test.info().outputPath('media-catalog-desktop.png'),
      fullPage: true,
      animations: 'disabled',
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileWidth = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(mobileWidth.scroll).toBeLessThanOrEqual(mobileWidth.client + 1);
    await page.screenshot({
      path: test.info().outputPath('media-catalog-mobile.png'),
      fullPage: true,
      animations: 'disabled',
    });
  });

  test('canvas-backed glyphs retain an accessible image role after enhancement', async ({ page }) => {
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#media-catalog-search')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => {
      const marks = document.querySelectorAll('.poster-glyph canvas, .game-icon canvas, .omega-sig canvas');
      return marks.length > 0 && Array.from(marks).every((canvas) => {
        const host = canvas.parentElement;
        return host && host.getAttribute('role') === 'img' && !!host.getAttribute('aria-label');
      });
    });
    const invalidMarks = await page.locator('.poster-glyph canvas, .game-icon canvas, .omega-sig canvas').evaluateAll((canvases) =>
      canvases.filter((canvas) => {
        const host = canvas.parentElement;
        return !host || host.getAttribute('role') !== 'img' || !host.getAttribute('aria-label');
      }).length
    );
    expect(invalidMarks).toBe(0);
  });

  test('media catalog has no critical or serious accessibility violations', async ({ page }) => {
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#media-catalog-search')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/media(?:\.html)?(?:\?.*)?$/);
    await page.waitForFunction(() => document.readyState === 'complete' && !!document.querySelector('#media-catalog-search'));
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter((violation) =>
      violation.impact === 'critical' || violation.impact === 'serious'
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });

  test('series filter and search use the canonical season source', async ({ page }) => {
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.media-series-card')).toHaveCount(1);
    await expect(page.locator('.media-series-card')).toContainText('THE TWELVE HOUSES');
    await expect(page.locator('#media-filter-count')).toHaveText('13 / 13 WORKS');

    await page.locator('#media-filter-series').click();
    await expect(page.locator('#media-grid .franchise-card:not(.media-series-card):visible')).toHaveCount(0);
    await expect(page.locator('.media-series-card')).toBeVisible();

    await page.locator('#media-filter-film').click();
    await expect(page.locator('#media-grid .franchise-card:not(.media-series-card):visible')).toHaveCount(12);
    await expect(page.locator('.media-series-card')).toBeHidden();

    await page.locator('#media-catalog-search').fill('not-a-real-omega-title');
    await expect(page.locator('#media-filter-empty')).toBeVisible();
    await expect(page.locator('#media-filter-count')).toHaveText('0 / 13 WORKS');
    await expect(page.locator('#media-grid .franchise-card:visible')).toHaveCount(0);
    await page.locator('#media-catalog-search').fill('Myth of the Stones');
    await expect(page.locator('.media-series-card')).toBeHidden();
    await expect(page.locator('#media-grid .franchise-card:visible')).toHaveCount(1);
    await expect(page.locator('.media-series-card')).toBeHidden();
    await expect(page.locator('#media-filter-count')).toHaveText('1 / 13 WORKS');
  });

  test('canonical movie and series destinations remain reachable', async ({ page }) => {
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    for (const route of ['/movies.html', '/series.html']) {
      const response = await page.request.get(new URL(route, BASE_URL).toString());
      expect(response.status(), route).toBe(200);
    }
    await expect(page.locator('.media-featured-actions a[href="/movies.html"]')).toHaveAttribute('href', '/movies.html');
    await expect(page.locator('.media-featured-actions a[href="/series.html"]')).toHaveAttribute('href', '/series.html');
  });

  test('links to all existing local game prototypes without claiming release or multiplayer', async ({ page }) => {
    await page.goto(new URL('/media', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.media-prototype-card')).toHaveCount(5);
    const paths = await page.locator('.media-prototype-card').evaluateAll((links) => links.map((link) => new URL(link.href).pathname).sort());
    expect(paths).toEqual([
      '/game-last-galactic-empire.html',
      '/game-omega-civilization.html',
      '/game-origins-bridge.html',
      '/game-origins.html',
      '/game-zodiac-wars.html',
    ]);
    const routeStatuses = await Promise.all(paths.map(async (path) => {
      const response = await page.request.get(new URL(path, BASE_URL).toString());
      return response.status();
    }));
    expect(routeStatuses).toEqual([200, 200, 200, 200, 200]);
    await expect(page.locator('.media-prototype-note')).toContainText('Multiplayer');
    await expect(page.locator('.media-prototype-note')).toContainText('unavailable');
  });
});
