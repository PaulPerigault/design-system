import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const BIN = 'node_modules/.bin/commitlint';
const lint = (message) => spawnSync(BIN, [], { input: message, encoding: 'utf8' }).status;
const BUMP =
  'chore(deps): bump @modelcontextprotocol/sdk from 1.32.1 to 1.32.3 in the mcp group across 1 directory (#562)';
const NOTES = `notes\n\nfixes #1 ${'x'.repeat(120)}`;

describe('longueurs des messages de Dependabot', () => {
  it('accepte un titre et un pied de message longs', () => {
    expect(lint(`${BUMP}\n\n${NOTES}\n`)).toBe(0);
  });

  it('garde les limites pour les autres messages', () => {
    const scope = 's'.repeat(40);
    expect(lint(`fix(${scope}): ${'a'.repeat(53)}\n`)).toBe(0);
    expect(lint(`fix(${scope}): ${'a'.repeat(54)}\n`)).not.toBe(0);
    expect(lint(`fix: ${'a'.repeat(73)}\n`)).not.toBe(0);
    expect(lint(`fix: a\n\n${NOTES}\n`)).not.toBe(0);
  });

  it('admet une URL longue et une fin de ligne CRLF dans un pied de message', () => {
    const url = `https://example.org/${'x'.repeat(100)}`;
    expect(lint(`fix: a\n\nCloses #1\nRefs: ${url}\n`)).toBe(0);
    expect(lint(`chore: release main (#5)\n\nnotes\n\nfixes #1 (${url})\n`)).toBe(0);
    expect(lint(`fix: a\r\n\r\nCloses #1 ${'x'.repeat(90)}\r\n`)).toBe(0);
  });

  it('refuse toujours une signature d’outil et une majuscule', () => {
    const signature = ['Co-authored-by: Claude', '<noreply@anthropic.com>'].join(' ');
    expect(lint(`${BUMP}\n\ntexte\n\n${signature}\n`)).not.toBe(0);
    expect(lint('Chore(deps): bump a from 1 to 2\n')).not.toBe(0);
  });
});
