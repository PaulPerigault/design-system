import { describe, expect, it } from 'vitest';
import { main } from '../src/application/cli.ts';
import { fakeIo } from './fake-io.mjs';

const GOOD = {
  '/s/package.json': JSON.stringify({
    dependencies: { astro: '7.4.1', '@paulperigault/css': '0.5.0' },
  }),
  '/s/package-lock.json': '{}',
  '/s/astro.config.mjs': "export default { site: 'https://client.fr' };",
  '/s/pp-guards.config.json': '{}',
  '/s/src/site.ts': "export const site = { name: 'Atelier' };",
  '/s/src/layouts/Base.astro': '<html></html>',
  '/s/src/pages/404.astro': '<p>404</p>',
  '/s/src/pages/robots.txt.ts': '',
  '/s/src/pages/sitemap.xml.ts': '',
};
const run = (files, ...args) => {
  const fake = fakeIo({ ...files }, { cwd: '/' });
  const code = main(['doctor', ...args], { io: fake.io, templatesRoot: '/t', version: '1' });
  return { code, out: fake.out, err: fake.err };
};

describe('doctor : dist, en-têtes et style en ligne', () => {
  it('dist construit sans SITE_URL : avertissement par fichier concerné', () => {
    const files = {
      ...GOOD,
      '/s/dist/index.html': '<link rel="canonical" href="https://exemple.invalid/">',
      '/s/dist/sitemap.xml': '<loc>https://exemple.invalid/a/</loc>',
      '/s/dist/rss.xml': '<link>https://client.fr/blog/</link>',
      '/s/dist/robots.txt': 'Sitemap: https://exemple.invalid/sitemap.xml',
    };
    const text = run(files, '/s').out.join('\n');
    expect(text).toContain('dist/index.html');
    expect(text).toContain('dist/sitemap.xml');
    expect(text).not.toContain('dist/rss.xml');
    expect(text).toContain('dist/robots.txt');
    expect(run(files, '/s', '--strict').code).toBe(1);
  });

  it('style en ligne sans guillemets ou dans un .mdx : erreur', () => {
    expect(run({ ...GOOD, '/s/src/pages/x.astro': '<p style=color:red>x</p>' }, '/s').code).toBe(1);
    expect(
      run({ ...GOOD, '/s/src/content/pages/a.mdx': '<b style={{ a: 1 }}>x</b>' }, '/s').code,
    ).toBe(1);
  });

  it('site client sans public/_headers : avertissement ; site de base : rien', () => {
    const client = { ...GOOD, '/s/worker/wrangler.toml': 'name = "x"' };
    expect(run(client, '/s').out.join('\n')).toContain('public/_headers absent');
    expect(run({ ...client, '/s/public/_headers': '/*' }, '/s').out.join('\n')).not.toContain(
      '_headers',
    );
    expect(run(GOOD, '/s').out.join('\n')).not.toContain('_headers');
  });
});
