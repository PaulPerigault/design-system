import { describe, expect, it } from 'vitest';
import { outputPath } from '../src/domain/template.ts';

describe('outputPath : préfixes de fichiers cachés', () => {
  it('un seul _ devient un point', () => {
    expect(outputPath('_gitignore')).toBe('.gitignore');
    expect(outputPath('_github/workflows/ci.yml')).toBe('.github/workflows/ci.yml');
  });

  it('deux _ donnent un _ littéral (Cloudflare Pages lit `_headers`)', () => {
    expect(outputPath('public/__headers')).toBe('public/_headers');
    expect(outputPath('__redirects')).toBe('_redirects');
  });

  it('un _ au milieu du nom ne change rien', () => {
    expect(outputPath('src/a_b.ts')).toBe('src/a_b.ts');
  });
});
