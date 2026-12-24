/** Client TLS et HTTPS du contrôle : la vérification du certificat reste toujours active. */
import { readFileSync } from 'node:fs';
import { request } from 'node:https';
import { connect } from 'node:tls';

const HOST = '127.0.0.1';
export const SERVER_NAME = 'localhost';
const TIMEOUT_MS = 5000;

const NET = { connect, request, read: readFileSync };

/**
 * @param {{ port: number, caPath: string }} target
 * @param {typeof NET} [net]
 */
export function createClient({ port, caPath }, net = NET) {
  // La CA est relue à chaque appel : Caddy ne l'écrit qu'après son démarrage.
  const base = () => ({ host: HOST, port, servername: SERVER_NAME, ca: net.read(caPath) });

  /** @param {import('node:tls').ConnectionOptions} [options] */
  const handshake = (options = {}) =>
    new Promise((resolve, reject) => {
      const socket = net.connect({ ...base(), ...options }, () => {
        const curve = socket.getPeerCertificate().asn1Curve;
        resolve({ protocol: socket.getProtocol(), curve });
        socket.end();
      });
      socket.setTimeout(TIMEOUT_MS, () => socket.destroy(new Error('délai TLS dépassé')));
      socket.on('error', reject);
    });

  /** @param {string} path */
  const get = (path) =>
    new Promise((resolve, reject) => {
      const headers = { host: `${SERVER_NAME}:${port}` };
      const req = net.request({ ...base(), path, headers, agent: false }, (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
      });
      req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error('délai HTTP dépassé')));
      req.on('error', reject);
      req.end();
    });

  return { handshake, get };
}
