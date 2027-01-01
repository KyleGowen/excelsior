import {exportDeckFixture} from './exportDeckFixture';
import { candidateInputKey, type CandidateEvaluationInput } from '../contracts/inputKey';
import presentedCatalog from './catalogPresentation.json';
import { evaluationInputKey, type DeckEvaluationInput } from '../contracts/draftInput';
import type { DraftEvaluation, DraftEvaluationInput } from '../lib/api/decks';
import { http, HttpResponse } from 'msw';
import type { CatalogCard, CatalogType, CollectionCard, DeckCardEntry, DeckListItem, RecentUpdate, PublicUserProfile } from '../lib/api/types';
import { aspectCard, billy, eventCard, sampleDeck, sherlock } from './fixtures';

/** All screen examples use invented data and never contact the Excelsior API. */
const catalog: Partial<Record<CatalogType, CatalogCard[]>> = {
  characters: [billy, sherlock],
  events: [eventCard],
  aspects: [aspectCard],
};

export const topDeckProfileFeature: RecentUpdate = {
  id: 'a1000001-0000-4000-8000-000000000014',
  title: 'Link your TopDeck account',
  type: 'feature',
  description: 'Add your TopDeck handle in your profile menu. Your saved handle links to your TopDeck account in your menu and public profile.',
  cardImageUrl: 'sky/specials/110_global_coordination_network.png',
  createdAt: '2026-10-21T12:00:00Z',
  updatedAt: '2026-10-21T12:00:00Z',
};

export const exampleUpdates: RecentUpdate[] = [
  {
    id: 'story-update-1',
    title: 'New cards in the catalog',
    type: 'catalog',
    description: 'Explore the latest example cards in Excelsior.',
    cardImageUrl: '/src/resources/cards/images/characters/billy_the_kid.webp',
    createdAt: '2026-09-01T12:00:00Z',
    updatedAt: '2026-09-01T12:00:00Z',
  },
];

export const topDeckExportUpdate: RecentUpdate = {
  id: 'a1000001-0000-4000-8000-000000000013',
  title: 'Export decks to TopDeck',
  type: 'update',
  description: "Your decks can now be exported in TopDeck's modern overpower format. Open a deck, choose Export, select TopDeck, and copy the decklist for Modern OverPower events.",
  cardImageUrl: 'sky/specials/083_paltry_attempts.png',
  createdAt: '2026-10-11T12:00:00Z',
  updatedAt: '2026-10-11T12:00:00Z',
};

export const exampleCollection: CollectionCard[] = [
  {
    id: 'story-collection-billy',
    collection_id: 'storybook-collection',
    card_id: billy.id,
    card_type: 'character',
    quantity: 2,
    image_path: billy.image_path ?? '',
    card_name: billy.name,
    set: billy.set,
  },
];

const respond = (data: unknown) => HttpResponse.json({ data });

export function pageHandlers({
  decks = [sampleDeck],
  updates = exampleUpdates,
  collection = exampleCollection,
  responseEvaluation = true,
  threat = 19,
  profile = { id: 'storybook-owner', displayName: 'Example owner', topdeckHandle: null, topdeckProfileUrl: null },
}: {
  decks?: DeckListItem[];
  updates?: RecentUpdate[];
  collection?: CollectionCard[];
  responseEvaluation?: boolean;
  threat?: number;
  profile?: PublicUserProfile;
} = {}) {
  return [
    http.get('/api/v1/users/:userId/profile', () => respond(profile)),
    http.post('/api/v1/decks/draw',async ({request})=>{const {draft}=await request.json() as {draft:DraftEvaluationInput};return respond({schemaVersion:1,inputKey:evaluationInputKey(draft),revision:draft.revision,cards:Array.from({length:8},(_,i)=>({type:'event',cardId:eventCard.id,quantity:1,instanceId:`fictional-draw-${i}`}))});}),
    http.post('/api/v1/admin/decks/hand-analysis',async ({request})=>{const {draft}=await request.json() as {draft:DraftEvaluationInput};return respond({schemaVersion:1,inputKey:evaluationInputKey(draft),revision:draft.revision,ventureTotal:0,duplicateCount:0,duplicateCardIndexes:[]});}),
    http.post('/api/v1/decks/export',async ({request})=>{const {draft,display}=await request.json() as {draft:DraftEvaluationInput;display:{name:string;description:string;exportedBy:string}};return respond({schemaVersion:1,inputKey:evaluationInputKey(draft),revision:draft.revision,topDeck:'Cards: 8/56 | Threat: 19/76\n\n-- Characters --\n1x Billy the Kid [ERB] [Frontline]\n\n-- Events --\n1x Heroes We Need',deck:{...exportDeckFixture,name:display.name,description:display.description,exported_by:display.exportedBy}});}),
    http.post('/api/v1/decks/summaries',async ({request})=>{const {drafts}=await request.json() as {drafts:DraftEvaluationInput[]};return respond(drafts.map(d=>({draftId:d.draftId,inputKey:evaluationInputKey(d),grid:{energy:4,combat:7,bruteForce:3,intelligence:8}})));}),

    http.get('/api/v1/community/decks', () => respond(decks)),
    http.get('/api/v1/community/preconstructed-decks', () => respond([
      { setCode: 'ERB', setName: 'Example release', decks, featuredUpgradeRecommendations: [] },
    ])),
    http.get('/api/v1/decks/tournament', () => respond(decks)),
    http.get('/api/v1/decks/favorites', () => respond(decks)),
    http.get('/api/v1/decks', () => respond(decks)),
    http.get('/api/v1/decks/:deckId/full', ({ params }) =>
      respond(withEvaluation(decks.find((deck) => deck.metadata.id === params.deckId) ?? null, responseEvaluation, threat))),
    http.post('/api/v1/decks/candidates/evaluate', async ({ request }) => {
      const input = await request.json() as CandidateEvaluationInput & { revision: number };
      return respond({ schemaVersion: 1, revision: input.revision, inputKey: candidateInputKey(input), versions: { catalog: 'fictional-story-catalog', rules: 'fictional-story-decisions' }, candidates: input.candidates.map(c => ({ ...c, usable: true, reasons: [], maxCopies: 99 })), missionLimitReached: false });
    }),
    http.post('/api/v1/decks/validate', () => respond({ valid: true })),
    http.post('/api/v1/decks/evaluate', async ({ request }) => respond(exampleEvaluation(await request.json() as DraftEvaluationInput, threat))),
    http.put('/api/v1/decks/:deckId', async ({ params, request }) => {
      const deck = decks.find(d => d.metadata.id === params.deckId);
      if (!deck) return respond(null);
      const patch = await request.json() as Partial<typeof deck.metadata>;
      return respond(withEvaluation({ ...deck, metadata: { ...deck.metadata, ...patch } }));
    }),
    http.put('/api/v1/decks/:deckId/cards', async ({ params, request }) => {
      const deck = decks.find(d => d.metadata.id === params.deckId);
      if (!deck) return respond(null);
      const body = await request.json() as { cards: Array<{ cardType: string; cardId: string; quantity: number; exclude_from_draw?: boolean }> };
      return respond(withEvaluation({ ...deck, cards: body.cards.map(c => ({ type: c.cardType as DeckCardEntry['type'], cardId: c.cardId, quantity: c.quantity, exclude_from_draw: c.exclude_from_draw === true })) }));
    }),
    http.get('/api/v1/users/:userId/public-decks', () => respond(decks)),
    http.get('/api/v1/recent-updates', () => respond(updates)),
    http.get('/api/v1/collections/me/view', () => respond({cards:collection,evaluation:{totalOwned:collection.reduce((sum,row)=>sum+row.quantity,0),uniqueCards:collection.filter(row=>row.quantity>0).length,quantities:Object.fromEntries(collection.filter(row=>row.quantity>0).map(row=>[row.card_type+':'+row.card_id,row.quantity])),capabilities:{canSetQuantity:true,storage:'account',minimumQuantity:0,maximumQuantity:99}}})),
    http.post('/api/v1/collections/evaluate', async ({request}) => {const {entries}=await request.json() as {entries:Array<{cardId:string;cardType:string;quantity:number}>};return respond({totalOwned:entries.reduce((sum,row)=>sum+row.quantity,0),uniqueCards:entries.filter(row=>row.quantity>0).length,quantities:Object.fromEntries(entries.filter(row=>row.quantity>0).map(row=>[row.cardType+':'+row.cardId,row.quantity])),capabilities:{canSetQuantity:true,storage:'device',minimumQuantity:0,maximumQuantity:99}});}),
    http.get('/api/v1/collections/me/cards', () => respond(collection)),
    http.get('/api/v1/dbv/sets', () => respond([{ code: 'ERB', name: 'Example release' }])),
    http.get('/api/v1/catalog/foil-card-map', () => respond([])),
    http.get('/api/v1/catalog/presentation/:type', ({ params }) =>
      respond(presentedCatalog[params.type as keyof typeof presentedCatalog] ?? [])),
    http.get('/api/v1/catalog/:type', ({ params }) =>
      respond(catalog[params.type as CatalogType] ?? [])),
  ];
}

function exampleEvaluation(input: DraftEvaluationInput, threat = 19): DraftEvaluation {
  const max = { energy: 4, combat: 7, bruteForce: 3, intelligence: 8 };
  return { schemaVersion: 1, draftId: input.draftId, revision: input.revision, inputKey: evaluationInputKey(input),
        versions: { catalog: 'fictional-story-catalog', rules: 'venture-editor-compatibility-v1' },
        policy: { format: 'venture', limited: input.limited }, legality: { valid: true, rawValid: true, reasons: [] },
        venture: { total: 145, average: 145 / 51 },
        threat: { editor: threat, legality: threat }, grids: { printedMaximums: max, effectiveMaximums: max, activeMaximums: max, editorMaximums: max, characters: [] },
        icons: { energy: 0, combat: 0, bruteForce: 0, intelligence: 0 }, counts: { physicalPlayable: 51, drawPile: 51, prePlaced: 0, exportCards: 51 }, prePlacedEligible:{},koDimming:{},addCardsTeam:[{cardId:billy.id,energy:4,combat:7,brute_force:3,intelligence:8}], capabilities: { drawHand: true } };
}

function withEvaluation(deck: DeckListItem | null, enabled = true, threat = 19) {
  if (!deck) return null;
  if (!enabled) return { ...deck, evaluation: null };
  const input: DeckEvaluationInput = { schemaVersion: 1, draftId: deck.metadata.id, cards: deck.cards.map(c => ({ type: c.type, cardId: c.cardId, quantity: c.quantity ?? 1, exclude_from_draw: c.exclude_from_draw === true })), reserveCharacterId: deck.metadata.reserve_character ?? null, limited: deck.metadata.is_limited ?? false, format: 'venture', koCharacterIds: [] };
  return { ...deck, evaluation: exampleEvaluation({ ...input, revision: 0 }, threat) };
}
