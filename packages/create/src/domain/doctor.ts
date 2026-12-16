// Contrôles d'un site généré, purs : l'état du dossier est lu ailleurs (`commands/doctor.ts`).
export type Level = 'ok' | 'avert' | 'erreur';

export interface Finding {
  level: Level;
  message: string;
}

/** Ce que `doctor` a lu du dossier : chemins relatifs et texte des fichiers à examiner. */
export interface SiteSnapshot {
  /** Chemins relatifs (`/`) de tous les fichiers hors `node_modules`, `dist`, `target`. */
  files: ReadonlySet<string>;
  /** Contenu des fichiers texte examinés, par chemin relatif. */
  texts: Readonly<Record<string, string>>;
  /** Fichiers clés de `dist/` s'il existe (`index.html`, `sitemap.xml`, `rss.xml`), par nom. */
  built?: Readonly<Record<string, string>>;
  /** `package.json` analysé, ou `null` s'il manque ou n'est pas du JSON. */
  manifest: Record<string, unknown> | null;
}

const REQUIRED = [
  'astro.config.mjs',
  'src/site.ts',
  'src/layouts/Base.astro',
  'pp-guards.config.json',
] as const;
const SEO_PAGES = ['src/pages/robots.txt.ts', 'src/pages/sitemap.xml.ts'] as const;
const PLACEHOLDER = /À COMPLÉTER|A_COMPLETER/;
const INLINE_STYLE = /\sstyle\s*=\s*["'{\w]/;
const PLACEHOLDER_VERSION = '0.0.0';
const FICTIONAL_HOST = 'exemple.invalid';

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const section = (manifest: SiteSnapshot['manifest'], key: string): Record<string, unknown> => {
  const value = manifest?.[key];
  return isRecord(value) ? value : {};
};

const found = (level: Level, message: string): Finding => ({ level, message });

function structure({ files, manifest }: SiteSnapshot): Finding[] {
  const out = REQUIRED.filter((path) => !files.has(path)).map((path) =>
    found('erreur', `fichier absent : ${path}`),
  );
  if (manifest === null) out.push(found('erreur', 'package.json absent ou illisible'));
  if (!files.has('package-lock.json')) {
    out.push(found('avert', 'package-lock.json absent : npm ci échouera en CI'));
  }
  if (!files.has('src/pages/404.astro')) out.push(found('avert', 'page 404 absente'));
  for (const page of SEO_PAGES.filter((path) => !files.has(path))) {
    out.push(found('avert', `page de référencement absente : ${page}`));
  }
  return out;
}

function dependencies({ manifest }: SiteSnapshot): Finding[] {
  const deps = { ...section(manifest, 'dependencies'), ...section(manifest, 'devDependencies') };
  return Object.entries(deps)
    .filter(
      ([name, version]) => name.startsWith('@paulperigault/') && version === PLACEHOLDER_VERSION,
    )
    .map(([name]) =>
      found('avert', `${name} est à ${PLACEHOLDER_VERSION} : version publiée à fixer`),
    );
}

function content({ texts }: SiteSnapshot): Finding[] {
  const out: Finding[] = [];
  const marked = Object.entries(texts).filter(([, text]) => PLACEHOLDER.test(text));
  if (marked.length > 0) {
    out.push(
      found(
        'avert',
        `${marked.length} fichier(s) à compléter : ${marked.map(([p]) => p).join(', ')}`,
      ),
    );
  }
  for (const [path, text] of Object.entries(texts)) {
    if (/\.(astro|md|mdx)$/.test(path) && INLINE_STYLE.test(text)) {
      out.push(found('erreur', `attribut style en ligne (CSP stricte) : ${path}`));
    }
  }
  const config = texts['astro.config.mjs'] ?? '';
  if (config.includes(FICTIONAL_HOST) && !config.includes('SITE_URL')) {
    out.push(
      found(
        'avert',
        `adresse publique fictive (${FICTIONAL_HOST}) écrite en dur : la lire de SITE_URL`,
      ),
    );
  }
  return out;
}

function built({ built: files = {} }: SiteSnapshot): Finding[] {
  return Object.entries(files)
    .filter(([, text]) => text.includes(FICTIONAL_HOST))
    .map(([name]) =>
      found('avert', `dist/${name} contient ${FICTIONAL_HOST} : construire avec SITE_URL`),
    );
}

/** Tous les constats, dans l'ordre : structure, dépendances, contenu. `ok` seul si rien à dire. */
export function diagnose(snapshot: SiteSnapshot): Finding[] {
  const findings = [
    ...structure(snapshot),
    ...dependencies(snapshot),
    ...content(snapshot),
    ...built(snapshot),
  ];
  return findings.length === 0 ? [found('ok', 'aucun problème détecté')] : findings;
}

/** Code de sortie : 1 s'il y a une erreur, ou un avertissement avec `strict`. */
export function exitCode(findings: readonly Finding[], strict: boolean): number {
  const bad = findings.some((f) => f.level === 'erreur' || (strict && f.level === 'avert'));
  return bad ? 1 : 0;
}
