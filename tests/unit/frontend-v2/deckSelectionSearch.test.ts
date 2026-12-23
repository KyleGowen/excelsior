import { matchDeckSearch } from '../../../frontend/src/features/deck-selection/matchDeckSearch';

import { parseKeywordSearch } from '../../../src/search/keywordSearch';

describe('personal deck search', () => {
  const match = (name: string, cardNames: string[], text: string) => {
    const query = parseKeywordSearch(text);
    if ('error' in query) throw new Error(query.error);
    return query.expression ? matchDeckSearch({ name, cardNames }, query.expression) : { matches: true, cards: [] };
  };

  it('matches whole card phrases with flexible case and separators', () => {
    expect(match('Paris at Dawn', ['War Woman', 'The Three Musketeers'], ' WAR-woman ').cards)
      .toEqual(['War Woman']);
    expect(match('Paris at Dawn', ['The Three Musketeers'], 'musKeteers').matches).toBe(true);
  });

  it('matches the start of a card-name word or phrase', () => {
    expect(match('The Resistance', ['Dr. Watson', 'Dracula'], 'Wats').cards).toEqual(['Dr. Watson']);
    expect(match('The Resistance', ['Dr. Watson'], 'dr wats').cards).toEqual(['Dr. Watson']);
    expect(match('The Resistance', ['Dr. Watson'], 'atson').matches).toBe(false);
  });

  it('matches short terms at word boundaries and keeps phrases within one name', () => {
    expect(match('Training room', ['Dracula', 'Korak', 'Time Traveler'], 'Ra').matches).toBe(false);
    expect(match('Desert Patrol', ['Ra', 'Time Traveler'], 'Ra').cards).toEqual(['Ra']);
    expect(match('Draft', ['War', 'Woman'], 'War Woman').matches).toBe(true);
    expect(match('Draft', ['War', 'Woman'], '"War Woman"').matches).toBe(false);
  });

  it('shows card names only from matching alternatives and honors exclusions', () => {
    expect(match('Paris', ['War Woman', 'Dr. Watson'], '(war combat) | "dr. watson"')).toEqual({
      matches: true, cards: ['Dr. Watson'],
    });
    expect(match('Paris', ['War Woman'], 'paris -"war woman"').matches).toBe(false);
  });

  it('supports partial deck titles and shows all decks when cleared', () => {
    expect(match('Time Detectives', [], 'time det')).toEqual({ matches: true, cards: [] });
    expect(match('Empty Deck', [], ' ')).toEqual({ matches: true, cards: [] });
    expect(match('Empty Deck', [], 'musketeers').matches).toBe(false);
  });
});
