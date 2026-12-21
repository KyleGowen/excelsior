import type { DeckListItem } from '../api/types';
import {
  type TournamentDeckPlacement,
  type TournamentPodiumResult,
} from './types';

const REGIONAL_TITLE_SERIES = 'S1 Regionals';
const PLACEMENT = '(\\d+)(?:st|nd|rd|th)';
const PLACEMENT_SUFFIX = new RegExp(`\\s+${PLACEMENT}$`);
const PLACEMENT_PREFIX = new RegExp(`^${PLACEMENT}\\s+`);

// Keep the Home deck sorter independent of the deferred recap data.
const tournamentDates = new Map([
  ['s1 regionals (philadelphia', '2026-12-05'],
  ['s1 naol majors (seattle', '2026-09-06'],
  ['s1 regionals (seattle', '2026-09-05'],
  ['s1 regionals (niagara', '2026-08-01'],
  ['s1 regionals (columbus', '2026-06-27'],
]);

// Season Zero events do not have recap data in Excelsior.
const seasonZeroRegionalDates = new Map([
  ['seattle', '2025-07-19'],
  ['columbus', '2025-08-30'],
  ['toronto', '2025-10-25'],
  ['philadelphia', '2025-11-22'],
]);

function tournamentDeckOrder(name: string) {
  const [title, details = ''] = name.toLowerCase().split('(', 2);
  const series = title.trim();
  const [first = '', second = ''] = details.split(/[,)]/).map((part) => part.trim());
  const suffix = first.match(PLACEMENT_SUFFIX);
  const venue = first.replace(PLACEMENT_SUFFIX, '');
  const regionalKey = `${series} (${venue}`;
  const regionalDate = tournamentDates.get(regionalKey);
  const unplaced = Number.MAX_SAFE_INTEGER;

  if (regionalDate) {
    return { date: regionalDate, event: regionalKey, placement: suffix ? Number(suffix[1]) : unplaced };
  }

  if (series === 's0 regionals' || series === 'regionals') {
    // Older decks also use "Regionals (Player, 1st City)".
    const prefix = second.match(PLACEMENT_PREFIX);
    const city = seasonZeroRegionalDates.has(venue) ? venue : second.replace(PLACEMENT_PREFIX, '');
    const date = seasonZeroRegionalDates.get(city);
    if (date) {
      const placement = suffix ?? prefix;
      return { date, event: `s0 regionals (${city}`, placement: placement ? Number(placement[1]) : unplaced };
    }
  }

  // Existing deck names use both the season year and the calendar year for Season Zero Nationals.
  const nationals = series.match(new RegExp(`^202[56] nationals(?: ${PLACEMENT})?$`));
  if (nationals) {
    const placement = nationals[1] ? Number(nationals[1]) : first === 'andrew taylor' ? 1 : unplaced;
    return { date: '2026-02-28', event: 's0 nationals', placement };
  }

  return { date: '', event: '', placement: unplaced };
}

/** Keep the feed order for ties and titles without a known tournament date. */
export function sortTournamentDecks(decks: readonly DeckListItem[]): DeckListItem[] {
  return decks
    .map((deck) => ({ deck, ...tournamentDeckOrder(deck.metadata.name) }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.event.localeCompare(b.event) || a.placement - b.placement)
    .map(({ deck }) => deck);
}

export interface TournamentPodiumDeckEntry extends TournamentPodiumResult {
  deck: DeckListItem | null;
  deckId: string | null;
  userId: string | null;
}

export interface TournamentPodiumDeckOptions {
  deckNameLabel: string;
  deckTitleSeries?: string;
  podium: TournamentPodiumResult[];
  stableDeckIds?: Partial<Record<TournamentDeckPlacement, string>>;
  stableDeckUserId?: string;
}

function findDeckByNamePrefix(
  decks: DeckListItem[],
  deckNameLabel: string,
  placement: TournamentDeckPlacement,
  deckTitleSeries = REGIONAL_TITLE_SERIES,
): DeckListItem | undefined {
  const prefix = `${deckTitleSeries} (${deckNameLabel} ${placement}`.toLowerCase();
  return decks.find((deck) => deck.metadata.name.toLowerCase().startsWith(prefix));
}

/** Resolve podium decks by stable ID when available, then by the shared title convention. */
export function resolveTournamentPodiumDecks(
  decks: DeckListItem[],
  options: TournamentPodiumDeckOptions,
): TournamentPodiumDeckEntry[] {
  return options.podium.map((result) => {
    const placement = result.placement;
    const stableId = options.stableDeckIds?.[placement];
    const deck =
      (stableId ? decks.find((entry) => entry.metadata.id === stableId) : undefined) ??
      findDeckByNamePrefix(
        decks,
        options.deckNameLabel,
        placement,
        options.deckTitleSeries,
      ) ??
      null;

    return {
      placement,
      playerName: result.playerName,
      deck,
      deckId: deck?.metadata.id ?? stableId ?? null,
      userId: deck?.metadata.userId ?? (stableId ? options.stableDeckUserId ?? null : null),
    };
  });
}

/** Extract the player name from a conventionally named tournament deck. */
export function extractTournamentPodiumPlayerName(
  deckName: string,
  placement: TournamentDeckPlacement,
  deckNameLabel: string,
): string {
  const escapedLabel = deckNameLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = deckName.match(new RegExp(`${escapedLabel}\\s+${placement},\\s*(.+?)\\)?$`, 'i'));
  return match?.[1]?.trim() || deckName;
}
