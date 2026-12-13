import type { APIRoute } from 'astro';
import { COPY, LOCALES, LOCALE_CODES, monthLabel } from '@/config/i18n';
import { SITE, absoluteUrl } from '@/config/site';
import { plain } from '@/lib/format';
import { getProfile } from '@/lib/profile';

export const GET: APIRoute = async () => {
  const pt = await getProfile('pt');
  const range = (start: string, end?: string) => `${monthLabel('pt', start)} a ${end ? monthLabel('pt', end) : COPY.pt.present}`;

  const lines = [
    `# ${SITE.person.name}`,
    '',
    `> ${pt.hero.role}. ${plain(pt.hero.tagline)}`,
    '',
    plain(pt.hero.now),
    `Mora em ${SITE.location.city}/${SITE.location.region} e trabalha remoto.`,
    '',
    '## Experiência',
    '',
    ...pt.experience.items.map((job) => `- ${job.role} · ${job.company}${job.url ? ` (${job.url})` : ''}, ${range(job.start, job.end)}${job.context ? `: ${job.context}` : ''}`),
    '',
    '## Projetos',
    '',
    ...pt.projects.items.map((p) => `- [${p.name}](${p.links[0]!.url}): ${p.kind}. ${p.text}`),
    '',
    '## No trabalho (produtos das empresas, não dele)',
    '',
    ...pt.projects.work.items.map((w) => `- [${w.name}](${w.url}): ${w.owner}. ${w.text}`),
    '',
    '## Stack',
    '',
    ...pt.stack.groups.map((g) => `- ${g.label} ${[...g.main, ...g.more].join(', ')}`),
    '',
    '## Contato',
    '',
    `- E-mail: ${SITE.email}`,
    `- LinkedIn: ${SITE.social.linkedin}`,
    `- GitHub: ${SITE.social.github}`,
    '',
    '## Versões',
    '',
    ...LOCALE_CODES.map((code) => `- [${LOCALES[code].name}](${absoluteUrl(LOCALES[code].path)}) · [PDF](${absoluteUrl(LOCALES[code].cv.path)})`),
    '',
  ];

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
