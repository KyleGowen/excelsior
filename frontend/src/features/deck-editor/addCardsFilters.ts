import type { CatalogCard, CatalogType } from '../../lib/api/types';
import {
  createCardSearchPredicate,
  compareCatalogCards,
  CATALOG_TYPES,
  isAnyCharacterSpecialCard,
  type CatalogTypeMeta,
} from '../../lib/catalog/catalogTypeMap';
import { compareSetThenSetNumber } from '../../lib/catalog/catalogSetSort';
import type { CharacterStack } from '../../lib/catalog/characterStacks';
import { stackCardsInAddOrder } from '../../lib/catalog/characterStacks';
import type { MissionSet } from '../../lib/catalog/missionSets';
import type { DbvFilterState } from '../database/filters/dbvFilterTypes';
import { cardMatchesDbvFilters } from '../database/filters/dbvFilterPredicates';
import {
  catalogTypeSupportsHideUnusables,
} from '../../lib/deck-usability';
import type { AddCardsSection } from './addCardsCatalog';
import type { SearchExpression } from '../../../../src/search/keywordSearch';

export interface AddCardsFilterOptions {
  searchQuery: SearchExpression | string | null;
  setFilter: string;
  hideUnusables: boolean;
  usableByIdentity?: ReadonlyMap<string, boolean>;
  dynamicFilters?: DbvFilterState;
  specialScope?: 'character-specific' | 'any-character';
}

export function matchesSetFilter(card: CatalogCard, setFilter: string): boolean {
  if (!setFilter) return true;
  return String(card.set ?? '') === setFilter;
}

export function isCharacterSpecificSpecialCard(card: CatalogCard): boolean {
  return !isAnyCharacterSpecialCard(card);
}

function cardPassesSpecialScope(
  card: CatalogCard,
  catalogType: CatalogType,
  options: AddCardsFilterOptions,
): boolean {
  if (catalogType !== 'special-cards' || !options.specialScope) return true;
  return options.specialScope === 'any-character'
    ? isAnyCharacterSpecialCard(card)
    : isCharacterSpecificSpecialCard(card);
}

function truthyFlag(card: CatalogCard, ...keys: string[]): boolean {
  return keys.some((key) => {
    const value = card[key];
    return value === true || value === 'true' || value === 1 || value === '1';
  });
}

function specialFunctionSortIndex(card: CatalogCard): number {
  if (truthyFlag(card, 'is_cataclysm', 'cataclysm')) return 0;
  if (truthyFlag(card, 'is_ambush', 'ambush')) return 1;
  if (truthyFlag(card, 'is_assist', 'assist')) return 2;
  return 3;
}

function compareAnyCharacterSpecialCards(a: CatalogCard, b: CatalogCard): number {
  const setNumberCmp = compareSetThenSetNumber(a, b);
  if (setNumberCmp !== 0) return setNumberCmp;

  const functionCmp = specialFunctionSortIndex(a) - specialFunctionSortIndex(b);
  if (functionCmp !== 0) return functionCmp;

  return compareCatalogCards(a, b, 'special-cards');
}

export function cardPassesAddCardsFilters(
  card: CatalogCard,
  catalogType: CatalogType,
  options: AddCardsFilterOptions,
): boolean {
  return createCardSearchPredicate(options.searchQuery)(card) && cardPassesAddCardsConstraints(card, catalogType, options);
}

function cardPassesAddCardsConstraints(
  card: CatalogCard,
  catalogType: CatalogType,
  options: AddCardsFilterOptions,
): boolean {
  if (!cardPassesSpecialScope(card, catalogType, options)) return false;
  if (!matchesSetFilter(card, options.setFilter)) return false;
  if (options.dynamicFilters && !cardMatchesDbvFilters(card, catalogType, options.dynamicFilters)) {
    return false;
  }

  if (
    options.hideUnusables &&
    catalogTypeSupportsHideUnusables(catalogType) &&
    !(options.usableByIdentity?.get(`${catalogType}:${card.id}`) === true)
  ) {
    return false;
  }

  return true;
}

/** Filter and sort cards for a single catalog type tab. */
export function filterAndSortTypeCardsWithOptions(
  cards: CatalogCard[],
  catalogType: CatalogType,
  options: AddCardsFilterOptions,
): CatalogCard[] {
  const matches = createCardSearchPredicate(options.searchQuery);
  const result = cards.filter((c) => matches(c) && cardPassesAddCardsConstraints(c, catalogType, options));
  result.sort((a, b) =>
    catalogType === 'special-cards' && options.specialScope === 'any-character'
      ? compareAnyCharacterSpecialCards(a, b)
      : compareCatalogCards(a, b, catalogType),
  );
  return result;
}

/**
 * Build non-empty type sections in catalog order for the All tab.
 */
export function buildAddCardsSectionsWithOptions(
  cardsByType: Partial<Record<CatalogType, CatalogCard[]>>,
  options: AddCardsFilterOptions,
): AddCardsSection[] {
  const sections: AddCardsSection[] = [];
  const matches = createCardSearchPredicate(options.searchQuery);

  for (const meta of CATALOG_TYPES) {
    const raw = cardsByType[meta.type] ?? [];
    const filtered = raw.filter((c) => matches(c) && cardPassesAddCardsConstraints(c, meta.type, options));
    if (filtered.length === 0) continue;
    filtered.sort((a, b) => compareCatalogCards(a, b, meta.type));
    sections.push({ meta, cards: filtered });
  }

  return sections;
}

function filterCharacterStackForDisplay(
  stack: CharacterStack,
  options: AddCardsFilterOptions,
): CharacterStack | null {
  const characterVisible = cardPassesAddCardsConstraints(stack.character, 'characters', options);
  const specials = stack.specials.filter((c) =>
    cardPassesAddCardsConstraints(c, 'special-cards', options),
  );
  const advancedUniverse = stack.advancedUniverse.filter((c) =>
    cardPassesAddCardsConstraints(c, 'advanced-universe', options),
  );

  const anyVisible = characterVisible || specials.length > 0 || advancedUniverse.length > 0;
  if (!anyVisible) return null;

  return {
    ...stack,
    specials,
    advancedUniverse,
  };
}

export function filterCharacterStacksWithOptions(
  stacks: CharacterStack[],
  options: AddCardsFilterOptions,
): CharacterStack[] {
  const matches = createCardSearchPredicate(options.searchQuery);

  const result: CharacterStack[] = [];
  for (const stack of stacks) {
    const filtered = filterCharacterStackForDisplay(stack, options);
    if (!filtered) continue;
    const matchesStack = stackCardsInAddOrder(filtered).some(({ card, catalogType }) =>
      cardPassesAddCardsConstraints(card, catalogType, options) &&
      matches({ name: filtered.characterName, artist: card.artist ?? null, is_foil: card.is_foil ?? false }),
    );
    if (matchesStack) result.push(filtered);
  }
  return result;
}

export function filterMissionSetsWithOptions(
  sets: MissionSet[],
  options: AddCardsFilterOptions,
): MissionSet[] {
  const matches = createCardSearchPredicate(options.searchQuery);
  const result: MissionSet[] = [];
  for (const set of sets) {
    const missions = set.missions.filter((card) => cardPassesAddCardsConstraints(card, 'missions', options));
    if (missions.some((card) => matches({ ...card, mission_set: set.missionSetName }))) {
      result.push({ ...set, missions });
    }
  }
  return result;
}

export type { CatalogTypeMeta };
