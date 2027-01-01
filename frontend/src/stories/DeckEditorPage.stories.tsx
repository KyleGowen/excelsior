import type { Meta, StoryObj } from '@storybook/react-vite';
import { http, HttpResponse, delay } from 'msw';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { Route, Routes } from 'react-router-dom';
import DeckEditorPage from '../features/deck-editor/DeckEditorPage';
import HomePage from '../features/home/HomePage';
import { pageHandlers } from './pageMocks';
import { sampleDeck } from './fixtures';
import { candidateInputKey, type CandidateEvaluationInput } from '../contracts/inputKey';

const meta = {
  title: 'Screens/Deck Editor',
  component: DeckEditorPage,
  parameters: {
    layout: 'fullscreen',
    route: '/users/storybook-user/decks/storybook-deck',
    msw: pageHandlers(),
  },
  render: () => (
    <Routes>
      <Route path="/users/:userId/decks/:deckId" element={<DeckEditorPage />} />
      <Route path="/home" element={<HomePage />} />
    </Routes>
  ),
} satisfies Meta<typeof DeckEditorPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Editable: Story = {};
export const AverageVenturePerCard: Story = {
  play: async ({ canvas }) => {
    const stat = await canvas.findByRole('button', { name: 'Average Venture Per Card, 2.84' });
    await userEvent.click(stat);
    const tooltip = await canvas.findByRole('tooltip');
    await expect(tooltip).toHaveTextContent('145 points ÷ 51 cards = 2.84');
    await userEvent.keyboard('{Escape}');
    await expect(tooltip).not.toBeVisible();
  },
};
export const MobileAverageVenturePerCard: Story = {
  ...AverageVenturePerCard,
  globals: { viewport: { value: 'mobile' } },
};

export const ThreatTooltip: Story = {
  parameters: { msw: pageHandlers({ threat: 72 }) },
  play: async ({ canvas }) => {
    const threat = await canvas.findByRole('button', { name: 'Threat: 72. Remaining: 4' });
    await expect(threat.querySelector('[title]:not([title=""])')).toBeNull();
    await userEvent.hover(threat);
    const tip = await canvas.findByRole('tooltip');
    await expect(tip).toHaveTextContent('72 of 76 used · 4 remaining');
    await expect(tip).toHaveTextContent('Your characters and location count toward the Threat Value limit.');
    await userEvent.keyboard('{Escape}');
    await expect(tip).not.toBeVisible();
    await userEvent.click(threat);
    await expect(tip).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /Average Venture Per Card/ }));
    await expect(tip).not.toBeVisible();
    await expect(canvas.getByRole('tooltip')).toHaveTextContent('Average Venture Per Card');
    await userEvent.keyboard('{Escape}');
  },
};
export const MobileThreatTooltip: Story = {
  ...ThreatTooltip,
  globals: { viewport: { value: 'mobile' } },
};
export const ThreatAtLimit: Story = {
  parameters: { msw: pageHandlers({ threat: 76 }) },
  play: async ({ canvas }) => {
    const threat = await canvas.findByRole('button', { name: 'Threat: 76. Remaining: 0' });
    await userEvent.click(threat);
    await expect(await canvas.findByRole('tooltip')).toHaveTextContent('76 of 76 used · 0 remaining');
  },
};
export const ThreatOverLimit: Story = {
  parameters: { msw: pageHandlers({ threat: 80 }) },
  play: async ({ canvas }) => {
    const threat = await canvas.findByRole('button', { name: 'Threat: 80/76. Remaining: -4' });
    await userEvent.click(threat);
    const tip = await canvas.findByRole('tooltip');
    await expect(tip).toHaveTextContent('80 of 76 used · -4 remaining');
    await expect(tip).toHaveTextContent('Reduce Threat by 4 to meet the Threat Value limit.');
  },
};
export const AccountMenuOpen: Story = {
  globals: { viewport: { value: 'desktop' } },
  parameters: {
    authUser: { id: 'storybook-user', username: 'Example player', role: 'ADMIN' },
  },
  play: async ({ canvas }) => {
    const badge = await canvas.findByRole('button', { name: 'Account menu for Example player' });
    await expect(badge).toHaveTextContent(/^E$/);
    await userEvent.click(badge);
    const analytics = await canvas.findByRole('menuitem', { name: 'User Analytics' });
    await expect(canvas.getByRole('menuitem', { name: 'Biz Ops Dashboard' })).toBeVisible();
    analytics.focus();
    await userEvent.keyboard('{Escape}');
    await expect(badge).toHaveFocus();
    await expect(badge).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('menuitem', { name: 'Log Out' })).toBeVisible();
  },
};
export const ReadOnly: Story = {
  parameters: { route: '/users/storybook-user/decks/storybook-deck?readonly=true' },
};
const unexpectedGuestCopy = fn();
export const GuestSharedLinkReadOnly: Story = {
  parameters: {
    route: '/users/storybook-other-owner/decks/storybook-deck',
    authUser: { id: 'storybook-guest', username: 'guest', role: 'GUEST' },
    msw: [
      http.post('/api/v1/guest/decks', () => {
        unexpectedGuestCopy();
        return HttpResponse.json({ data: { id: 'guest_unexpected-copy' } });
      }),
      ...pageHandlers({ decks: [{
        ...sampleDeck,
        metadata: { ...sampleDeck.metadata, userId: 'storybook-other-owner', isOwner: false },
      }] }),
    ],
  },
  beforeEach: () => { unexpectedGuestCopy.mockClear(); },
  play: async ({ canvas }) => {
    await canvas.findByText('Read-only', { exact: true });
    await expect(canvas.queryByRole('textbox', { name: 'Deck name' })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: 'Add Cards' })).not.toBeInTheDocument();
    await userEvent.click(await canvas.findByRole('button', { name: 'Draw Hand' }));
    const analysis = await canvas.findByRole('status', { name: 'Hand analysis' });
    await expect(analysis).toHaveTextContent('Venture total');
    await expect(analysis).toHaveTextContent('Duplicates');
    await expect(unexpectedGuestCopy).not.toHaveBeenCalled();
  },
};
export const GuestSharedLinkReadOnlyMobile: Story = {
  ...GuestSharedLinkReadOnly,
  globals: { viewport: { value: 'mobile' } },
};
export const GuestLinkRedirectsToHome: Story = {
  parameters: {
    route: '/users/storybook-guest/decks/guest_0edb822f-5b62-4f71-9c1d-3363bc6a45cb',
    authUser: { id: 'storybook-guest', username: 'guest', role: 'GUEST' },
    msw: [
      http.get('/api/v1/guest/decks/:deckId', () => HttpResponse.json({
        data: null,
        errors: [{ code: 'DECK_NOT_FOUND', message: 'Deck not found' }],
      }, { status: 404 })),
      ...pageHandlers(),
    ],
  },
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'Welcome to Excelsior' });
  },
};
export const SharedTemporaryGuestLink: Story = {
  parameters: {
    ...GuestLinkRedirectsToHome.parameters,
    msw: [
      http.get('/api/v1/guest/decks/:deckId/share', ({ params }) => HttpResponse.json({
        data: { ...sampleDeck, metadata: { ...sampleDeck.metadata, id: params.deckId, userId: 'storybook-guest', isOwner: false } },
      })),
      ...GuestLinkRedirectsToHome.parameters!.msw,
    ],
  },
  play: GuestSharedLinkReadOnly.play,
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
};

export const ExportOpen: Story = {
  parameters: { route: '/users/storybook-user/decks/storybook-deck?readonly=true' },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Export' }));
    await canvas.findByRole('dialog', { name: 'Export deck TopDeck' });
    await userEvent.click(await canvas.findByRole('button', { name: 'JSON' }));
    await canvas.findByRole('dialog', { name: 'Export deck JSON' });
    await canvas.findByText(/"name": "Storybook Sample Deck"/);
  },
};

export const MobileExportOpen: Story = {
  parameters: {
    route: '/users/storybook-user/decks/storybook-deck?readonly=true',
  },
  globals: { viewport: { value: 'mobile' } },
  play: ExportOpen.play,
};

export const EvaluationPending: Story = {
  parameters: { msw: { handlers: [http.post('/api/v1/decks/evaluate', async () => { await delay('infinite'); return HttpResponse.json({}); }), ...pageHandlers({ responseEvaluation: false })] } },
};
export const EvaluationUnavailable: Story = {
  parameters: { msw: { handlers: [http.post('/api/v1/decks/evaluate', () => HttpResponse.json({ data: null, errors: [{ code: 'DRAFT_EVALUATION_UNAVAILABLE', message: 'Fictional offline evaluation' }] }, { status: 503 })), ...pageHandlers({ responseEvaluation: false })] } },
};

// A settled response stays on screen while the edited draft evaluates.
export const EvaluationRefreshing: Story = {
  parameters: { msw: { handlers: [http.post('/api/v1/decks/evaluate', async () => { await delay('infinite'); return HttpResponse.json({}); }), ...pageHandlers()] } },
  play: async ({ canvas }) => {
    await canvas.findByRole('region', { name: 'Icon totals' });
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove Billy the Kid' }));
    await canvas.findByRole('button', { name: 'Legal' });
    await canvas.findByRole('region', { name: 'Icon totals' });
  },
};
export const MobileEvaluationRefreshing: Story = {
  ...EvaluationRefreshing,
  globals: { viewport: { value: 'mobile' } },
};
export const EvaluationRefreshUnavailable: Story = {
  parameters: { msw: { handlers: [http.post('/api/v1/decks/evaluate', () => HttpResponse.json({ data: null, errors: [{ code: 'DRAFT_EVALUATION_UNAVAILABLE', message: 'Fictional offline evaluation' }] }, { status: 503 })), ...pageHandlers()] } },
  play: async ({ canvas }) => {
    await canvas.findByRole('region', { name: 'Icon totals' });
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove Billy the Kid' }));
    await canvas.findByRole('button', { name: 'Retry evaluation' }, { timeout: 5000 });
    await canvas.findByRole('region', { name: 'Icon totals' });
  },
};


export const AddCardsEligibilityUnavailable: Story = {
  parameters: { msw: { handlers: [http.post('/api/v1/decks/candidates/evaluate', () => HttpResponse.json({ data: null, errors: [{ code: 'DRAFT_EVALUATION_UNAVAILABLE', message: 'Fictional unavailable catalog' }] }, { status: 503 })), ...pageHandlers()] } },
  play: async ({ canvas }) => { await userEvent.click(await canvas.findByRole('button', { name: 'Add Cards' })); await canvas.findByRole('dialog', { name: 'Add cards' }); },
};

function candidateRefreshHandler(unavailable = false) {
  const originalCount = sampleDeck.cards.reduce((count, card) => count + card.quantity, 0);
  return http.post('/api/v1/decks/candidates/evaluate', async ({ request }) => {
    const input = await request.json() as CandidateEvaluationInput & { revision: number };
    if (input.cards.reduce((count, card) => count + card.quantity, 0) > originalCount) {
      if (unavailable) return HttpResponse.json({ data: null, errors: [{ code: 'DRAFT_EVALUATION_UNAVAILABLE', message: 'Fictional unavailable refresh' }] }, { status: 503 });
      await delay('infinite');
    }
    return HttpResponse.json({ data: { schemaVersion: 1, revision: input.revision, inputKey: candidateInputKey(input), versions: { catalog: 'fictional', rules: 'fictional' }, candidates: input.candidates.map(card => ({ ...card, usable: true, reasons: [], maxCopies: 99 })), missionLimitReached: false } });
  });
}

export const AddCardsEligibilityRefreshing: Story = {
  parameters: { msw: { handlers: [candidateRefreshHandler(), ...pageHandlers()] } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Add Cards' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Characters' }));
    const tile = await canvas.findByRole('button', { name: 'View Billy the Kid' });
    await waitFor(() => expect(tile.querySelector('button[aria-label="Increase"]')).toBeEnabled());
    await userEvent.click(tile);
    await waitFor(() => expect(tile).toBeInTheDocument());
    await waitFor(() => expect(tile.querySelector('button[aria-label="Increase"]')).toBeDisabled());
  },
};
export const MobileAddCardsEligibilityRefreshing: Story = {
  ...AddCardsEligibilityRefreshing,
  globals: { viewport: { value: 'mobile' } },
};
export const AddCardsEligibilityRefreshUnavailable: Story = {
  parameters: { msw: { handlers: [candidateRefreshHandler(true), ...pageHandlers()] } },
  play: async context => {
    await AddCardsEligibilityRefreshing.play!(context);
    await context.canvas.findByRole('button', { name: 'Retry card eligibility' }, { timeout: 5000 });
  },
};

export const TopDeckExportOpen: Story = {
 parameters: { route: "/users/storybook-user/decks/storybook-deck?readonly=true" },
 play: async ({canvas}) => { await userEvent.click(await canvas.findByRole("button", {name:"Export"})); await canvas.findByRole("dialog",{name:"Export deck TopDeck"}); await canvas.findByText(/Cards: 8\/56/); },
};
export const MobileTopDeckExportOpen: Story = {...TopDeckExportOpen, globals:{viewport:{value:"mobile"}}};

const prizePackExample = {
  id: 'storybook-prize-pack', name: 'Example Adventurer', set: 'SKY',
  set_number: 'PP256', rarity: 'Ultra Rare', is_foil: true,
};
const originalExample = {
  id: 'storybook-original-printing', name: prizePackExample.name, set: 'SKY',
  set_number: '086', rarity: 'Common', is_foil: false,
};
const examplePrintings = [originalExample, prizePackExample].map((card, index) => ({
  ...card,
  presentation: {
    schemaVersion: 1, catalogVersion: 'storybook-prize-pack', rulesVersion: 'catalog-presentation-compatibility-v1',
    logicalCardId: 'example-adventurer', groupKey: 'Example Adventurer|SKY', printingId: card.id,
    isFoil: card.is_foil, isAlternateArt: card.is_foil, normalizedSet: 'SKY', defaultRank: index,
    addDefaultPrintingId: originalExample.id, basePrintingId: index ? originalExample.id : null,
    foilPrintingId: index ? null : prizePackExample.id, missingFoilPrinting: null,
    printingIds: [originalExample.id, prizePackExample.id], searchText: 'example adventurer',
    searchAliases: [], characterNames: [],
  },
}));

export const AddCardsPrizePackPrintings: Story = {
  parameters: {
    msw: { handlers: [
      http.get('/api/v1/catalog/presentation/characters', () => HttpResponse.json({ data: examplePrintings })),
      http.get('/api/v1/dbv/sets', () => HttpResponse.json({ data: [{ code: 'SKY', name: 'Skybound' }] })),
      http.get('/api/v1/catalog/foil-card-map', () => HttpResponse.json({ data: [{
        baseCardId: originalExample.id, foilCardId: prizePackExample.id, cardType: 'character',
      }] })),
      ...pageHandlers(),
    ] },
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Add Cards' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Characters' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Printings for Example Adventurer' }));
    await userEvent.click(await canvas.findByRole('button', { name: /^Apply$/ }));
    await canvas.findByRole('button', { name: 'Add selected printing' });
    await expect((await canvas.findAllByText('Ultra Rare', { exact: true }))[0]).toBeVisible();
  },
};
