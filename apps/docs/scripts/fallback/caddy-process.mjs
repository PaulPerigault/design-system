/** Démarrage et arrêt du Caddy du contrôle : ports libres, boucle locale, dossier temporaire. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import process from 'node:process';
import { clearTimeout, setTimeout } from 'node:timers';
import { SERVER_NAME } from './client.mjs';

const STOP_TIMEOUT_MS = 5000;
// Options globales ajoutées à la place de `cert_issuer acme`.
const LOCAL_ISSUER = ['local_certs', 'skip_install_trust', 'default_bind 127.0.0.1'].join('\n\t');

const listen = (server) =>
  new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });

/** Deux ports distincts : les deux serveurs restent ouverts jusqu'à la fin. */
export async function freePorts(create = createServer) {
  const servers = [create(), create()];
  const ports = await Promise.all(servers.map(listen));
  await Promise.all(servers.map((server) => new Promise((done) => server.close(done))));
  return ports;
}

/**
 * @param {{ root: string, home: string, ports: number[] }} settings
 * @param {Record<string, string | undefined>} [env]
 */
export function caddyEnv({ root, home, ports: [http, https] }, env = process.env) {
  return {
    ...env,
    XDG_DATA_HOME: home,
    XDG_CONFIG_HOME: home,
    FALLBACK_ISSUER: LOCAL_ISSUER,
    FALLBACK_SITE: SERVER_NAME,
    FALLBACK_ROOT: root,
    FALLBACK_HTTP_PORT: String(http),
    FALLBACK_HTTPS_PORT: String(https),
  };
}

/** @param {string} home */
export const rootCertificate = (home) =>
  join(home, 'caddy', 'pki', 'authorities', 'local', 'root.crt');

/**
 * @param {string} config
 * @param {Record<string, string | undefined>} env
 * @param {typeof spawn} [launch]
 */
export function startCaddy(config, env, launch = spawn) {
  const args = ['run', '--config', config, '--adapter', 'caddyfile'];
  const child = launch('caddy', args, { env, stdio: 'inherit' });
  let failure;
  const done = new Promise((resolve) => {
    const end = (error) => resolve((failure = error));
    child.once('error', end);
    child.once('exit', (code) => end(new Error(`caddy arrêté (code ${code})`)));
  });
  const stop = async () => {
    if (!failure) child.kill('SIGTERM');
    const timer = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS);
    await done;
    clearTimeout(timer);
  };
  return { failure: () => failure, stop };
}
