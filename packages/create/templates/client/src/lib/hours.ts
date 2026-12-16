// Horaires schema.org (`Mo-Fr 09:00-18:00`) en texte français pour la page contact. Logique pure.
const DAYS: Readonly<Record<string, string>> = {
  Mo: 'lundi',
  Tu: 'mardi',
  We: 'mercredi',
  Th: 'jeudi',
  Fr: 'vendredi',
  Sa: 'samedi',
  Su: 'dimanche',
};

export interface Slot {
  days: string;
  time: string;
}

const RULE =
  /^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?\s+(\d{2}):(\d{2})-(\d{2}):(\d{2})$/;

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** `09:00` → « 9 h », `09:30` → « 9 h 30 ». */
const hour = (hh: string, mm: string): string =>
  mm === '00' ? `${Number(hh)} h` : `${Number(hh)} h ${mm}`;

const dayName = (code: string | undefined): string => DAYS[code ?? ''] ?? '';

/** « Mardi » ou « Mardi au vendredi ». */
const daysLabel = (from: string | undefined, to: string | undefined): string =>
  to === undefined ? capital(dayName(from)) : `${capital(dayName(from))} au ${dayName(to)}`;

/** Une règle `Mo-Fr 09:00-18:00` en plage lisible ; `null` si la règle n'a pas ce format. */
export function slotOf(rule: string): Slot | null {
  const match = RULE.exec(rule.trim());
  if (!match) return null;
  const [, from, to, h1 = '', m1 = '', h2 = '', m2 = ''] = match;
  return { days: daysLabel(from, to), time: `${hour(h1, m1)} à ${hour(h2, m2)}` };
}

/** Plages lisibles des règles reconnues, dans l'ordre ; une règle illisible est ignorée. */
export const slotsOf = (rules: readonly string[] = []): Slot[] =>
  rules.flatMap((rule) => slotOf(rule) ?? []);
