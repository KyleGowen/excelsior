import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { RegionalDeckRow, TournamentSwissStandings } from '../../lib/tournaments/types';
import { DashboardTile, type DashboardTileVariant } from '../dashboard';
import './TournamentCharts.css';

interface TournamentResultsTileProps {
  standings: TournamentSwissStandings;
  decks: RegionalDeckRow[];
  variant?: DashboardTileVariant;
}

const TOP_CUT = 8;
const PODIUM = 3;

function TournamentLineupValue({ value }: { value: string }) {
  const viewportRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(0);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const text = textRef.current;
    if (!viewport || !text) return;

    const measure = () => setOverflow(Math.max(0, text.offsetWidth - viewport.clientWidth));
    viewport.scrollLeft = 0;
    measure();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(text);
    return () => observer.disconnect();
  }, [value]);

  const motion = overflow > 0 ? {
    '--lineup-scroll-distance': `${-overflow}px`,
    '--lineup-scroll-duration': `${Math.max(2, overflow / 26 + 0.8)}s`,
  } as CSSProperties : undefined;

  return (
    <dd ref={viewportRef} tabIndex={overflow > 0 ? 0 : undefined}>
      <span key={value} ref={textRef} className={motion ? 'tournament-results__lineup-overflow' : undefined} style={motion}>
        {value}
      </span>
    </dd>
  );
}

export function TournamentResultsTile({ standings, decks, variant = 'rail' }: TournamentResultsTileProps) {
  const [activeRank, setActiveRank] = useState(1);
  const detailId = useId();
  const detailRef = useRef<HTMLDivElement>(null);
  const compact = variant === 'rail';
  const { rows, deckUrlsByRank } = standings;
  const finishers = rows
    .filter(({ rank }) => rank <= (compact ? PODIUM : TOP_CUT))
    .sort((a, b) => a.rank - b.rank);
  const selected = finishers.find(({ rank }) => rank === activeRank) ?? finishers[0];
  if (!selected) return null;

  const deckUrl = deckUrlsByRank?.[selected.rank];
  const deck = decks.find(({ rank }) => rank === selected.rank);
  const frontLine = deck && [deck.frontLine1, deck.frontLine2, deck.frontLine3]
    .filter((character) => character && character !== 'Unreported')
    .join(' · ');
  const cut = rows.find(({ rank }) => rank === TOP_CUT);
  const cutTiebreak = cut && rows.some(({ rank, points }) => rank > TOP_CUT && points === cut.points);
  const result = selected.rank === 1 ? 'Champion' : selected.rank === 2 ? 'Runner-up' : `Place ${selected.rank}`;

  return (
    <DashboardTile
      layout="text"
      variant={variant}
      className={`stats-chart-tile tournament-results-tile${compact ? ' tournament-results-tile--compact' : ''}`}
    >
      <div className="tournament-results">
        <header className="tournament-results__head">
          <div>
            <h3>{compact ? 'Regional Podium' : 'Top 8 Results'}</h3>
            <p>{rows.length}-player field</p>
          </div>
          {cut ? (
            <div className="tournament-results__cut">
              <b>{cut.points} pts</b>
              <span>{cutTiebreak ? 'Cut tiebreak' : 'Swiss cut'}</span>
            </div>
          ) : null}
        </header>

        <div className="tournament-results__body">
          <ol aria-label={compact ? 'Podium finishers' : 'Top 8 finishers'} className="tournament-results__list">
            {finishers.map((row) => (
              <li key={row.rank}>
                <button
                  type="button"
                  className="tournament-results__row"
                  aria-controls={detailId}
                  aria-pressed={selected.rank === row.rank}
                  aria-label={`Place ${row.rank}, ${row.player}, ${row.points} Swiss points`}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== 'touch') setActiveRank(row.rank);
                  }}
                  onFocus={() => setActiveRank(row.rank)}
                  onClick={(event) => {
                    setActiveRank(row.rank);
                    if (event.detail === 0) detailRef.current?.focus();
                  }}
                >
                  <span className="tournament-results__rank">{row.rank}</span>
                  <span className="tournament-results__player">{row.player}</span>
                  <span className="tournament-results__points">{row.points} pts</span>
                </button>
              </li>
            ))}
          </ol>

          <div
            id={detailId}
            ref={detailRef}
            className="tournament-results__detail"
            role="group"
            aria-label="Finisher details"
            aria-live="polite"
            aria-atomic="true"
            tabIndex={-1}
          >
            <div className="tournament-results__detail-head">
              <div>
                <strong>{result}</strong>
                <span className={compact ? 'sr-only' : 'tournament-results__selected-player'}>{selected.player}</span>
              </div>
              {deck ? <span>{deck.wins}–{deck.losses} event record</span> : null}
            </div>
            {deck && frontLine ? (
              <dl className="tournament-results__lineup">
                <div><dt>Front line</dt><TournamentLineupValue value={frontLine} /></div>
                <div><dt>Reserve</dt><TournamentLineupValue value={deck.reserve || 'Unreported'} /></div>
                <div><dt>Homebase</dt><TournamentLineupValue value={deck.homebase || 'Unreported'} /></div>
              </dl>
            ) : <p className="tournament-results__missing">Lineup unreported</p>}
            {deckUrlsByRank ? (
              <div className="tournament-results__deck-slot">
                {deckUrl ? (
                  <a
                    className="tournament-results__deck-link"
                    href={deckUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Deck List for ${selected.player} (opens in a new tab)`}
                  >
                    Deck List <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </DashboardTile>
  );
}
