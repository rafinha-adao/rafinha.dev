import { SITE, absoluteUrl } from '@/config/site';
import { LOCALES, LOCALE_CODES, ogImagePath, type Locale } from '@/config/i18n';
import { plain } from '@/lib/format';
import type { Profile } from '@/lib/profile';

export type JsonLd = Record<string, unknown>;

export const PERSON_ID = `${SITE.url}/#person`;
const WEBSITE_ID = `${SITE.url}/#website`;

export function person(locale: Locale, profile: Profile): JsonLd {
  const current = profile.experience.items.find((job) => !job.end);
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: SITE.person.name,
    givenName: SITE.person.givenName,
    familyName: SITE.person.familyName,
    alternateName: SITE.person.alternateName,
    jobTitle: profile.hero.role,
    description: plain(profile.hero.tagline),
    url: absoluteUrl('/'),
    image: absoluteUrl(ogImagePath(locale)),
    email: `mailto:${SITE.email}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: SITE.location.city,
      addressRegion: SITE.location.region,
      addressCountry: SITE.location.country,
    },
    ...(current ? { worksFor: { '@type': 'Organization', name: current.company, ...(current.url ? { url: current.url } : {}) } } : {}),
    alumniOf: profile.education.items.map((e) => ({ '@type': 'EducationalOrganization', name: e.school })),
    knowsAbout: [...new Set(profile.stack.groups.flatMap((g) => [...g.main, ...g.more]))],
    knowsLanguage: LOCALE_CODES.map((code) => LOCALES[code].lang),
    sameAs: Object.values(SITE.social),
  };
}

export function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE.name,
    url: absoluteUrl('/'),
    inLanguage: LOCALE_CODES.map((code) => LOCALES[code].lang),
    author: { '@id': PERSON_ID },
  };
}

export function profilePage(locale: Locale, page: { title: string; description: string }): JsonLd {
  const url = absoluteUrl(LOCALES[locale].path);
  return {
    '@type': 'ProfilePage',
    '@id': `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: LOCALES[locale].lang,
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: { '@id': PERSON_ID },
    primaryImageOfPage: { '@type': 'ImageObject', url: absoluteUrl(ogImagePath(locale)), width: 1200, height: 630 },
    dateModified: SITE.contentUpdated,
  };
}

const PROJECT_NODES: Record<string, (p: Profile['projects']['items'][number]) => JsonLd> = {
  'criarmeu-site': (p) => ({
    '@type': 'Organization',
    '@id': 'https://criarmeu.site/#organization',
    name: p.name,
    url: 'https://criarmeu.site/',
    founder: { '@id': PERSON_ID },
  }),
  'sete-pecas': (p) => ({
    '@type': 'Book',
    name: `${p.name}: Extensões para navegadores`,
    author: { '@id': PERSON_ID },
    inLanguage: 'pt-BR',
    bookFormat: 'https://schema.org/EBook',
    url: p.links[0]!.url,
  }),
};

export function projectNodes(profile: Profile): JsonLd[] {
  return profile.projects.items.flatMap((p) => (PROJECT_NODES[p.id] ? [PROJECT_NODES[p.id]!(p)] : []));
}

export function pageGraph(locale: Locale, profile: Profile): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@graph': [profilePage(locale, profile.seo), person(locale, profile), website(), ...projectNodes(profile)],
  };
}
