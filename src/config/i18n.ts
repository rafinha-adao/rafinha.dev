export const LOCALE_CODES = ['pt', 'en', 'es'] as const;
export type Locale = (typeof LOCALE_CODES)[number];
export const DEFAULT_LOCALE: Locale = 'pt';

interface LocaleInfo {
  lang: string;
  ogLocale: string;
  path: string;
  name: string;
  short: string;
  cv: { path: string; file: string; command: string };
}

export const LOCALES: Record<Locale, LocaleInfo> = {
  pt: {
    lang: 'pt-BR',
    ogLocale: 'pt_BR',
    path: '/',
    name: 'Português',
    short: 'PT',
    cv: { path: '/curriculo.pdf', file: 'Rafael-de-Oliveira-Adao-Curriculo.pdf', command: 'open curriculo.pdf' },
  },
  en: {
    lang: 'en',
    ogLocale: 'en_US',
    path: '/en',
    name: 'English',
    short: 'EN',
    cv: { path: '/en/resume.pdf', file: 'Rafael-de-Oliveira-Adao-Resume.pdf', command: 'open resume.pdf' },
  },
  es: {
    lang: 'es',
    ogLocale: 'es_ES',
    path: '/es',
    name: 'Español',
    short: 'ES',
    cv: { path: '/es/curriculum.pdf', file: 'Rafael-de-Oliveira-Adao-Curriculum.pdf', command: 'open curriculum.pdf' },
  },
};

export const ogImagePath = (locale: Locale) => `/og/${locale}.png`;

const MONTHS: Record<Locale, string[]> = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'],
};

export function monthLabel(locale: Locale, yearMonth: string): string {
  const [year, month] = yearMonth.split('-');
  return month ? `${MONTHS[locale][Number(month) - 1]} ${year}` : year!;
}

export const COPY = {
  pt: {
    skipLink: 'Pular para o conteúdo',
    homeLink: 'rafinha.dev, página inicial',
    nav: { label: 'Seções', experience: 'Experiência', projects: 'Projetos', contact: 'Contato' },
    language: 'Idioma',
    newTab: '(abre em nova aba)',
    email: { cta: 'Fale comigo', send: 'Enviar e-mail', subject: 'Contato pelo rafinha.dev', copy: 'Copiar e-mail', copied: 'E-mail copiado' },
    cv: { cta: 'Baixar currículo', label: 'Currículo em PDF' },
    whatsapp: { label: 'WhatsApp', message: 'Oi, Rafael! Vim pelo rafinha.dev.' },
    present: 'atual',
    asideLabel: 'Stack, formação e idiomas',
    projectsOwn: 'Projetos meus',
    stickyLabel: 'Contato rápido',
    footer: 'Feito com Astro e publicado no Cloudflare.',
    notFound: {
      title: 'Página não encontrada · rafinha.dev',
      description: 'Esta página não existe. Volte para o início do rafinha.dev, o site de Rafael de Oliveira Adão.',
      heading: 'Página não encontrada',
      text: 'O link pode estar errado ou a página mudou de lugar.',
      button: 'Voltar para o início',
      others: 'Outros idiomas',
    },
  },
  en: {
    skipLink: 'Skip to content',
    homeLink: 'rafinha.dev, home page',
    nav: { label: 'Sections', experience: 'Experience', projects: 'Projects', contact: 'Contact' },
    language: 'Language',
    newTab: '(opens in a new tab)',
    email: { cta: 'Get in touch', send: 'Send an email', subject: 'Hello from rafinha.dev', copy: 'Copy email', copied: 'Email copied' },
    cv: { cta: 'Download resume', label: 'Resume (PDF)' },
    whatsapp: { label: 'WhatsApp', message: 'Hi Rafael! I found you on rafinha.dev.' },
    present: 'present',
    asideLabel: 'Stack, education and languages',
    projectsOwn: 'My projects',
    stickyLabel: 'Quick contact',
    footer: 'Built with Astro, served by Cloudflare.',
    notFound: {
      title: 'Page not found · rafinha.dev',
      description: 'This page does not exist. Go back to rafinha.dev, the website of Rafael de Oliveira Adão.',
      heading: 'Page not found',
      text: 'The link may be wrong or the page has moved.',
      button: 'Back to the home page',
      others: 'Other languages',
    },
  },
  es: {
    skipLink: 'Saltar al contenido',
    homeLink: 'rafinha.dev, página de inicio',
    nav: { label: 'Secciones', experience: 'Experiencia', projects: 'Proyectos', contact: 'Contacto' },
    language: 'Idioma',
    newTab: '(se abre en una pestaña nueva)',
    email: { cta: 'Escríbeme', send: 'Enviar un correo', subject: 'Contacto desde rafinha.dev', copy: 'Copiar correo', copied: 'Correo copiado' },
    cv: { cta: 'Descargar currículum', label: 'Currículum en PDF' },
    whatsapp: { label: 'WhatsApp', message: '¡Hola, Rafael! Te encontré en rafinha.dev.' },
    present: 'actual',
    asideLabel: 'Stack, formación e idiomas',
    projectsOwn: 'Proyectos propios',
    stickyLabel: 'Contacto rápido',
    footer: 'Hecho con Astro y publicado en Cloudflare.',
    notFound: {
      title: 'Página no encontrada · rafinha.dev',
      description: 'Esta página no existe. Vuelve al inicio de rafinha.dev, el sitio de Rafael de Oliveira Adão.',
      heading: 'Página no encontrada',
      text: 'El enlace puede estar mal o la página cambió de lugar.',
      button: 'Volver al inicio',
      others: 'Otros idiomas',
    },
  },
} satisfies Record<Locale, unknown>;

export type Copy = (typeof COPY)[Locale];
