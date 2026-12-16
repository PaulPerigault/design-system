import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { allPosts, PAGE_SIZE } from '../lib/posts.ts';
import { blogPaths, pagePaths, sitemapXml } from '../lib/sitemap.ts';

// Pages Markdown (l'accueil est `/`) et pages `.astro` encore présentes ; remerciement et erreur
// restent hors plan.
const ROUTES = Object.keys(
  import.meta.glob(['../pages/faq.astro', '../pages/tarifs.astro', '../pages/contact/index.astro']),
);

export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection('pages');
  const posts = await allPosts();
  const all = [
    ...pagePaths(
      entries.map(({ id }) => id),
      ROUTES,
    ),
    ...blogPaths(
      posts.map((post) => post.slug),
      PAGE_SIZE,
    ),
  ];
  return new Response(sitemapXml(site, all), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
