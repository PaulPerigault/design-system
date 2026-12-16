import { FIRST_PAGE, SECOND_PAGE } from './blog.ts';

const escapeXml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Plan du site (sitemaps.org 0.9) : une adresse absolue par chemin, triées. */
export function sitemapXml(site: URL | undefined, paths: string[]): string {
  const base = site ?? 'https://exemple.invalid';
  const urls = [...paths]
    .sort()
    .map((path) => `  <url><loc>${escapeXml(new URL(path, base).href)}</loc></url>`);
  const head = '<?xml version="1.0" encoding="UTF-8"?>';
  const open = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
  return [head, open, ...urls, '</urlset>', ''].join('\n');
}

/** Chemins du blog : liste, pages suivantes et un chemin par article (rien sans article). */
export function blogPaths(slugs: readonly string[], pageSize: number): string[] {
  if (slugs.length === 0) return [];
  const pages = Math.ceil(slugs.length / pageSize);
  const more = Array.from(
    { length: pages - FIRST_PAGE },
    (_, index) => `/blog/page/${index + SECOND_PAGE}/`,
  );
  return ['/blog/', ...more, ...slugs.map((slug) => `/blog/${slug}/`)];
}

const PAGES_DIR = '../pages/';

/** `../pages/faq.astro` → `/faq/` ; `../pages/contact/index.astro` → `/contact/`. */
export const routeOf = (globKey: string): string => {
  const name = globKey
    .replace(PAGES_DIR, '')
    .replace(/\.astro$/, '')
    .replace(/\/?index$/, '');
  return name === '' ? '/' : `/${name}/`;
};

/**
 * Chemins des pages hors blog : une page Markdown par identifiant (l'accueil est `/`) ; les
 * routes écrites en `.astro` (`routes`, clés de `import.meta.glob`) ne comptent que si le
 * fichier existe encore, et `tarifs` n'est servi que par `tarifs.astro`.
 */
export function pagePaths(ids: readonly string[], routes: readonly string[]): string[] {
  const markdown = ids
    .filter((id) => id !== 'tarifs')
    .map((id) => (id === 'accueil' ? '/' : `/${id}/`));
  return [...markdown, ...routes.map(routeOf)];
}
