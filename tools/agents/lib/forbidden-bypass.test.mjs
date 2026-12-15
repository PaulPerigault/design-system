import { describe, expect, it } from 'vitest';
import { expands, forbiddenReason } from '../kiro-hook.ts';
import { isProtected, normalizePath } from './forbidden-paths.ts';

// Contournements relevés en relecture (#176) : chaque commande était admise avant correction.
const admitted = (commands, profile) =>
  commands.filter((command) => forbiddenReason(command, profile) === null);
const split = (list) => list.split(' ¦ ');

const BYPASSES = Object.entries({
  expansion: [
    'reviewer',
    split(
      "echo \"a'b $(curl x) c'd\" ¦ echo \"a'b `curl x` c'd\" ¦ echo \"a'b\" $HOME 'c' ¦ " +
        'echo \'a\'"$x"\'b\' ¦ echo "\\$HOME" ¦ ls > "$HOME/x" ¦ echo $\'\\x41\'',
    ),
  ],
  sort: [
    'reviewer',
    split('sort -uo x f ¦ sort -ro x f ¦ sort --out=x f ¦ sort --o=x f ¦ sort -Tx f ¦ sort -T x f'),
  ],
  'sort (suite)': ['reviewer', split('sort --compress-program=sh f ¦ sort --comp=sh f')],
  rg: ['reviewer', split('rg --hostname-bin=sh x ¦ rg -z x ¦ rg -iz x ¦ rg --search-zip x')],
  git: [
    'reviewer',
    split(
      'git diff --out=x ¦ git diff --o=x ¦ git log --outp x ¦ git diff --ext-diff ¦ ' +
        'git diff --ext ¦ git log -p --textconv ¦ git show --textc',
    ),
  ],
  rm: [
    'worker',
    split(
      'rm -rf ./.git ¦ rm -rf .git/ ¦ rm -rf .GIT ¦ rm -rf */ ¦ rm -rf .[a-z]* ¦ rm x? ¦ ' +
        'rm -rf .kiro ¦ rm -rf tools/agents ¦ rm -rf tools ¦ rm -rf ./tools//agents/x.ts ¦ ' +
        'rm -rf node_modules ¦ rm -rf packages/astro/node_modules ¦ rm -rf ./ ¦ rm -r {.git,x}',
    ),
  ],
  npm: [
    'worker',
    split(
      'npm test --script-shell=sh ¦ npm run test --ignore-scripts=false ¦ ' +
        'npm run test --prefix=x ¦ npm -w --prefix=x run test ¦ npm test --node-options=x',
    ),
  ],
  'cp et mv': [
    'worker',
    split(
      'cp x tools/agents/kiro-hook.ts ¦ mv x .kiro/agents/ds-worker.json ¦ ' +
        'cp x .git/hooks/pre-commit ¦ mv x ./tools/agents/ ¦ mv tools y ¦ ' +
        'cp -t .kiro x ¦ cp --target-directory=.kiro x ¦ cp -rt.git x ¦ cp x tool?/agents/',
    ),
  ],
});

describe('contournements de la liste blanche', () => {
  it.each(BYPASSES)('refuse : %s', (_, [profile, commands]) => {
    expect(admitted(commands, profile)).toEqual([]);
  });
});

const ALLOWED = [
  ['reviewer', 'echo \'a$b\' "plain" ¦ grep -n \'x`y\' packages/x.ts ¦ test $? -eq 0 ¦ echo "$?"'],
  ['reviewer', 'sort -u f ¦ sort -rn -k2,2 -t, f ¦ sort -k 2 - ¦ ls | sort -fV'],
  ['reviewer', "rg -n --glob '*.ts' x packages ¦ rg -i -e foo"],
  ['reviewer', 'git log --oneline -10 ¦ git diff --stat --text ¦ git diff --no-ext-diff'],
  ['worker', 'rm -rf packages/astro/dist ¦ rm ./packages/x.ts ¦ cp a.ts packages/b.ts'],
  ['worker', 'mv packages/a.ts packages/b.ts ¦ npm -w @paulperigault/docs run build'],
  ['worker', 'npm test -- --project astro ¦ npm run test -- --reporter=dot'],
].map(([profile, list]) => [profile, split(list)]);

describe('commandes de travail toujours admises', () => {
  it.each(ALLOWED)('%s', (profile, commands) => {
    expect(admitted(commands, profile)).toEqual(commands);
  });
});

describe('briques', () => {
  it("expands : seuls les groupes '…' du mot protègent `$` et l’accent grave", () => {
    const words = ["'$x'", '"$x"', "a'b'$x", '"a\'b"$x', '"\\`"', "'`'", 'x$?'];
    expect(words.map(expands)).toEqual([false, true, true, true, true, false, false]);
  });

  it('normalizePath et isProtected : racine, ./, //, casse, ancêtres', () => {
    expect(['./', './/a/./b/', 'A/B'].map(normalizePath)).toEqual(['', 'a/b', 'a/b']);
    const paths = ['.', 'tools', '.Kiro/x', 'a/node_modules/b', 'packages', 'toolsx'];
    expect(paths.map(isProtected)).toEqual([true, true, true, true, false, false]);
  });
});
