import type { APIRoute } from 'astro';
import { indexableRoutes, sitemapXml } from '@/lib/routes';

export const GET: APIRoute = () =>
  new Response(sitemapXml(indexableRoutes()), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
