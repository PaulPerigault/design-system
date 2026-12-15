import { describe, expect, it } from 'vitest';
import { forbiddenReason } from '../kiro-hook.ts';

// Contournements du profil worker relevés en troisième relecture (#176) : options de sortie des
// outils, arguments après `--`, casse des noms sensibles, globs de rg, lectures hors index.
const BYPASSES = Object.entries({
  'options de sortie de npx': [
    'npx vitest run --outputFile=tools/agents/x --reporter=json',
    'npx eslint --output-file .kiro/x packages',
    'npx eslint -o .kiro/x packages',
    'npx tsc --outDir tools/agents',
    'npx tsc --outFile .kiro/x',
    'npx astro build --outDir tools/agents',
    'npx playwright test -c apps/docs/playwright.config.ts --output=tools/agents',
    'npx playwright test -c evil.config.ts',
  ],
  'arguments après -- (worker)': [
    'npm run build -- --outDir tools/agents',
    'npm run test -- --outputFile=tools/agents/x',
    'npm run format -- --write tools',
  ],
  'noms sensibles, casse': [
    'cat .ENV',
    'cat .NPMRC',
    'wc -l .Npmrc',
    'grep --file=.NPMRC x',
    'cat .git/config',
  ],
  'globs de rg': ["rg -g '.e[n]v' x", "rg x -g '.*'", 'rg --iglob=.env x', 'rg --files'],
  'unicode, tsc, diff récursif, secrets': [
    'rm -r toolſ/agents',
    'cat .ſecrets',
    'npx tsc tools/agents/run.ts',
    'npx tsc -p tsconfig.json',
    'diff -r src .',
    'cat id_ed25519',
    'rm -r .agents',
    'npx vitest run -u',
  ],
  'lectures hors index': [
    'git diff --no-index a b',
    'git blame --contents x y',
    'find . -files0-from x',
  ],
}).flatMap(([group, list]) => list.map((command) => [group, command]));

const ADMITTED = [
  'npx vitest run --project astro',
  'npx tsc -p tsconfig.json --noEmit',
  'npx prettier --check apps/docs/src/pages/decisions/[id].astro',
  'npx playwright test -c apps/docs/playwright.config.ts --project=chromium',
  'git log --oneline -3 -- .github',
];

describe('options et lectures refusées au worker', () => {
  it.each(BYPASSES)('%s : %s', (_group, command) => {
    expect(forbiddenReason(command, 'worker')).not.toBeNull();
  });

  it.each(ADMITTED)('admise : %s', (command) => {
    expect(forbiddenReason(command, 'worker')).toBeNull();
  });

  it('le profil lead garde les arguments après --', () => {
    expect(forbiddenReason('npm run agents:batch -- --lot L3', 'lead')).toBeNull();
  });
});
