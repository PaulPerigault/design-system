import { describe, expect, it } from 'vitest';
import { render } from './caddy.mjs';
import { REDIRECTS, buildRules } from './policy.mjs';

const rules = buildRules({ styleHashes: [], scriptHashes: [] });
const text = render(rules, REDIRECTS);

describe('caddy', () => {
  it('TLS 1.3 seul, ML-KEM hybride, certificat P-384, sans API d’administration', () => {
    expect(text).toContain('protocols tls1.3 tls1.3\n');
    expect(text).toContain('curves x25519mlkem768 x25519\n');
    expect(text).toContain('key_type p384\n');
    expect(text).toContain('admin off\n');
  });

  it('garde l’ordre des règles dans un bloc route', () => {
    expect(text.indexOf('route {')).toBeLessThan(text.indexOf('header Strict-Transport'));
    expect(text.indexOf('header Cache-Control `no-cache`')).toBeLessThan(
      text.indexOf('header /_astro/* Cache-Control `'),
    );
    expect(text).toContain('header /sw.js Cache-Control `no-cache`');
  });

  it('répète les en-têtes sur la 404 et ne sert pas les fichiers d’hébergement', () => {
    const [served, errors] = text.split('handle_errors {');
    expect(served).toContain('hide _headers _redirects');
    expect(errors).toContain('header Content-Security-Policy');
    expect(errors).toContain('header -Cache-Control');
    expect(errors).toContain('rewrite * /404.html');
  });

  it.each(['{env.HOME}', 'a`b'])('refuse la valeur %s', (value) => {
    const bad = [{ path: '/*', headers: [['X-Test', value]] }];
    expect(() => render(bad, [])).toThrow(/X-Test/);
  });
});
