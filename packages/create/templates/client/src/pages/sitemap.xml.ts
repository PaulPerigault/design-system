import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { allPosts, PAGE_SIZE } from '../lib/posts.ts';
import { blogPaths, sitemapXml } from '../lib/sitemap.ts';

// Pages Markdown (l'accueil est `/`) et le contact ; remerciement et erreur restent hors plan.
export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection('pages');
  const paths = entries.map(({ id }) => (id === 'accueil' ? '/' : `/${id}/`));
  const posts = await allPosts();
  const all = [
    ...paths,
    '/contact/',
    '/faq/',
    ...blogPaths(
      posts.map((post) => post.slug),
      PAGE_SIZE,
    ),
  ];
  return new Response(sitemapXml(site, all), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
