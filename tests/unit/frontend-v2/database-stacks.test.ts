import { decodeCatalogPresentation } from '../../../frontend/src/lib/api/catalogPresentation';
import { presentCatalog } from '../../../src/services/catalog-presentation/presentCatalog';
import { parseKeywordSearch } from '../../../src/search/keywordSearch';
import { parseSavedDatabaseViewState } from '../../../src/savedDatabaseViews/savedDatabaseViewState';
import { databaseStacks } from '../../../frontend/src/features/database/databaseStacks';
import { EMPTY_DBV_FILTER_STATE } from '../../../frontend/src/features/database/filters/dbvFilterTypes';
import { captureSavedDatabaseViewState, normalizeSavedDatabaseViewState } from '../../../frontend/src/features/database/savedDatabaseViewState';
import { buildFoilCardMapLookup } from '../../../frontend/src/lib/catalog/foilCatalog';
import type { CatalogCard } from '../../../frontend/src/lib/api/types';

const characters: CatalogCard[] = [
  { id: 'g', name: 'Glenn', combat: 3, set: 'SKY', special_abilities: 'Ignores grid requirements.' },
  { id: 'm', name: 'Maggie', combat: 5, set: 'SKY', set_number: '163' },
  { id: 'h', name: 'The Hilltop', combat: 6, set: 'SKY' },
  { id: 'z', name: 'Nobody', combat: 7 },
];
const specials: CatalogCard[] = [
  { id: 'r', character: 'Maggie', name: 'Pent Up Rage', icons: ['Brute Force'], set: 'SKY' },
  { id: 't', character: 'Maggie', name: 'Triage', card_effect: 'May target a teammate.', set: 'SKY' },
  { id: 'a', character: 'Glenn', name: 'Rescue', card_effect: 'May defend Maggie.', set: 'SKY', icon_defensive_shield: true },
  { id: 'b', character: 'Glenn', name: 'Survivalist', set: 'SKY', icons: ['Combat'] },
  { id: 'c', character_name: 'The Hilltop', name: "Maggie's Leadership", set: 'SKY' },
  { id: 'd', character: 'Any Character', name: 'Anywhere', card_effect: 'May defend a teammate.' },
];
const defaults = {
  characters, specials, advancedUniverse: [] as CatalogCard[], filters: EMPTY_DBV_FILTER_STATE,
  foilLookup: buildFoilCardMapLookup([]), setFilter: '', hasFoil: false, hideAlts: true,
};
function find(query: string, overrides: Partial<typeof defaults> = {}) {
  const parsed = parseKeywordSearch(query);
  if ('error' in parsed) throw new Error(parsed.error);
  const data = { ...defaults, ...overrides };
  const foils = Array.from(data.foilLookup.baseToFoil, ([baseCardId, foilCardId]) => ({
    baseCardId, foilCardId, cardType: 'characters',
  }));
  return databaseStacks({
    ...data, expression: parsed.expression,
    characters: decodeCatalogPresentation(presentCatalog(data.characters, 'characters', foils, data.characters)),
    specials: decodeCatalogPresentation(presentCatalog(data.specials, 'special-cards', [], data.characters)),
    advancedUniverse: decodeCatalogPresentation(presentCatalog(data.advancedUniverse, 'advanced-universe', [], data.characters)),
  });
}

describe('Linked database stacks', () => {
  it('returns the full stack for an Advanced Universe description or name and highlights direct hits only', () => {
    const advancedUniverse: CatalogCard[] = [
      { id: 'u', name: 'Teamwork', character: 'Glenn', card_description: 'First teammate must attack.', set: 'ERB' },
      { id: 'v', name: 'Teamwork', character_name: 'Maggie', set: 'ERB' },
      { id: 'x', name: 'Generic', character: 'Any Character' },
      { id: 'y', name: 'Unlinked' },
    ];
    const rows = find('Teamwork', { advancedUniverse });
    expect(rows.map((r) => r.advancedUniverse.map((c) => c.id))).toEqual([['u'], ['v']]);
    const [glenn] = find('"first teammate"', { advancedUniverse, setFilter: 'ERB' });
    expect(glenn.name).toBe('Glenn');
    expect(glenn.specials).toHaveLength(2);
    expect([...glenn.hits]).toEqual(['u']);
    expect(glenn.reason).toEqual({ before: '', match: 'First teammate', after: ' must attack.' });
    expect([...find('Glenn', { advancedUniverse })[0].hits]).toEqual(['g', 'u']);
    expect(find('Generic OR Unlinked', { advancedUniverse })).toHaveLength(0);
  });

  it('highlights both Rick Grimes Advanced Universe cards by owner and only the matching card by title or text', () => {
    const rick = {
      characters: [{ id: 'rick', name: 'Rick Grimes' }],
      specials: [
        { id: 'morgan', character: 'Rick Grimes', name: 'Morgan Jones', card_effect: 'Shift an attack to Rick.' },
        { id: 'riot', character: 'Rick Grimes', name: 'Riot Gear', card_effect: 'Avoid 1 attack.' },
      ],
      advancedUniverse: [
        { id: 'caliber', character: 'Rick Grimes', name: '.45 Caliber' },
        { id: 'team', character_name: 'Rick Grimes', name: 'Teamwork', card_description: 'First teammate must attack.' },
      ],
    };
    const [row] = find('rick', rick);
    expect(row.hits).toEqual(new Set(['rick', 'morgan', 'caliber', 'team']));
    expect(row.reason?.match).toBe('Rick Grimes');
    expect([...find('Caliber', rick)[0].hits]).toEqual(['caliber']);
    expect([...find('teammate', rick)[0].hits]).toEqual(['team']);
    expect([...find('avoid', rick)[0].hits]).toEqual(['riot']);
  });

  it('allows a linked Advanced Universe function match without bypassing Special power constraints', () => {
    const advancedUniverse = [
      { id: 'z1', name: 'Staff', character: 'Nobody', icon_offensive_swords: true },
      { id: 'm1', name: 'Sword', character: 'Maggie', icon_offensive_swords: true },
    ];
    const filters = { ...EMPTY_DBV_FILTER_STATE, functionIcons: ['icon_offensive_swords' as const] };
    expect(find('', { advancedUniverse, filters }).map((r) => r.name)).toEqual(['Maggie', 'Nobody']);
    expect(find('teammate', { advancedUniverse, filters })[0].advancedUniverse).toMatchObject([advancedUniverse[1]]);
    expect(find('', { advancedUniverse, filters: { ...filters, powerTypes: ['Brute Force'] } })).toHaveLength(0);
  });

  it('ranks the named character first and explains references in text and titles', () => {
    const rows = find('mAGGie');
    expect(rows.map((r) => r.name)).toEqual(['Maggie', 'Glenn', 'The Hilltop']);
    expect(rows.map((r) => [...r.hits])).toEqual([['m'], ['a'], ['c']]);
    expect(rows[0].reason?.before).toContain('Character name');
    expect(rows[1].reason).toEqual({ before: 'May defend ', match: 'Maggie', after: '.' });
    expect(rows[2].reason?.after).toBe("'s Leadership");
    expect(rows[1].specials.map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('keeps unrelated cards, excludes unlinked and generic specials, and handles phrases and abilities', () => {
    const rows = find('teammate');
    expect(rows).toHaveLength(1);
    expect(rows[0].specials).toHaveLength(2);
    expect([...rows[0].hits]).toEqual(['t']);
    expect(find('Anywhere')).toHaveLength(0);
    expect(find('"grid requirements"')[0].reason?.match).toBe('grid requirements');
    expect(find('')).toHaveLength(3);
    expect(find('').every((r) => !r.hits.size && !r.reason)).toBe(true);
  });

  it('requires one Special to pass both icon groups but lets text match another card', () => {
    const filters = { ...EMPTY_DBV_FILTER_STATE, numeric: [{ field: 'combat', op: 'gte' as const, value: 5 }],
      powerTypes: ['Brute Force'] };
    expect(find('teammate', { filters })[0].specials).toHaveLength(2);
    expect(find('teammate', { filters: { ...filters, numeric: [{ field: 'combat', op: 'gte', value: 6 }] } })).toHaveLength(0);
    expect(find('', { filters: { ...EMPTY_DBV_FILTER_STATE, powerTypes: ['Combat'], functionIcons: ['icon_defensive_shield'] } })).toHaveLength(0);
  });

  it('selects matching alternate printings and keeps the other cards with a set or foil filter', () => {
    const alt = { ...characters[1], id: 'alt', artist: 'Example', set_number: '441', set: 'SKYP' };
    const printing = { characters: [...characters, alt], foilLookup: buildFoilCardMapLookup([]) };
    printing.foilLookup.baseToFoil.set('alt', 'altF');
    expect(find('Example', printing)[0].characters).toMatchObject([alt]);
    expect(find('Example', { ...printing, hideAlts: false })[0].characters).toHaveLength(2);
    expect(find('', { ...printing, setFilter: 'SKYP' })[0].specials).toHaveLength(2);
    expect(find('', { ...printing, hasFoil: true })[0].characters).toMatchObject([alt]);
    expect(find('teammate', { ...printing, hasFoil: true })[0].characters).toMatchObject([alt]);
    expect(find('teammate', { ...printing, setFilter: 'SKYP' })[0].characters).toMatchObject([alt]);
    expect(find('Example', printing)[0].reason?.before).toContain('Artist');
  });

  it('searches foil printings without duplicating the character in the default view', () => {
    const foil = { ...characters[1], id: 'mF', is_foil: true };
    const input = { characters: [...characters, foil], foilLookup: buildFoilCardMapLookup([
      { foilCardId: 'mF', baseCardId: 'm', cardType: 'characters' },
    ]) };
    expect(find('Maggie', input)[0].characters).toMatchObject([characters[1]]);
    expect(find('foil', input)[0].characters).toMatchObject([foil]);
    expect(find('foil', input)[0].reason?.match).toBe('Foil');
  });

  it('round trips both filter rows only for linked saved views', () => {
    const state = captureSavedDatabaseViewState({
      tab: 'stacks', search: 'teammate', setFilter: 'SKY', hideAltsFilter: true, hasFoilFilter: false,
      filters: { numeric: [{ field: 'energy', op: 'gte', value: 3 }], powerTypes: ['Combat'],
        functionIcons: ['icon_offensive_swords'], missionSet: '' },
    });
    expect(parseSavedDatabaseViewState(state)).toEqual(state);
    expect(normalizeSavedDatabaseViewState(state, ['SKY'])).toEqual({ state, notices: [] });
    expect(parseSavedDatabaseViewState({ ...state, tab: 'characters' })).toBeNull();
    expect(parseSavedDatabaseViewState({ ...state, tab: 'special-cards' })).toBeNull();
  });
});
