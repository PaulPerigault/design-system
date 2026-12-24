// Job `build` de release.yml : une archive npm par paquet public de packages/*, déposée dans le
// dossier donné. `npm pack` lance `prepack` ; rien n'est publié ici.
import { execFileSync } from 'node:child_process';
import { globSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/** Nom que `npm pack` donne à l'archive : `@paulperigault/css` → `paulperigault-css-1.0.0.tgz`. */
export const tarballName = ({ name, version }) =>
  `${name.replace(/^@/, '').replace('/', '-')}-${version}.tgz`;

/** @returns {{ dir: string, manifest: object }[]} paquets de packages/* */
export const workspacePackages = () =>
  globSync('packages/*/package.json').map((file) => ({
    dir: dirname(file),
    manifest: JSON.parse(readFileSync(file, 'utf8')),
  }));

if (import.meta.main) {
  const outDir = resolve(process.argv[2] ?? 'dist-npm');
  mkdirSync(outDir, { recursive: true });
  for (const { dir, manifest } of workspacePackages()) {
    if (manifest.private) continue;
    execFileSync('npm', ['pack', '--pack-destination', outDir], { cwd: dir, stdio: 'inherit' });
  }
}
