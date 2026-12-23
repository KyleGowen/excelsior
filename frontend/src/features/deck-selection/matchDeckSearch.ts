import type { DeckMetadata } from '../../lib/api/types';
import {
  matchesSearch, matchesSearchTerm, normalizeSearchText, type SearchExpression, type SearchTerm,
} from '../../../../src/search/keywordSearch';

function normalizeDeckSearch(value: string): string {
  return value.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
}

function matchName(name: string, term: SearchTerm, isCardName: boolean): boolean {
  if (term.kind === 'phrase') return matchesSearchTerm(normalizeSearchText(name), term);
  const value = normalizeDeckSearch(term.value);
  if (!value) return false;
  const normalized = normalizeDeckSearch(name);
  if (value.length < 3) return ` ${normalized} `.includes(` ${value} `);
  return isCardName ? ` ${normalized}`.includes(` ${value}`) : normalized.includes(value);
}

export function matchDeckSearch(deck: Pick<DeckMetadata, 'name' | 'cardNames'>, expression: SearchExpression) {
  const cardMatches = new Map<SearchTerm, string[]>();
  function matchingNames(term: SearchTerm): string[] {
    const existing = cardMatches.get(term);
    if (existing) return existing;
    const names = deck.cardNames?.filter((name) => matchName(name, term, true)) ?? [];
    cardMatches.set(term, names);
    return names;
  }
  const matchesTerm = (term: SearchTerm) => matchName(deck.name, term, false) || matchingNames(term).length > 0;

  function contributingNames(node: SearchExpression): string[] {
    switch (node.kind) {
      case 'term':
      case 'phrase': return matchingNames(node);
      case 'not': return [];
      case 'and': return node.operands.flatMap(contributingNames);
      case 'or': return node.operands.filter((operand) => matchesSearch(operand, matchesTerm)).flatMap(contributingNames);
    }
  }

  const matches = matchesSearch(expression, matchesTerm);
  return { matches, cards: matches ? [...new Set(contributingNames(expression))] : [] };
}
