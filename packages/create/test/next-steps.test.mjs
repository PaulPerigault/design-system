import { describe, expect, it } from 'vitest';
import { run } from '../src/application/commands/create.ts';
import { loadTemplate } from '../src/application/load-template.ts';
import { nodeIo } from '../src/infrastructure/node-io.ts';
import { fileURLToPath, URL } from 'node:url';
import { fakeIo } from './fake-io.mjs';

const TEMPLATES = fileURLToPath(new URL('../templates', import.meta.url));
const sink = { write: () => true };
const template = loadTemplate(nodeIo({ cwd: TEMPLATES, stdout: sink, stderr: sink }), TEMPLATES);

const out = (options) => {
  const fake = fakeIo({});
  const code = run({ positionals: ['mon-site'], ...options }, { io: fake.io, template });
  return { code, text: fake.out.join('\n') };
};

describe('create : prochaines étapes', () => {
  it('site client : launch, doctor et LIVRAISON.md', () => {
    const { code, text } = out({ client: true });
    expect(code).toBe(0);
    expect(text).toContain('npm run launch');
    expect(text).toContain('doctor . --strict');
    expect(text).toContain('LIVRAISON.md');
  });

  it('site de base : pas de consigne de livraison', () => {
    const { text } = out({});
    expect(text).toContain('npm run verify');
    expect(text).not.toContain('LIVRAISON.md');
  });
});
