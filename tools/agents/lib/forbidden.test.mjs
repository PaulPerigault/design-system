import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { forbiddenReason } from '../kiro-hook.ts';
import { LEAD_TOOLS } from './lead-session.ts';
import { parseFrontMatter } from './task.ts';

const PROFILES = ['lead', 'worker', 'reviewer'];
const admittedFor = (commands, profile) =>
  commands.filter((command) => forbiddenReason(command, profile) === null);

// Une entrée par catégorie refusée (#176), commandes séparées par « ¦ », refusées pour tout profil.
const REFUSED = Object.entries({
  git: 'git commit -m "x" ¦ git push origin main ¦ git checkout -b x ¦ git -C .. log ¦ git diff --output=x',
  réseau:
    'curl https://example.org ¦ wget x ¦ nc -l 80 ¦ ssh h ¦ gh pr view 1 ¦ npx playwright install',
  publication:
    'npm publish ¦ npm publish --dry-run ¦ npm -w x publish ¦ npm pack ¦ npx npm publish',
  'suppression hors dossier':
    'rm -rf ../../x ¦ rm -rf /tmp/x ¦ rm -rf ~/x ¦ rm -rf . ¦ cd ..; rm x',
  interpréteur: 'node -e "1" ¦ node --input-type=module -e "1" ¦ python3 - ¦ bash -c ls ¦ node',
  dépendances: 'npm install left-pad ¦ npm i -D x ¦ npm ci ¦ npx --yes cowsay ¦ npm run prepare',
  shell:
    'echo $HOME ¦ cat `ls` ¦ ls $(pwd) ¦ ls > x ¦ cat < x ¦ ls & ¦ (ls) ¦ xargs rm ¦ sed -n 1p x',
  secrets: 'cat .npmrc ¦ cat apps/docs/.env ¦ cat /Users/x/.aws/credentials ¦ head id_rsa',
}).map(([category, commands]) => [category, commands.split(' ¦ ')]);

const WORK = [
  'npm run verify',
  'npm -w @paulperigault/docs run build 2>&1 | tail -20',
  'git status --short | head -30; git log --oneline -10; ls tasks | grep -i T8 2>/dev/null',
  "grep -n 'process.env' packages/mcp/src/errors.ts | wc -l",
  'node packages/create/bin/pp-create.mjs diff stack --from packages/astro; test $? -eq 2',
];

describe('liste blanche', () => {
  it.each(REFUSED)('refuse, pour tout profil : %s', (_, commands) => {
    for (const profile of PROFILES) expect(admittedFor(commands, profile), profile).toEqual([]);
  });

  it('refuse une commande inconnue en la nommant, admet les commandes de travail', () => {
    expect(forbiddenReason('frobnicate --all')).toBe('commande hors liste blanche (frobnicate)');
    for (const profile of PROFILES) expect(admittedFor(WORK, profile), profile).toEqual(WORK);
  });

  it('écriture de fichiers : ds-worker seul ; dispatcher et journaux de lot : ds-lead seul', () => {
    const rm = 'rm packages/astro/src/tmp.ts';
    const batch = 'node tools/agents/batch.ts --lot L8 --escalate > docs/lots/.batch.log 2>&1';
    expect(PROFILES.filter((profile) => admittedFor([rm], profile).length)).toEqual(['worker']);
    expect(PROFILES.filter((profile) => admittedFor([batch], profile).length)).toEqual(['lead']);
  });
});

// Commandes d'acceptation des tâches existantes : admises pour ds-worker, qui les relance. Trois
// `node -e`, une boucle `for` et un `[id].astro` non cité sont refusés à dessein (interpréteur,
// variable, motif du shell) : le dispatcher les exécute lui-même, hors hook (acceptance.ts).
const REFUSED_BY_DESIGN = /^node -e |^for f in | \S*\[id\]\.astro /;
const acceptance = readdirSync('tasks')
  .map((file) => /^---\n([\s\S]*?)\n---/.exec(readFileSync(`tasks/${file}`, 'utf8'))?.[1] ?? '')
  .flatMap((front) => [parseFrontMatter(front).acceptance ?? []].flat());

it('commandes d’acceptation des tâches existantes admises, sauf les refus documentés', () => {
  expect(acceptance.length).toBeGreaterThan(100);
  const refused = acceptance.filter((command) => !admittedFor([command], 'worker').length);
  expect(refused.filter((command) => !REFUSED_BY_DESIGN.test(command))).toEqual([]);
});

// Règles `permissions` des agents : chaque motif shell autorisé (joker remplacé par un exemple)
// est admis par le hook du profil, chaque motif refusé est refusé ; outils approuvés alignés.
const fill = (glob) =>
  glob
    .replaceAll(' * ', ' @paulperigault/docs ')
    .replaceAll('/*/', '/astro/')
    .replace(/\/\*$/, '/x.mjs')
    .replace(/\*$/, '')
    .trim();
const agents = PROFILES.map((profile) => {
  const agent = JSON.parse(readFileSync(`.kiro/agents/ds-${profile}.json`, 'utf8'));
  const shell = (effect) =>
    agent.permissions.rules
      .filter((rule) => rule.capability === 'shell' && rule.effect === effect)
      .flatMap((rule) => rule.match.map(fill));
  return { profile, agent, allow: shell('allow'), deny: shell('deny') };
});

describe('.kiro/agents/*.json alignés sur la liste blanche', () => {
  it.each(agents)('ds-$profile', ({ profile, agent, allow, deny }) => {
    expect(agent.hooks[0].action.command).toBe(`node tools/agents/kiro-hook.ts ${profile}`);
    expect(admittedFor(allow, profile)).toEqual(allow);
    expect(admittedFor(deny, profile)).toEqual([]);
  });

  it('LEAD_TOOLS = outils de ds-lead.json', () => {
    expect(LEAD_TOOLS).toEqual(agents[0].agent.tools);
  });
});

describe('hook lancé par Node', () => {
  const run = (event, profile = 'worker') =>
    spawnSync('node', ['tools/agents/kiro-hook.ts', profile], {
      input: typeof event === 'string' ? event : JSON.stringify(event),
      encoding: 'utf8',
    });

  it('bloque une commande hors liste (code 2, raison sur stderr), lit seulement `command`', () => {
    const blocked = run({ tool_input: { command: 'git push' } });
    expect([blocked.status, blocked.stderr]).toEqual([
      2,
      expect.stringMatching(/liste blanche \(git\)/),
    ]);
    const input = { command: 'npm test', description: 'Run curl tests', cwd: '/Users/x' };
    expect(run({ cwd: '/Users/x/dev/ds-wt/T1.01', tool_input: input }).status).toBe(0);
  });

  it('refuse un événement sans commande lisible ; profil inconnu = reviewer', () => {
    const events = [{ tool: { args: ['git', 'push'] } }, 'pas du json', { command: 'git push' }];
    expect(events.map((event) => run(event).status)).toEqual([2, 2, 2]);
    expect(run({ tool_input: { command: 'rm x' } }, 'inconnu').status).toBe(2);
  });
});
