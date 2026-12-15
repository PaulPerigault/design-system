import { describe, expect, it } from 'vitest';
import { forbiddenReason } from '../kiro-hook.ts';

// Arguments des scripts `node` de la liste blanche (#426) : un refus par règle de forbidden-node.ts.
const REFUSED = Object.entries({
  'script sans règle : aucun argument': [
    'node tools/checks/check-size.mjs --out tools/agents',
    'node tools/checks/x.mjs --out tools/agents',
    'node packages/create/scripts/sync-versions.ts packages/create/templates',
  ],
  'docs/scripts : --dist hors de apps/docs/dist, --deploy': [
    'node apps/docs/scripts/markdown.mjs --dist tools/agents',
    'node apps/docs/scripts/typography.mjs --dist=apps/docs/src',
    'node apps/docs/scripts/link-terms.mjs --dist apps/docs/distx',
    'node apps/docs/scripts/headers.mjs --dist apps/docs/dist --deploy tools',
    'node apps/docs/scripts/markdown.mjs --dist',
  ],
  'tools/checks : réseau, option inconnue, valeur absente': [
    'node tools/checks/check-links.mjs --external',
    'node tools/checks/check-typography.mjs --dist=',
    'node tools/checks/check-readability.mjs --strict --fix',
    'node tools/checks/visual-projects.mjs tools',
  ],
  '--check seul': [
    'node packages/tokens/scripts/build.ts --out-dir tools/agents',
    'node packages/tokens/scripts/build.ts --accent-hue 120 --out-dir x',
    'node packages/mcp/scripts/build-data.ts --out x',
    'node packages/css/scripts/fallback-metrics.mjs --write',
  ],
  mcp: ['node packages/mcp/bin/cli.ts', 'node packages/mcp/bin/pp-mcp.ts --data x'],
  'pp-guards et check-tokens': [
    'node packages/guards/src/infrastructure/bin.ts all --out x',
    'node packages/guards/src/infrastructure/bin.ts all --config',
    'node packages/guards/src/infrastructure/check-tokens.ts --tokens --fix packages',
  ],
  'pp-create : écriture sans --dry-run': [
    'node packages/create/src/infrastructure/bin.ts create site',
    'node packages/create/src/infrastructure/bin.ts site',
    'node packages/create/src/infrastructure/bin.ts add stack --from packages/astro',
    'node packages/create/src/infrastructure/bin.ts eject stack --out tools --dry-run',
    'node packages/create/src/infrastructure/bin.ts eject stack --force --dry-run',
    'node packages/create/bin/pp-create.mjs diff stack -- --out x',
    'node packages/create/bin/pp-create.mjs --from diff create x',
  ],
}).flatMap(([group, list]) => list.map((command) => [group, command]));

const ADMITTED = [
  'node apps/docs/scripts/markdown.mjs --dist apps/docs/dist',
  'node apps/docs/scripts/headers.mjs --dist=./apps/docs/dist/',
  'node tools/checks/check-typography.mjs --dist=apps/docs/dist --block=kbd',
  'node tools/checks/visual-projects.mjs pr',
  'node packages/tokens/scripts/build.ts --check',
  'node packages/mcp/bin/pp-mcp.ts --self-test',
  'node packages/create/src/infrastructure/bin.ts eject stack --from packages/astro --dry-run',
  'node packages/create/src/infrastructure/bin.ts --version',
  'node packages/guards/src/infrastructure/bin.ts size --max 120 packages/guards',
];

describe('arguments des scripts node (#426)', () => {
  it.each(REFUSED)('%s : %s', (_group, command) => {
    for (const profile of ['lead', 'worker', 'reviewer']) {
      expect(forbiddenReason(command, profile), profile).not.toBeNull();
    }
  });

  it.each(ADMITTED)('admise : %s', (command) => {
    expect(forbiddenReason(command, 'worker')).toBeNull();
  });

  it('le dispatcher reste au profil lead, avec ses arguments', () => {
    const command = 'node tools/agents/run.ts tasks/T1.01-x.md --base lot/L1 --escalate';
    expect([forbiddenReason(command, 'lead'), forbiddenReason(command, 'worker')]).toEqual([
      null,
      expect.stringMatching(/liste blanche \(node\)/),
    ]);
  });
});
