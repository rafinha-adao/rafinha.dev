import type { Locale } from '@/config/i18n';

export const SECTION_IDS = {
  pt: { experience: 'experiencia', projects: 'projetos', contact: 'contato' },
  en: { experience: 'experience', projects: 'projects', contact: 'contact' },
  es: { experience: 'experiencia', projects: 'proyectos', contact: 'contacto' },
} as const satisfies Record<Locale, Record<'experience' | 'projects' | 'contact', string>>;
