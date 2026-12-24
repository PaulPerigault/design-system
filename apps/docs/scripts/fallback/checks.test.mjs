import { describe, expect, it } from 'vitest';
import { renderHeaders } from '../headers/cloudflare.mjs';
import { buildRules } from '../headers/policy.mjs';
import { checkHttp, parseHeadersFile } from './http-checks.mjs';
import { checkTls } from './tls-checks.mjs';

const rules = buildRules({ styleHashes: [], scriptHashes: [] });
const site = { headers: renderHeaders(rules), asset: '/_astro/a.css', notFound: 'absent' };
const parsed = parseHeadersFile(site.headers);

/** Serveur conforme ; `change` altère une réponse. */
const server =
  (change = (_path, answer) => answer) =>
  async (path) => {
    const missing = ['/pp-absent', '/_astro/pp-absent.js', '/_headers', '/_redirects'].includes(
      path,
    );
    const own = path === '/_astro/a.css' ? parsed['/_astro/*'] : parsed[path];
    const status = missing ? 404 : path === '/index.html' ? 301 : 200;
    const cache = !missing && { 'cache-control': 'no-cache' };
    const headers = { ...parsed['/*'], ...cache, ...own, ...(status === 301 && { location: '/' }) };
    return change(path, { status, headers, body: missing ? 'absent' : 'page' });
  };

const alert = (code) => Object.assign(new Error('alert'), { code });
const handshake =
  (overrides = {}) =>
  async (options) => {
    if (options.maxVersion === 'TLSv1.2') throw alert('ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION');
    if (options.ecdhCurve === 'prime256v1') throw alert('ERR_SSL_ALERT_HANDSHAKE_FAILURE');
    return { protocol: 'TLSv1.3', curve: 'secp384r1', ...overrides };
  };

describe('checkHttp', () => {
  it('accepte un serveur conforme', async () => {
    expect(await checkHttp(server(), site)).toEqual([]);
  });

  it.each([
    ['/', { headers: {} }, /content-security-policy/],
    ['/', { headers: parsed['/*'] }, /cache-control/],
    ['/_astro/pp-absent.js', { headers: parsed['/_astro/*'] }, /cache-control posé sur une 404/],
    ['/pp-absent', { status: 200 }, /statut 200/],
    ['/_headers', { body: 'secret' }, /404\.html/],
    ['/_astro/a.css', { headers: parsed['/*'] }, /cache-control/],
  ])('signale un écart sur %s', async (target, patch, message) => {
    const get = server((path, answer) => (path === target ? { ...answer, ...patch } : answer));
    expect((await checkHttp(get, site)).join('\n')).toMatch(message);
  });
});

describe('checkTls', () => {
  it('accepte TLS 1.3 hybride avec certificat P-384', async () => {
    expect(await checkTls(handshake())).toEqual([]);
  });

  it('signale une autre courbe de certificat', async () => {
    expect(await checkTls(handshake({ curve: 'prime256v1' }))).toEqual([
      'courbe du certificat : prime256v1',
    ]);
  });

  it('signale un serveur qui accepte tout', async () => {
    const open = async () => ({ protocol: 'TLSv1.3', curve: 'secp384r1' });
    expect(await checkTls(open)).toHaveLength(2);
  });

  it('ne prend pas une panne réseau pour un refus', async () => {
    const down = async () => {
      throw Object.assign(new Error('connect'), { code: 'ECONNREFUSED' });
    };
    expect(await checkTls(down)).toHaveLength(3);
  });
});
