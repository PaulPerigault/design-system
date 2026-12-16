import { describe, expect, it } from 'vitest';
import { diagnose, exitCode } from '../src/domain/doctor.ts';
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

describe('doctor', () => {
  it('un site sain : ok, code 0', () => {
    const { code, out } = run(GOOD, '/s');
    expect(out).toEqual(['ok     aucun problème détecté']);
    expect(code).toBe(0);
  });

  it('fichiers obligatoires manquants : erreurs, code 1', () => {
    const { code, out } = run({ '/s/package.json': '{}' }, '/s');
    expect(code).toBe(1);
    expect(out.filter((l) => l.startsWith('erreur'))).toHaveLength(4);
  });

  it('package.json illisible : erreur', () => {
    const { out } = run({ ...GOOD, '/s/package.json': '{' }, '/s');
    expect(out.join('\n')).toContain('package.json absent ou illisible');
  });

  it('marqueurs à compléter : avertissement, échec seulement avec --strict', () => {
    const files = { ...GOOD, '/s/src/site.ts': "name: 'À COMPLÉTER : nom'" };
    expect(run(files, '/s').code).toBe(0);
    expect(run(files, '/s').out.join('\n')).toContain('src/site.ts');
    expect(run(files, '/s', '--strict').code).toBe(1);
  });

  it('attribut style en ligne dans un .astro : erreur', () => {
    const files = { ...GOOD, '/s/src/pages/x.astro': '<p style="color:red">x</p>' };
    const { code, out } = run(files, '/s');
    expect(code).toBe(1);
    expect(out.join('\n')).toContain('src/pages/x.astro');
  });

  it('attribut style en ligne dans une page Markdown : erreur', () => {
    const files = { ...GOOD, '/s/src/content/pages/a.md': '<span style="color:red">x</span>' };
    expect(run(files, '/s').code).toBe(1);
  });

  it('dist construit sans SITE_URL : avertissement par fichier concerné', () => {
    const files = {
      ...GOOD,
      '/s/dist/index.html': '<link rel="canonical" href="https://exemple.invalid/">',
      '/s/dist/sitemap.xml': '<loc>https://exemple.invalid/a/</loc>',
      '/s/dist/rss.xml': '<link>https://client.fr/blog/</link>',
    };
    const text = run(files, '/s').out.join('\n');
    expect(text).toContain('dist/index.html');
    expect(text).toContain('dist/sitemap.xml');
    expect(text).not.toContain('dist/rss.xml');
    expect(run(files, '/s', '--strict').code).toBe(1);
  });

  it('style en ligne sans guillemets ou dans un .mdx : erreur', () => {
    expect(run({ ...GOOD, '/s/src/pages/x.astro': '<p style=color:red>x</p>' }, '/s').code).toBe(1);
    expect(
      run({ ...GOOD, '/s/src/content/pages/a.mdx': '<b style={{ a: 1 }}>x</b>' }, '/s').code,
    ).toBe(1);
  });

  it('page 404 absente, lockfile absent, adresse fictive, version 0.0.0 : avertissements', () => {
    const files = {
      ...GOOD,
      '/s/package.json': JSON.stringify({ dependencies: { '@paulperigault/css': '0.0.0' } }),
    };
    delete files['/s/src/pages/404.astro'];
    delete files['/s/package-lock.json'];
    files['/s/astro.config.mjs'] = "site: 'https://exemple.invalid'";
    const text = run(files, '/s').out.join('\n');
    for (const part of ['page 404', 'package-lock.json', 'exemple.invalid', '@paulperigault/css']) {
      expect(text).toContain(part);
    }
    const fromEnv = "site: process.env.SITE_URL ?? 'https://exemple.invalid'";
    expect(run({ ...GOOD, '/s/astro.config.mjs': fromEnv }, '/s').out.join('\n')).not.toContain(
      'exemple.invalid',
    );
  });

  it('ignore node_modules et refuse un dossier introuvable', () => {
    const files = { ...GOOD, '/s/node_modules/x/src/a.astro': '<p style="a">' };
    expect(run(files, '/s').code).toBe(0);
    const missing = run(GOOD, '/nulle-part');
    expect(missing.code).toBe(2);
    expect(missing.err[0]).toContain('introuvable');
  });

  it('exitCode et diagnose purs', () => {
    expect(exitCode([{ level: 'avert', message: 'a' }], false)).toBe(0);
    expect(exitCode([{ level: 'avert', message: 'a' }], true)).toBe(1);
    expect(diagnose({ files: new Set(), texts: {}, manifest: null })[0]?.level).toBe('erreur');
  });
});
