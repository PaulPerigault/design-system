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
