import { memo } from 'react';
import { CardTile } from '../../../components/CardTile';
import { IconSearch } from '../../../components/icons';
import type { CatalogCard, CatalogType } from '../../../lib/api/types';
import type { DatabaseStack } from '../databaseStacks';

interface DatabaseStackRowsProps {
  stacks: DatabaseStack[];
  onSelect: (card: CatalogCard, type: CatalogType) => void;
}

export const DatabaseStackRows = memo(function DatabaseStackRows({ stacks, onSelect }: DatabaseStackRowsProps) {
  return (
    <div className="db-stacks">
      <div className="db-stacks__summary">
        <span role="status">{stacks.length} {stacks.length === 1 ? 'stack' : 'stacks'}</span>
        {stacks.some((stack) => stack.hits.size > 0) && (
          <span className="db-stacks__legend">Search match</span>
        )}
      </div>
      {stacks.map(({ name, characters, specials, advancedUniverse, hits, reason }) => {
        const slots = Math.min(9, Math.max(6, specials.length + advancedUniverse.length));
        const tile = (card: CatalogCard, type: CatalogType) => (
          <div key={card.id} className={hits.has(card.id) ? 'db-stacks__hit' : undefined}>
            <CardTile
              card={card}
              catalogType={type}
              showMeta={false}
              showFoilEffect={false}
              onClick={() => onSelect(card, type)}
              overlay={hits.has(card.id) ? <span className="sr-only">Search match</span> : undefined}
            />
          </div>
        );
        return (
          <section key={name} className="db-stacks__row" aria-label={`${name} stack`}>
            <div className="db-stacks__header">
              <h2>{name}</h2>
              {specials.length > 0 && <span>· &nbsp;{specials.length} {specials.length === 1 ? 'special' : 'specials'}</span>}
              {advancedUniverse.length > 0 && <span>· &nbsp;{advancedUniverse.length} Advanced Universe</span>}
              {reason && (
                <div className="db-stacks__reason">
                  <IconSearch aria-hidden />
                  <span>{reason.before}<mark>{reason.match}</mark>{reason.after}</span>
                </div>
              )}
            </div>
            <div className="db-stacks__cards">
              <div className="db-stacks__characters">{characters.map((card) => tile(card, 'characters'))}</div>
              <div className="db-stacks__specials" style={{ '--slots': slots } as React.CSSProperties}>
                {specials.map((card) => tile(card, 'special-cards'))}
                {advancedUniverse.map((card) => tile(card, 'advanced-universe'))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
});
