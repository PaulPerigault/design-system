// Liste blanche des commandes shell des agents Kiro (#176) : un segment de commande (découpé par
// kiro-hook.ts) n'est admis que si son programme et ses arguments sont nommés ici pour le profil ;
// tout le reste est refusé. Les règles `permissions` de .kiro/agents/*.json y sont alignées (test).
// Défense en profondeur : le contrôle de propriété du dispatcher reste la garantie finale.

export type Profile = 'lead' | 'worker' | 'reviewer';
export const PROFILES: readonly Profile[] = ['lead', 'worker', 'reviewer'];

/** Segment d'une ligne de commande : mots sans guillemets, cibles des redirections `>`. */
export interface Segment {
  words: string[];
  targets: string[];
}

type Rule = (args: string[], profile: Profile) => boolean;

const ENV_PREFIX = /^(?:PP_[A-Z0-9_]+|CI)=[\w.-]*$/;
const OUTSIDE = /(?:^|=)(?:\/(?!dev\/null$)|~)|(?:^|\/)\.\.(?:\/|$)/;
const SENSITIVE = /\.npmrc|(?:^|[/=])\.env|\.secrets|id_rsa|\.aws|\.ssh/;
const LEAD_LOG = /^docs\/lots\/[\w.-]+$/;
const GIT_READ = /^(?:status|diff|log|show|ls-files|rev-parse|blame|for-each-ref)$/;
const GIT_OPTION = /^(?:--output|-O|--open-files)/;
const WORKSPACE = /^(?:-w|--workspace)$/;
const SCRIPT =
  /^(?:test|lint|format(?::check)?|build(?::data)?|verify|guard|registry|e2e|proofs|measure|check(?::[\w:-]+)?|(?:audit|benchmark):[\w-]+|(?:color|data):vectors)$/;
const LEAD_SCRIPT = /^agents:(?:run|batch)$/;
const NODE_SCRIPT =
  /^(?:tools\/checks\/|apps\/docs\/scripts\/|packages\/[\w-]+\/(?:bin|scripts|src)\/)[\w./-]+\.(?:mjs|js|ts)$/;
const LEAD_NODE = /^tools\/agents\/(?:run|batch|review|integrate)\.ts$/;
const NPX = /^(?:vitest|eslint|prettier|tsc)$/;
const NPX_SUB = new Map([
  ['playwright', /^test$/],
  ['astro', /^(?:check|build|sync)$/],
]);

const any: Rule = () => true;
function without(option: RegExp): Rule {
  return (args) => !args.some((arg) => option.test(arg));
}

// npm : `test` ou `run <script nommé>`, éventuellement après `-w <espace de travail>`.
const npm: Rule = (args, profile) => {
  const [verb, script = ''] = args.slice(WORKSPACE.test(args[0] ?? '') ? 2 : 0);
  if (verb === 'test') return true;
  const lead = profile === 'lead' && LEAD_SCRIPT.test(script);
  return verb === 'run' && (SCRIPT.test(script) || lead);
};

// node : un script du dépôt (aucune option sauf `--test`), jamais `-e`, `-p`, `--import`…
const node: Rule = (args, profile) => {
  const scripts = args[0] === '--test' ? args.slice(1) : args.slice(0, 1);
  const allowed = (script: string): boolean =>
    NODE_SCRIPT.test(script) || (profile === 'lead' && LEAD_NODE.test(script));
  return scripts.length > 0 && scripts.every(allowed);
};

const npx: Rule = ([tool = '', sub = '']) =>
  NPX.test(tool) || (NPX_SUB.get(tool)?.test(sub) ?? false);
const git: Rule = (args, profile) =>
  GIT_READ.test(args[0] ?? '') && without(GIT_OPTION)(args, profile);

const READERS = 'ls cat head tail grep wc cut tr diff echo pwd test cd sleep'.split(' ');
const READ: [string, Rule][] = [
  ...READERS.map((name): [string, Rule] => [name, any]),
  ['rg', without(/^--pre/)],
  ['find', without(/^-(?:exec|execdir|ok|okdir|delete|fprint0?|fprintf|fls)$/)],
  ['sort', without(/^(?:-o|--output)/)],
  ['git', git],
  ['npm', npm],
  ['npx', npx],
  ['node', node],
];
const WRITE: [string, Rule][] = [
  ...['mkdir', 'mv', 'cp'].map((name): [string, Rule] => [name, any]),
  ['rm', without(/^(?:\.\/?|\*|\.git\b.*)$/)],
];
const READ_RULES = new Map(READ);
const WRITE_RULES = new Map([...READ, ...WRITE]);

const pathReason = (words: string[]): string | null => {
  if (words.some((word) => OUTSIDE.test(word))) return 'chemin hors du worktree';
  return words.some((word) => SENSITIVE.test(word)) ? 'fichier sensible' : null;
};

const writable = (target: string, profile: Profile): boolean =>
  target === '/dev/null' || (profile === 'lead' && LEAD_LOG.test(target));

// Programme et arguments, après les affectations `PP_*=…` ou `CI=…` en tête.
const commandOf = (words: string[]): string[] => {
  const start = words.findIndex((word) => !ENV_PREFIX.test(word));
  return start < 0 ? [] : words.slice(start);
};

/** Raison du refus du segment pour `profile`, ou `null` s'il est admis. */
export function segmentReason({ words, targets }: Segment, profile: Profile): string | null {
  const reason = pathReason(words);
  if (reason) return reason;
  if (!targets.every((target) => writable(target, profile))) return 'redirection refusée';
  const [command, ...args] = commandOf(words);
  if (command === undefined) return words.length > 0 ? 'commande absente' : null;
  const rule = (profile === 'worker' ? WRITE_RULES : READ_RULES).get(command);
  return rule?.(args, profile) ? null : `commande hors liste blanche (${command})`;
}
