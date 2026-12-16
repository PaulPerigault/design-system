import { describe, expect, it } from 'vitest';
import { slotOf, slotsOf } from '../templates/client/src/lib/hours.ts';

describe('gabarit client : horaires en français', () => {
  it('une plage de jours', () => {
    expect(slotOf('Tu-Fr 09:00-18:00')).toEqual({ days: 'Mardi au vendredi', time: '9 h à 18 h' });
  });

  it('un seul jour, avec des minutes', () => {
    expect(slotOf('Sa 10:00-16:30')).toEqual({ days: 'Samedi', time: '10 h à 16 h 30' });
  });

  it('rend null pour une règle qui n’a pas le format', () => {
    for (const bad of ['', 'Lundi 9h-18h', 'Mo 9:00-18:00', 'Mo-Fr 09:00']) {
      expect(slotOf(bad)).toBeNull();
    }
  });

  it('garde l’ordre, ignore les règles illisibles et accepte une liste absente', () => {
    expect(slotsOf(['Mo-Fr 09:00-12:00', 'oups', 'Su 10:00-12:00'])).toEqual([
      { days: 'Lundi au vendredi', time: '9 h à 12 h' },
      { days: 'Dimanche', time: '10 h à 12 h' },
    ]);
    expect(slotsOf()).toEqual([]);
  });
});
