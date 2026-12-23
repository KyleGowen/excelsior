import { parseKeywordSearch, type SearchExpression } from '../../../../search/keywordSearch';

type CommunityDeckSearchQuery =
  | { search: string | undefined; expression?: SearchExpression }
  | { error: string; field: 'search' | 'searchMode' };

export function parseCommunityDeckSearchQuery(query: Record<string, unknown>): CommunityDeckSearchQuery {
  const search = typeof query.search === 'string' ? query.search : undefined;
  if (query.searchMode === undefined) return { search };
  if (query.searchMode !== 'keywords') {
    return { error: 'Use keywords for searchMode.', field: 'searchMode' };
  }
  if (query.search !== undefined && search === undefined) {
    return { error: 'Enter a single search query.', field: 'search' };
  }

  const result = parseKeywordSearch(search ?? '');
  if ('error' in result) return { error: result.error, field: 'search' };
  return result.expression ? { search, expression: result.expression } : { search };
}
