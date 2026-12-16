import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { describe, expect, it } from 'vitest';

// `tofu` n'est pas disponible dans ce dépôt : ces contrôles lisent le module OpenTofu du gabarit
// client comme du texte. Ils ne remplacent pas `tofu validate`, que le propriétaire lance.
const DIR = fileURLToPath(new URL('../templates/client/infra', import.meta.url));
const files = Object.fromEntries(
  readdirSync(DIR)
    .filter((name) => name.endsWith('.tf'))
    .map((name) => [name, readFileSync(join(DIR, name), 'utf8')]),
);
const all = Object.values(files).join('\n');
const readme = readFileSync(join(DIR, 'README.md'), 'utf8');

const names = (pattern) => [...all.matchAll(pattern)].map((m) => m[1]);
const stripStrings = (text) => text.replace(/"(?:\\.|[^"\\])*"/g, '""');

describe('gabarit client : module OpenTofu (lecture du texte)', () => {
  it('chaque variable utilisée est déclarée', () => {
    const declared = new Set(names(/variable "([a-z_]+)"/g));
    const used = new Set(names(/\bvar\.([a-z_]+)/g));
    expect([...used].filter((name) => !declared.has(name))).toEqual([]);
    expect([...declared].filter((name) => !used.has(name))).toEqual([]);
  });

  it('chaque variable sans valeur par défaut figure dans la commande du README', () => {
    const blocks = all.split(/(?=^variable ")/m).filter((b) => b.startsWith('variable'));
    const required = blocks
      .filter((b) => !/\bdefault\s*=/.test(b))
      .map((b) => /"([a-z_]+)"/.exec(b)[1]);
    expect(required.length).toBeGreaterThan(0);
    for (const name of required) expect(readme).toContain(`-var ${name}=`);
  });

  it('chaque ressource référencée est déclarée, une seule fois', () => {
    const declared = names(/^resource "([a-z_]+)" "([a-z_]+)"/gm);
    const pairs = [...all.matchAll(/^resource "([a-z_]+)" "([a-z_]+)"/gm)].map(
      (m) => `${m[1]}.${m[2]}`,
    );
    expect(new Set(pairs).size).toBe(pairs.length);
    const refs = [...all.matchAll(/\b(cloudflare_[a-z_]+)\.([a-z_]+)\./g)].map(
      (m) => `${m[1]}.${m[2]}`,
    );
    expect(refs.filter((ref) => !pairs.includes(ref))).toEqual([]);
    expect(declared.length).toBeGreaterThan(0);
  });

  it('accolades équilibrées dans chaque fichier', () => {
    for (const [name, text] of Object.entries(files)) {
      const code = stripStrings(text.replace(/#.*$/gm, ''));
      const count = (char) => code.split(char).length - 1;
      expect({ name, open: count('{'), close: count('}') }).toEqual({
        name,
        open: count('}'),
        close: count('}'),
      });
    }
  });

  it('fournisseur épinglé, jeton jamais écrit, route et règle sur /api/', () => {
    expect(files['versions.tf']).toMatch(/version\s*=\s*"~>\s*5\.\d+"/);
    expect(all).not.toMatch(/api_token\s*=|CLOUDFLARE_API_TOKEN\s*=\s*"/);
    expect(all).toContain('${var.domain}/api/*');
    expect(all).toContain('starts_with(http.request.uri.path, \\"/api/\\")');
  });
});
