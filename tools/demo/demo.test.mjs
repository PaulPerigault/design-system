import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { edit } from './fill-demo.mjs';
import { pinToTarballs } from './build-demo.mjs';

describe('démonstration : épinglage sur les tarballs du dépôt', () => {
  const tarballs = { css: '/t/css.tgz', astro: '/t/astro.tgz' };
  const manifest = {
    dependencies: {
      astro: '7.4.1',
      '@paulperigault/css': '0.0.0',
      '@paulperigault/astro': '0.0.0',
    },
    devDependencies: { husky: '9.1.7' },
    overrides: { 'css-what': '^8.1.0' },
  };

  it('remplace les paquets du dépôt, laisse les autres', () => {
    const pinned = pinToTarballs(manifest, tarballs);
    expect(pinned.dependencies['@paulperigault/css']).toBe('file:/t/css.tgz');
    expect(pinned.dependencies.astro).toBe('7.4.1');
    expect(pinned.devDependencies.husky).toBe('9.1.7');
  });

  it('impose les tarballs aux dépendances transitives (surcharges) et garde les surcharges', () => {
    const { overrides } = pinToTarballs(manifest, tarballs);
    expect(overrides).toEqual({
      'css-what': '^8.1.0',
      '@paulperigault/css': 'file:/t/css.tgz',
      '@paulperigault/astro': 'file:/t/astro.tgz',
    });
  });

  it('ne modifie pas le manifeste d’origine', () => {
    pinToTarballs(manifest, tarballs);
    expect(manifest.dependencies['@paulperigault/css']).toBe('0.0.0');
  });
});

describe('démonstration : remplacement de texte', () => {
  const dir = mkdtempSync(join(tmpdir(), 'demo-'));
  mkdirSync(join(dir, 'src'));

  it('remplace chaque occurrence', () => {
    writeFileSync(join(dir, 'src/a.ts'), 'x A y A');
    edit(dir, 'src/a.ts', [['A', 'B']]);
    expect(readFileSync(join(dir, 'src/a.ts'), 'utf8')).toBe('x B y B');
  });

  it('échoue quand le motif a disparu du gabarit : la démonstration ne passe pas en silence', () => {
    writeFileSync(join(dir, 'src/b.ts'), 'rien');
    expect(() => edit(dir, 'src/b.ts', [['À COMPLÉTER', 'x']])).toThrow('motif absent');
  });
});

describe('démonstration : pages à auditer', () => {
  it('liste chaque index.html et la page 404, sans fichier annexe', async () => {
    const { pagesOf } = await import('./axe-demo.mjs');
    const dist = mkdtempSync(join(tmpdir(), 'dist-'));
    mkdirSync(join(dist, 'blog/page/2'), { recursive: true });
    for (const file of [
      'index.html',
      '404.html',
      'blog/index.html',
      'blog/page/2/index.html',
      'rss.xml',
    ]) {
      writeFileSync(join(dist, file), 'x');
    }
    expect(pagesOf(dist).sort()).toEqual(['/', '/404.html', '/blog/', '/blog/page/2/']);
  });
});

describe('démonstration : contenu en ligne refusé par une CSP stricte', () => {
  it('signale script, style et attribut style en ligne, admet ld+json et script externe', async () => {
    const { inlineFindings } = await import('./csp-demo.mjs');
    const html = `<script type="application/ld+json">{}</script><script src="/a.js"></script>
      <script type="module">x()</script><style>a{}</style><p style="color:red">x</p>`;
    expect(inlineFindings(html)).toHaveLength(3);
    expect(inlineFindings('<script type="application/ld+json">{}</script>')).toEqual([]);
    expect(
      inlineFindings('<a href="#" onclick="x()">a</a><a href="javascript:x()">b</a>'),
    ).toHaveLength(2);
  });
});

describe('démonstration : cohérence des pages', () => {
  const good =
    '<html lang="fr"><head><title>A</title><meta name="description" content="d"><link rel="canonical" href="https://a.fr/"></head><body><h1>x</h1><a href="/b/">b</a><a href="/f.css">c</a></body></html>';

  it('accepte une page complète et ignore les fichiers statiques et ancres', async () => {
    const { pageProblems, internalLinks } = await import('./smoke-demo.mjs');
    expect(pageProblems(good, '/')).toEqual([]);
    expect(internalLinks(good)).toEqual(['/b/']);
  });

  it('signale langue, titre, description, h1, canonique et JSON-LD défaillants', async () => {
    const { pageProblems } = await import('./smoke-demo.mjs');
    const bad =
      '<html><head><title></title></head><body><h1>a</h1><h1>b</h1><script type="application/ld+json">{x</script></body></html>';
    expect(pageProblems(bad, '/')).toHaveLength(6);
    expect(pageProblems(bad.replace('<h1>a</h1><h1>b</h1>', ''), '/404.html')).not.toContain(
      'il faut exactement un h1',
    );
  });
});

describe('démonstration : en-têtes rejoués', () => {
  it('lit le bloc /* et ignore les autres blocs et les commentaires', async () => {
    const { headersOf } = await import('./headers-demo.mjs');
    const text = `# commentaire\n/*\n  X-A: 1\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:\n\n/_astro/*\n  Cache-Control: immutable\n`;
    expect(headersOf(text)).toEqual({
      'X-A': '1',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:",
    });
    expect(headersOf('/a/*\n  X: 1\n')).toEqual({});
  });
});
