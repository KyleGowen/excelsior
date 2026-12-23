import { useId } from 'react';
import { IconSearch } from '../icons';

interface KeywordSearchFieldProps {
  className: string;
  label: string;
  placeholder: string;
  search: { value: string; error: string; setValue: (value: string) => void };
  showSearchIcon?: boolean;
}

export function KeywordSearchField({
  className,
  label,
  placeholder,
  search,
  showSearchIcon = true,
}: KeywordSearchFieldProps) {
  const id = useId();
  const tipsId = `${id}-tips`;
  const errorId = `${id}-error`;

  return (
    <div className={`keyword-search ${className}`} role="search" aria-label={label}>
      <div className="keyword-search__control">
        {showSearchIcon && <IconSearch className="keyword-search__icon" />}
        <input
          type="search"
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={Boolean(search.error) || undefined}
          aria-describedby={search.error ? errorId : undefined}
          value={search.value}
          onChange={(event) => search.setValue(event.target.value)}
        />
        <button type="button" className="keyword-search__help" popoverTarget={tipsId} aria-label="Search tips">
          <span aria-hidden="true">?</span>
        </button>
        <div id={tipsId} className="keyword-search__tips" popover="auto" aria-labelledby={`${id}-title`}>
          <h3 id={`${id}-title`}>Search tips</h3>
          <dl>
            <dt><code>teammate avoid</code></dt><dd>Both terms, in any order. Space, <code>&amp;</code>, or <code>AND</code>.</dd>
            <dt><code>"teammate avoid"</code></dt><dd>Exact phrase.</dd>
            <dt><code>combat | energy</code></dt><dd>Either term. Use <code>|</code> or <code>OR</code>.</dd>
            <dt><code>avoid -teammate</code></dt><dd>Exclude a term or quoted phrase with <code>-</code>.</dd>
            <dt><code>(combat | energy) avoid</code></dt><dd>Group terms with parentheses.</dd>
          </dl>
        </div>
      </div>
      <div id={errorId} className="keyword-search__error" role="status">{search.error}</div>
    </div>
  );
}
