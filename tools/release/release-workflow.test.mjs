// Impose la séparation de release.yml : seul `publish` a `id-token: write`, et ce job n'installe et
// ne construit rien. Lecture ligne à ligne : aucune bibliothèque YAML n'est une dépendance directe.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync('.github/workflows/release.yml', 'utf8').replace(/\r/g, '');
const workflow = source.replace(/^\s*#.*\n/gm, '');
const [head, body] = workflow.split(/^jobs:\n/m);
const jobs = Object.fromEntries(
  body.split(/^(?= {2}\S)/m).map((block) => [/^ {2}([\w-]+):/.exec(block)?.[1], block]),
);
const values = (block, key) =>
  [...block.matchAll(new RegExp(`^\\s*(?:- )?${key}: *(.*)$`, 'gm'))].map((match) => match[1]);
const permissions = (block) =>
  /^ {4}permissions:\n((?: {6}.*\n)+)/m.exec(block)?.[1].trim().split(/\n\s*/);

describe('release.yml', () => {
  it('n’accorde id-token: write qu’au job publish', () => {
    expect(head).toMatch(/^permissions: \{\}$/m);
    expect(workflow).not.toContain('write-all');
    const granted = Object.keys(jobs).filter((name) => jobs[name].includes('id-token'));
    expect(granted).toEqual(['publish']);
    expect(permissions(jobs.publish)).toEqual([
      'actions: read',
      'contents: read',
      'id-token: write',
    ]);
  });

  it('construit et empaquette dans un job en lecture seule, avant publish', () => {
    expect(permissions(jobs.build)).toEqual(['contents: read']);
    expect(jobs.build).not.toContain('environment:');
    expect(jobs.build).toContain('node tools/release/pack-packages.mjs');
    expect(jobs.build).toContain('name: npm-packages');
    expect(jobs.publish).toContain('needs: [release-please, build]');
    expect(jobs.publish).toContain('environment: npm-publish');
  });

  it('ne lance dans publish que le téléchargement et la publication', () => {
    expect(values(jobs.publish, 'run')).toEqual([
      'gh run download "$GITHUB_RUN_ID" -R "$GITHUB_REPOSITORY" -n npm-packages -D "$RUNNER_TEMP/npm"',
      'node tools/release/publish-new.mjs "$RUNNER_TEMP/npm"',
    ]);
    const actions = values(jobs.publish, 'uses').map((use) => use.split('@')[0]);
    expect(actions).toEqual(['actions/checkout', 'actions/setup-node']);
    expect(values(jobs.publish, 'package-manager-cache')).toEqual(['false']);
    expect(values(jobs.publish, 'cache')).toEqual([]);
  });

  it('n’importe aucune dépendance npm dans les scripts de publish', () => {
    const scripts = [
      'tools/release/publish-new.mjs',
      'tools/release/pack-packages.mjs',
      'tools/checks/check-publish-env.mjs',
    ];
    const imports = scripts.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)].map((match) => match[1]),
    );
    expect(imports.filter((spec) => !/^(node:|\.)/.test(spec))).toEqual([]);
  });
});
