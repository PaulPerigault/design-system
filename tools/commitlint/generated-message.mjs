// Dependabot écrit lui-même le titre (noms de paquets, groupe, dossiers) et recopie les notes de
// version, où une ligne « mot: » ou « #n » ouvre un pied de message. Ces trois longueurs ne sont pas
// contrôlées pour ses messages ; elles le restent pour tous les autres.
const DEPENDABOT_HEADER = /^chore\(deps(-dev)?\): bump /;
// Comme les règles intégrées qu'elles remplacent : fin de ligne CRLF admise, ligne avec URL épargnée.
const URL_LINE = /\bhttps?:\/\/\S+/;
const tooLong = (text, max) =>
  (text ?? '').split(/\r?\n/).some((line) => [...line].length > max && !URL_LINE.test(line));

const limit = (field, label) => (parsed, _when, max) => [
  DEPENDABOT_HEADER.test(parsed.header ?? '') || !tooLong(parsed[field], max),
  `${label} : ${max} caractères au plus`,
];

export const headerLength = limit('header', 'en-tête');
export const subjectLength = limit('subject', 'sujet');
export const footerLineLength = limit('footer', 'lignes du pied de message');
