import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecentUpdateTile } from '../features/home/RecentUpdateTile';
import { topDeckExportUpdate, topDeckProfileFeature } from './pageMocks';

const item = {
  id: 'storybook-recent-update',
  title: 'New card added',
  type: 'new_card',
  description: 'Billy the Kid is now available in the Excelsior card database.',
  cardImageUrl: 'characters/billy_the_kid.webp',
  createdAt: '2026-09-01T12:00:00Z',
  updatedAt: '2026-09-01T12:00:00Z',
};

const meta = {
  title: 'Home/Recent Update Tile',
  component: RecentUpdateTile,
  args: { item, isOpen: false, onToggle: () => {} },
  decorators: [(Story) => <div style={{ width: 440 }}><Story /></div>],
} satisfies Meta<typeof RecentUpdateTile>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {};
export const Expanded: Story = { args: { isOpen: true } };

export const CharacterStacks: Story = {
  args: {
    isOpen: true,
    item: {
      ...item,
      id: 'a1000001-0000-4000-8000-000000000018',
      title: 'Search Character Stacks',
      type: 'feature',
      description: 'In the Card Database, select the chain icon to see each character with their Specials and Advanced Universe cards. Search highlights matching cards in each full stack.',
      cardImageUrl: '/src/resources/images/home/character-stacks-maggie.png',
    },
  },
};
export const TopDeckExport: Story = { args: { item: topDeckExportUpdate } };
export const TopDeckExportExpanded: Story = { args: { item: topDeckExportUpdate, isOpen: true } };

export const TopDeckProfile: Story = { args: { item: topDeckProfileFeature } };
export const TopDeckProfileExpanded: Story = { args: { item: topDeckProfileFeature, isOpen: true } };

export const PhiladelphiaRecap: Story = {
  args: {
    item: {
      ...item,
      id: 'a1000001-0000-4000-8000-000000000017',
      title: 'PAX Unplugged Regional Recap',
      type: 'update',
      description: 'See the standings, deck lists, and most-played characters from the Philadelphia Regional.',
      cardImageUrl: '/src/resources/images/home/pax-unplugged-invincible.png',
    },
  },
};
