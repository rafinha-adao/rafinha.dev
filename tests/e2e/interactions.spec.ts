import { expect, test } from '@playwright/test';
import { COPY, LOCALES } from '../../src/config/i18n';
import { SITE } from '../../src/config/site';

test('the language switch keeps the visitor on the same page in another language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: COPY.pt.language }).first().getByRole('link', { name: 'EN' }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('navigation', { name: COPY.en.language }).first().getByRole('link', { name: 'ES' }).click();
  await expect(page).toHaveURL(/\/es$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('navigation', { name: COPY.es.language }).first().getByRole('link', { name: 'ES' })).toHaveAttribute('aria-current', 'page');
});

test('the e-mail button opens a message with a subject in the page language', async ({ page }) => {
  for (const locale of ['pt', 'en', 'es'] as const) {
    await page.goto(LOCALES[locale].path);
    const href = await page.locator('[data-hero-cta] a[href^="mailto:"]').getAttribute('href');
    expect(href).toBe(`mailto:${SITE.email}?subject=${encodeURIComponent(COPY[locale].email.subject)}`);
  }
});

test('the copy button copies the address and says so to screen readers', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const button = page.locator('[data-hero-cta] ~ ul [data-copy]');
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('data-done', '');
  await expect(page.locator('[data-copy-status]')).toHaveText(COPY.pt.email.copied);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SITE.email);
});

test('without JavaScript the copy button stays hidden and every contact still works', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4322/');
  await expect(page.locator('[data-copy]').first()).toBeHidden();
  await expect(page.locator('[data-hero-cta] a[href^="mailto:"]')).toBeVisible();
  await context.close();
});

test('each language downloads its own CV as a PDF', async ({ request }) => {
  for (const locale of ['pt', 'en', 'es'] as const) {
    const response = await request.get(LOCALES[locale].cv.path);
    expect(response.status()).toBe(200);
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
});

test('header links scroll to their sections', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the section links are hidden on phones');
  await page.goto('/en');
  const nav = page.getByRole('navigation', { name: COPY.en.nav.label });
  for (const [name, id] of [
    [COPY.en.nav.experience, 'experience'],
    [COPY.en.nav.projects, 'projects'],
    [COPY.en.nav.contact, 'contact'],
  ]) {
    await nav.getByRole('link', { name }).click();
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
});

test('the sticky bar stays out of the way of the hero, the contact band and the footer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const bar = page.locator('[data-sticky-cta]');
  await expect(bar).toHaveAttribute('data-hidden', '');
  await expect(bar).toHaveAttribute('inert', '');
  await page.locator('#experiencia').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  await expect(bar).not.toHaveAttribute('data-hidden');
  await expect(bar.getByRole('link', { name: COPY.pt.email.cta })).toBeInViewport();
  await page.locator('#contato').evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await expect(bar).toHaveAttribute('data-hidden', '');
});
