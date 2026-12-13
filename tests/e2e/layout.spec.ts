import { expect, test } from '@playwright/test';

const WIDTHS = [360, 390, 768, 1024, 1440];

test.describe('layout', () => {
  test.skip(({ isMobile }) => isMobile, 'viewport sizes are set by hand: runs once');

  for (const width of WIDTHS) {
    for (const path of ['/', '/es']) {
      test(`no horizontal scroll on ${path} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      });
    }
  }

  test('the name and both calls to action are above the fold on a laptop', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    for (const cta of await page.locator('[data-hero-cta] a').all()) await expect(cta).toBeInViewport();
  });

  test('the 404 page answers with HTTP 404 and offers the way home', async ({ page }) => {
    const response = await page.goto('/pagina-que-nao-existe');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main a[href="/"]').first()).toBeVisible();
  });

  for (const path of ['/', '/en', '/es']) {
    test(`the print stylesheet hides the screen-only parts and fits the CV on one page (${path})`, async ({ page }, testInfo) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.emulateMedia({ media: 'print' });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('[data-sticky-cta]')).toBeHidden();
      await expect(page.locator('header').first()).toBeHidden();
      await expect(page.locator('[data-hero-cta]')).toBeHidden();
      const height = await page.evaluate(() => Math.round(document.body.getBoundingClientRect().height));
      const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
      if (pages !== 1) await testInfo.attach('curriculo-impresso.pdf', { body: pdf, contentType: 'application/pdf' });
      expect(pages, `body has ${height}px of the 1123px A4 page`).toBe(1);
    });
  }
});
