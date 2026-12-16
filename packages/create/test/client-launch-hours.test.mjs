import { describe, expect, it } from 'vitest';
import { unreadableRules } from '../templates/client/scripts/check-hours.mjs';

const site = (list) => `export const site = {\n  openingHours: [${list}],\n};`;

describe('launch : horaires lisibles', () => {
  it('accepte les formes que la page sait afficher', () => {
    expect(unreadableRules(site("'Mo-Fr 09:00-18:00', 'Sa 10:00-16:30'"))).toEqual([]);
  });

  it('signale les formes schema.org valides que la page ignore', () => {
    expect(
      unreadableRules(site("'Mo,We,Fr 09:00-12:00', 'Mo-Fr 09:00-12:00,14:00-18:00'")),
    ).toHaveLength(2);
    expect(unreadableRules(site('"Lundi 9h-18h"'))).toEqual(['Lundi 9h-18h']);
  });

  it('rien à dire sans horaires ou avec la liste commentée', () => {
    expect(unreadableRules('export const site = { name: "x" };')).toEqual([]);
    expect(unreadableRules("  // openingHours: ['Mo,We 09:00-12:00'],")).toEqual([]);
  });
});
