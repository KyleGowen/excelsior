import { cards as skyboundPrintings } from '../../scripts/skybound/skybound-manifest.json';
import {
    mapAllyUniverseRowWithSet,
    mapBasicUniverseRowWithSet,
    mapBattlegroundRow,
    mapCharacterRow,
    mapMissionRowWithSet,
    mapPowerCardRow,
    mapSpecialCardRow,
    mapTeamworkRowWithSet
} from '../../src/database/card/mappers';
import type { CardRepository } from '../../src/repository/CardRepository';
import { DeckValidationService } from '../../src/services/deckValidationService';
import type { DeckCard } from '../../src/types';
import type { CatalogCard, CatalogType } from '../../frontend/src/lib/api/types';
import { DeckDraftEvaluationService } from '../../src/api/services/deckDraftEvaluationService';
import { cardPassesAddCardsFilters } from '../../frontend/src/features/deck-editor/addCardsFilters';

function sky(number: string) {
    const printing = skyboundPrintings.find(card => card.set === 'SKY' && card.collector_number === number);
    if (!printing) throw new Error(`Missing SKY #${number}`);
    return { ...printing, id: `SKY-${number}`, set_number: number };
}

const negan = mapCharacterRow(sky('149'));
const cecil = mapCharacterRow(sky('107'));
const timeTraveler = mapCharacterRow({
    id: 'ERB-251', name: 'Time Traveler', set: 'ERB', set_number: '251',
    energy: 5, combat: 3, brute_force: 2, intelligence: 6, threat_level: 18
});
const [allen, ezekiel, maggie, governor] = ['043', '156', '163', '177'].map(number => mapCharacterRow(sky(number)));
const characters = [negan, cecil, timeTraveler, allen, ezekiel, maggie, governor];
const combatPower = mapPowerCardRow(sky('269'));
const intelligence7 = mapPowerCardRow(sky('284'));
const intelligence8 = mapPowerCardRow(sky('285'));
const anyPower8 = mapPowerCardRow(sky('388'));
const combatPower9 = { ...combatPower, id: 'synthetic-combat-9', name: '9 - Combat', value: 9 };
const intelligence9 = { ...intelligence8, id: 'synthetic-intelligence-9', name: '9 - Intelligence', value: 9 };
const shotgun = mapBasicUniverseRowWithSet(sky('299'));
const somaticEncoder = mapBasicUniverseRowWithSet(sky('305'));
const combatTeamwork = mapTeamworkRowWithSet(sky('327'));
const intelligenceTeamwork = mapTeamworkRowWithSet(sky('345'));
const psychicDog = mapAllyUniverseRowWithSet(sky('287'));
const reanimen = mapAllyUniverseRowWithSet(sky('289'));
const kali = mapSpecialCardRow({
    id: 'ERB-kali', name: 'Kali: Goddess of War', character_name: 'Any Character',
    set: 'ERB', one_per_deck: true, banned: true
});
const rainbowBridge = mapBattlegroundRow({ id: 'ERBP-rainbow-bridge', name: 'Rainbow Bridge', set: 'ERBP' });

const missions = ['395', '396', '397', '398', '399', '400', '401'].map(number => mapMissionRowWithSet(sky(number)));
const filler = [
    '254', '255', '256', '262', '263', '264', '265', '266', '270', '271', '272', '273',
    '278', '279', '280', '281', '282'
].map(number => mapPowerCardRow(sky(number)));

const cardRepository: Partial<CardRepository> = {
    getAllCharacters: async () => characters,
    getAllSpecialCards: async () => [kali],
    getAllPowerCards: async () => [
        ...filler, combatPower, intelligence7, intelligence8, anyPower8, combatPower9, intelligence9
    ],
    getAllMissions: async () => missions,
    getAllTeamwork: async () => [combatTeamwork, intelligenceTeamwork],
    getAllAllyUniverse: async () => [psychicDog, reanimen],
    getAllBasicUniverse: async () => [shotgun, somaticEncoder],
    getAllBattlegrounds: async () => [rainbowBridge],
    getAllLocations: async () => [],
    getAllEvents: async () => [],
    getAllAspects: async () => [],
    getAllTraining: async () => [],
    getAllAdvancedUniverse: async () => []
};
const validationService = new DeckValidationService(cardRepository as CardRepository);
const draftService = new DeckDraftEvaluationService(validationService);

function entry(type: DeckCard['type'], card: { id: string }, quantity = 1): DeckCard {
    return { id: `deck-${card.id}`, type, cardId: card.id, quantity };
}

function deckWith(character: { id: string }, ...cards: DeckCard[]): DeckCard[] {
    return [
        ...[allen, ezekiel, maggie, character].map(card => entry('character', card)),
        ...missions.map(card => entry('mission', card)),
        ...filler.map(card => entry('power', card, 3)),
        ...cards
    ];
}

function draftRows(deck: DeckCard[]) {
    return deck.map(({ type, cardId, quantity }) => ({ type, cardId, quantity }));
}

async function passesHideUnusables(card: CatalogCard, catalogType: CatalogType, deck: DeckCard[]) {
    const result = await draftService.evaluateCandidates({
        schemaVersion: 1, revision: 1, cards: draftRows(deck),
        candidates: [{ cardId: card.id, catalogType }]
    });
    return cardPassesAddCardsFilters(card, catalogType, {
        searchQuery: '', setFilter: '', hideUnusables: true,
        usableByIdentity: new Map(result.candidates.map(candidate => [
            `${candidate.catalogType}:${candidate.cardId}`, candidate.usable
        ]))
    });
}

function evaluate(deck: DeckCard[], koCharacterIds: string[]) {
    return draftService.evaluate({
        schemaVersion: 1, draftId: 'ability-regression', revision: 1, cards: draftRows(deck),
        format: 'venture', limited: false, reserveCharacterId: null, koCharacterIds
    });
}

describe('character abilities in deck legality, Add Cards, and the KO preview', () => {
    it.each([
        { character: negan, card: { ...combatPower }, type: 'power', catalogType: 'power-cards' },
        { character: negan, card: { ...shotgun }, type: 'basic-universe', catalogType: 'basic-universe' },
        { character: negan, card: { ...combatTeamwork }, type: 'teamwork', catalogType: 'teamwork' },
        { character: cecil, card: { ...psychicDog }, type: 'ally-universe', catalogType: 'ally-universe' },
        { character: timeTraveler, card: { ...intelligence7 }, type: 'power', catalogType: 'power-cards' },
        { character: timeTraveler, card: { ...intelligence8 }, type: 'power', catalogType: 'power-cards' }
    ] as const)('$character.name qualifies for $card.id until KO’d', async ({ character, card, type, catalogType }) => {
        const row = entry(type, card);
        const withAbility = deckWith(character, row);
        const withoutAbility = deckWith(governor, row);
        expect(await passesHideUnusables(card, catalogType, withAbility)).toBe(true);
        expect(await passesHideUnusables(card, catalogType, withoutAbility)).toBe(false);
        expect(await validationService.validateDeck(withoutAbility)).toEqual([
            expect.objectContaining({ rule: type === 'power' ? 'unusable_power' : 'unusable_universe' })
        ]);
        expect(await validationService.validateDeck(withAbility)).toEqual([]);

        const teammateKo = await evaluate(withAbility, [maggie.id]);
        expect(teammateKo.koDimming?.[`${type}:${card.id}`]).toBe(false);
        const abilityKo = await evaluate(withAbility, [character.id]);
        expect(abilityKo.koDimming?.[`${type}:${card.id}`]).toBe(true);
        expect(abilityKo.legality).toMatchObject({ rawValid: true, reasons: [] });
    });

    it.each([
        { character: negan, card: { ...combatPower9 }, type: 'power', catalogType: 'power-cards' },
        { character: negan, card: { ...anyPower8 }, type: 'power', catalogType: 'power-cards' },
        { character: negan, card: { ...reanimen }, type: 'ally-universe', catalogType: 'ally-universe' },
        { character: cecil, card: { ...combatTeamwork }, type: 'teamwork', catalogType: 'teamwork' },
        { character: timeTraveler, card: { ...intelligence9 }, type: 'power', catalogType: 'power-cards' },
        { character: timeTraveler, card: { ...anyPower8 }, type: 'power', catalogType: 'power-cards' },
        { character: timeTraveler, card: { ...somaticEncoder }, type: 'basic-universe', catalogType: 'basic-universe' },
        { character: timeTraveler, card: { ...intelligenceTeamwork }, type: 'teamwork', catalogType: 'teamwork' }
    ] as const)('$character.name does not qualify for $card.id', async ({ character, card, type, catalogType }) => {
        const row = entry(type, card);
        const deck = deckWith(character, row);
        const preview = await evaluate(deck, [maggie.id]);

        expect(await passesHideUnusables(card, catalogType, deck)).toBe(false);
        expect(preview.koDimming?.[`${type}:${card.id}`]).toBe(true);
        expect(await validationService.validateDeck(deck)).toEqual([
            expect.objectContaining({ rule: type === 'power' ? 'unusable_power' : 'unusable_universe' })
        ]);
    });

    it('lets Cecil block alone without granting Negan a solo Teamwork attack', async () => {
        const ally = entry('ally-universe', psychicDog);
        const teamwork = entry('teamwork', combatTeamwork);
        const deck = [entry('character', cecil), entry('character', negan), ally, teamwork];
        const onlyCecil = await evaluate(deck, [negan.id]);
        const onlyNegan = await evaluate(deck, [cecil.id]);

        expect(onlyCecil.koDimming?.[`ally-universe:${psychicDog.id}`]).toBe(false);
        expect(onlyNegan.koDimming?.[`teamwork:${combatTeamwork.id}`]).toBe(true);
        expect(onlyNegan.grids.editorMaximums.combat).toBe(6);
    });

    it('keeps Time Traveler’s printed Intelligence in active team stats', async () => {
        const preview = await evaluate(deckWith(timeTraveler), [maggie.id]);
        expect(preview.grids.editorMaximums.intelligence).toBe(6);
    });

    it('keeps bans and copy limits alongside the ability allowances', async () => {
        const deck = deckWith(
            negan, entry('teamwork', combatTeamwork), entry('battleground', rainbowBridge), entry('special', kali, 2)
        );
        expect((await validationService.validateDeck(deck)).map(error => error.rule)).toEqual([
            'banned_card', 'one_per_deck_violation'
        ]);
    });
});
