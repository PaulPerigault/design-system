// Lecture des articles : seul fichier du blog qui touche à Astro.
import { getCollection } from 'astro:content';
import { paginate, publishedPosts } from './blog.ts';
import type { Post } from './blog.ts';

export const PAGE_SIZE = 6;

export async function allPosts(now = new Date()): Promise<Post[]> {
  const entries = await getCollection('blog');
  const posts = entries.map((entry) => ({ ...entry.data, slug: entry.id, body: entry.body ?? '' }));
  return publishedPosts(posts, now);
}

export async function blogPage(page: number) {
  return paginate(await allPosts(), page, PAGE_SIZE);
}
