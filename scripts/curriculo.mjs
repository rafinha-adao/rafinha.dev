import { createReadStream, existsSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';
import { PDFDict, PDFDocument, PDFName, PDFString } from 'pdf-lib';
import { LOCALES, LOCALE_CODES } from '../src/config/i18n.ts';
import { SITE } from '../src/config/site.ts';
import { cvHash } from './cv-hash.mjs';

const DIST = join(process.cwd(), 'dist');
const LABEL = { pt: 'Currículo', en: 'Resume', es: 'Currículum' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist/ não existe: rode `npm run build` antes.');
  process.exit(1);
}

function resolve(url) {
  const path = normalize(decodeURIComponent(new URL(url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  for (const candidate of [join(DIST, path), join(DIST, `${path}.html`), join(DIST, path, 'index.html')]) {
    if (candidate.startsWith(DIST) && existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

const server = createServer((req, res) => {
  const file = resolve(req.url ?? '/');
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
let failed = false;
try {
  for (const locale of LOCALE_CODES) {
    const info = LOCALES[locale];
    const page = await browser.newPage();
    await page.goto(base + info.path, { waitUntil: 'networkidle' });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => document.fonts.ready);
    const meta = await page.evaluate(() => ({
      role: document.querySelector('.cv-role')?.textContent?.trim() ?? '',
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      stack: [...document.querySelectorAll('[aria-label="Stack"] li')].map((li) => li.textContent?.trim() ?? ''),
    }));
    const raw = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true });
    await page.close();

    const pdf = await PDFDocument.load(raw);
    const date = new Date(`${SITE.contentUpdated}T12:00:00Z`);
    pdf.setTitle(`${SITE.person.name} · ${LABEL[locale]} · ${meta.role}`, { showInWindowTitleBar: true });
    pdf.setAuthor(SITE.person.name);
    pdf.setSubject(meta.description);
    pdf.setKeywords([SITE.person.name, SITE.person.alternateName, meta.role, ...meta.stack, SITE.name]);
    pdf.setLanguage(info.lang);
    pdf.setCreator(SITE.name);
    pdf.setProducer(`${SITE.name} (scripts/curriculo.mjs)`);
    pdf.setCreationDate(date);
    pdf.setModificationDate(date);
    pdf.context.lookup(pdf.context.trailerInfo.Info, PDFDict).set(PDFName.of('ContentHash'), PDFString.of(cvHash(locale)));
    const bytes = await pdf.save();

    for (const root of ['public', 'dist']) {
      const out = join(process.cwd(), root, info.cv.path);
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, bytes);
    }
    const pages = pdf.getPageCount();
    if (pages !== 1) failed = true;
    console.log(`${info.cv.path}: ${pages} página(s), ${Math.round(bytes.length / 1024)} KB${pages !== 1 ? '  <- precisa caber em 1 página' : ''}`);
  }
} finally {
  await browser.close();
  server.close();
}
if (failed) process.exit(1);
