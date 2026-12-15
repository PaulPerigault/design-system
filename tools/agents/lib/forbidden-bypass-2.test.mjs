import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { forbiddenReason } from '../kiro-hook.ts';

// Contournements du profil worker relevés en seconde relecture (#176) : chaque commande était
// admise avant correction ; une ligne par commande pour reproduire le cas.
const BYPASSES = Object.entries({
  cd: [
    'cd tools && rm -r agents',
    'cd .git && rm -rf hooks',
    'cd .kiro; mv agents x',
    'cd tools/agents; cp /dev/null kiro-hook.ts',
  ],
  'motifs et chemins dans le mot': [
    'cat {/etc/passwd,x}',
    'cat a/{..,b}/x',
    'grep -f/etc/passwd x',
    'cat {.env,a}',
    'cat .e[n]v',
    'cat .en?',
    "cat '.e[n]v'",
    'grep -f.env x',
    'grep -f../x y',
  ],
  'lecture récursive': [
    'grep -r password .',
    'grep -R x',
    'grep -rn x packages',
    'grep --recursive x',
    'grep --recur x',
    'rg -u x',
    'rg -uu x',
    'rg -nu x',
    'rg --hidden x',
    'rg --no-ignore x',
    'rg --no-ignore-vcs x',
    'rg -. x',
    'grep -d recurse x',
  ],
  npx: [
    'npx prettier --write tools/agents/kiro-hook.ts',
    'npx prettier -w tools',
    'npx eslint --fix .kiro/agents/ds-worker.json',
    'npx eslint --config x.mjs packages',
    'npx eslint -c x.mjs packages',
    'npx eslint --plugin x packages',
    'npx eslint --rulesdir x packages',
    'npx vitest run --root packages',
    'npx vitest run -c x.ts',
    'npx prettier --config=x packages',
    'npx eslint --fix',
    "npx prettier --write '**/kiro-hook.ts'",
  ],
  mkdir: ['mkdir .git/hooks', 'mkdir -p tools/agents/x', 'mkdir .kiro/x', 'mkdir {a,.git}'],
}).flatMap(([category, commands]) => commands.map((command) => [category, command]));

describe('contournements du profil worker (seconde relecture)', () => {
  it.each(BYPASSES)('refuse (%s) : %s', (_, command) => {
    expect(forbiddenReason(command, 'worker')).not.toBeNull();
  });
});

const ALLOWED = [
  'npx prettier --write packages/astro/src/x.ts',
  'npx eslint --fix packages',
  'npx prettier --check .',
  'npx vitest run --project astro',
  'node --test tools/checks/a.mjs',
  'node packages/create/bin/pp-create.mjs diff stack --from packages/astro',
  'mkdir -p packages/astro/src/x',
  'grep -n x packages/astro/src/x.ts',
  "grep -n 'a.*b' packages/x.ts",
  'rg -n x packages',
];

describe('commandes de travail toujours admises (seconde relecture)', () => {
  it.each(ALLOWED)('%s', (command) => {
    expect(forbiddenReason(command, 'worker')).toBeNull();
  });
});

// Relevé non reproduit : après le script, `--import` ou `--require` vont au script (process.argv),
// pas à Node ; depuis #426, seules les options nommées pour le script passent (`--check`…).
it('node : une option après le script est un argument du script', () => {
  const script = 'process.stdout.write(JSON.stringify([process.execArgv, process.argv.slice(2)]))';
  const run = spawnSync('node', ['-', '--import=./absent.mjs'], {
    input: script,
    encoding: 'utf8',
  });
  expect([run.status, JSON.parse(run.stdout)]).toEqual([0, [[], ['--import=./absent.mjs']]]);
  expect(forbiddenReason('node tools/checks/size.mjs --import=./x.mjs', 'worker')).not.toBeNull();
  expect(forbiddenReason('node packages/tokens/scripts/build.ts --check', 'worker')).toBeNull();
});
