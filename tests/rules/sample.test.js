import { describe, it, expect } from 'vitest';
import { app } from '../../src/app/app.js';
import { clean } from '../../src/core/validate.js';
import { STAGES } from '../../src/rules/card.js';

const now = new Date(2027, 0, 15, 10).getTime();
const { cards } = app.sample(now);

describe('sample data', () => {
  it('has ninety cards, ten times the first nine', () => {
    expect(cards).toHaveLength(90);
  });
  it('spreads the cards over every stage', () => {
    const counts = Object.fromEntries(STAGES.map((s) => [s, cards.filter((c) => c.stage === s).length]));
    expect(Object.values(counts).every((n) => n >= 5)).toBe(true);
    expect(new Set(cards.map((c) => c.source)).size).toBe(4);
  });
  it('uses unique ids, unique companies and marks every card as sample', () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(90);
    expect(cards.every((c) => c.id.startsWith('sample-') && c.sample === true)).toBe(true);
    expect(new Set(cards.map((c) => c.company)).size).toBe(90);
    const logIds = cards.flatMap((c) => c.log.map((e) => e.id));
    expect(new Set(logIds).size).toBe(logIds.length);
  });
  it('is valid against the schema, with history in date order', () => {
    for (const card of cards) {
      expect(() => clean(card, app.collections.cards)).not.toThrow();
      const dates = card.history.map((h) => h.date);
      expect(dates).toEqual([...dates].sort());
      expect(card.history.at(-1).stage).toBe(card.stage);
      expect(Boolean(card.outcome)).toBe(card.stage === 'Closed');
    }
  });
});
