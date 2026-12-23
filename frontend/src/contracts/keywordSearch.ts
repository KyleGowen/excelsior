// Frontend transport contract for keyword search. Keep identical to src/search/keywordSearch.ts.
export type SearchTerm = { kind: 'term' | 'phrase'; value: string };

export type SearchExpression =
  | SearchTerm
  | { kind: 'not'; operand: SearchExpression }
  | { kind: 'and' | 'or'; operands: SearchExpression[] };

type SearchParseResult = { expression: SearchExpression | null } | { error: string };
type Operator = 'and' | 'or' | 'not' | 'open' | 'close';
type Token = SearchTerm | { kind: Operator | 'end' };

export const KEYWORD_SEARCH_MAX_LENGTH = 200;

export function normalizeSearchText(text: string): string {
  return text.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
}

class SearchSyntaxError extends Error {}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  const source = input.replace(/[“”]/g, '"');
  const parts = /\s+|"(?:\\["\\]|[^"\\])*"|[&|()-]|[^\s"&|()-][^\s"&|()]*/gy;
  const operators = new Map<string, Operator>([
    ['&', 'and'], ['AND', 'and'], ['|', 'or'], ['OR', 'or'],
    ['-', 'not'], ['(', 'open'], [')', 'close'],
  ]);

  let offset = 0;
  while (offset < source.length) {
    const part = parts.exec(source)?.[0];
    if (!part) throw new SearchSyntaxError('Close the quote or check the escape inside it.');
    offset = parts.lastIndex;
    if (!part.trim()) continue;

    if (part.startsWith('"')) {
      const value = normalizeSearchText(part.slice(1, -1).replace(/\\(["\\])/g, '$1'));
      if (!value) throw new SearchSyntaxError('Enter a word or phrase inside the quotes.');
      tokens.push({ kind: 'phrase', value });
      continue;
    }

    const kind = operators.get(part);
    if (kind === 'not' && /\s/.test(source[offset] ?? '')) {
      throw new SearchSyntaxError('Put the minus sign directly before the term to exclude.');
    }
    if (kind) tokens.push({ kind });
    else tokens.push({ kind: 'term', value: normalizeSearchText(part) });
  }
  return [...tokens, { kind: 'end' }];
}

function readExpression(tokens: Token[]): SearchExpression | null {
  let index = 0;
  const peek = () => tokens[index].kind;

  function operand(): SearchExpression {
    const token = tokens[index++];
    switch (token.kind) {
      case 'term':
      case 'phrase': return token;
      case 'not': return { kind: 'not', operand: operand() };
      case 'open': {
        const expression = or();
        if (peek() !== 'close') throw new SearchSyntaxError('Close the parenthesis.');
        index++;
        return expression;
      }
      default: throw new SearchSyntaxError('Enter a search term here.');
    }
  }

  function and(): SearchExpression {
    const operands = [operand()];
    while (peek() !== 'end' && peek() !== 'close' && peek() !== 'or') {
      if (peek() === 'and') index++;
      operands.push(operand());
    }
    return operands.length === 1 ? operands[0] : { kind: 'and', operands };
  }

  function or(): SearchExpression {
    const operands = [and()];
    while (peek() === 'or') {
      index++;
      operands.push(and());
    }
    return operands.length === 1 ? operands[0] : { kind: 'or', operands };
  }

  if (peek() === 'end') return null;
  const expression = or();
  if (peek() !== 'end') throw new SearchSyntaxError('Remove the extra closing parenthesis.');
  return expression;
}

export function parseKeywordSearch(input: string): SearchParseResult {
  if (input.length > KEYWORD_SEARCH_MAX_LENGTH) {
    return { error: `Use ${KEYWORD_SEARCH_MAX_LENGTH} characters or fewer.` };
  }
  if (input.includes('\0')) return { error: 'Remove the unsupported character from the query.' };

  try {
    return { expression: readExpression(tokenize(input)) };
  } catch (error) {
    if (error instanceof SearchSyntaxError) return { error: error.message };
    throw error;
  }
}

export function matchesSearch(
  expression: SearchExpression | null,
  matchesTerm: (term: SearchTerm) => boolean,
): boolean {
  if (!expression) return true;
  switch (expression.kind) {
    case 'term':
    case 'phrase': return matchesTerm(expression);
    case 'not': return !matchesSearch(expression.operand, matchesTerm);
    case 'and': return expression.operands.every((operand) => matchesSearch(operand, matchesTerm));
    case 'or': return expression.operands.some((operand) => matchesSearch(operand, matchesTerm));
  }
}

export function escapeSearchRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** `field` and the term value have already been normalized. */
export function matchesSearchTerm(field: string, term: SearchTerm): boolean {
  if (term.kind === 'term') return field.includes(term.value);
  let pattern = phrasePatterns.get(term);
  if (!pattern) {
    const boundary = '[^\\p{L}\\p{N}_]';
    pattern = new RegExp(`(?:^|${boundary})${escapeSearchRegex(term.value)}(?:$|${boundary})`, 'u');
    phrasePatterns.set(term, pattern);
  }
  return pattern.test(field);
}

const phrasePatterns = new WeakMap<SearchTerm, RegExp>();
