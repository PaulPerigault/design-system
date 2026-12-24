/** Orchestration du contrôle ; Caddy est arrêté et le dossier temporaire supprimé dans tous les cas. */
import { join } from 'node:path';
import { rootCertificate } from './caddy-process.mjs';
import { checkHttp } from './http-checks.mjs';
import { checkTls } from './tls-checks.mjs';

const ATTEMPTS = 50;
const DELAY_MS = 200;

/**
 * @param {() => Promise<unknown>} probe
 * @param {{ failure: () => Error | undefined }} server
 * @param {(ms: number) => Promise<unknown>} sleep
 */
export async function waitReady(probe, server, sleep) {
  let last;
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    if (server.failure()) throw server.failure();
    try {
      return await probe();
    } catch (error) {
      last = error;
    }
    await sleep(DELAY_MS);
  }
  throw new Error(`caddy ne répond pas : ${last.message}`);
}

/** @param {{ dist: string, list: (d: string) => string[], read: (p: string) => string }} io */
export function readSite({ dist, list, read }) {
  const [asset] = list(join(dist, '_astro')).sort();
  if (!asset) throw new Error('dist/_astro est vide : construire le site avant le contrôle');
  return {
    headers: read(join(dist, '_headers')),
    notFound: read(join(dist, '404.html')),
    asset: `/_astro/${asset}`,
  };
}

/**
 * @param {{ dist: string, config: string }} paths
 * @param {object} deps FS, ports, processus, client et horloge (voir `check-fallback.mjs`)
 * @returns {Promise<string[]>} échecs
 */
export async function checkFallback({ dist, config }, deps) {
  const site = readSite({ dist, list: deps.list, read: deps.read });
  const ports = await deps.ports();
  const home = deps.makeHome();
  let server;
  try {
    server = deps.start(config, deps.env({ root: dist, home, ports }));
    const client = deps.client({ port: ports[1], caPath: rootCertificate(home) });
    await waitReady(client.handshake, server, deps.sleep);
    return [...(await checkTls(client.handshake)), ...(await checkHttp(client.get, site))];
  } finally {
    await server?.stop();
    deps.remove(home);
  }
}
