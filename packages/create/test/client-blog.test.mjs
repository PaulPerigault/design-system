import { describe, expect, it } from 'vitest';
import {
  paginate,
  publishedPosts,
  readingMinutes,
  rssXml,
} from '../templates/client/src/lib/blog.ts';
import { blogPaths, pagePaths, routeOf } from '../templates/client/src/lib/sitemap.ts';

const post = (slug, date, extra = {}) => ({
  slug,
  title: `Titre ${slug}`,
  description: 'Une description.',
  date: new Date(date),
  draft: false,
  body: 'un deux trois',
  ...extra,
});
const NOW = new Date('2026-06-01T00:00:00Z');

describe('gabarit client : blog', () => {
  it('exclut brouillons et dates futures, trie du plus récent au plus ancien', () => {
    const posts = [
      post('a', '2026-01-01'),
      post('b', '2026-05-01'),
      post('brouillon', '2026-04-01', { draft: true }),
      post('futur', '2026-07-01'),
    ];
    expect(publishedPosts(posts, NOW).map((p) => p.slug)).toEqual(['b', 'a']);
  });

  it('pagine et ramène une page hors bornes dans les bornes', () => {
    const items = [1, 2, 3, 4, 5];
    expect(paginate(items, 1, 2)).toEqual({ items: [1, 2], page: 1, pages: 3 });
    expect(paginate(items, 3, 2).items).toEqual([5]);
    expect(paginate(items, 99, 2).page).toBe(3);
    expect(paginate(items, -4, 2).page).toBe(1);
    expect(paginate(items, Number.NaN, 2).page).toBe(1);
    expect(paginate([], 1, 6)).toEqual({ items: [], page: 1, pages: 1 });
  });

  it('compte le temps de lecture à 200 mots par minute, au moins une minute', () => {
    expect(readingMinutes('')).toBe(1);
    expect(readingMinutes('mot '.repeat(200))).toBe(1);
    expect(readingMinutes('mot '.repeat(201))).toBe(2);
  });

  it('écrit un flux RSS 2.0 échappé, daté en RFC 822, avec son lien self', () => {
    const posts = [post('x', '2026-05-01', { title: 'Tarifs <2026> & "devis"' })];
    const xml = rssXml({ title: 'A & B', description: 'd', lang: 'fr' }, posts, 'https://a.fr');
    expect(xml).toContain('<title>A &amp; B</title>');
    expect(xml).toContain('Tarifs &lt;2026&gt; &amp; &quot;devis&quot;');
    expect(xml).toContain('<pubDate>Fri, 01 May 2026 00:00:00 GMT</pubDate>');
    expect(xml).toContain('<link>https://a.fr/blog/x/</link>');
    expect(xml).toContain('<atom:link href="https://a.fr/rss.xml" rel="self"');
    expect(xml.endsWith('</rss>\n')).toBe(true);
  });

  it('liste les chemins du blog pour le plan du site, aucun sans article', () => {
    expect(blogPaths([], 6)).toEqual([]);
    expect(blogPaths(['a', 'b', 'c'], 2)).toEqual([
      '/blog/',
      '/blog/page/2/',
      '/blog/a/',
      '/blog/b/',
      '/blog/c/',
    ]);
  });

  it('plan du site : les routes .astro absentes ne sont pas listées, tarifs seulement avec sa page', () => {
    expect(routeOf('../pages/faq.astro')).toBe('/faq/');
    expect(routeOf('../pages/contact/index.astro')).toBe('/contact/');
    const ids = ['accueil', 'services', 'tarifs'];
    expect(pagePaths(ids, ['../pages/contact/index.astro'])).toEqual([
      '/',
      '/services/',
      '/contact/',
    ]);
    expect(pagePaths(ids, ['../pages/tarifs.astro', '../pages/faq.astro'])).toEqual([
      '/',
      '/services/',
      '/tarifs/',
      '/faq/',
    ]);
  });
});
