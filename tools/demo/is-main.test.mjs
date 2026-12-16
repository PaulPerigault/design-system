import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isMain } from './is-main.mjs';

describe('isMain', () => {
  it('reconnaît le script lancé même avec des espaces et des accents dans le chemin', () => {
    const saved = process.argv[1];
    process.argv[1] = '/home/équipe/Mes Documents/tools/demo/smoke-demo.mjs';
    try {
      expect(isMain(pathToFileURL(process.argv[1]).href)).toBe(true);
      expect(isMain('file:///autre/module.mjs')).toBe(false);
    } finally {
      process.argv[1] = saved;
    }
  });
});
