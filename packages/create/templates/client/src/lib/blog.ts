// Logique pure du blog : tri, pagination, temps de lecture, flux RSS 2.0. Aucune dépendance à Astro.
export interface Post {
  slug: string;
  title: string;
  description: string;
  date: Date;
  draft: boolean;
  body: string;
}

export interface Pager<T> {
  items: T[];
  page: number;
  pages: number;
}

const WORDS_PER_MINUTE = 200;
const ISO_DAY_LENGTH = 10;
export const FIRST_PAGE = 1;
export const SECOND_PAGE = 2;
const WORD = /\S+/g;

const escapeXml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Articles visibles : sans brouillon, sans date future, du plus récent au plus ancien. */
export function publishedPosts(posts: readonly Post[], now: Date): Post[] {
  return posts
    .filter((post) => !post.draft && post.date.getTime() <= now.getTime())
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** Page `page` (à partir de 1) ; une page hors bornes est ramenée dans les bornes. */
export function paginate<T>(items: readonly T[], page: number, size: number): Pager<T> {
  const pages = Math.max(FIRST_PAGE, Math.ceil(items.length / size));
  const current = Math.min(Math.max(FIRST_PAGE, Math.trunc(page) || FIRST_PAGE), pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages };
}

/** Jour au format AAAA-MM-JJ (valeur de l'attribut `datetime`). */
export const isoDay = (date: Date): string => date.toISOString().slice(0, ISO_DAY_LENGTH);

/** Date en français, ex. « 1 mai 2026 », en UTC pour un rendu identique partout. */
export const longDate = (date: Date): string =>
  date.toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

/** Minutes de lecture, 200 mots par minute, au moins une. */
export function readingMinutes(text: string): number {
  const words = text.match(WORD)?.length ?? 0;
  return Math.max(FIRST_PAGE, Math.ceil(words / WORDS_PER_MINUTE));
}

export interface Feed {
  title: string;
  description: string;
  lang: string;
}

/** Flux RSS 2.0 (dates RFC 822), adresses absolues à partir de `baseUrl`. */
export function rssXml(feed: Feed, posts: readonly Post[], baseUrl: string): string {
  const abs = (path: string): string => new URL(path, baseUrl).href;
  const items = posts.map((post) =>
    [
      '    <item>',
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${escapeXml(abs(`/blog/${post.slug}/`))}</link>`,
      `      <guid>${escapeXml(abs(`/blog/${post.slug}/`))}</guid>`,
      `      <pubDate>${post.date.toUTCString()}</pubDate>`,
      `      <description>${escapeXml(post.description)}</description>`,
      '    </item>',
    ].join('\n'),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(feed.title)}</title>`,
    `    <link>${escapeXml(abs('/blog/'))}</link>`,
    `    <description>${escapeXml(feed.description)}</description>`,
    `    <language>${escapeXml(feed.lang)}</language>`,
    `    <atom:link href="${escapeXml(abs('/rss.xml'))}" rel="self" type="application/rss+xml" />`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
