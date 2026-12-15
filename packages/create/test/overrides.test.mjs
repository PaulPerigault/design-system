import { describe, expect, it } from 'vitest';
import { sitePackageJson } from '../src/domain/site-package-json.ts';

const NAMES = [
  '@commitlint/cli',
  '@commitlint/config-conventional',
  '@paulperigault/astro',
  '@paulperigault/css',
  '@paulperigault/guards',
  '@paulperigault/mcp',
  '@paulperigault/tokens',
  'astro',
  'husky',
];
const versions = Object.fromEntries(NAMES.map((name) => [name, '1.2.3']));

describe('site généré : surcharges de sécurité', () => {
  it.each([false, true])('css-what ^8.1.0 (GHSA-4x64-245j-54h4), client=%s', (client) => {
    const manifest = JSON.parse(sitePackageJson('mon-site', versions, client));
    expect(manifest.overrides).toEqual({ 'css-what': '^8.1.0' });
  });
});
