import { posix } from 'node:path';
import { resolveIn } from '../../domain/paths.ts';
import { diagnose, exitCode, isRecord } from '../../domain/doctor.ts';
import type { SiteSnapshot } from '../../domain/doctor.ts';
import type { CreateIo } from '../ports.ts';

const CODE_USAGE = 2;
const SKIPPED = new Set([
  'node_modules',
  'dist',
  'target',
  '.git',
  '.astro',
  'build',
  '.terraform',
]);
const TEXT_ROOTS = ['src', 'infra', 'worker'];
const TEXT_FILES = ['astro.config.mjs'];
const TEXT_EXTENSIONS = /\.(astro|ts|mjs|md|mdx|tf|toml|rs|json|css)$/;
const BUILT_FILES = ['index.html', 'sitemap.xml', 'rss.xml', 'robots.txt'];
const LABELS = { ok: 'ok    ', avert: 'avert ', erreur: 'erreur' } as const;

export interface DoctorArgs {
  positionals?: string[] | undefined;
  strict?: boolean | undefined;
}

function walk(io: CreateIo, root: string, dir: string, into: string[]): void {
  for (const entry of io.readdir(posix.join(root, dir))) {
    if (SKIPPED.has(entry.name)) continue;
    const relative = dir === '' ? entry.name : `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(io, root, relative, into);
    else into.push(relative);
  }
}

function readManifest(io: CreateIo, path: string): SiteSnapshot['manifest'] {
  try {
    const parsed: unknown = JSON.parse(io.readText(path));
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function snapshot(io: CreateIo, root: string): SiteSnapshot {
  const files: string[] = [];
  walk(io, root, '', files);
  const wanted = files.filter(
    (path) =>
      (TEXT_FILES.includes(path) || TEXT_ROOTS.some((r) => path.startsWith(`${r}/`))) &&
      TEXT_EXTENSIONS.test(path),
  );
  const texts = Object.fromEntries(
    wanted.map((path) => [path, io.readText(posix.join(root, path))]),
  );
  const manifest = readManifest(io, posix.join(root, 'package.json'));
  const built = Object.fromEntries(
    BUILT_FILES.filter((name) => io.exists(posix.join(root, 'dist', name))).map((name) => [
      name,
      io.readText(posix.join(root, 'dist', name)),
    ]),
  );
  return { files: new Set(files), texts, built, manifest };
}

/** `doctor [dossier]` : constats sur `io.out`, code 1 s'il y a une erreur (ou, avec `--strict`, un avertissement). */
export function run({ positionals = [], strict }: DoctorArgs, { io }: { io: CreateIo }): number {
  const root = resolveIn(io, positionals[0] ?? '.');
  if (!io.exists(root)) {
    io.err(`doctor : dossier introuvable : ${positionals[0] ?? '.'}`);
    return CODE_USAGE;
  }
  const findings = diagnose(snapshot(io, root));
  for (const finding of findings) io.out(`${LABELS[finding.level]} ${finding.message}`);
  return exitCode(findings, strict === true);
}
