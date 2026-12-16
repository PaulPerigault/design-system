import { CreateError } from '../errors.ts';
import { isStringRecord } from './json.ts';

const VERSIONS_FILE = 'versions.json';
const DOT_PREFIX = '_';
const ESCAPED_PREFIX = '__';

/** `path` : chemin relatif au gabarit. */
export interface TemplateFile {
  path: string;
  content: string;
}

export interface SiteTemplate {
  files: TemplateFile[];
  /** Fichiers de l'option `--client` : ils s'ajoutent à `files` et en remplacent les doublons. */
  clientFiles: TemplateFile[];
  versions: Record<string, string>;
}

/**
 * Chemin écrit d'un fichier du gabarit : un segment commençant par `_` prend un `.`
 * (`npm pack` écarte `.gitignore` et `.npmrc`, d'où ce codage). Deux `_` donnent un `_`
 * littéral (`__headers` devient `_headers`, nom exigé par Cloudflare Pages). `templatePath` : POSIX
 * relatif.
 */
export function outputPath(templatePath: string): string {
  return templatePath
    .split('/')
    .map((segment) => {
      if (segment.startsWith(ESCAPED_PREFIX)) return segment.slice(1);
      return segment.startsWith(DOT_PREFIX) ? `.${segment.slice(1)}` : segment;
    })
    .join('/');
}

/** `versions.json` validé à la frontière : un objet de chaînes. */
export function toVersions(data: unknown): Record<string, string> {
  if (!isStringRecord(data)) {
    throw new CreateError(
      'template.versions-invalid',
      `${VERSIONS_FILE} : un objet nom → version (chaînes) est attendu`,
    );
  }
  return data;
}
