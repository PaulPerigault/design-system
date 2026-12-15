// Options refusées des commandes de lecture de la liste blanche (#176) : celles qui écrivent un
// fichier, lancent un programme ou lisent une configuration. Liste blanche quand elle est courte
// (sort, npm), liste de refus sinon (git, rg), abréviations des options longues comprises.

type ArgsRule = (args: string[]) => boolean;

const WORKSPACE = /^(?:-w|--workspace)$/;
// sort : seules -b -f -n -r -u -V, et -k / -t (le reste du mot est leur valeur) ; `-` = stdin.
const SORT_OPTION = /^-(?:[bfnruV]+|[bfnruV]*[kt].*)?$/;
// rg : préprocesseur, binaire de nom d'hôte, décompression (programme externe), -z groupé ;
// fichiers cachés ou ignorés (-u, -., --hidden, --no-ignore…), où vivent les secrets.
const RG_OPTION =
  /^(?:--glob|--iglob|--ignore-file|--type-add|--files|-[^-]*g|--pre|--hostname-bin|--search-z|--hid|--no-ig|--unr|-[^-]*[z.u])/;
// grep : lecture récursive (-r, -R, -d recurse), qui atteint les secrets sans les nommer.
const GREP_SHORT = /^-[^-]*[rRd]/;
const GREP_LONG: readonly [string, number][] = [
  ['--recursive', '--rec'.length],
  ['--dereference-recursive', '--der'.length],
  ['--directories', '--di'.length],
];
const GIT_OPTION = /^(?:--output|-O|--open-files)/;
// Options longues de git qui écrivent ou lancent un programme, et longueur minimale d'abréviation.
const GIT_LONG: readonly [string, number][] = [
  ['--output', '--o'.length],
  ['--open-files-in-pager', '--op'.length],
  ['--ext-diff', '--e'.length],
  ['--textconv', '--textc'.length],
  ['--no-index', '--no-in'.length],
  ['--contents', '--con'.length],
];

/** Vrai si `arg` (avant `=`) est une abréviation d'au moins `min` caractères de `full`. */
export function abbreviates(arg: string, full: string, min: number): boolean {
  const name = arg.split('=')[0] ?? '';
  return name.length >= min && full.startsWith(name);
}

export const sortSafe: ArgsRule = (args) =>
  args.every((arg) => !arg.startsWith('-') || SORT_OPTION.test(arg));

export const rgSafe: ArgsRule = (args) => !args.some((arg) => RG_OPTION.test(arg));

export const grepSafe: ArgsRule = (args) =>
  !args.some(
    (arg) => GREP_SHORT.test(arg) || GREP_LONG.some(([full, min]) => abbreviates(arg, full, min)),
  );

export const gitSafe: ArgsRule = (args) =>
  !args.some(
    (arg) => GIT_OPTION.test(arg) || GIT_LONG.some(([full, min]) => abbreviates(arg, full, min)),
  );

// npm : aucune option avant `--` (`--script-shell`, `--prefix`, `--ignore-scripts`,
// `--node-options`…), sauf `-w <espace de travail>` en tête ; après `--`, elles vont au script.
// Après `--`, les arguments vont au script (sortie, écriture) : seul le profil lead en passe.
export const npmSafe = (args: string[], profile: string): boolean => {
  if (args.includes('--') && profile !== 'lead') return false;
  const end = args.includes('--') ? args.indexOf('--') : args.length;
  const start = WORKSPACE.test(args[0] ?? '') ? 1 : 0;
  return !args.slice(start, end).some((arg) => arg.startsWith('-'));
};
