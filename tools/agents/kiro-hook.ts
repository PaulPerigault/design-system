// Hook PreToolUse des agents Kiro (trigger PreToolUse, matcher shell) : lit l'événement sur
// stdin, en extrait la commande (`tool_input.command`), la découpe en segments et refuse (code 2)
// tout segment hors de la liste blanche du profil (lib/forbidden.ts). Profil : premier argument
// (`lead`, `worker`, `reviewer`), le plus strict (`reviewer`) par défaut. Si DS_HOOK_LOG est
// défini (chemin hors du worktree, posé par le dispatcher), l'événement y est ajouté pour audit.
import { appendFileSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { PROFILES, segmentReason } from './lib/forbidden.ts';
import type { Profile, Segment } from './lib/forbidden.ts';

const BLOCK = 2;
const INPUT_KEYS = ['tool_input', 'toolInput', 'input', 'arguments'];
// Jeton shell : opérateur (groupe 1) ou mot, guillemets et échappements compris (groupe 2).
const TOKEN =
  /[ \t]*(?:(&&|\|\||[0-9]?>>|[0-9]?>&[0-9]|[0-9&]?>|<|[;|&\n()])|((?:'[^']*'|"(?:\\.|[^"\\])*"|\\.|[^\s'"\\;|&<>()])+))[ \t]*/y;
const SEPARATOR = /^(?:&&|\|\||[;|\n])$/;
const FD_COPY = /^[0-9]?>&[0-9]$/;
const REDIRECT = /^[0-9&]?>>?$/;
const EXPANSION = /`|\$(?!\?)/;
// Morceaux d'un mot brut : groupe '…', groupe "…", caractère échappé, suite de caractères nus.
const PIECE = /'[^']*'|"(?:\\.|[^"\\])*"|\\.|[^'"\\]+/gy;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Commande d'un événement JSON (`<entrée de l'outil>.command`, sinon `command`), ou `null`. */
export function commandText(raw: string): string | null {
  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(event)) return null;
  const key = INPUT_KEYS.find((name) => isRecord(event[name]));
  const input = key === undefined ? event : event[key];
  return isRecord(input) && typeof input.command === 'string' ? input.command : null;
}

const newSegment = (): Segment => ({ words: [], targets: [] });
const unquote = (raw: string): string =>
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
const EXPANSION_REASON = 'substitution ou variable shell';

const redirect = (current: Segment, text: string): string | null => {
  const target = TOKEN.exec(text)?.[2];
  if (target === undefined) return 'redirection sans cible';
  if (expands(target)) return EXPANSION_REASON;
  current.targets.push(unquote(target));
  return null;
};

const pushWord = (current: Segment, raw: string): string | null => {
  if (expands(raw)) return EXPANSION_REASON;
  current.words.push(unquote(raw));
  return null;
};

/** Range un jeton (opérateur `op` ou mot `word`) dans `result` ; raison de refus ou `null`. */
function place(result: Segment[], [, op = '', word]: RegExpExecArray, text: string): string | null {
  const current = result.at(-1) ?? newSegment();
  if (word !== undefined) return pushWord(current, word);
  if (SEPARATOR.test(op)) result.push(newSegment());
  else if (REDIRECT.test(op)) return redirect(current, text);
  else if (!FD_COPY.test(op)) return `opérateur shell refusé (${op})`;
  return null;
}

/** Segments de `text` (séparés par `;`, `&&`, `||`, `|`, saut de ligne), ou raison du refus. */
export function segments(text: string): Segment[] | string {
  const result = [newSegment()];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const match = TOKEN.exec(text);
    const reason = match ? place(result, match, text) : 'syntaxe shell non reconnue';
    if (reason) return reason;
  }
  return result;
}

/** Raison du refus de la commande `text` pour `profile`, ou `null` si elle est admise. */
export function forbiddenReason(text: string, profile: Profile = 'reviewer'): string | null {
  const parts = segments(text);
  if (typeof parts === 'string') return parts;
  const reasons = parts.map((part) => segmentReason(part, profile));
  return reasons.find((reason) => reason !== null) ?? null;
}

/** Raison du refus d'un événement brut ; un événement sans commande lisible est refusé. */
export function hookReason(raw: string, profile: Profile): string | null {
  const command = commandText(raw);
  return command === null ? 'événement sans commande lisible' : forbiddenReason(command, profile);
}

if (import.meta.main) {
  const raw = readFileSync(0, 'utf8');
  const profile = PROFILES.find((name) => name === process.argv[2]) ?? 'reviewer';
  const reason = hookReason(raw, profile);
  if (process.env.DS_HOOK_LOG) {
    const entry = { at: new Date().toISOString(), profile, reason, raw };
    appendFileSync(process.env.DS_HOOK_LOG, `${JSON.stringify(entry)}\n`);
  }
  if (reason) {
    process.stderr.write(`Commande refusée par le design system : ${reason}. Voir AGENTS.md.\n`);
    process.exit(BLOCK);
  }
}
