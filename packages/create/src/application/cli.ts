import { parseArgs } from 'node:util';
import { parseErrorMessage } from '../domain/parse-error.ts';
import { loadTemplate } from './load-template.ts';
import type { CreateIo, ThemeBuilder } from './ports.ts';
import { DEFAULT_OUT } from './commands/eject.ts';
import { COMMANDS, invalidCall, resolveCommand } from './commands/table.ts';
import type { CommandName } from './commands/table.ts';
import { runCommand } from './run-command.ts';

const CODE_OK = 0;
const CODE_USAGE = 2;

const OPTIONS = {
  'dry-run': { type: 'boolean' },
  force: { type: 'boolean' },
  client: { type: 'boolean' },
  strict: { type: 'boolean' },
  from: { type: 'string' },
  out: { type: 'string' },
  'accent-hue': { type: 'string' },
  'font-stack': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
} as const;

export const USAGE = [
  'usage : pp-create <commande> [options]',
  '  create <dossier>   site Astro minimal ; refuse un dossier non vide',
  '  add <élément>      ajoute @paulperigault/astro aux dépendances, affiche l’import',
  '  eject <élément>    copie les sources dans le projet et les inscrit au verrou',
  '  diff <élément>     compare la copie éjectée au paquet installé',
  '  doctor <dossier>   vérifie un site généré (structure, contenu à compléter, CSP)',
  '  <dossier>          raccourci de create (npm create @paulperigault <dossier>)',
  'options :',
  '  --dry-run          liste les écritures sans rien écrire',
  '  --from <dossier>   paquet astro hors node_modules (add, eject, diff)',
  `  --out <dossier>    dossier cible d’eject (défaut : ${DEFAULT_OUT})`,
  '  --client           create : site de livraison (contenu, contact, légal, SEO, infra)',
  '  --strict           doctor : un avertissement vaut aussi un échec',
  '  --force            eject : écrase les copies et l’entrée du verrou',
  '  --accent-hue <deg> create : teinte d’accent du site (OKLCH, 0 à 360)',
  '  --font-stack <pile> create : pile de la police de texte du site',
  '  -h, --help         affiche cette aide',
  '  -v, --version      affiche la version',
  'exemple : npx @paulperigault/create eject stack',
].join('\n');

/** Message puis usage sur `io.err` ; rend le code d'usage. */
function usageError(io: CreateIo, message: string): number {
  io.err(`pp-create : ${message}`);
  io.err(USAGE);
  return CODE_USAGE;
}

/** Lance la commande ; seul `create` charge le gabarit. Une erreur levée par la commande vaut 2. */
function dispatch(
  { name, rest }: { name: CommandName; rest: string[] },
  values: {
    'dry-run'?: boolean | undefined;
    force?: boolean | undefined;
    client?: boolean | undefined;
    strict?: boolean | undefined;
  } & {
    from?: string | undefined;
    out?: string | undefined;
    'accent-hue'?: string | undefined;
    'font-stack'?: string | undefined;
  },
  {
    io,
    templatesRoot,
    theme,
  }: { io: CreateIo; templatesRoot: string; theme: ThemeBuilder | undefined },
): number {
  const template = name === 'create' ? loadTemplate(io, templatesRoot) : undefined;
  const { force, from, out } = values;
  const options = {
    positionals: rest,
    dryRun: values['dry-run'] === true,
    force,
    client: values.client,
    strict: values.strict,
    from,
    out,
    accentHue: values['accent-hue'],
    fontStack: values['font-stack'],
  };
  return runCommand(io, () => COMMANDS[name].run(options, { io, template, theme }));
}

export interface MainContext {
  io: CreateIo;
  templatesRoot: string;
  version: string;
  theme?: ThemeBuilder | undefined;
}

/** Point d'entrée de `pp-create` ; `argv` sans `node` ni le script. Rend le code de sortie. */
export function main(argv: string[], { io, templatesRoot, version, theme }: MainContext): number {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, strict: true, allowPositionals: true });
  } catch (error) {
    return usageError(io, parseErrorMessage(error));
  }
  const { values, positionals } = parsed;
  if (values.help || values.version) {
    io.out(values.help ? USAGE : version);
    return CODE_OK;
  }
  const command = resolveCommand(positionals);
  if ('error' in command) return usageError(io, command.error);
  const invalid = invalidCall(command.name, command.rest, values);
  if (invalid) return usageError(io, invalid);
  return dispatch(command, values, { io, templatesRoot, theme });
}
