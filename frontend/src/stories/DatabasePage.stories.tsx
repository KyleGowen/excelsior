import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { AppShell } from '../components/AppShell';
import DatabasePage from '../features/database/DatabasePage';
import { pageHandlers } from './pageMocks';

const meta = {
  title: 'Screens/Card Database',
  component: DatabasePage,
  parameters: { layout: 'fullscreen', route: '/data', msw: pageHandlers() },
  render: () => <AppShell><DatabasePage /></AppShell>,
} satisfies Meta<typeof DatabasePage>;
export default meta;
type Story = StoryObj<typeof meta>;
const linkName = 'Link Characters, Special Cards and Universe: Advanced';

export const Desktop: Story = {};
export const LinkedAdvancedUniverse: Story = {
  play: async ({ canvas }) => {
    const advanced = await canvas.findByRole('tab', { name: 'Universe: Advanced' });
    const link = canvas.getByRole('button', { name: linkName });
    await userEvent.click(advanced);
    await userEvent.click(link);
    await expect(canvas.getAllByRole('tab', { selected: true })).toHaveLength(3);
    await expect(advanced).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tab', { name: 'Any Character' })).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(link);
    await expect(canvas.getAllByRole('tab', { selected: true })).toEqual([advanced]);
    await userEvent.click(link);
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search cards' }), 'venture');
    const stack = within(await canvas.findByRole('region', { name: 'Ra stack' }));
    await expect(await stack.findByText('Venture', { selector: 'mark' })).toBeVisible();
    await expect(stack.getAllByRole('button', { name: /^View / })).toHaveLength(3);
  },
};
export const LinkedCharacterStacks: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: linkName }));
    await expect(canvas.getAllByRole('tab', { selected: true })).toHaveLength(3);
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search cards' }), 'teammate');
    const stack = within(await canvas.findByRole('region', { name: 'Billy the Kid stack' }));
    await expect(await stack.findByText('teammate', { selector: 'mark' })).toBeVisible();
    await expect(stack.getAllByRole('button', { name: /^View / })).toHaveLength(7);
    await expect(stack.queryByText('Quick Draw')).not.toBeInTheDocument();
  },
};
export const LinkedCharacterStacksMobile: Story = {
  ...LinkedCharacterStacks, globals: { viewport: { value: 'mobile' } },
};
export const ContinuousStacksMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: linkName }));
    await expect(await canvas.findByText('2 stacks')).toBeVisible();
    const billy = canvas.getByRole('region', { name: 'Billy the Kid stack' });
    const [character, ...specials] = within(billy).getAllByRole('article');
    const characterBounds = character.getBoundingClientRect();
    const positions = specials.map((card) => card.getBoundingClientRect());
    await expect(specials).toHaveLength(6);
    await expect(characterBounds.left).toBeCloseTo(positions[0].left);
    await expect(characterBounds.right).toBeCloseTo(positions[1].right);
    await expect(new Set(positions.map(({ left }) => left)).size).toBe(2);
    await expect(new Set(positions.map(({ top }) => top)).size).toBe(3);
    await expect(canvas.getByRole('region', { name: 'Ra stack' })).toBeVisible();
    await expect(canvas.queryByRole('navigation', { name: /Stack pages|Pagination/ })).not.toBeInTheDocument();
  },
};
export const Mobile: Story = { parameters: { viewport: { defaultViewport: 'mobile' } } };
