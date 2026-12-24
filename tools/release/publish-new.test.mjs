import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tarballName } from './pack-packages.mjs';
import { archives, distTag, publishArgs, tarballManifest, toPublish } from './publish-new.mjs';

const CSS = { name: '@paulperigault/css', version: '0.1.0' };

describe('publish-new', () => {
  it('publie une préversion sous next, jamais latest', () => {
    expect(distTag('0.1.0-next.1')).toBe('next');
    expect(distTag('1.2.0')).toBe('latest');
  });

  it('ne retient que les paquets publics absents du registre', () => {
    const manifests = [
      { dir: 'a', manifest: { name: '@p/a', version: '0.1.0' } },
      { dir: 'b', manifest: { name: '@p/b', version: '0.1.0' } },
      { dir: 'c', manifest: { name: '@p/c', version: '0.1.0', private: true } },
    ];
    const published = (name) => name === '@p/b';
    expect(toPublish(manifests, published).map(({ dir }) => dir)).toEqual(['a']);
  });

  it('attend le nom que npm pack donne à l’archive', () => {
    expect(tarballName(CSS)).toBe('paulperigault-css-0.1.0.tgz');
  });

  it('publie l’archive par son chemin absolu, avec provenance et dist-tag', () => {
    const [archive] = archives([{ manifest: CSS }], 'out', () => CSS);
    const args = publishArgs(archive);
    expect(args[1]).toBe(join(process.cwd(), 'out', 'paulperigault-css-0.1.0.tgz'));
    expect(args.slice(2)).toEqual(['--provenance', '--access', 'public', '--tag', 'latest']);
  });

  it('refuse une archive d’un autre paquet ou d’une autre version', () => {
    for (const found of [
      { ...CSS, version: '9.9.9' },
      { ...CSS, name: 'intrus' },
    ]) {
      expect(() => archives([{ manifest: CSS }], 'out', () => found)).toThrow(/contient/);
    }
  });

  it('lit le manifeste dans une archive, et échoue si elle manque', () => {
    const dir = mkdtempSync(join(tmpdir(), 'publish-'));
    mkdirSync(join(dir, 'package'));
    writeFileSync(join(dir, 'package', 'package.json'), JSON.stringify(CSS));
    execFileSync('tar', ['-czf', join(dir, tarballName(CSS)), '-C', dir, 'package']);
    expect(archives([{ manifest: CSS }], dir)).toHaveLength(1);
    expect(() => tarballManifest(join(dir, 'absente.tgz'))).toThrow();
    rmSync(dir, { recursive: true, force: true });
  });
});
