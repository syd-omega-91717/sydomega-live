const { test, expect } = require('@playwright/test');

const BASE_URL = process.env.OMEGA_BASE_URL || 'https://sydomega.com';

test.describe('Media catalog and prototype discovery', () => {
  test('renders local concept art and a rights-labelled procedural video preview', async ({ page }) => {
    await page.goto(new URL('/media.html', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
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
      /^\\/assets\\/movies\\/franchise-\\d{2}\\.mp4$/.test(item.source) &&
      /^\\/assets\\/movies\\/franchise-\\d{2}-640\\.webp$/.test(item.poster)
    )).toBe(true);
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

  test('series filter and search use the canonical season source', async ({ page }) => {
    await page.goto(new URL('/media.html', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.media-series-card')).toHaveCount(1);
    await expect(page.locator('.media-series-card')).toContainText('THE TWELVE HOUSES');
    await expect(page.locator('#media-filter-count')).toHaveText('13 / 13 WORKS');

    await page.locator('#media-filter-series').click();
    await expect(page.locator('#media-grid .franchise-card:visible')).toHaveCount(1);
    await expect(page.locator('.media-series-card')).toBeVisible();

    await page.locator('#media-filter-film').click();
    await expect(page.locator('#media-grid .franchise-card:visible')).toHaveCount(12);

    await page.locator('#media-catalog-search').fill('not-a-real-omega-title');
    await expect(page.locator('#media-filter-empty')).toBeVisible();
    await expect(page.locator('#media-filter-count')).toHaveText('0 / 13 WORKS');
    await page.locator('#media-catalog-search').fill('Myth of the Stones');
    await expect(page.locator('#media-grid .franchise-card:visible')).toHaveCount(1);
    await expect(page.locator('#media-filter-count')).toHaveText('1 / 13 WORKS');
  });

  test('links to all existing local game prototypes without claiming release or multiplayer', async ({ page }) => {
    await page.goto(new URL('/media.html', BASE_URL).toString(), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.media-prototype-card')).toHaveCount(5);
    const paths = await page.locator('.media-prototype-card').evaluateAll((links) => links.map((link) => new URL(link.href).pathname).sort());
    expect(paths).toEqual([
      '/game-last-galactic-empire.html',
      '/game-omega-civilization.html',
      '/game-origins-bridge.html',
      '/game-origins.html',
      '/game-zodiac-wars.html',
    ]);
    await expect(page.locator('.media-prototype-note')).toContainText('Multiplayer');
    await expect(page.locator('.media-prototype-note')).toContainText('unavailable');
  });
});
