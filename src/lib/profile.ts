import { getEntry } from 'astro:content';
import type { Locale } from '@/config/i18n';

export async function getProfile(locale: Locale) {
  const entry = await getEntry('profile', locale);
  if (!entry) throw new Error(`src/content/profile/${locale}.yaml not found`);
  return entry.data;
}

export type Profile = Awaited<ReturnType<typeof getProfile>>;
