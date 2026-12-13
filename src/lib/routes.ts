import { LOCALES, LOCALE_CODES } from '@/config/i18n';
import { SITE, absoluteUrl } from '@/config/site';

export type SitemapEntry = { path: string; lastmod: string; alternates?: { lang: string; path: string }[] };

const alternates = [...LOCALE_CODES.map((code) => ({ lang: LOCALES[code].lang, path: LOCALES[code].path })), { lang: 'x-default', path: '/' }];

export function indexableRoutes(): SitemapEntry[] {
  return [
    ...LOCALE_CODES.map((code) => ({ path: LOCALES[code].path, lastmod: SITE.contentUpdated, alternates })),
    ...LOCALE_CODES.map((code) => ({ path: LOCALES[code].cv.path, lastmod: SITE.contentUpdated })),
  ];
}

export function sitemapXml(routes: SitemapEntry[]): string {
  const urls = routes
    .map((r) => {
      const links = (r.alternates ?? []).map((a) => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${absoluteUrl(a.path)}"/>`).join('');
      return `<url><loc>${absoluteUrl(r.path)}</loc><lastmod>${r.lastmod}</lastmod>${links}</url>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;
}
