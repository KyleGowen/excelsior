import type { DeckListItem } from '../../../../frontend/src/lib/api/types';
import { sortTournamentDecks } from '../../../../frontend/src/lib/tournaments/tournamentPodiumDecks';

function deck(name: string, lastModified = '2026-12-31'): DeckListItem {
  return {
    metadata: { id: name, name, lastModified, cardCount: 51, userId: 'example', isOwner: false },
    cards: [],
  };
}

describe('home tournament deck order', () => {
  it('groups by event date and sorts numerically by finish regardless of edit date', () => {
    const niagara = deck('S1 Regionals (Niagara 1st, Example Player A)');
    const second = deck('S1 Regionals (Philadelphia 2nd, Example Player B)', '2026-12-30');
    const tenth = deck('S1 Regionals (Philadelphia 10th, Example Player C)');
    const seattleRegional = deck('S1 Regionals (Seattle 1st, Example Player D)');
    const seattleNaol = deck('S1 NAOL Majors (Seattle 8th, Example Player E)');
    const third = deck('S1 Regionals (Philadelphia 3rd, Example Player F)');
    const first = deck('S1 Regionals (Philadelphia 1st, Example Player G)', '2026-12-05');
    const input = Object.freeze([niagara, second, tenth, seattleRegional, seattleNaol, third, first]);

    expect(sortTournamentDecks(input)).toEqual([first, second, third, tenth, seattleNaol, seattleRegional, niagara]);
  });

  it('handles legacy titles, unplaced decks, and unknown events', () => {
    const unrecognizedFirst = deck('Uncataloged tournament deck');
    const toronto = deck('S0 Regionals (Example Player, 1st Toronto)');
    const nationalsSeventh = deck('2025 Nationals 7th (Example Player)');
    const unplaced = deck('2026 Nationals (Example Player)');
    const olderPhiladelphia = deck('Regionals (Example Player, Philadelphia)');
    const newerPhiladelphia = deck('S1 Regionals (Philadelphia 6th, Example Player)');
    const nationalsFourth = deck('2025 Nationals 4th (Example Player)');
    const unrecognizedSecond = deck('Another uncataloged tournament deck');
    const input = [unrecognizedFirst, toronto, nationalsSeventh, unplaced, olderPhiladelphia, newerPhiladelphia,
      nationalsFourth, unrecognizedSecond];

    expect(sortTournamentDecks(input)).toEqual([newerPhiladelphia, nationalsFourth, nationalsSeventh, unplaced,
      olderPhiladelphia, toronto, unrecognizedFirst, unrecognizedSecond]);
  });
});
