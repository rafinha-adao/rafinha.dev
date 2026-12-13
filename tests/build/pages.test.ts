import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { DIST, loadPages, meta, pngSize, resolveInternal } from './helpers';
import { LOCALES, LOCALE_CODES } from '@/config/i18n';
import { SITE, absoluteUrl } from '@/config/site';
import { inlineScriptHashes } from '@/integrations/optimize-html';

const pages = loadPages();
const indexable = pages.filter((p) => p.path !== '/404');
const byFile = new Map(pages.map((p) => [p.file, p.html]));
const localeOf = (path: string) => LOCALE_CODES.find((code) => LOCALES[code].path === path) ?? 'pt';
const BRAND_COLORS = [...readFileSync('src/styles/global.css', 'utf8').matchAll(/--color-[a-z-]+:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1]!.toLowerCase());
const each = pages.map((p) => [p.path, p] as const);

it('builds one page per language plus the 404', () => {
  expect(pages.map((p) => p.path).sort()).toEqual(['/', '/404', '/en', '/es']);
});

describe('every page', () => {
  it.each(each)('%s is valid, accessible HTML', (path, { doc, html }) => {
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(doc.querySelector('html')?.getAttribute('lang')).toBe(LOCALES[localeOf(path)].lang);
    expect(doc.querySelectorAll('h1')).toHaveLength(1);
    expect(doc.querySelector('title')?.text.trim()).toBeTruthy();
    expect(doc.querySelector('main#conteudo')).toBeTruthy();
    expect(doc.querySelector('a[href="#conteudo"]')).toBeTruthy();

    const ids = doc.querySelectorAll('[id]').map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of doc.querySelectorAll('a[href^="#"]')) {
      const id = a.getAttribute('href')!.slice(1);
      if (id) expect(ids, `#${id}`).toContain(id);
    }

    for (const img of doc.querySelectorAll('img')) {
      expect(img.getAttribute('alt'), img.toString()).toBeDefined();
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    }

    for (const svg of doc.querySelectorAll('svg')) {
      const named = svg.getAttribute('role') === 'img' && (svg.getAttribute('aria-label') || svg.querySelector('title'));
      expect(svg.getAttribute('aria-hidden') === 'true' || Boolean(named), svg.toString().slice(0, 80)).toBe(true);
    }

    let previous = 0;
    for (const h of doc.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      const level = Number(h.tagName[1]);
      expect(level - previous, `${h.tagName} "${h.text.trim().slice(0, 40)}" after h${previous}`).toBeLessThanOrEqual(1);
      previous = level;
    }

    for (const el of doc.querySelectorAll('a, button')) {
      const name = (el.getAttribute('aria-label') ?? el.text).trim();
      expect(name, el.toString().slice(0, 80)).not.toBe('');
    }

    const text = doc.querySelector('main')!.text;
    expect(text).not.toContain('**');
    expect(text).not.toMatch(/\]\(https?:/);
    expect(text).not.toContain('—');
  });

  it.each(each)('%s has no broken internal links, anchors or icons', (path, { doc }) => {
    for (const el of doc.querySelectorAll('a[href^="/"], link[href^="/"], img[src^="/"], source[srcset^="/"]')) {
      const url = (el.getAttribute('href') ?? el.getAttribute('src') ?? el.getAttribute('srcset')!).split(/[\s,]/)[0]!;
      const target = resolveInternal(url);
      expect(target, `${url} on ${path}`).not.toBeNull();
      const hash = url.split('#')[1];
      if (hash && target?.endsWith('.html')) expect(byFile.get(target)!.includes(`id="${hash}"`), `${url} on ${path}`).toBe(true);
    }
  });

  it.each(each)('%s opens external links in a new tab, safely and announced', (_path, { doc }) => {
    for (const a of doc.querySelectorAll('a[href^="http"]')) {
      expect(a.getAttribute('target'), a.getAttribute('href')).toBe('_blank');
      expect(a.getAttribute('rel') ?? '', a.getAttribute('href')).toContain('noopener');
    }
  });

  it.each(each)('%s stays within the page weight budget', (_path, { html }) => {
    expect(gzipSync(html, { level: 9 }).length).toBeLessThan(25_000);
  });

  it.each(each)('%s uses only the brand colors', (_path, { html }) => {
    const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');
    const used = new Set([...css.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()));
    for (const color of used) expect(BRAND_COLORS, color).toContain(color);
  });

  it('ships no HTML comments and loads nothing from other domains', () => {
    for (const page of pages) {
      expect(page.html.replace(/<script[\s\S]*?<\/script>/g, ''), page.path).not.toContain('<!--');
      for (const el of page.doc.querySelectorAll('script[src], link[rel="stylesheet"], link[rel="preload"], img, source')) {
        const url = el.getAttribute('src') ?? el.getAttribute('href') ?? el.getAttribute('srcset') ?? '';
        expect(url.startsWith('/') || url.startsWith('data:'), url).toBe(true);
      }
    }
  });
});

describe('conversion', () => {
  it.each(indexable.map((p) => [p.path, p] as const))('%s offers e-mail and the CV in the hero, the contact band and the sticky bar', (path, { doc }) => {
    const cv = LOCALES[localeOf(path)].cv;
    for (const area of ['[data-hero-cta]', '[data-contact]', '[data-sticky-cta]']) {
      const box = doc.querySelector(area);
      expect(box, area).toBeTruthy();
      expect(box!.querySelector('a[href^="mailto:"]')?.getAttribute('href'), area).toMatch(new RegExp(`^mailto:${SITE.email}\\?subject=.+`));
      const download = box!.querySelector(`a[href="${cv.path}"]`);
      expect(download?.getAttribute('download'), area).toBe(cv.file);
    }
  });

  it.each(indexable.map((p) => [p.path, p] as const))('%s links GitHub, LinkedIn and WhatsApp with a ready message', (_path, { doc }) => {
    expect(doc.querySelector(`a[href="${SITE.social.github}"]`)).toBeTruthy();
    expect(doc.querySelector(`a[href="${SITE.social.linkedin}"]`)).toBeTruthy();
    const wa = doc.querySelectorAll('a[href^="https://wa.me/"]');
    expect(wa.length).toBeGreaterThan(0);
    for (const a of wa) {
      const url = new URL(a.getAttribute('href')!);
      expect(url.pathname).toBe(`/${SITE.phone.whatsapp}`);
      expect(url.searchParams.get('text')).toBeTruthy();
    }
  });

  it.each(indexable.map((p) => [p.path, p] as const))('%s credits company products to the companies', (_path, { doc }) => {
    const work = doc.querySelectorAll('[data-work-item]');
    expect(work.length).toBe(2);
    for (const item of work) expect(item.querySelector('[data-owner]')?.text.trim()).toBeTruthy();
  });
});

describe('SEO metadata', () => {
  it.each(indexable.map((p) => [p.path, p] as const))('%s', (path, { doc }) => {
    const locale = localeOf(path);
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    expect(canonical).toBe(absoluteUrl(path));
    expect(meta(doc, 'meta[name="robots"]')).toMatch(/^index, follow/);

    const description = meta(doc, 'meta[name="description"]') ?? '';
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(170);
    expect(doc.querySelector('title')!.text.length).toBeLessThanOrEqual(70);

    expect(meta(doc, 'meta[property="og:url"]')).toBe(canonical);
    expect(meta(doc, 'meta[property="og:type"]')).toBe('profile');
    expect(meta(doc, 'meta[property="og:locale"]')).toBe(LOCALES[locale].ogLocale);
    const ogImage = meta(doc, 'meta[property="og:image"]') ?? '';
    expect(ogImage).toBe(absoluteUrl(`/og/${locale}.png`));
    expect(pngSize(join(DIST, `og/${locale}.png`))).toEqual([1200, 630]);

    const alternates = Object.fromEntries(doc.querySelectorAll('link[rel="alternate"][hreflang]').map((l) => [l.getAttribute('hreflang')!, l.getAttribute('href')!]));
    expect(alternates).toEqual({
      ...Object.fromEntries(LOCALE_CODES.map((code) => [LOCALES[code].lang, absoluteUrl(LOCALES[code].path)])),
      'x-default': absoluteUrl('/'),
    });

    const blocks = doc.querySelectorAll('script[type="application/ld+json"]');
    expect(blocks).toHaveLength(1);
    const graph = JSON.parse(blocks[0]!.text)['@graph'] as { '@type': string; inLanguage?: string }[];
    expect(graph.map((n) => n['@type'])).toEqual(['ProfilePage', 'Person', 'WebSite', 'Book', 'Organization']);
    expect(graph[0]!.inLanguage).toBe(LOCALES[locale].lang);
  });

  it('titles and descriptions are unique across languages', () => {
    const titles = indexable.map((p) => p.doc.querySelector('title')!.text);
    const descriptions = indexable.map((p) => meta(p.doc, 'meta[name="description"]'));
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it('the 404 page is not indexable and declares no canonical', () => {
    const notFound = pages.find((p) => p.path === '/404')!;
    expect(meta(notFound.doc, 'meta[name="robots"]')).toMatch(/noindex/);
    expect(notFound.doc.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('every page declares the favicon, and the files are real icons', () => {
    for (const page of pages) {
      expect(page.doc.querySelector('link[rel="icon"][href^="/favicon.ico"]'), page.path).toBeTruthy();
      expect(page.doc.querySelector('link[rel="icon"][type="image/svg+xml"][href^="/favicon.svg"]'), page.path).toBeTruthy();
      expect(page.doc.querySelector('link[rel="apple-touch-icon"]'), page.path).toBeTruthy();
    }
    expect([...readFileSync(join(DIST, 'favicon.ico')).subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    expect(readFileSync(join(DIST, 'favicon.svg'), 'utf8')).toMatch(/^<svg [^>]*viewBox/);
    expect(pngSize(join(DIST, 'apple-touch-icon.png'))).toEqual([180, 180]);
  });
});

describe('crawl and server files', () => {
  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  it('the sitemap lists every language and every CV, with hreflang', () => {
    const expected = [...LOCALE_CODES.map((code) => absoluteUrl(LOCALES[code].path)), ...LOCALE_CODES.map((code) => absoluteUrl(LOCALES[code].cv.path))];
    expect([...locs].sort()).toEqual(expected.sort());
    for (const loc of locs) expect(resolveInternal(loc.replace(SITE.url, '') || '/'), loc).not.toBeNull();
    expect(sitemap).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    expect(sitemap.match(/hreflang="x-default"/g)).toHaveLength(LOCALE_CODES.length);
  });

  it('robots.txt allows crawling and points to the sitemap', () => {
    const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
    expect(robots).toContain('Allow: /');
    expect(robots).not.toMatch(/Disallow: \/\s*$/m);
    expect(robots).toContain(`Sitemap: ${SITE.url}/sitemap.xml`);
  });

  it('llms.txt describes the person and links only to files that exist', () => {
    const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8');
    expect(llms.startsWith(`# ${SITE.person.name}`)).toBe(true);
    const links = [...llms.matchAll(/\]\((https:\/\/rafinha\.dev[^)]*)\)/g)].map((m) => m[1]!.replace(SITE.url, '') || '/');
    expect(links.length).toBe(LOCALE_CODES.length * 2);
    for (const path of links) expect(resolveInternal(path), path).not.toBeNull();
    expect(llms).not.toContain('—');
  });

  it('the CSP allows every inline script by hash, and nothing else inline', () => {
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    const csp = /Content-Security-Policy: (.*)/.exec(headers)?.[1] ?? '';
    expect(csp).toMatch(/^script-src 'strict-dynamic' /);
    for (const directive of ["object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "default-src 'self'"]) expect(csp).toContain(directive);
    expect(headers).toMatch(/Strict-Transport-Security: max-age=63072000; includeSubDomains; preload/);
    for (const page of pages) {
      for (const hash of inlineScriptHashes(page.html)) expect(csp, `${page.path}: ${hash}`).toContain(hash);
      expect(page.html, page.path).not.toMatch(/\son[a-z]+="|href="javascript:/i);
    }
  });

  it('the Cloudflare files are published: cache rules, noindex on workers.dev, old URLs redirected', () => {
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    expect(headers).toMatch(/\/_astro\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
    expect(headers).toMatch(/https:\/\/:worker\.:account\.workers\.dev\/\*\n\s+X-Robots-Tag: noindex/);
    const redirects = readFileSync(join(DIST, '_redirects'), 'utf8');
    const rules = redirects.trim().split('\n').map((line) => line.trim().split(/\s+/));
    for (const [from, to, status] of rules) {
      expect(status, from).toBe('301');
      if (to!.startsWith('/')) expect(resolveInternal(to!.replace(':splat', '')), `${from} -> ${to}`).not.toBeNull();
    }
    expect(rules.map((r) => r[0])).toEqual(expect.arrayContaining(['/noshorts', '/index.php', '/og.png']));
  });

  it('fonts are small woff2 subsets, preloaded and swapped, with no Google Fonts', () => {
    const home = pages.find((p) => p.path === '/')!;
    const preloads = home.doc.querySelectorAll('link[rel="preload"][as="font"]');
    expect(preloads).toHaveLength(3);
    for (const link of preloads) {
      const file = readFileSync(join(DIST, link.getAttribute('href')!));
      expect(file.subarray(0, 4).toString()).toBe('wOF2');
      expect(file.length).toBeLessThan(40_000);
    }
    const faces = [...home.html.matchAll(/@font-face\{[^}]*\}/g)].map((m) => m[0]);
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) expect(face).toContain('font-display:swap');
    expect(home.html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });
});

describe('downloadable CVs', () => {
  it.each(LOCALE_CODES.map((code) => [code] as const))('%s: the PDF exists, is one A4 page, in the right language, up to date', async (code) => {
    const { PDFDict, PDFDocument, PDFName } = await import('pdf-lib');
    const { cvHash } = await import('../../scripts/cv-hash.mjs');
    const file = join(DIST, LOCALES[code].cv.path);
    expect(existsSync(file), file).toBe(true);
    const pdf = await PDFDocument.load(readFileSync(file), { updateMetadata: false });
    expect(pdf.getPageCount()).toBe(1);
    const { width, height } = pdf.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([595, 842]);
    expect(pdf.getAuthor()).toBe(SITE.person.name);
    expect(pdf.getTitle()).toContain(SITE.person.name);
    expect(String(pdf.catalog.get(PDFName.of('Lang')))).toContain(LOCALES[code].lang);
    const info = pdf.context.lookup(pdf.context.trailerInfo.Info, PDFDict);
    const stored = info.get(PDFName.of('ContentHash'))?.toString().replace(/[()]/g, '');
    expect(stored, 'o PDF está desatualizado: rode `npm run curriculo`').toBe(cvHash(code));
  });
});

describe('the three languages say the same thing', () => {
  const facts = (path: string) => {
    const doc = indexable.find((p) => p.path === path)!.doc;
    const main = doc.querySelector('main')!;
    return {
      jobs: main.querySelectorAll('.cv-job').length,
      dates: main.querySelectorAll('time').map((t) => t.getAttribute('datetime')),
      links: main
        .querySelectorAll('a[href^="http"]')
        .map((a) => a.getAttribute('href')!)
        .filter((href) => !href.startsWith('https://wa.me/'))
        .sort(),
      images: main.querySelectorAll('img').map((img) => img.getAttribute('src')),
      sections: main.querySelectorAll('section[id]').length,
    };
  };

  it.each(['/en', '/es'])('%s matches the Portuguese page', (path) => {
    expect(facts(path)).toEqual(facts('/'));
  });

  it.each(indexable.map((p) => [p.path, p] as const))('%s quotes no counts that go stale', (_path, { doc }) => {
    const text = doc.querySelector('main')!.text;
    expect(text).not.toMatch(/\d[\d.,]*\s*\+?\s*(mil\s+)?(usu[aá]ri|users|escrit[oó]rios|law firms|despachos|clientes|clients|instala|installs)/i);
  });
});
