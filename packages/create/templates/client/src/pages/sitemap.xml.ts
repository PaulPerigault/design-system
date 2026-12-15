import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { sitemapXml } from '../lib/sitemap.ts';

// Pages Markdown (l'accueil est `/`) et le contact ; remerciement et erreur restent hors plan.
export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection('pages');
  const paths = entries.map(({ id }) => (id === 'accueil' ? '/' : `/${id}/`));
  return new Response(sitemapXml(site, [...paths, '/contact/']), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
