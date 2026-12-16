import type { Finding, SiteSnapshot } from './doctor.ts';

const FICTIONAL_HOST = 'exemple.invalid';

/** Avertit pour chaque fichier clé de `dist/` qui porte l'adresse fictive (construit sans `SITE_URL`). */
export function builtFindings({ built: files = {} }: SiteSnapshot): Finding[] {
  return Object.entries(files)
    .filter(([, text]) => text.includes(FICTIONAL_HOST))
    .map(([name]): Finding => ({
      level: 'avert',
      message: `dist/${name} contient ${FICTIONAL_HOST} : construire avec SITE_URL`,
    }));
}
