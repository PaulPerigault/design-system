import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { caddyEnv, freePorts, startCaddy } from './caddy-process.mjs';
import { createClient } from './client.mjs';
import { checkFallback, readSite, waitReady } from './run.mjs';

function fakeChild() {
  const child = new EventEmitter();
  child.kill = vi.fn(() => child.emit('exit', 0));
  return child;
}

const io = { list: () => ['b.js', 'a.css'], read: (path) => path };
const sleep = async () => {};

describe('caddy', () => {
  it('reste local, sans toucher au magasin de confiance', () => {
    const env = caddyEnv({ root: '/dist', home: '/tmp/x', ports: [8080, 8443] }, {});
    expect(env.FALLBACK_ISSUER.split(/\n\t/)).toEqual([
      'local_certs',
      'skip_install_trust',
      'default_bind 127.0.0.1',
    ]);
    expect(env).toMatchObject({ XDG_DATA_HOME: '/tmp/x', FALLBACK_HTTPS_PORT: '8443' });
  });

  it('choisit deux ports sur la boucle locale', async () => {
    let port = 1000;
    const create = () => {
      const own = (port += 1);
      const server = { once() {}, address: () => ({ port: own }), close: (done) => done() };
      server.listen = (_port, host, done) => host === '127.0.0.1' && done();
      return server;
    };
    expect(await freePorts(create)).toEqual([1001, 1002]);
  });

  it('arrête le processus', async () => {
    const child = fakeChild();
    await startCaddy('Caddyfile', {}, () => child).stop();
    expect(child.kill).toHaveBeenCalledWith('SIGTERM');
  });

  it('garde l’erreur d’un binaire absent', async () => {
    const child = fakeChild();
    const server = startCaddy('Caddyfile', {}, () => child);
    child.emit('error', new Error('ENOENT'));
    await expect(waitReady(async () => {}, server, sleep)).rejects.toThrow('ENOENT');
    await server.stop();
    expect(child.kill).not.toHaveBeenCalled();
  });
});

describe('contrôle', () => {
  it('abandonne après les essais', async () => {
    const down = async () => {
      throw new Error('refusé');
    };
    const server = { failure: () => undefined };
    await expect(waitReady(down, server, sleep)).rejects.toThrow(/ne répond pas : refusé/);
  });

  it('prend le premier actif trié et refuse un site non construit', () => {
    expect(readSite({ dist: '/d', ...io }).asset).toBe('/_astro/a.css');
    expect(() => readSite({ dist: '/d', ...io, list: () => [] })).toThrow(/construire/);
  });

  it('arrête caddy et supprime le dossier même en échec', async () => {
    const stop = vi.fn();
    const remove = vi.fn();
    const deps = {
      ...io,
      sleep,
      remove,
      ports: async () => [1, 2],
      makeHome: () => '/tmp/h',
      env: () => ({}),
      start: () => ({ stop, failure: () => new Error('mort') }),
      client: () => ({}),
    };
    await expect(checkFallback({ dist: '/d', config: 'c' }, deps)).rejects.toThrow('mort');
    expect(stop).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('/tmp/h');
  });
});

describe('client', () => {
  it('vérifie le certificat avec la CA lue et le nom du site', async () => {
    const connect = vi.fn((options, done) => {
      const socket = new EventEmitter();
      Object.assign(socket, { setTimeout() {}, end() {}, getProtocol: () => 'TLSv1.3' });
      socket.getPeerCertificate = () => ({ asn1Curve: 'secp384r1' });
      Promise.resolve().then(done);
      return socket;
    });
    const client = createClient({ port: 8443, caPath: '/ca' }, { connect, read: () => 'CA' });
    expect(await client.handshake()).toEqual({ protocol: 'TLSv1.3', curve: 'secp384r1' });
    const [options] = connect.mock.calls[0];
    expect(options).toMatchObject({ ca: 'CA', servername: 'localhost' });
    expect(options).not.toHaveProperty('rejectUnauthorized');
  });
});
