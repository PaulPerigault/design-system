// Mots bruts d'une ligne de commande, pour le hook des agents Kiro (#176) : retrait des
// guillemets, détection des substitutions et des motifs que le shell développerait.

const EXPANSION = /`|\$(?!\?)/;
// Joker, classe ou accolade hors guillemets et non échappé : le shell en ferait d'autres mots.
// `$?` (code de retour) n'en est pas un.
const GLOB = /[*[\]{}]|(?<!\$)\?/;
const QUOTED = /^['"\\]/;
// Morceaux d'un mot brut : groupe '…', groupe "…", caractère échappé, suite de caractères nus.
const PIECE = /'[^']*'|"(?:\\.|[^"\\])*"|\\.|[^'"\\]+/gy;

/** Mot tel que le programme le reçoit : guillemets et échappements retirés. */
export const unquote = (raw: string): string =>
  raw.replace(
    /'([^']*)'|"((?:\\.|[^"\\])*)"|\\(.)/g,
    (_: string, single?: string, double?: string, escaped?: string) =>
      single ?? double?.replace(/\\(.)/g, '$1') ?? escaped ?? '',
  );

/** Vrai si le mot brut `raw` contient `$` ou un accent grave hors d'un groupe '…' de ce mot.
 * Entre guillemets doubles, `$` et l'accent grave restent refusés, même échappés. */
export function expands(raw: string): boolean {
  const pieces = raw.match(PIECE) ?? [];
  if (pieces.join('') !== raw) return true;
  return pieces.some((piece) => !piece.startsWith("'") && EXPANSION.test(piece));
}

/** Vrai si le mot brut `raw` contient un joker, une classe ou une accolade hors guillemets. */
// Joker, classe ou accolade : non citées, le hook les refuse ; citées, seuls grep et rg (motifs).
export const PATTERN = /[*[\]{}]|(?<!\$)\?/;
// Repli de casse des systèmes de fichiers (`ſ` vaut `s`) : un nom non ASCII est ambigu.
export const NON_ASCII = /[^\t -~]/;
// Route dynamique d'Astro (`[id].astro`) : un nom de fichier, pas une classe de joker.
export const ROUTE = /^[\w./-]*\[(?:\.\.\.)?\w+\]\.astro$/;

export function globs(raw: string): boolean {
  if (ROUTE.test(raw)) return false;
  const pieces = raw.match(PIECE) ?? [];
  return pieces.some((piece) => !QUOTED.test(piece) && GLOB.test(piece));
}
