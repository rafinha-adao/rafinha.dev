export const SITE = {
  name: 'rafinha.dev',
  url: 'https://rafinha.dev',
  person: {
    name: 'Rafael de Oliveira Adão',
    givenName: 'Rafael',
    familyName: 'de Oliveira Adão',
    alternateName: 'Rafael Adão',
    username: 'rafinha-adao',
  },
  email: 'rafaeldeoliveiraadao@gmail.com',
  phone: {
    e164: '+5519995827504',
    display: '(19) 99582-7504',
    whatsapp: '5519995827504',
  },
  social: {
    github: 'https://github.com/rafinha-adao',
    linkedin: 'https://www.linkedin.com/in/rafael-de-oliveira-adao',
  },
  location: { city: 'Limeira', region: 'SP', country: 'BR' },
  themeColor: '#FFFFFF',
  contentUpdated: '2026-12-13',
} as const;

export function absoluteUrl(path: string): string {
  if (path === '/' || path === '') return `${SITE.url}/`;
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`;
}

export function mailtoUrl(subject: string): string {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;
}

export function whatsappUrl(message: string): string {
  return `https://wa.me/${SITE.phone.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}
