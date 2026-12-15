// Scripts `node` admis (#176, #426) : options bornées par script, sinon aucune.
// Écrivent sous un chemin d'argument : apps/docs/scripts markdown, typography, link-terms et
// headers (`--dist` borné à apps/docs/dist, `--deploy` refusé), tokens/scripts/build.ts
// (`--out-dir` refusé), pp-create (`--out` et `--force` refusés ; `create`, `add`, `eject`
// seulement avec `--dry-run`). Refusés aussi : check-links `--external` (réseau) et
// packages/mcp/bin/cli.ts (module sans point d'entrée, lancé par pp-mcp.ts).

import { only, parseWords, valued, word } from './forbidden-options.ts';
import type { Check, Spec } from './forbidden-options.ts';
import { normalizePath } from './forbidden-paths.ts';

type ArgsRule = (args: string[]) => boolean;

const NODE_SCRIPT =
  /^(?:tools\/checks\/|apps\/docs\/scripts\/|packages\/[\w-]+\/(?:bin|scripts|src)\/)[\w./-]+\.(?:mjs|js|ts)$/;
const LEAD_NODE = /^tools\/agents\/(?:run|batch|review|integrate)\.ts$/;
const DIST = /^apps\/docs\/dist(?:\/|$)/;
const MATRIX = /^(?:pr|full)$/;

const inDist: Check = (value) => DIST.test(normalizePath(value));

const GUARD_VALUES = '--config --tokens --max --ext --roots --extensions --allow --disable';
const GUARDS: Spec = {
  flags: ['--help'],
  values: valued([...GUARD_VALUES.split(' '), '--maxKb', '--budgets']),
  positional: word,
};
const CREATE: Spec = {
  flags: ['--dry-run', '--client', '--help', '-h', '--version', '-v'],
  values: valued(['--from', '--accent-hue', '--font-stack']),
  positional: word,
};
const READ_ONLY_CREATE = ['--dry-run', '--help', '-h', '--version', '-v'];

// pp-create : `diff`, l'aide et la version lisent ; une autre commande exige `--dry-run`.
const createSafe: ArgsRule = (args) => {
  const positionals = parseWords(args, CREATE);
  const reads = positionals?.[0] === 'diff' || args.some((arg) => READ_ONLY_CREATE.includes(arg));
  return positionals !== null && reads;
};

const RULES: readonly [RegExp, ArgsRule][] = [
  [
    /^apps\/docs\/scripts\/(?:markdown|typography|link-terms|headers)\.mjs$/,
    only({ values: valued(['--dist'], inDist) }),
  ],
  [
    /^tools\/checks\/check-(?:links|typography)\.mjs$/,
    only({ values: valued(['--dist', '--block']) }),
  ],
  [/^tools\/checks\/check-readability\.mjs$/, only({ flags: ['--strict'] })],
  [/^tools\/checks\/visual-projects\.mjs$/, only({ positional: (value) => MATRIX.test(value) })],
  [
    /^packages\/(?:css\/scripts\/fallback-metrics\.mjs|mcp\/scripts\/build-data\.(?:mjs|ts)|tokens\/scripts\/build\.ts)$/,
    only({ flags: ['--check'] }),
  ],
  [/^packages\/mcp\/bin\/pp-mcp\.(?:mjs|ts)$/, only({ flags: ['--self-test'] })],
  [/^packages\/mcp\/bin\/cli\.ts$/, () => false],
  [/^packages\/guards\/(?:bin\/pp-guards\.mjs|src\/infrastructure\/bin\.ts)$/, only(GUARDS)],
  [
    /^packages\/guards\/src\/(?:check-tokens\.mjs|infrastructure\/check-tokens\.ts)$/,
    only({ values: valued(['--tokens']), positional: word }),
  ],
  [/^packages\/create\/(?:bin\/pp-create\.mjs|src\/infrastructure\/bin\.ts)$/, createSafe],
];

/** Vrai si `node <script> <args…>` reste dans la règle du script (aucun argument par défaut). */
export function nodeArgsSafe(script: string, args: string[]): boolean {
  const rule = RULES.find(([pattern]) => pattern.test(script))?.[1];
  return rule === undefined ? args.length === 0 : rule(args);
}

/** Arguments de `node` : `--test <scripts…>`, ou un script du dépôt et ses arguments bornés. */
export const nodeSafe = (args: string[], profile: string): boolean => {
  const lead = (script: string): boolean => profile === 'lead' && LEAD_NODE.test(script);
  if (args[0] === '--test') {
    const scripts = args.slice(1);
    return scripts.length > 0 && scripts.every((s) => NODE_SCRIPT.test(s) || lead(s));
  }
  const [script = '', ...rest] = args;
  return lead(script) || (NODE_SCRIPT.test(script) && nodeArgsSafe(script, rest));
};
