// Every worked example from the spec, with exactly its numbers. Today is Friday 15 January 2027.
process.env.TZ = 'America/New_York';
import { describe, it, expect } from 'vitest';
import { daysBetween, dayOf } from '../../src/rules/dates.js';
import { newCard } from '../../src/rules/card.js';
import { quietFlag, silentDays } from '../../src/rules/quiet.js';
import { suggest, schedule } from '../../src/rules/rhythm.js';
import { numbers } from '../../src/rules/numbers.js';

const TODAY = '2027-01-15';
const card = (stage, extra = {}) => ({ ...newCard('c', { company: 'A', role: 'B', stage }, new Date(2026, 11, 1)), ...extra });
const entry = (type, date) => ({ id: `${type}${date}`, type, date, text: '' });
const sent = card('Applied', { log: [entry('wrote', '2027-01-08')] });

describe('the quiet flag', () => {
  it('flags an Applied card last written to on 8 January after 7 days', () => {
    expect(silentDays(sent, TODAY)).toBe(7);
    expect(quietFlag(sent, TODAY)).toBe('quiet');
  });
  it('is hidden by a next action on 18 January', () => expect(quietFlag({ ...sent, next: { text: 'Call', date: '2027-01-18' } }, TODAY)).toBeNull());
  it('is not reset by a note on 14 January', () => expect(quietFlag({ ...sent, log: [...sent.log, entry('note', '2027-01-14')] }, TODAY)).toBe('quiet'));
  it('calls an Interview card with 14 silent days very quiet', () => {
    const c = card('Interview', { log: [entry('call', '2027-01-01')] });
    expect(silentDays(c, TODAY)).toBe(14);
    expect(quietFlag(c, TODAY)).toBe('very');
  });
  it('never flags a Wishlist card, even after 40 days', () => {
    const c = card('Wishlist', { history: [{ stage: 'Wishlist', date: '2026-12-06' }] });
    expect(silentDays(c, TODAY)).toBe(40);
    expect(quietFlag(c, TODAY)).toBeNull();
  });
});

describe('the follow-up rhythm', () => {
  it('suggests 4, 8 and 15 January after "I wrote" on 1 January, then close', () => {
    expect(schedule('2027-01-01')).toEqual(['2027-01-04', '2027-01-08', '2027-01-15']);
    const log = [entry('wrote', '2027-01-01')];
    const seen = [];
    for (const day of ['2027-01-01', '2027-01-04', '2027-01-08']) {
      if (day !== '2027-01-01') log.push(entry('wrote', day));
      seen.push(suggest(card('Applied', { log }), day).date);
    }
    expect(seen).toEqual(['2027-01-04', '2027-01-08', '2027-01-15']);
    log.push(entry('wrote', '2027-01-15'));
    expect(suggest(card('Applied', { log }), '2027-01-15')).toEqual({ close: true });
  });
});

describe('numbers', () => {
  it('gives a 25% reply rate when 3 of 12 applied cards had a reply', () => {
    const cards = Array.from({ length: 12 }, (_, i) => card('Applied', { id: `c${i}`, log: i < 3 ? [entry('replied', '2027-01-10')] : [] }));
    expect(numbers(cards, TODAY).replyRate).toBe(25);
  });
});

describe('daylight saving', () => {
  it('never changes a day count across the March clock change', () => {
    const before = new Date(2027, 2, 13, 23, 30);
    const after = new Date(2027, 2, 15, 0, 30);
    expect(before.getTimezoneOffset()).not.toBe(after.getTimezoneOffset());
    expect(daysBetween(dayOf(before), dayOf(after))).toBe(2);
    expect(daysBetween('2027-03-10', '2027-03-17')).toBe(7);
  });
  it('nor across the November one', () => expect(daysBetween('2027-11-01', '2027-11-15')).toBe(14));
});
