// Exécute le vrai script de dependabot-automerge.yml avec un faux `gh`.
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const workflow = readFileSync('.github/workflows/dependabot-automerge.yml', 'utf8');
const [, block = ''] = workflow.split('        run: |\n');
const script = block.replaceAll(/^ {10}/gm, '');

const bin = mkdtempSync(join(tmpdir(), 'auto-merge-'));
writeFileSync(join(bin, 'gh'), '#!/bin/sh\necho "GH $*"\n');
chmodSync(join(bin, 'gh'), 0o755);
afterAll(() => rmSync(bin, { recursive: true }));

const patch = 'version-update:semver-patch';
const minor = 'version-update:semver-minor';
const major = 'version-update:semver-major';
const update = (updateType, prevVersion, newVersion) => ({ updateType, prevVersion, newVersion });

const merged = (branch, updates) => {
  const { status, stdout, stderr } = spawnSync('sh', ['-e', '-c', script], {
    encoding: 'utf8',
    env: {
      PATH: `${bin}${delimiter}${process.env.PATH}`,
      PR_URL: 'https://example.test/pull/1',
      BRANCH: branch,
      UPDATES: typeof updates === 'string' ? updates : JSON.stringify(updates),
    },
  });
  expect(status, stderr).toBe(0);
  return stdout.includes('GH pr merge --auto --squash https://example.test/pull/1');
};

describe('fusion automatique de Dependabot', () => {
  it.each([
    ['un correctif', [update(patch, '7.0.0', '7.0.1')]],
    ['une mineure', [update(minor, '7.0.0', '7.1.0')]],
    ['un correctif en 0.x', [update(patch, '0.2.18', '0.2.19')]],
    ['un groupe', [update(patch, '1.0.0', '1.0.1'), update(minor, '2.1.0', '2.2.0')]],
    ['une mineure sans version précédente', [update(minor, '', '1.3.0')]],
  ])('accepte %s', (_, updates) => {
    expect(merged('dependabot/npm_and_yarn/a', updates)).toBe(true);
  });

  it.each([
    ['une majeure', [update(major, '1.0.0', '2.0.0')]],
    ['une mineure en 0.x', [update(minor, '0.4.8', '0.5.1')]],
    ['un correctif en 0.0.x', [update(patch, '0.0.3', '0.0.4')]],
    [
      'un groupe avec une majeure',
      [update(patch, '1.0.0', '1.0.1'), update(major, '1.0.0', '2.0.0')],
    ],
    [
      'un groupe avec une mineure en 0.x',
      [update(patch, '1.0.0', '1.0.1'), update(minor, '0.4.8', '0.5.1')],
    ],
    ['un type inconnu', [update('', '0a5f7fe', '70bd7dd')]],
    ['une version absente', [update(minor, '', '')]],
    ['une liste vide', []],
    ['des données absentes', ''],
    ['des données illisibles', '{'],
  ])('laisse à relire %s', (_, updates) => {
    expect(merged('dependabot/npm_and_yarn/a', updates)).toBe(false);
  });

  it.each(['dependabot/terraform/infra/a', 'dependabot/opentofu/infra/a'])(
    'laisse à relire un fournisseur de l’infra : %s',
    (branch) => {
      expect(merged(branch, [update(minor, '5.29.0', '5.30.0')])).toBe(false);
    },
  );
});
