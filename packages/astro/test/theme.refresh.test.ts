import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, refresh } from '../src/behaviors/theme';
import type { StorageLike } from '../src/behaviors/theme';

const page = () =>
  parseHTML(
    '<html><body><button type="button" data-theme-toggle aria-pressed="false">Thème sombre</button></body></html>',
  ).document;

const memory = (data: Record<string, string> = {}): StorageLike => ({
  getItem: (key) => data[key] ?? null,
  setItem: (key, value) => {
    data[key] = value;
  },
});

describe('thème : changement du système', () => {
  it('refresh suit le système tant qu’aucun choix n’est posé, puis plus', () => {
    const doc = page();
    refresh(doc, doc.documentElement, memory(), true);
    expect(doc.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
    refresh(doc, doc.documentElement, memory(), false);
    expect(doc.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
    const chosen = memory({ [STORAGE_KEY]: 'light' });
    refresh(doc, doc.documentElement, chosen, true);
    expect(doc.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
  });
});
