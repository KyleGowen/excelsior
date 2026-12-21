import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from '../components/AppShell';
import RegionalsPage from '../features/home/RegionalsPage';
import type { TournamentPostDefinition } from '../lib/tournaments/regionalTournaments';
import type { CountEntry } from '../lib/tournaments/types';
import { pageHandlers } from './pageMocks';

const meta = {
  title: 'Screens/Tournament Data',
  component: RegionalsPage,
  parameters: { layout: 'fullscreen', route: '/home/regionals', msw: pageHandlers() },
  render: () => <AppShell><RegionalsPage /></AppShell>,
} satisfies Meta<typeof RegionalsPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const EventRecap: Story = {
  parameters: { route: '/home/regionals?event=s1-seattle-weekend' },
};

const exampleCharacters: CountEntry[] = ['Billy the Kid', 'Sherlock Holmes', 'Dr. Watson', 'Mina Harker']
  .map((name) => ({ name, count: 1, catalogType: 'characters' }));

const examplePost: TournamentPostDefinition = {
  id: 'example-regional',
  selectorLabel: 'Example Regional — Dec 2026',
  title: 'Example Regional',
  subtitle: 'December 5, 2026 · 2 players',
  events: [{
    id: 'example-regional',
    selectorLabel: 'Example Regional — Dec 2026',
    deckNameLabel: 'Example Regional',
    podium: [],
    swissStandings: {
      sourceUrl: 'https://example.com/bracket',
      deckUrlsByRank: { 1: 'https://example.com/decks/example-winner' },
      rows: [{ rank: 1, player: 'Example Player A', points: 3 }, { rank: 2, player: 'Example Player B', points: 0 }],
    },
    stats: {
      meta: {
        id: 'example-regional',
        title: 'Example Regional',
        subtitle: 'Example Expo',
        date: '2026-12-05',
        playerCount: 2,
        winnerName: 'Example Player A',
        seasonLabel: 'Season One Regional',
      },
      characterAppearances: exampleCharacters,
      top8CharacterAppearances: exampleCharacters,
      mostPlaysWithoutTop8: null,
      highestTop8Rate: null,
      newWinningCharacters: exampleCharacters,
      newTop8Characters: exampleCharacters,
      topReserves: exampleCharacters.slice(-1),
      topHomebases: [{ name: 'The Round Table', count: 1, catalogType: 'locations', top8: 1, top3: 1, wins: 1 }],
      topBattlegrounds: [{ name: 'ERB', count: 1 }, { name: 'Unreported', count: 1 }],
      topCataclysms: [{ name: 'Fairy Protection', count: 1, catalogType: 'special-cards' }],
      cataclysmReportedCount: 1,
      deckRows: [
        {
          rank: 1, player: 'Example Player A', wins: 1, losses: 0,
          frontLine1: 'Billy the Kid', frontLine2: 'Sherlock Holmes', frontLine3: 'Dr. Watson', reserve: 'Mina Harker',
          homebase: 'The Round Table', battleground: 'ERB', cataclysm: 'Fairy Protection',
          mission: 'N/A', cardCount: 51, event: 'None',
        },
        {
          rank: 2, player: 'Example Player B', wins: 0, losses: 1,
          frontLine1: 'Unreported', frontLine2: 'Unreported', frontLine3: 'Unreported', reserve: 'Unreported',
          homebase: 'Unreported', battleground: 'Unreported', cataclysm: 'Unreported',
          mission: 'Unreported', cardCount: null, event: 'Unreported',
        },
      ],
    },
  }],
};

export const EventRecapWithSwissStandings: Story = {
  render: () => <AppShell><RegionalsPage posts={[examplePost]} /></AppShell>,
};

export const SeasonTotals: Story = {
  parameters: { route: '/home/regionals?view=season' },
};
