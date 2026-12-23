import { useEffect, useState } from 'react';
import { parseKeywordSearch, type SearchExpression } from '../../../../src/search/keywordSearch';

interface ValidSearch {
  text: string;
  expression: SearchExpression | null;
}

const EMPTY_SEARCH: ValidSearch = { text: '', expression: null };

export function useKeywordSearch(delay = 250) {
  const [input, setInput] = useState({ value: '', error: '' });
  const [validSearch, setValidSearch] = useState(EMPTY_SEARCH);
  const [debouncedSearch, setDebouncedSearch] = useState(EMPTY_SEARCH);

  useEffect(() => {
    if (!delay) return;
    const timer = setTimeout(() => setDebouncedSearch(validSearch), delay);
    return () => clearTimeout(timer);
  }, [validSearch, delay]);

  function setValue(value: string) {
    const result = parseKeywordSearch(value);
    if ('error' in result) {
      setInput({ value, error: result.error });
      return;
    }
    const text = value.trim();
    setInput({ value, error: '' });
    setValidSearch((previous) => previous.text === text ? previous : { text, expression: result.expression });
  }

  return { ...input, setValue, applied: delay ? debouncedSearch : validSearch };
}
