import { matchesSearchTerm, normalizeSearchText, type SearchExpression, type SearchTerm } from '../../contracts/keywordSearch';
import type { CatalogCard } from '../../lib/api/types';
import {
  cardAbilityText, cardDisplayName, compareDbvCatalogCards, createCardSearchPredicate, isAnyCharacterSpecialCard,
} from '../../lib/catalog/catalogTypeMap';
import { advancedUniverseMatchesCharacter, specialCardMatchesCharacter } from '../../lib/catalog/characterStacks';
import { dedupeToDefaultCatalogCards, variantGroupKey } from '../../lib/catalog/defaultCatalogCards';
import { dedupeFoilCatalogCards, isFoilCard, matchesHasFoilFilter, type FoilCardMapLookup } from '../../lib/catalog/foilCatalog';
import { cardMatchesDbvFilters } from './filters/dbvFilterPredicates';
import type { DbvFilterState } from './filters/dbvFilterTypes';

interface StackOptions {
  characters: CatalogCard[];
  specials: CatalogCard[];
  advancedUniverse: CatalogCard[];
  expression: SearchExpression | null;
  filters: DbvFilterState;
  setFilter: string;
  hasFoil: boolean;
  hideAlts: boolean;
  foilLookup: FoilCardMapLookup;
}

interface Excerpt {
  before: string;
  match: string;
  after: string;
}

export interface DatabaseStack {
  name: string;
  characters: CatalogCard[];
  specials: CatalogCard[];
  advancedUniverse: CatalogCard[];
  hits: Set<string>;
  reason?: Excerpt;
}

function positiveTerms(expression: SearchExpression, negative = false): SearchTerm[] {
  switch (expression.kind) {
    case 'term':
    case 'phrase': return negative ? [] : [expression];
    case 'not': return positiveTerms(expression.operand, !negative);
    default: return expression.operands.flatMap((child) => positiveTerms(child, negative));
  }
}

function excerpt(text: string, terms: SearchTerm[]): Excerpt | undefined {
  const source = text.trim().replace(/\s+/g, ' ');
  const normalized = normalizeSearchText(source);
  const term = terms.find((t) => matchesSearchTerm(normalized, t));
  if (!term) return;
  const start = normalized.indexOf(term.value);
  const end = start + term.value.length;
  const left = start > 36 ? source.lastIndexOf(' ', start - 30) + 1 : 0;
  const right = source.indexOf(' ', end + 25);
  return {
    before: (left ? '…' : '') + source.slice(left, start),
    match: source.slice(start, end),
    after: right < 0 ? source.slice(end) : source.slice(end, right) + '…',
  };
}

function explain(card: CatalogCard, terms: SearchTerm[], isCharacter: boolean): Excerpt {
  if (isFoilCard(card) && terms.some((t) => t.kind === 'term' && t.value === 'foil')) {
    return { before: 'Printing · ', match: 'Foil', after: '' };
  }
  const name = excerpt(cardDisplayName(card), terms);
  if (name) return isCharacter ? { before: 'Character name · ', match: cardDisplayName(card), after: '' } : name;
  const text = excerpt(cardAbilityText(card) || String(card.card_description ?? ''), terms);
  if (text) return text;
  const artist = card.artist;
  if (artist && terms.some((term) => createCardSearchPredicate(term)({ artist }))) {
    return { before: 'Artist · ', match: artist, after: '' };
  }
  return { before: 'Matching card · ', match: cardDisplayName(card), after: '' };
}

/** Qualify whole groups. A search hit and the card satisfying the icon filters may differ. */
export function databaseStacks(options: StackOptions): DatabaseStack[] {
  const { expression, filters, setFilter, hasFoil, hideAlts, foilLookup } = options;
  const matches = createCardSearchPredicate(expression);
  const terms = expression ? positiveTerms(expression) : [];
  const inScope = (card: CatalogCard) => (!setFilter || card.set === setFilter)
    && matchesHasFoilFilter(card, foilLookup.baseToFoil, hasFoil);
  const printings = (cards: CatalogCard[], type: 'characters' | 'special-cards' | 'advanced-universe') => {
    // Choose the best printing per card, even when a different card matches the text.
    // Keep the base printing unless only the foil matches (e.g. the foil keyword).
    const searchResults = expression ? cards.filter(matches) : [];
    const matched = new Set(searchResults.map((card) => card.id));
    const visible = dedupeFoilCatalogCards(cards, foilLookup.foilToBase);
    const matchingPrints = dedupeFoilCatalogCards(searchResults, foilLookup.foilToBase);
    const candidates = [...new Set([...visible, ...matchingPrints])];
    if (!hideAlts) return candidates;

    const preferred = new Map<string, CatalogCard[]>();
    const score = (card: CatalogCard) => (inScope(card) ? 2 : 0) + Number(matched.has(card.id));
    for (const card of candidates) {
      const key = variantGroupKey(card, type) ?? card.id;
      const group = preferred.get(key);
      if (!group || score(card) > score(group[0])) preferred.set(key, [card]);
      else if (score(card) === score(group[0])) group.push(card);
    }
    return dedupeToDefaultCatalogCards([...preferred.values()].flat(), type).cards;
  };
  const characters = printings(options.characters, 'characters')
    .sort((a, b) => compareDbvCatalogCards(a, b, 'characters'));
  const specials = printings(options.specials.filter((c) => !isAnyCharacterSpecialCard(c)), 'special-cards')
    .sort((a, b) => compareDbvCatalogCards(a, b, 'special-cards'));
  const groups = new Map<string, CatalogCard[]>();
  for (const character of characters) {
    const name = cardDisplayName(character).trim();
    const group = groups.get(name);
    if (group) group.push(character);
    else groups.set(name, [character]);
  }

  const result: DatabaseStack[] = [];
  for (const [name, group] of groups) {
    if (!group.some((c) => cardMatchesDbvFilters(c, 'characters', filters))) continue;
    const linked = specials.filter((c) => specialCardMatchesCharacter(c, name));
    const advancedUniverse = printings(
      options.advancedUniverse.filter((c) => advancedUniverseMatchesCharacter(c, name)), 'advanced-universe',
    ).sort((a, b) => compareDbvCatalogCards(a, b, 'advanced-universe'));
    // Advanced Universe has function icons but does not support the Special power filter.
    const matchesIcons = linked.some((c) => cardMatchesDbvFilters(c, 'special-cards', filters)) ||
      (!filters.powerTypes.length && advancedUniverse.some((c) => cardMatchesDbvFilters(c, 'advanced-universe', filters)));
    if (!matchesIcons) continue;
    const cards = [...group, ...linked, ...advancedUniverse];
    if (!cards.some(inScope)) continue;

    const stack: DatabaseStack = { name, characters: group, specials: linked, advancedUniverse, hits: new Set() };
    if (expression) {
      const found = cards.filter(matches);
      if (!found.length) continue;
      // Only Specials suppress owner-only hits. Advanced Universe cards match their printed character.
      const direct = found.filter((c) => !linked.includes(c) ||
        matches({ ...c, character: '', character_name: '' }));
      const evidence = direct.length ? direct : found;
      if (terms.length) {
        for (const c of evidence) stack.hits.add(c.id);
        stack.reason = explain(evidence[0], terms, group.includes(evidence[0]));
      }
    }
    result.push(stack);
  }
  // Keep the catalog's alphabetical ordering within each group.
  const named = (stack: DatabaseStack) => stack.characters.some((c) => stack.hits.has(c.id)) &&
    terms.some((term) => matchesSearchTerm(normalizeSearchText(stack.name), term));
  return result.sort((a, b) => Number(named(b)) - Number(named(a)));
}
