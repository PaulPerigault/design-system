import { pathToFileURL } from 'node:url';

/** Vrai quand le module est le script lancé : `import.meta.url` est encodé (espaces, accents), pas `argv[1]`. */
export const isMain = (moduleUrl) =>
  process.argv[1] !== undefined && moduleUrl === pathToFileURL(process.argv[1]).href;
