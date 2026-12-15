import type { APIRoute } from 'astro';
import { rssXml } from '../lib/blog.ts';
import { allPosts } from '../lib/posts.ts';
import { site } from '../site.ts';

export const GET: APIRoute = async ({ site: base }) => {
  const feed = { title: site.name, description: site.description, lang: site.lang };
  const xml = rssXml(feed, await allPosts(), String(base ?? 'https://exemple.invalid'));
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
