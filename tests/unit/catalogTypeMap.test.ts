import { presentCatalog } from '../../src/services/catalog-presentation/presentCatalog';
import type { CatalogCard } from '../../frontend/src/lib/api/types';
import {
  ADD_CARDS_ANY_CHARACTER_SPECIALS_TAB,
  ADD_CARDS_TAB_ORDER,
  ADD_CARDS_TYPE_TABS,
  ANY_CHARACTER_SPECIALS_TAB,
  DATABASE_TYPE_TABS,
  DBV_STACK_TABS,
  isDbvStackTab,
  addCardsCatalogTypeForTab,
  cardMatchesDbvTab,
  cardMatchesSearchQuery,
  compareCatalogCards,
  dbvCatalogTypeForTab,
} from '../../frontend/src/lib/catalog/catalogTypeMap';

describe('cardMatchesSearchQuery artist credit', () => {
  const card: CatalogCard = { id: '1', name: 'Card', artist: 'M. Ordoñez', is_foil: true };

  it('matches partial artist names, ignoring case and accents, alongside the foil qualifier', () => {
    expect(cardMatchesSearchQuery(card, '  ORDOnez  ')).toBe(true);
    expect(cardMatchesSearchQuery(card, 'foil m. ordoñez')).toBe(true);
    expect(cardMatchesSearchQuery({ ...card, is_foil: false }, 'foil ordonez')).toBe(false);
  });

  it('still matches card names when the artist is missing', () => {
    expect(cardMatchesSearchQuery({ ...card, artist: null }, 'card')).toBe(true);
    expect(cardMatchesSearchQuery({ ...card, artist: null }, 'ordonez')).toBe(false);
  });
});

describe('cardMatchesSearchQuery foil keyword', () => {
  const foilCard: CatalogCard = {
    id: 'foil-1',
    name: 'Tarzan',
    is_foil: true,
  };
  const baseCard: CatalogCard = {
    id: 'base-1',
    name: 'Tarzan',
    is_foil: false,
  };

  it('evaluates foil within its own branch and lets quoting search for the literal word', () => {
    const nonFoil = { ...baseCard, card_text: 'Avoid an attack with a foil card.' };
    expect(cardMatchesSearchQuery(nonFoil, '(foil tarzan) | avoid')).toBe(true);
    expect(cardMatchesSearchQuery(nonFoil, 'tarzan -foil')).toBe(true);
    expect(cardMatchesSearchQuery(foilCard, 'tarzan -foil')).toBe(false);
    expect(cardMatchesSearchQuery(nonFoil, '"foil"')).toBe(true);
    expect(cardMatchesSearchQuery(foilCard, '"foil"')).toBe(false);
  });

  it('matches all foil cards when query is foil only', () => {
    expect(cardMatchesSearchQuery(foilCard, 'foil')).toBe(true);
    expect(cardMatchesSearchQuery(baseCard, 'foil')).toBe(false);
  });

  it('combines foil keyword with text search', () => {
    expect(cardMatchesSearchQuery(foilCard, 'foil tarzan')).toBe(true);
    expect(cardMatchesSearchQuery(baseCard, 'foil tarzan')).toBe(false);
    expect(cardMatchesSearchQuery(foilCard, 'foil batman')).toBe(false);
  });

  it('does not require foil for plain text queries', () => {
    expect(cardMatchesSearchQuery(baseCard, 'tarzan')).toBe(true);
    expect(cardMatchesSearchQuery(foilCard, 'tarzan')).toBe(true);
  });

  it('matches mission and event cards by mission-set name', () => {
    const mission: CatalogCard = {
      id: 'mission-1',
      name: 'Professor Angell\'s Investigation',
      mission_set: 'The Call of Cthulhu',
    };
    const event: CatalogCard = {
      id: 'event-1',
      name: 'Stars Align',
      mission_set: 'The Call of Cthulhu',
    };

    expect(cardMatchesSearchQuery(mission, 'cthul')).toBe(true);
    expect(cardMatchesSearchQuery(event, 'CALL OF CTHULHU')).toBe(true);
    expect(cardMatchesSearchQuery(mission, 'king of the jungle')).toBe(false);
  });
});

describe('catalog keyword expressions', () => {
  const special: CatalogCard = {
    id: 'special', card_name: 'Dotar Sojat', character_name: 'John Carter of Mars',
    card_effect: 'Teammate may avoid 1 attack.', artist: 'M. Ordoñez',
  };

  it('combines terms across card text, linked name, and artist', () => {
    expect(cardMatchesSearchQuery(special, 'avoid teammate')).toBe(true);
    expect(cardMatchesSearchQuery(special, '"John Carter" & avoid ordonez')).toBe(true);
    expect(cardMatchesSearchQuery(special, '"teammate avoid"')).toBe(false);
    expect(cardMatchesSearchQuery(special, '“teammate may avoid”')).toBe(true);
    expect(cardMatchesSearchQuery(special, '"mars teammate"')).toBe(false);
  });
});

describe.each(['raw', 'presented'] as const)('cardMatchesSearchQuery %s aspect location', (source) => {
  const fragileInsignificantBeings: CatalogCard = {
    id: 'fragile-insignificant-beings',
    card_name: 'Fragile Insignificant Beings',
    set: 'SKY',
    set_number: '376',
    location: 'Streets of Chicago',
    aspect_description: 'Each player is -3 to Venture Total for each Special card they have in play at the End of Battle Phase.',
  };
  const matches = (card: CatalogCard, query: string) => cardMatchesSearchQuery(
    source === 'presented' ? presentCatalog([card], 'aspects', [], [])[0] as CatalogCard : card,
    query,
  );

  it.each(['street', 'Chicago', 'Streets of Chicago', 'STREETS OF CHICAGO'])(
    'finds Fragile Insignificant Beings using %s',
    (query) => {
      expect(matches(fragileInsignificantBeings, query)).toBe(true);
    },
  );

  it('keeps card-name and rules-text search working', () => {
    expect(matches(fragileInsignificantBeings, 'fragile')).toBe(true);
    expect(matches(fragileInsignificantBeings, 'Venture Total')).toBe(true);
  });

  it('does not match a different or missing location', () => {
    expect(matches(fragileInsignificantBeings, 'The Greene Farm')).toBe(false);
    expect(matches({ ...fragileInsignificantBeings, location: null }, 'street')).toBe(false);
    const { location: _location, ...withoutLocation } = fragileInsignificantBeings;
    expect(matches(withoutLocation, 'street')).toBe(false);
  });

  it('still requires a foil printing when foil is combined with a location', () => {
    expect(matches({ ...fragileInsignificantBeings, is_foil: false }, 'foil chicago')).toBe(false);
    expect(matches({ ...fragileInsignificantBeings, is_foil: true }, 'foil chicago')).toBe(true);
  });
});

describe('cardMatchesSearchQuery printed card typo', () => {
  const matches = (card:CatalogCard, query:string) => cardMatchesSearchQuery(presentCatalog([card], 'aspects', [], [])[0] as CatalogCard, query);
  const hiddenDanger: CatalogCard = {
    id: 'hidden-danger',
    card_name: 'Hidden Danger',
    set: 'SKY',
    set_number: '379',
    location: 'The Greene Farm',
    aspect_description: 'Any attack made on any character may be shifted to any Front Line character.',
  };

  it.each(['Green', 'Greene', 'The Green Farm', 'The Greene Farm'])(
    'finds Hidden Danger using %s',
    (query) => {
      expect(matches(hiddenDanger, query)).toBe(true);
    },
  );

  it('keeps the alias specific to the Skybound Hidden Danger printing', () => {
    expect(matches({ ...hiddenDanger, card_name: 'Hershel Greene' }, '"The Green Farm"')).toBe(false);
    expect(matches({ ...hiddenDanger, set_number: '380' }, '"The Green Farm"')).toBe(false);
    expect(matches(hiddenDanger, 'Hidden Danger')).toBe(true);
  });
});

describe('compareCatalogCards power-cards', () => {
  const card = (id: string, power_type: string, value: number): CatalogCard => ({
    id,
    name: `${value} - ${power_type}`,
    power_type,
    value,
  });

  it('sorts by power type order then ascending value', () => {
    const unsorted: CatalogCard[] = [
      card('any7', 'Any-Power', 7),
      card('int3', 'Intelligence', 3),
      card('combat2', 'Combat', 2),
      card('energy1', 'Energy', 1),
      card('bf4', 'Brute Force', 4),
      card('mp5', 'Multi-Power', 5),
      card('energy3', 'Energy', 3),
      card('combat6', 'Combat', 6),
    ];

    const sorted = [...unsorted].sort((a, b) => compareCatalogCards(a, b, 'power-cards'));

    expect(sorted.map((c) => c.id)).toEqual([
      'energy1',
      'energy3',
      'combat2',
      'combat6',
      'bf4',
      'int3',
      'mp5',
      'any7',
    ]);
  });

  it('treats hyphen and space power type spellings as equivalent', () => {
    const a = card('mp1', 'Multi Power', 3);
    const b = card('mp2', 'Multi-Power', 4);
    expect(compareCatalogCards(a, b, 'power-cards')).toBeLessThan(0);
    expect(compareCatalogCards(b, a, 'power-cards')).toBeGreaterThan(0);
  });
});

describe('Add Cards tab metadata', () => {
  it('places Any-Char immediately after Special', () => {
    const specialIndex = ADD_CARDS_TAB_ORDER.indexOf('special-cards');

    expect(ADD_CARDS_TAB_ORDER[specialIndex + 1]).toBe(ADD_CARDS_ANY_CHARACTER_SPECIALS_TAB);
    expect(ADD_CARDS_TYPE_TABS[specialIndex + 1]).toMatchObject({
      tab: ADD_CARDS_ANY_CHARACTER_SPECIALS_TAB,
      shortLabel: 'Any-Char',
    });
  });

  it('resolves the Any-Char virtual tab to the special catalog type', () => {
    expect(addCardsCatalogTypeForTab(ADD_CARDS_ANY_CHARACTER_SPECIALS_TAB)).toBe('special-cards');
    expect(addCardsCatalogTypeForTab('special-cards')).toBe('special-cards');
    expect(addCardsCatalogTypeForTab('all')).toBeNull();
    expect(addCardsCatalogTypeForTab('stacks')).toBeNull();
  });
});

describe('Database Any Character tab', () => {
  it('keeps Any Character outside the three linked types and reuses the Special catalog', () => {
    expect(DBV_STACK_TABS.map(({ tab }) => tab)).toEqual(['characters', 'special-cards', 'advanced-universe']);
    expect(DATABASE_TYPE_TABS.filter(({ tab }) => isDbvStackTab(tab))).toEqual(DBV_STACK_TABS);
    expect(DATABASE_TYPE_TABS[3]).toEqual({
      tab: ANY_CHARACTER_SPECIALS_TAB,
      label: 'Any Character',
      shortLabel: 'Any Char',
    });
    expect(dbvCatalogTypeForTab(ANY_CHARACTER_SPECIALS_TAB)).toBe('special-cards');
  });

  it('moves linked Any Character specials from Special Cards regardless of set', () => {
    const cards: CatalogCard[] = [
      { id: 'erb', name: 'ERB Any Character', character: 'Any Character', set: 'ERB' },
      { id: 'sky', name: 'Skybound Any Character', character: 'Any Character', set: 'SKY' },
      { id: 'erbp', name: 'ERB Promo', character: 'Any Character', set: 'ERBP' },
      { id: 'skyp', name: 'Skybound Promo', character: 'Any Character', set: 'SKYP' },
      { id: 'promo', name: 'Other Promo', character_name: 'any character', set: 'PROMO' },
      {
        id: 'specific',
        name: 'Specific Character',
        character: 'Mr. Hyde',
        set: 'ERB',
        card_text: 'Opponent may not use Any Character Special cards.',
      },
    ];

    expect(cards.filter((card) => cardMatchesDbvTab(card, ANY_CHARACTER_SPECIALS_TAB)).map((card) => card.id))
      .toEqual(['erb', 'sky', 'erbp', 'skyp', 'promo']);
    expect(cards.filter((card) => cardMatchesDbvTab(card, 'special-cards')).map((card) => card.id))
      .toEqual(['specific']);
  });
});
