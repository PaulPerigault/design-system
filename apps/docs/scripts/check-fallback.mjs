/** CLI : sert `dist` avec le `caddy` du PATH et vérifie TLS, en-têtes et 404 (CI, après build). */
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { caddyEnv, freePorts, startCaddy } from './fallback/caddy-process.mjs';
import { createClient } from './fallback/client.mjs';
import { checkFallback } from './fallback/run.mjs';

const deps = {
  list: (dir) => readdirSync(dir),
  read: (path) => readFileSync(path, 'utf8'),
  makeHome: () => mkdtempSync(join(tmpdir(), 'pp-caddy-')),
  remove: (dir) => rmSync(dir, { recursive: true, force: true }),
  ports: freePorts,
  env: caddyEnv,
  start: startCaddy,
  client: createClient,
  sleep,
};

if (import.meta.main) {
  const root = resolve(import.meta.dirname, '..');
  const paths = { dist: join(root, 'dist'), config: join(root, 'deploy', 'Caddyfile') };
  const failures = await checkFallback(paths, deps);
  for (const failure of failures) process.stderr.write(`${failure}\n`);
  if (failures.length === 0) process.stdout.write('repli Caddy : TLS, en-têtes et 404 conformes\n');
  process.exitCode = failures.length === 0 ? 0 : 1;
}
