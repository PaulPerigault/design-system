import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  apply,
  currentTheme,
  install,
  storedTheme,
  toggle,
} from '../src/behaviors/theme';
import type { StorageLike } from '../src/behaviors/theme';

const page = (attributes = '') =>
  parseHTML(
    `<html ${attributes}><body><button type="button" data-theme-toggle aria-pressed="false" hidden>Thème sombre</button></body></html>`,
  ).document;

const memory = (
  initial: Record<string, string> = {},
): StorageLike & { data: Record<string, string> } => {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
};

const blocked: StorageLike = {
  getItem: () => {
    throw new Error('refusé');
  },
  setItem: () => {
    throw new Error('refusé');
  },
};

describe('thème : lecture', () => {
  it('suit data-theme, sinon la préférence du système', () => {
    expect(currentTheme(page('data-theme="dark"').documentElement, false)).toBe('dark');
    expect(currentTheme(page().documentElement, true)).toBe('dark');
    expect(currentTheme(page().documentElement, false)).toBe('light');
    expect(currentTheme(page('data-theme="x"').documentElement, false)).toBe('light');
  });

  it('ignore un choix gardé invalide ou un stockage inaccessible', () => {
    expect(storedTheme(memory({ [STORAGE_KEY]: 'dark' }))).toBe('dark');
    expect(storedTheme(memory({ [STORAGE_KEY]: 'rose' }))).toBeNull();
    expect(storedTheme(memory())).toBeNull();
    expect(storedTheme(blocked)).toBeNull();
    expect(storedTheme(null)).toBeNull();
  });
});

describe('thème : bascule', () => {
  it('passe de clair à sombre et inverse, garde le choix et met aria-pressed à jour', () => {
    const doc = page();
    const storage = memory();
    expect(toggle(doc, doc.documentElement, storage, false)).toBe('dark');
    expect(doc.documentElement.dataset['theme']).toBe('dark');
    expect(storage.data[STORAGE_KEY]).toBe('dark');
    expect(doc.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
    expect(toggle(doc, doc.documentElement, storage, false)).toBe('light');
    expect(doc.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('bascule depuis la préférence du système quand rien n’est posé', () => {
    const doc = page();
    expect(toggle(doc, doc.documentElement, memory(), true)).toBe('light');
  });

  it('bascule malgré un stockage refusé', () => {
    const doc = page();
    expect(toggle(doc, doc.documentElement, blocked, false)).toBe('dark');
    expect(doc.documentElement.dataset['theme']).toBe('dark');
  });

  it('apply pose le thème sans rien garder', () => {
    const doc = page();
    apply('dark', doc, doc.documentElement);
    expect(doc.documentElement.dataset['theme']).toBe('dark');
  });
});

describe('thème : installation', () => {
  it('révèle le bouton, restaure le choix gardé et réagit au clic', () => {
    const doc = page();
    const storage = memory({ [STORAGE_KEY]: 'dark' });
    expect(install(doc, doc.documentElement, storage, () => false)).toBe(1);
    const button = doc.querySelector('button');
    expect(button?.hidden).toBe(false);
    expect(button?.getAttribute('aria-pressed')).toBe('true');
    button?.click();
    expect(doc.documentElement.dataset['theme']).toBe('light');
    expect(storage.data[STORAGE_KEY]).toBe('light');
  });

  it('sans choix gardé, ne pose pas data-theme mais règle aria-pressed sur le système', () => {
    const doc = page();
    install(doc, doc.documentElement, memory(), () => true);
    expect(doc.documentElement.dataset['theme']).toBeUndefined();
    expect(doc.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('ne fait rien sans bouton', () => {
    const doc = parseHTML('<html><body></body></html>').document;
    expect(install(doc, doc.documentElement, memory(), () => true)).toBe(0);
    expect(doc.documentElement.dataset['theme']).toBeUndefined();
  });
});
