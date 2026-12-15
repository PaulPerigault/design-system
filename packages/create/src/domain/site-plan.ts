import { posix } from 'node:path';
import type { PlanEntry } from './plan.ts';
import { sitePackageJson } from './site-package-json.ts';
import { THEME_FILE, withThemeImport } from './theme-css.ts';
import { outputPath } from './template.ts';
import type { SiteTemplate, TemplateFile } from './template.ts';

/** Gabarit de base, ses fichiers remplacés ou complétés par ceux de l'option `--client`. */
function mergeClient(template: SiteTemplate): TemplateFile[] {
  const byPath = new Map(template.files.map((file) => [file.path, file]));
  for (const file of template.clientFiles) byPath.set(file.path, file);
  return [...byPath.values()];
}

/**
 * Plan d'écriture : `package.json` généré puis fichiers du gabarit, `_` → `.`.
 * `dir` : dossier cible tel que saisi ; `name` : dernier segment du dossier résolu.
 */
export function sitePlan(
  dir: string,
  template: SiteTemplate,
  { name, client, themeCss }: { name: string; client: boolean; themeCss?: string | undefined },
): PlanEntry[] {
  const base = client ? mergeClient(template) : template.files;
  const templateFiles =
    themeCss === undefined
      ? base
      : [...withThemeImport(base), { path: THEME_FILE, content: themeCss }];
  const files = [
    { path: 'package.json', content: sitePackageJson(name, template.versions, client) },
    ...templateFiles.map(({ path, content }) => ({ path: outputPath(path), content })),
  ];
  return files
    .sort((a, b) => (a.path < b.path ? -1 : Number(a.path > b.path)))
    .map(({ path, content }) => ({ path: posix.join(dir, path), content }));
}
