import { describe, expect, it } from 'vitest';
import { PERSON_ID, pageGraph } from '@/lib/schema';
import type { Profile } from '@/lib/profile';
import { SITE } from '@/config/site';

const profile = {
  seo: { title: 'Rafael de Oliveira Adão · Dev', description: 'x'.repeat(80) },
  hero: { role: 'Desenvolvedor Full Stack', now: 'Hoje no [X](https://x.com)', tagline: 'Gosto de **produto**.', highlights: [], facts: [] },
  experience: {
    title: 'Experiência',
    items: [
      { role: 'Dev', company: 'Chat Jurídico', url: 'https://chatjuridico.com.br', start: '2026-01', bullets: ['a'] },
      { role: 'Dev', company: 'BluePex', start: '2023-11', end: '2025-08', bullets: ['b'] },
    ],
  },
  projects: {
    title: 'Projetos',
    items: [
      { id: 'noshorts', name: 'NoShorts', links: [{ label: 'site', url: 'https://noshorts.app' }] },
      { id: 'sete-pecas', name: 'Sete Peças', links: [{ label: 'livro', url: 'https://noshorts.app/ebook' }] },
      { id: 'criarmeu-site', name: 'criarmeu.site', links: [{ label: 'site', url: 'https://criarmeu.site' }] },
    ],
    work: { title: '', lead: '', items: [] },
  },
  stack: { title: 'Stack', groups: [{ label: 'a/', main: ['TypeScript', 'React'], more: ['React', 'Astro'] }] },
  education: { title: '', items: [{ course: 'Técnico', school: 'COTIL / UNICAMP', start: '2020', end: '2022' }] },
  languages: { title: '', items: [] },
  contact: { title: '', text: '' },
} as unknown as Profile;

describe('pageGraph', () => {
  const graph = pageGraph('en', profile)['@graph'] as Record<string, any>[];
  const node = (type: string) => graph.find((n) => n['@type'] === type)!;

  it('describes a profile page about one person, in the page language', () => {
    expect(node('ProfilePage')).toMatchObject({ url: 'https://rafinha.dev/en', inLanguage: 'en', mainEntity: { '@id': PERSON_ID } });
    expect(node('ProfilePage').primaryImageOfPage.url).toBe('https://rafinha.dev/og/en.png');
  });

  it('gives the person the current job, plain text, unique skills and the public profiles', () => {
    const person = node('Person');
    expect(person['@id']).toBe(PERSON_ID);
    expect(person.worksFor).toEqual({ '@type': 'Organization', name: 'Chat Jurídico', url: 'https://chatjuridico.com.br' });
    expect(person.description).toBe('Gosto de produto.');
    expect(person.knowsAbout).toEqual(['TypeScript', 'React', 'Astro']);
    expect(person.sameAs).toEqual([SITE.social.github, SITE.social.linkedin]);
    expect(person.email).toBe(`mailto:${SITE.email}`);
  });

  it('links his own projects to him: the book as author, criarmeu.site as founder', () => {
    expect(node('Book')).toMatchObject({ author: { '@id': PERSON_ID }, url: 'https://noshorts.app/ebook' });
    expect(node('Organization')).toMatchObject({ '@id': 'https://criarmeu.site/#organization', founder: { '@id': PERSON_ID } });
  });
});
