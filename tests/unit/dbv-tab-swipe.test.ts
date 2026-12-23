import {
  ANY_CHARACTER_SPECIALS_TAB,
  COLLECTION_TAB_ORDER,
  DBV_TAB_ORDER,
} from '../../frontend/src/lib/catalog/catalogTypeMap';
import { stepCyclicalIndex } from '../../frontend/src/lib/layout/cyclicalIndex';

function tabAfterSwipe(tab: (typeof DBV_TAB_ORDER)[number], delta: 1 | -1) {
  const idx = DBV_TAB_ORDER.indexOf(tab);
  return DBV_TAB_ORDER[stepCyclicalIndex(idx >= 0 ? idx : 0, DBV_TAB_ORDER.length, delta)];
}

describe('DBV_TAB_ORDER', () => {
  it('lists the three stack types together once, between All and Any Character', () => {
    expect(DBV_TAB_ORDER).toHaveLength(15);
    expect(new Set(DBV_TAB_ORDER).size).toBe(DBV_TAB_ORDER.length);
    expect(DBV_TAB_ORDER.slice(0, 6)).toEqual([
      'all', 'characters', 'special-cards', 'advanced-universe', ANY_CHARACTER_SPECIALS_TAB, 'power-cards',
    ]);
    expect(DBV_TAB_ORDER[14]).toBe('basic-universe');
    expect(DBV_TAB_ORDER).toContain('battlegrounds');
  });
});

describe('DBV mobile tab swipe cycling', () => {
  it('swipe right from All wraps to Basic', () => {
    expect(tabAfterSwipe('all', -1)).toBe('basic-universe');
  });

  it('swipe left from Basic wraps to All', () => {
    expect(tabAfterSwipe('basic-universe', 1)).toBe('all');
  });

  it('swipe left from Characters goes to Special Cards', () => {
    expect(tabAfterSwipe('characters', 1)).toBe('special-cards');
  });

  it('swipes through Advanced Universe between Special Cards and Any Character in both directions', () => {
    expect(tabAfterSwipe('special-cards', 1)).toBe('advanced-universe');
    expect(tabAfterSwipe('advanced-universe', 1)).toBe(ANY_CHARACTER_SPECIALS_TAB);
    expect(tabAfterSwipe(ANY_CHARACTER_SPECIALS_TAB, -1)).toBe('advanced-universe');
    expect(tabAfterSwipe('advanced-universe', -1)).toBe('special-cards');
  });

  it('swipe left from All goes to Characters', () => {
    expect(tabAfterSwipe('all', 1)).toBe('characters');
  });
});

describe('Collection mobile tab swipe cycling', () => {
  it('keeps catalog-only cyclical tab order', () => {
    expect(COLLECTION_TAB_ORDER).toHaveLength(14);
    expect(COLLECTION_TAB_ORDER[3]).toBe('power-cards');
    expect(COLLECTION_TAB_ORDER).not.toContain(ANY_CHARACTER_SPECIALS_TAB);
  });
});
