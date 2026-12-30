import { describe, it, expect } from 'vitest';
import { valid, addDays, weekStart, nice } from '../../src/rules/dates.js';
import { newCard, moveCard, stageSince, daysInStage, duplicateOf, safeLink, hasNext, repair } from '../../src/rules/card.js';
import { suggest, unanswered } from '../../src/rules/rhythm.js';
import { quietFlag, silentDays } from '../../src/rules/quiet.js';

const born = new Date(2027, 0, 1, 12).getTime();
const make = (fields) => newCard('c', { company: 'Acme', role: 'Dev', ...fields }, born);
const entry = (type, date) => ({ id: `${type}${date}`, type, date, text: '' });

describe('dates', () => {
  it('validates, adds and formats calendar days', () => {
    expect(['2027-02-28', '2027-02-30', '1/2/2027', 'xxxx-01-01'].map(valid)).toEqual([true, false, false, false]);
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect([weekStart('2027-01-15'), weekStart('2027-01-17'), weekStart('2027-01-18')]).toEqual(['2027-01-11', '2027-01-11', '2027-01-18']);
    expect(nice('2027-01-15')).toBe('Fri 15 Jan');
  });
});

describe('cards and moves', () => {
  it('writes every move into the history and keeps the outcome only while closed', () => {
    const start = make({ next: { text: 'x', date: '2027-01-03' } });
    expect(start.stage).toBe('Wishlist');
    const applied = moveCard(start, 'Applied', '2027-01-04');
    expect([applied.next, applied.history.at(-1)]).toEqual([start.next, { stage: 'Applied', date: '2027-01-04' }]);
    expect(moveCard(applied, 'Applied', '2027-01-09')).toBe(applied);
    const closed = moveCard(applied, 'Closed', '2027-01-09', 'Rejected');
    expect([closed.outcome, closed.next, closed.history.at(-1).outcome]).toEqual(['Rejected', null, 'Rejected']);
    expect('outcome' in moveCard(closed, 'Offer', '2027-01-10')).toBe(false);
    expect([stageSince(closed), daysInStage(closed, '2027-01-15'), daysInStage(closed, '2027-01-01')]).toEqual(['2027-01-09', 6, 0]);
    expect(stageSince({ ...start, history: [] })).toBe('2027-01-01');
  });
  it('finds an open duplicate only', () => {
    const a = make();
    const b = { ...make({ company: ' acme ', role: 'DEV' }), id: 'd' };
    expect(duplicateOf([a], b)).toBe(a);
    expect(duplicateOf([a], a)).toBeUndefined();
    expect(duplicateOf([{ ...a, stage: 'Closed' }], b)).toBeUndefined();
    expect(duplicateOf([a], { ...b, role: 'Ops' })).toBeUndefined();
    expect(duplicateOf([a], { ...b, company: ' ' })).toBeFalsy();
  });
  it('links only to web addresses', () => {
    expect(safeLink(' https://a.co/x ')).toBe('https://a.co/x');
    expect([safeLink('javascript:alert(1)'), safeLink('see https://a.co'), safeLink('')]).toEqual([null, null, null]);
  });
  it('mends bad dates, empty history, half next actions and stray outcomes', () => {
    const bad = { ...make(), next: { text: '', date: '2027-01-09' }, outcome: 'Accepted', history: [], log: [entry('note', 'soon')] };
    const closed = { ...make(), stage: 'Closed', outcome: 'Rejected', next: null, history: [{ stage: 'Closed', date: 'no' }] };
    const [a, b] = repair({ cards: [bad, closed] }).cards;
    expect([a.next, a.outcome, a.history, a.log[0].date]).toEqual([null, undefined, [{ stage: 'Wishlist', date: '2027-01-01' }], '2027-01-01']);
    expect([b.outcome, b.history[0].date]).toEqual(['Rejected', '2027-01-01']);
    expect(hasNext({ next: { text: 'a', date: '' } })).toBe(false);
  });
});

describe('rhythm edges', () => {
  const card = (log, stage = 'Applied') => make({ stage, log });
  it('resets after they reply, keeping same-day order', () => {
    const log = [entry('wrote', '2027-01-01'), entry('replied', '2027-01-05'), entry('wrote', '2027-01-05')];
    expect(unanswered(log)).toEqual([log[2]]);
    expect(suggest(card(log), '2027-01-05')).toEqual({ date: '2027-01-08', day: 3 });
    expect(suggest(card(log.slice(0, 2)), '2027-01-05')).toBeNull();
    expect(suggest(card([log[0]], 'Closed'), '2027-01-02')).toBeNull();
  });
  it('skips dates already past and suggests closing after day 14', () => {
    const log = [entry('wrote', '2027-01-01')];
    expect(suggest(card(log), '2027-01-04')).toEqual({ date: '2027-01-04', day: 3 });
    expect(suggest(card(log), '2027-01-05')).toEqual({ date: '2027-01-08', day: 7 });
    expect(suggest(card(log), '2027-01-16')).toEqual({ close: true });
  });
  it('never offers a date on or before the last message, nor a fourth follow-up', () => {
    expect(suggest(card([entry('wrote', '2027-01-01'), entry('wrote', '2027-01-08')]), '2027-01-08')).toEqual({ date: '2027-01-15', day: 14 });
    const four = ['01', '02', '03', '04'].map((d) => entry('wrote', `2027-01-${d}`));
    expect(suggest(card(four), '2027-01-04')).toEqual({ close: true });
  });
});

describe('quiet edges', () => {
  const at = (date, extra = {}, stage = 'Screen') => make({ stage, history: [{ stage, date }], ...extra });
  it('counts from entering the stage, from 7 and from 14 days', () => {
    expect(['09', '08', '02', '01'].map((d) => quietFlag(at(`2027-01-${d}`), '2027-01-15'))).toEqual([null, 'quiet', 'quiet', 'very']);
  });
  it('is hidden by a booked call or a next action today, not by an overdue one', () => {
    const old = '2026-12-01';
    expect(quietFlag(at(old, { log: [entry('call', '2027-01-20')] }), '2027-01-15')).toBeNull();
    expect(quietFlag(at(old, { next: { text: 'x', date: '2027-01-15' } }), '2027-01-15')).toBeNull();
    expect(quietFlag(at(old, { next: { text: 'x', date: '2027-01-14' } }), '2027-01-15')).toBe('very');
    expect(silentDays(at(old, { log: [entry('wrote', '2027-01-14'), entry('replied', '2027-01-20'), entry('wrote', '2027-01-03')] }), '2027-01-15')).toBe(1);
    expect(quietFlag(at(old, {}, 'Offer'), '2027-01-15')).toBeNull();
  });
});
