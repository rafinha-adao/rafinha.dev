import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const [, , out = 'screenshots', ...args] = process.argv;
const paths = args.length ? args : ['/', '/en', '/es', '/404'];
const base = process.env.BASE_URL ?? 'http://localhost:4321';
const viewports = [
  ['celular-360', { width: 360, height: 780 }, 2],
  ['celular-390', { width: 390, height: 844 }, 2],
  ['tablet-768', { width: 768, height: 1024 }, 1],
  ['notebook-1024', { width: 1024, height: 768 }, 1],
  ['computador-1440', { width: 1440, height: 900 }, 1],
];

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
let failed = false;
for (const [name, viewport, deviceScaleFactor] of viewports) {
  const page = await browser.newPage({ viewport, deviceScaleFactor, reducedMotion: 'reduce' });
  for (const path of paths) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const slug = path === '/' ? 'pt' : path.slice(1).replaceAll('/', '_');
    await page.screenshot({ path: `${out}/${slug}-${name}-topo.png` });
    await page.screenshot({ path: `${out}/${slug}-${name}-inteira.png`, fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) failed = true;
    console.log(`${name} ${path} rolagem lateral: ${overflow > 0 ? `${overflow}px` : 'nenhuma'}`);
  }
  await page.close();
}
await browser.close();
if (failed) process.exit(1);
