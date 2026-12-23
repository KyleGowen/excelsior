import { Link } from 'react-router-dom';
import { useImageAssets } from '../../lib/images/useImageAssets';
import { IconSparkles } from '../../components/icons';
import type { RecentUpdate } from '../../lib/api/types';
import { buildRegionalEventPath } from '../../lib/tournaments/regionalTournaments';
import { formatUpdateTypeLabel } from './recentUpdatesUtils';
import './recentUpdates.css';

interface RecentUpdateTileProps {
  item: RecentUpdate;
  isOpen: boolean;
  onToggle: () => void;
}

export function RecentUpdateTile({ item, isOpen, onToggle }: RecentUpdateTileProps) {
  const { assetUrl, resolveThumbUrl } = useImageAssets();
  const imagePath = item.cardImageUrl;
  const isPreparedThumbnail = imagePath?.startsWith('/src/resources/images/');
  const thumbnailUrl = imagePath
    ? (isPreparedThumbnail ? assetUrl(imagePath) : resolveThumbUrl(imagePath))
    : null;
  const isPhiladelphiaRecap = item.id === 'a1000001-0000-4000-8000-000000000017';
  const isCharacterStacks = item.id === 'a1000001-0000-4000-8000-000000000018';
  const typeLabel = formatUpdateTypeLabel(item.type);
  const typeClass = item.type.replace(/_/g, '-');
  const isSkyboundLaunch = item.id === 'a1000001-0000-4000-8000-000000000007';
  const isSkyboundAltArtReveal = item.id === 'a1000001-0000-4000-8000-000000000009';
  const isErrataFeature = item.id === 'a1000001-0000-4000-8000-000000000010';
  const isPreconstructedDecksUpdate = item.id === 'a1000001-0000-4000-8000-000000000011';
  const isSeattleWeekendUpdate = item.id === 'a1000001-0000-4000-8000-000000000012';
  const isTopDeckProfileFeature = item.id === 'a1000001-0000-4000-8000-000000000014';
  const isTopDeckExportUpdate = item.id === 'a1000001-0000-4000-8000-000000000013';
  const thumbnailClassName = isSkyboundLaunch
    ? 'home__news-thumb-image--skybound-launch'
    : isSkyboundAltArtReveal
      ? 'home__news-thumb-image--skybound-alt-art'
      : isErrataFeature
        ? 'home__news-thumb-image--errata-feature'
        : isPreconstructedDecksUpdate
          ? 'home__news-thumb-image--preconstructed-decks'
          : isSeattleWeekendUpdate
            ? 'home__news-thumb-image--seattle-weekend'
            : isTopDeckExportUpdate
              ? 'home__news-thumb-image--topdeck-export'
              : isTopDeckProfileFeature
                ? 'home__news-thumb-image--topdeck-profile'
                : undefined;

  const content = (
    <>
      <div className={isCharacterStacks ? 'home__news-thumb home__news-thumb--natural' : 'home__news-thumb'}>
        {thumbnailUrl ? (
          <img
            className={isPreparedThumbnail ? 'home__news-thumb-image--prepared' : thumbnailClassName}
            src={thumbnailUrl}
            alt=""
            loading="lazy"
            draggable={false}
          />
        ) : (
          <span className="home__news-thumb-icon"><IconSparkles /></span>
        )}
      </div>
      <div className="home__news-body">
        <span className={`home__news-tag home__news-tag--${typeClass}`}>
          {typeLabel}
        </span>
        <h3 className="home__news-title">{item.title}</h3>
        <p className={`home__news-summary home__news-summary--${isOpen ? 'expanded' : 'clamped'}`}>
          {item.description}
        </p>
        <span className="home__news-date">
          {new Date(item.updatedAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </div>
    </>
  );

  if (isPhiladelphiaRecap) {
    return (
      <Link className="home__news-item home__news-item--link" to={buildRegionalEventPath('s1-philadelphia')}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={`home__news-item${isOpen ? ' home__news-item--open' : ''}`}
      aria-expanded={isOpen}
      onClick={onToggle}
    >
      {content}
    </button>
  );
}
