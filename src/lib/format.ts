import { COPY, monthLabel, type Locale } from '@/config/i18n';

const LINK_RE = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
const BOLD_RE = /\*\*(.+?)\*\*/g;

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function rich(text: string, locale: Locale): string {
  const hint = escapeHtml(COPY[locale].newTab);
  return escapeHtml(text)
    .replace(BOLD_RE, '<strong>$1</strong>')
    .replace(LINK_RE, `<a href="$2" target="_blank" rel="noopener" class="link">$1<span class="sr-only"> ${hint}</span></a>`);
}

export function plain(text: string): string {
  return text.replace(BOLD_RE, '$1').replace(LINK_RE, '$1');
}

export function dateRange(locale: Locale, start: string, end?: string): string {
  return `${monthLabel(locale, start)} → ${end ? monthLabel(locale, end) : COPY[locale].present}`;
}
