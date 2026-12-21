import type { Meta, StoryObj } from '@storybook/react-vite';
import { PreviewTextTile } from '../components/TournamentCharts/PreviewTextTile';
import { StatsChartTile } from '../components/TournamentCharts/StatsChartTile';
import { TournamentBarChart } from '../components/TournamentCharts/TournamentBarChart';
import { TournamentCharacterListTile } from '../components/TournamentCharts/TournamentCharacterListTile';
import { TournamentHighlightTile } from '../components/TournamentCharts/TournamentHighlightTile';
import { TournamentPlacardTile } from '../components/TournamentCharts/TournamentPlacardTile';
import { TournamentPlacardCarouselTile } from '../components/TournamentCharts/TournamentPlacardCarouselTile';
import { TournamentPodiumDecksTile } from '../components/TournamentCharts/TournamentPodiumDecksTile';
import { TournamentResultsTile } from '../components/TournamentCharts/TournamentResultsTile';
import type { RegionalDeckRow, TournamentEventMeta, TournamentSwissStandings } from '../lib/tournaments/types';
import { billy, sampleDeck, sherlock } from './fixtures';

const event: TournamentEventMeta = {
  id: 'storybook-event',
  title: 'Example Regional',
  subtitle: 'Tournament preview',
  date: '2026-09-01',
  playerCount: 24,
  winnerName: 'Example winner',
  seasonLabel: 'Season 1',
};

const characters = [
  { name: 'Billy the Kid', count: 18, catalogType: 'characters' as const },
  { name: 'Sherlock Holmes', count: 14, catalogType: 'characters' as const },
];

const podiumEntries = [
  { placement: '1st' as const, playerName: 'Example winner', deck: sampleDeck, deckId: sampleDeck.metadata.id, userId: sampleDeck.metadata.userId },
];

const meta = {
  title: 'Dashboard/Tournament Tiles',
  parameters: { layout: 'centered' },
  decorators: [(Story, context) => <div style={{ width: context.parameters.tileWidth ?? 380, height: 490 }}><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const TextTile: Story = {
  render: () => <PreviewTextTile title="Example Regional" subtitle="Season 1" sections={[{ label: 'Players', value: '24' }, { label: 'Winner', value: 'Example winner', variant: 'accent' }]} />,
};

export const ChartTile: Story = {
  render: () => <StatsChartTile title="Top characters"><TournamentBarChart data={characters} /></StatsChartTile>,
};

export const ChartTileWithVisibleCounts: Story = {
  parameters: { tileWidth: 280 },
  render: () => (
    <StatsChartTile title="Character Appearances" subtitle="Front line + reserve">
      <TournamentBarChart
        data={[...characters, { name: 'Cecil And The G.D.A.', count: 8, catalogType: 'characters' }]}
        fillContainer
      />
    </StatsChartTile>
  ),
};

const standings: TournamentSwissStandings = {
  sourceUrl: 'https://example.com/bracket#metagame',
  deckUrlsByRank: {
    1: 'https://example.com/decks/example-winner',
    2: 'https://example.com/decks/example-runner-up',
    8: 'https://example.com/decks/example-eighth-place',
  },
  rows: [18, 18, 18, 15, 15, 15, 15, 15, 12, 9].map((points, index) => ({
    rank: index + 1,
    player: `Example player ${index + 1}`,
    points,
  })),
};
const exampleDecks: RegionalDeckRow[] = standings.rows.slice(0, 8).map(({ rank, player }) => ({
  rank, player, wins: rank === 1 ? 9 : 6, losses: rank === 1 ? 1 : 3,
  frontLine1: rank % 2 === 1 ? 'Billy the Kid' : 'Sherlock Holmes',
  frontLine2: 'Dr. Watson', frontLine3: 'Mina Harker', reserve: 'Jane Porter',
  homebase: 'The Round Table', battleground: 'ERB', cataclysm: 'Fairy Protection', mission: 'N/A',
  cardCount: 51, event: 'None',
}));

export const RegionalPodium: Story = {
  parameters: { tileWidth: 280 },
  render: () => <TournamentResultsTile standings={standings} decks={exampleDecks} />,
};

export const RegionalPodiumOverflow: Story = {
  parameters: { tileWidth: 280 },
  render: () => (
    <TournamentResultsTile
      standings={standings}
      decks={exampleDecks.map((deck) => deck.rank === 1 ? {
        ...deck,
        frontLine1: 'The Governor & Woodbury',
        frontLine2: 'Cecil And The G.D.A.',
        frontLine3: 'Count of Monte Cristo',
      } : deck)}
    />
  ),
};

export const TopEightResults: Story = {
  parameters: { tileWidth: 550 },
  render: () => <TournamentResultsTile standings={standings} decks={exampleDecks} variant="md" />,
};

export const CharacterList: Story = {
  render: () => (
    <TournamentCharacterListTile
      title="Top characters"
      entries={characters}
      onEntryClick={() => {}}
      resolveCard={(entry) => entry.name === 'Billy the Kid' ? billy : sherlock}
      isClickable={() => true}
    />
  ),
};

export const SingleNewcomer: Story = {
  render: () => (
    <TournamentCharacterListTile
      title="New Winning Characters"
      entries={characters.slice(0, 1)}
      onEntryClick={() => {}}
      resolveCard={() => billy}
      isClickable={() => true}
    />
  ),
};

export const Highlight: Story = {
  render: () => <TournamentHighlightTile label="Most played" cardName="Billy the Kid" card={billy} catalogType="characters" onClick={() => {}} />,
};

export const TopReservist: Story = {
  parameters: { tileWidth: 280 },
  render: () => (
    <TournamentHighlightTile
      label="Top Reservist"
      detail="4 reserve appearances · 1 in Top 8"
      cardName="Billy the Kid"
      card={billy}
      catalogType="characters"
    />
  ),
};

export const TopEightConversion: Story = {
  parameters: { tileWidth: 280 },
  render: () => (
    <TournamentHighlightTile
      label="Highest Top 8 Conversion"
      detail="3 of 4 Billy the Kid decks made Top 8 (75.0%)"
      cardName="Billy the Kid"
      showCardName={false}
      card={billy}
      catalogType="characters"
    />
  ),
};

export const Placard: Story = {
  render: () => <TournamentPlacardTile meta={event} podiumEntries={podiumEntries} />,
};

export const PlacardCarousel: Story = {
  render: () => <TournamentPlacardCarouselTile slides={[{ id: 'one', label: 'Example Regional', meta: event }, { id: 'two', label: 'Another Regional', meta: { ...event, id: 'storybook-event-two', title: 'Another Regional' } }]} />,
};

export const PodiumDecks: Story = {
  render: () => <TournamentPodiumDecksTile entries={podiumEntries} />,
};
