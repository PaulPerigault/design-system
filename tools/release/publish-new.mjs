// Publication CI uniquement (job `publish` de release.yml, OIDC) : publie avec provenance les
// archives du job `build` dont la version n'existe pas encore sur npmjs ; une préversion
// (`1.0.0-next.1`) part sous le dist-tag `next`, jamais `latest`. Aucune dépendance npm ici.
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { publishRefusal } from '../checks/check-publish-env.mjs';
import { tarballName, workspacePackages } from './pack-packages.mjs';

/** Dist-tag d'une version : `next` pour une préversion, sinon `latest`. */
export const distTag = (version) => (version.includes('-') ? 'next' : 'latest');

/** Paquets à publier : manifestes non privés dont la version est absente du registre. */
export function toPublish(manifests, published) {
  return manifests.filter(
    ({ manifest }) => !manifest.private && !published(manifest.name, manifest.version),
  );
}

/** Manifeste contenu dans une archive, lu sans l'extraire sur le disque. */
export const tarballManifest = (file) =>
  JSON.parse(execFileSync('tar', ['-xOzf', file, 'package/package.json'], { encoding: 'utf8' }));

/**
 * Le nom et la version attendus viennent du dépôt extrait, pas de l'artefact : toutes les archives
 * sont vérifiées avant la première publication.
 * @returns {{ file: string, manifest: object }[]}
 */
export function archives(packages, dir, read = tarballManifest) {
  return packages.map(({ manifest }) => {
    // Chemin absolu : npm lirait `dossier/archive.tgz` comme un raccourci GitHub.
    const file = join(resolve(dir), tarballName(manifest));
    const found = read(file);
    if (found.name !== manifest.name || found.version !== manifest.version) {
      throw new Error(`${file} contient ${found.name}@${found.version}`);
    }
    return { file, manifest };
  });
}

export const publishArgs = ({ file, manifest }) => [
  'publish',
  file,
  '--provenance',
  '--access',
  'public',
  '--tag',
  distTag(manifest.version),
];

const publishedOnNpm = (name, version) => {
  try {
    execFileSync('npm', ['view', `${name}@${version}`, 'version'], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
};

if (import.meta.main) {
  const refusal = publishRefusal(process.env);
  if (refusal) throw new Error(refusal);
  const dir = process.argv[2];
  if (!dir) throw new Error('usage : publish-new.mjs <dossier des archives>');
  for (const archive of archives(toPublish(workspacePackages(), publishedOnNpm), dir)) {
    const { name, version } = archive.manifest;
    console.log(`Publication de ${name}@${version} (tag ${distTag(version)})`);
    execFileSync('npm', publishArgs(archive), { stdio: 'inherit' });
  }
}
