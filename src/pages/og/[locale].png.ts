import type { APIRoute, GetStaticPaths } from 'astro';
import { LOCALE_CODES, type Locale } from '@/config/i18n';
import { SITE, displayUrl } from '@/config/site';
import { renderOgImage } from '@/lib/og';
import { getProfile } from '@/lib/profile';

export const getStaticPaths = (() => LOCALE_CODES.map((locale) => ({ params: { locale }, props: { locale } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ locale: Locale }> = async ({ props }) => {
  const { hero } = await getProfile(props.locale);
  const subtitle = [hero.role, ...hero.highlights.filter((h) => !['Node.js', 'Supabase'].includes(h))].join(' · ');
  const png = await renderOgImage({ name: SITE.person.name, subtitle, domain: displayUrl(SITE.url) });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
