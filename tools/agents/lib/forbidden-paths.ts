// Commandes d'écriture de ds-worker (rm, cp, mv, #176) : aucun motif d'expansion du shell, aucune
// cible protégée (dépôt git, configuration des agents, outillage, dépendances), ni un dossier qui
// en contient une (`.`, `tools`). Chemins normalisés (`./`, `//`, `/` final) et comparés en
// minuscules : le système de fichiers de macOS ignore la casse par défaut.

type ArgsRule = (args: string[]) => boolean;

const PROTECTED_ROOTS = ['tools'];
const PROTECTED_ANYWHERE = new Set([
  '.git',
  '.kiro',
  '.claude',
  '.github',
  '.agents',
  'node_modules',
]);
// Joker, classe ou accolade : le shell en ferait d'autres chemins que ceux qu'on lit ici.
const PATTERN = /[*?[\]{}]/;
// cp et mv : dossier cible en option (`-t`, `--target-directory`), valeur collée ou non.
const TARGET_OPTION = /^-[^-]*t|^--t/;

/** Chemin relatif normalisé, en minuscules ; chaîne vide pour la racine du worktree. */
export function normalizePath(word: string): string {
  return word
    .toLowerCase()
    .split('/')
    .filter((part) => part !== '' && part !== '.')
    .join('/');
}

/** Vrai si `word` désigne un chemin protégé, un chemin dessous, ou un dossier qui en contient un. */
export function isProtected(word: string): boolean {
  const path = normalizePath(word);
  const parts = path.split('/');
  if (path === '' || parts.some((part) => PROTECTED_ANYWHERE.has(part))) return true;
  return PROTECTED_ROOTS.some((root) => parts[0] === root);
}

const pathsSafe = (args: string[], option: RegExp | null): boolean =>
  args.every((arg) => {
    if (PATTERN.test(arg)) return false;
    if (arg.startsWith('-')) return option === null || !option.test(arg);
    return !isProtected(arg);
  });

export const rmSafe: ArgsRule = (args) => pathsSafe(args, null);
export const copySafe: ArgsRule = (args) => pathsSafe(args, TARGET_OPTION);
export const mkdirSafe: ArgsRule = rmSafe;

// npx : options en liste blanche par outil (toute option de sortie, de configuration ou
// d'extension est refusée), sauf la configuration Playwright de la documentation ; en écriture
// (`--write`, `--fix`, `-w`), au moins un chemin nommé et aucun chemin protégé.
const NPX_OPTIONS = new Map([
  ['vitest', /^(?:--project|--run)(?:=[\w.-]+)?$/],
  ['eslint', /^(?:--fix|--no-warn-ignored|--max-warnings(?:=\d+)?)$/],
  ['prettier', /^(?:--check|--write|--list-different|-l)$/],
  ['tsc', /^(?:-p|--project|--noEmit)$/],
  ['playwright', /^(?:--project(?:=[\w.-]+)?|--update-snapshots|-c)$/],
]);
const NPX_WRITE = /^(?:--write|--fix|-w)(?:=|$)/;
const PLAYWRIGHT_CONFIG = ['-c', 'apps/docs/playwright.config.ts'];

// tsc émet à côté des sources sans `--noEmit`.
const optionsSafe = (tool: string, args: string[]): boolean =>
  (tool !== 'tsc' || args.includes('--noEmit')) &&
  args.every((arg, index) => {
    if (!arg.startsWith('-')) return args[index - 1] !== '-c' || arg === PLAYWRIGHT_CONFIG[1];
    return NPX_OPTIONS.get(tool)?.test(arg) ?? false;
  });

const writeSafe = (args: string[]): boolean => {
  if (!args.some((arg) => NPX_WRITE.test(arg))) return true;
  const paths = args.filter((arg) => !arg.startsWith('-'));
  return paths.length > 0 && pathsSafe(paths, null);
};

/** Arguments de `npx <tool>` (outil exclu) : options, configuration et écriture bornées. */
export const npxSafe = (tool: string, args: string[]): boolean =>
  optionsSafe(tool, args) && writeSafe(args);
