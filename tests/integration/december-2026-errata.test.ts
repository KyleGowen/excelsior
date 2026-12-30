import { Pool } from 'pg';
import request from 'supertest';
import { app } from '../../src/test-server';
import type { CatalogErrataItem } from '../../src/api/dto/v1/catalog-item-types';

interface Card {
  id: string;
  set: string;
  name?: string;
  card_name?: string;
  set_number: string;
  card_effect?: string;
  errata?: CatalogErrataItem[];
}

// Read-only verification of migrated reference data and real catalog wiring.
describe('December 2, 2026 card rulings and verified transcriptions', () => {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:1337/overpower'
  });
  let specials: Card[];
  let aspects: Card[];
  beforeAll(async () => {
    const [specialResponse, aspectResponse] = await Promise.all([
      request(app).get('/api/v1/catalog/special-cards').expect(200),
      request(app).get('/api/v1/catalog/aspects').expect(200)
    ]);
    specials = specialResponse.body.data;
    aspects = aspectResponse.body.data;
  });
  afterAll(async () => { await pool.end(); });

  const current = (card: Card) => card.errata?.filter(e => e.source_published_on === '2026-12-02') ?? [];

  it('preserves September and starts December section numbering at one', async () => {
    const { rows } = await pool.query(`
      SELECT source_published_on::text AS date, ARRAY_AGG(source_section ORDER BY source_section) AS sections
      FROM errata GROUP BY source_published_on ORDER BY source_published_on
    `);
    expect(rows).toEqual([
      { date: '2026-09-01', sections: Array.from({ length: 23 }, (_, i) => i + 1) },
      { date: '2026-12-02', sections: [1, 2, 3, 4] }
    ]);
  });

  it.each([
    ['Portal To Dimensional Home', 1, 'Both modes on this card'],
    ['Post-Apocalyptic Lawyer', 3, 'actually use the word DISCARD'],
    ['Near Death Experience', 4, 'The first time Allen is KO’d']
  ])('links every %s printing to the current ruling', (name, section, text) => {
    const printings = specials.filter(c => c.set === 'SKY' && c.name === name);
    expect(printings.length).toBeGreaterThan(0);
    for (const card of printings) {
      expect(current(card)).toEqual([expect.objectContaining({
        source_section: section,
        source_url: `https://overpower.game/resources/errata/#rc${section}`,
        entry_text: expect.stringContaining(text)
      })]);
      expect(card.errata?.[0]).toEqual(current(card)[0]);
      expect(current(card)[0].entry_text).toContain('takes precedence over earlier guidance');
    }
  });

  it('links end-turn guidance to all five defensive identities and every printing', async () => {
    const names = [
      'Sometimes Piracy is the Best Option', 'Protector of Barsoom',
      "I'm Here to Help", 'The Soul of a Hero', 'Hershel Greene'
    ];
    const linked = [...specials, ...aspects].filter(c => current(c).some(e => e.source_section === 2));
    expect([...new Set(linked.map(c => c.name ?? c.card_name))].sort()).toEqual([...names].sort());
    for (const card of [...specials, ...aspects].filter(c => names.includes((c.name ?? c.card_name)!))) {
      expect(current(card)).toEqual([expect.objectContaining({
        source_section: 2,
        entry_text: expect.stringContaining('do not trigger secondary effects'),
        source_url: 'https://overpower.game/resources/errata/#rc2'
      })]);
    }
    const { rows } = await pool.query(`
      SELECT id::text FROM special_cards
      WHERE icon_defensive_shield AND card_effect ~* 'turn[[:space:]]+immediately[[:space:]]+ends'
      UNION ALL
      SELECT id::text FROM aspects
      WHERE aspect_description ~* 'turn[[:space:]]+immediately[[:space:]]+ends'
    `);
    expect(linked.map(c => c.id).sort()).toEqual(rows.map(r => r.id).sort());
  });

  it('keeps older Allen and Michonne rulings after the overriding December entries', () => {
    for (const [name, olderSection] of [['Near Death Experience', 1], ['Post-Apocalyptic Lawyer', 15]] as const) {
      const card = specials.find(c => c.set === 'SKY' && c.name === name)!;
      expect(card.errata?.map(e => [e.source_published_on, e.source_section])).toEqual([
        ['2026-12-02', name === 'Near Death Experience' ? 4 : 3],
        ['2026-09-01', olderSection]
      ]);
    }
  });

  it('applies the official once-only resurrection text to every Allen printing', () => {
    const printings = specials.filter(c => c.set === 'SKY' && c.name === 'Near Death Experience');
    expect(printings.length).toBeGreaterThan(0);
    for (const card of printings) {
      expect(card.card_effect).toBe("Play during battle. The first time Allen is KO'd, process his KO normally then resurrect him in Reserve and increase each of his Power Grid levels by 1 for remainder of game. When your Reserve character would move to the Front Line, move Allen.");
    }
  });

  it('matches the printed duration and negation timing on Ransom Your Secrets', () => {
    const card = specials.find(c => c.set === 'ERB' && c.set_number === '013');
    expect(card).toMatchObject({
      name: 'Ransom Your Secrets',
      card_effect: 'Opponent must immediately, and after each Venture Phase, reveal hand and play open handed for remainder of game. On their turn, Opponent may discard any 2 cards, placed or in hand, to negate this card. **One Per Deck**',
      one_per_deck: true,
    });
  });

  it.each([
    ['Network of Thieves', '045', "Acts as a level 6 Intelligence attack. If successful, target character must discard 2 cards of Opponent's choice. Cards must be placed to target or in hand."],
    ['Distracting Intervention', '051', "Play this card in front of Cthulhu or teammate. For remainder of game, target character may not be attacked until this card is attacked. This card may not be defended and is KO'd after 1 hit. May be played from Reserve."]
  ])('matches the printed %s text on normal and foil cards', (name, number, text) => {
    const printings = specials.filter(c => c.set === 'ERB' && c.name === name);
    expect(printings.map(c => c.set_number)).toEqual(expect.arrayContaining([number, `${number}F`]));
    for (const card of printings) expect(card.card_effect).toBe(text);
  });
});
