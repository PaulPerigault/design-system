// Génère, remplit et compile le site de démonstration du gabarit client à partir des paquets du
// dépôt (tarballs `npm pack`, jamais ceux de npmjs). usage : node tools/demo/build-demo.mjs <dossier>
// Échoue (code 1) si l'une des étapes échoue : installation, build, pp-guards, launch, doctor.
import { isMain } from './is-main.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fill } from './fill-demo.mjs';

const REPO = resolve(import.meta.dirname, '../..');
const PACKAGES = ['tokens', 'dataviz', 'css', 'astro', 'guards', 'mcp'];
const BUILT = ['tokens', 'dataviz', 'guards', 'mcp'];

const run = (command, args, cwd = REPO, env = {}) => {
  console.log(`$ ${[command, ...args].join(' ')}`);
  return execFileSync(command, args, {
    cwd,
    stdio: ['ignore', 'pipe', 'inherit'],
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
};

/** Chemin du tarball produit par `npm pack` (dernière ligne de la sortie). */
const pack = (name, dest) =>
  join(
    dest,
    run('npm', ['pack', '-w', `@paulperigault/${name}`, '--pack-destination', dest])
      .trim()
      .split('\n')
      .at(-1),
  );

export function pinToTarballs(manifest, tarballs) {
  const specs = Object.fromEntries(
    Object.entries(tarballs).map(([n, file]) => [`@paulperigault/${n}`, `file:${file}`]),
  );
  const swap = (deps = {}) =>
    Object.fromEntries(
      Object.entries(deps).map(([name, version]) => [name, specs[name] ?? version]),
    );
  return {
    ...manifest,
    dependencies: swap(manifest.dependencies),
    devDependencies: swap(manifest.devDependencies),
    overrides: { ...manifest.overrides, ...specs },
  };
}

function main(target) {
  const out = resolve(target);
  const tarballsDir = join(out, '..', `${out.split('/').at(-1)}-tarballs`);
  rmSync(out, { recursive: true, force: true });
  rmSync(tarballsDir, { recursive: true, force: true });
  mkdirSync(tarballsDir, { recursive: true });
  for (const name of BUILT) run('npm', ['run', 'build', '-w', `@paulperigault/${name}`]);
  const tarballs = Object.fromEntries(PACKAGES.map((name) => [name, pack(name, tarballsDir)]));
  run('node', ['packages/create/src/infrastructure/bin.ts', 'create', out, '--client']);
  fill(out);
  const manifestPath = join(out, 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  writeFileSync(manifestPath, `${JSON.stringify(pinToTarballs(manifest, tarballs), null, 2)}\n`);
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'], out);
  // Adresse publique fictive du client : sans elle, `doctor` signale `exemple.invalid` dans `dist/`.
  run('npx', ['astro', 'build'], out, { SITE_URL: 'https://atelier-roche.example' });
  run('npm', ['run', 'guard'], out);
  run('npm', ['run', 'launch'], out);
  console.log(
    run('node', [
      join(REPO, 'packages/create/src/infrastructure/bin.ts'),
      'doctor',
      out,
      '--strict',
    ]),
  );
  console.log(run('node', ['tools/demo/smoke-demo.mjs', out]));
  console.log(run('node', ['tools/demo/csp-demo.mjs', out]));
  console.log(run('node', ['tools/demo/weight-demo.mjs', out]));
  console.log(`site de démonstration prêt : ${out}`);
}

if (isMain(import.meta.url)) {
  const [target] = process.argv.slice(2);
  if (!target) throw new Error('usage : node tools/demo/build-demo.mjs <dossier>');
  main(target);
}
