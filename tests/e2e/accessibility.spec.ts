import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { COPY } from '../../src/config/i18n';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const path of ['/', '/en', '/es', '/pagina-que-nao-existe']) {
  test(`no WCAG violations on ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

test('no WCAG violations with the sticky bar showing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#experiencia').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('[data-sticky-cta]')).not.toHaveAttribute('data-hidden');
  const results = await new AxeBuilder({ page }).include('[data-sticky-cta]').withTags(TAGS).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('the skip link appears on the first Tab and jumps to the content', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard only');
  await page.goto('/en');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: COPY.en.skipLink });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#conteudo')).toBeFocused();
});

test('keyboard focus is visible on light and dark backgrounds', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard only');
  await page.goto('/');
  for (const selector of ['[data-hero-cta] a[href^="mailto:"]', '[data-contact] a[href^="mailto:"]']) {
    const link = page.locator(selector).first();
    await link.focus();
    const ring = await link.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor, bg: getComputedStyle(el.closest('section')!).backgroundColor };
    });
    expect(ring.style).toBe('solid');
    expect(ring.width).toBeGreaterThanOrEqual(2);
    expect(ring.color).not.toBe(ring.bg);
  }
});
