import { fileURLToPath, URL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { main } from '../src/application/cli.ts';
import { run } from '../src/application/commands/create.ts';
import { loadTemplate } from '../src/application/load-template.ts';
import { nodeIo } from '../src/infrastructure/node-io.ts';
import { fakeIo } from './fake-io.mjs';

const TEMPLATES = fileURLToPath(new URL('../templates', import.meta.url));
const sink = { write: () => true };
const template = loadTemplate(nodeIo({ cwd: TEMPLATES, stdout: sink, stderr: sink }), TEMPLATES);

function generate(client) {
  const fake = fakeIo({});
  const code = run({ positionals: ['demo'], client }, { io: fake.io, template });
  return { code, ...fake };
}
const at = (files, rel) => files[`/projet/demo/${rel}`];

describe('create --client', () => {
  it('ajoute contenu, contact, légal, SEO, Worker et infra au site de base', () => {
    const { code, files } = generate(true);
    expect(code).toBe(0);
    const paths = Object.keys(files).map((path) => path.replace('/projet/demo/', ''));
    for (const wanted of [
      'src/content/pages/accueil.md',
      'src/content/pages/mentions-legales.md',
      'src/content/pages/confidentialite.md',
      'src/pages/contact/index.astro',
      'src/components/Seo.astro',
      'src/pages/sitemap.xml.ts',
      'worker/Cargo.toml',
      'worker/src/validate.rs',
      'infra/main.tf',
      '.gitignore',
    ]) {
      expect(paths).toContain(wanted);
    }
    // Aucun fichier au préfixe `_` non décodé, sauf `_headers`, nom exigé par Cloudflare Pages.
    expect(paths.filter((path) => path.includes('/_') && path !== 'public/_headers')).toEqual([]);
    expect(paths.some((path) => path === 'public/_headers')).toBe(true);
  });

  it('remplace les fichiers du site de base et n’en change pas le reste', () => {
    const base = generate(false).files;
    const client = generate(true).files;
    expect(at(client, 'src/layouts/Base.astro')).not.toBe(at(base, 'src/layouts/Base.astro'));
    expect(at(client, 'tsconfig.json')).toBe(at(base, 'tsconfig.json'));
    expect(at(base, 'worker/Cargo.toml')).toBeUndefined();
  });

  it('package.json : @paulperigault/astro et le script launch, versions exactes', () => {
    const manifest = JSON.parse(at(generate(true).files, 'package.json'));
    expect(Object.keys(manifest.dependencies)).toContain('@paulperigault/astro');
    expect(manifest.scripts.launch).toBe(
      'node scripts/check-placeholders.mjs && node scripts/check-hours.mjs',
    );
    expect(manifest.dependencies['@paulperigault/astro']).toMatch(/^\d+\.\d+\.\d+$/);
    const base = JSON.parse(at(generate(false).files, 'package.json'));
    expect(base.scripts.launch).toBeUndefined();
  });

  it('aucun secret, aucun style en ligne, aucun JS client dans le gabarit', () => {
    const texts = Object.entries(generate(true).files).filter(([path]) => !path.endsWith('.lock'));
    const all = texts.map(([, text]) => text).join('\n');
    expect(all).not.toMatch(/re_[A-Za-z0-9]{16,}|BEGIN (RSA|PRIVATE)/);
    const pages = texts.filter(([path]) => path.endsWith('.astro')).map(([, text]) => text);
    expect(pages.join('\n')).not.toMatch(/\sstyle=/);
    expect(pages.filter((text) => /<script(?![^>]*ld\+json)/.test(text))).toEqual([]);
  });

  it('la page contact envoie un formulaire natif au Worker, avec piège et libellés', () => {
    const page = at(generate(true).files, 'src/pages/contact/index.astro');
    expect(page).toContain('method="post"');
    expect(page).toContain('name="website"');
    expect(page.match(/requiredLabel=/g)).toHaveLength(3);
  });

  it('les pages légales portent des champs à compléter, repérés par le script launch', () => {
    const { files } = generate(true);
    expect(at(files, 'src/content/pages/mentions-legales.md')).toContain('À COMPLÉTER');
    expect(at(files, 'scripts/check-placeholders.mjs')).toContain('À COMPLÉTER|A_COMPLETER');
  });

  it('la ligne de commande accepte --client pour create seulement', () => {
    const seed = { [`${TEMPLATES}/versions.json`]: JSON.stringify(template.versions) };
    for (const { path, content } of template.files) seed[`${TEMPLATES}/site/${path}`] = content;
    for (const { path, content } of template.clientFiles)
      seed[`${TEMPLATES}/client/${path}`] = content;
    const fake = fakeIo(seed);
    const ctx = { io: fake.io, templatesRoot: TEMPLATES, version: '0' };
    expect(main(['create', 'demo', '--client', '--dry-run'], ctx)).toBe(0);
    expect(main(['add', 'stack', '--client'], ctx)).toBe(2);
    expect(fake.err.join('\n')).toContain('--client ne s’applique pas à add');
  });
});
