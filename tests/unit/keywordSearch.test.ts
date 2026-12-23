import { matchesSearch, matchesSearchTerm, normalizeSearchText, parseKeywordSearch } from '../../src/search/keywordSearch';

const fields = ['Atom Eve', 'Teammate may\n  avoid the attack.', 'A & B: Play (Once)', 'Jean-Luc'].map(normalizeSearchText);

function matches(query: string): boolean {
  const result = parseKeywordSearch(query);
  if ('error' in result) throw new Error(result.error);
  return matchesSearch(result.expression, (term) => fields.some((field) => matchesSearchTerm(field, term)));
}

describe('keyword search', () => {
  it.each([
    ['  ', true], ['avoid teammate', true], ['eve&avoid', true], ['eve AND avoid', true],
    ['eve OR invincible avoid', true], ['(eve OR invincible) block', false],
    ['invincible | ("atom eve" & avoid)', true], ['"Teammate May Avoid"', true],
    ['"teammate avoid"', false], ['"atom eve teammate"', false], ['"mat"', false],
    ['"A & B: Play (Once)"', true], ['"Jean-Luc"', true], ['jean-luc', true],
    ['avoid -"atom eve"', false], ['avoid -(invincible | block)', true],
    ['avoid -(eve OR block)', false], ['avoid -block', true],
  ])('evaluates %s', (query, expected) => expect(matches(query)).toBe(expected));

  it.each(['"teammate', '(avoid', 'avoid)', 'avoid &', 'avoid | | teammate', '- avoid', '-', '""', 'x'.repeat(201)])(
    'provides a syntax message for %s',
    (query) => expect(parseKeywordSearch(query)).toEqual({ error: expect.any(String) }),
  );
});
