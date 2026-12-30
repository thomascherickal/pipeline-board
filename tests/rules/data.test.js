import { describe, it, expect } from 'vitest';
import { newCard } from '../../src/rules/card.js';
import { todayLists } from '../../src/rules/today.js';
import { numbers } from '../../src/rules/numbers.js';
import { parseCsv, toCsv, guard, unguard } from '../../src/rules/csv.js';
import { exportCsv, guessMapping, rowsToCards } from '../../src/rules/csv-map.js';
import { calendar, fold } from '../../src/rules/ics.js';

const born = new Date(2027, 0, 1, 12).getTime();
const make = (id, fields) => newCard(id, { company: id, role: 'Dev', ...fields }, born);
const next = (date) => ({ text: 'Follow up', date });

describe('today', () => {
  it('puts each open card in one list, oldest overdue first', () => {
    const cards = [make('late', { next: next('2027-01-14') }), make('later', { next: next('2027-01-10') }), make('now', { next: next('2027-01-15') }),
      make('quiet', { stage: 'Applied' }), make('none', {}), make('future', { next: next('2027-01-16') }), make('shut', { stage: 'Closed' })];
    const lists = todayLists(cards, '2027-01-15');
    expect(Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.map((c) => c.id)]))).toEqual(
      { overdue: ['later', 'late'], due: ['now'], quiet: ['quiet'], none: ['none'] });
  });
});

describe('numbers', () => {
  const applied = (id, date, replies = [], more = []) => make(id, { history: [{ stage: 'Applied', date }, ...more], stage: more.at(-1)?.stage ?? 'Applied', log: replies.map((d) => ({ type: 'replied', date: d })) });
  it('hides the reply rate under five applied cards', () => {
    const n = numbers([applied('a', '2027-01-11'), applied('b', '2027-01-10'), applied('c', '2027-01-16'), make('w', {})], '2027-01-15');
    expect(n).toEqual({ week: 1, applied: 3, replyRate: null, medianDays: null, closing: null });
  });
  it('shows the reply rate from exactly five applied cards, not four', () => {
    const many = (n) => Array.from({ length: n }, (_, i) => applied(`c${i}`, '2027-01-01'));
    expect([numbers(many(4), '2027-01-15').replyRate, numbers(many(5), '2027-01-15').replyRate]).toEqual([null, 0]);
  });
  it('takes the median of days to the first reply after applying', () => {
    const cards = [applied('a', '2027-01-01', ['2027-01-09', '2027-01-03']), applied('b', '2027-01-01', ['2027-01-05']),
      applied('c', '2027-01-01', ['2027-01-11']), applied('d', '2027-01-05', ['2027-01-02']), applied('e', '2027-01-15')];
    const n = numbers(cards, '2027-01-15');
    expect([n.medianDays, n.replyRate, n.week]).toEqual([4, 80, 1]);
    expect(numbers(cards.slice(0, 2), '2027-01-15').medianDays).toBe(3);
  });
  it('names the stage before closing, earlier stage winning a tie', () => {
    const closed = (id, from) => make(id, { stage: 'Closed', history: [{ stage: from, date: '2027-01-02' }, { stage: 'Closed', date: '2027-01-03' }] });
    expect(numbers([closed('a', 'Interview'), closed('b', 'Applied'), make('c', { stage: 'Closed' })], '2027-01-15').closing).toEqual({ stage: 'Applied', count: 1 });
    expect(numbers([closed('a', 'Screen'), closed('b', 'Interview'), closed('c', 'Interview')], '2027-01-15').closing).toEqual({ stage: 'Interview', count: 2 });
  });
});

describe('csv', () => {
  it('guards formula starts and takes the guard off again', () => {
    expect(['=1', '+1', '-1', '@a', 'a=1'].map(guard)).toEqual(["'=1", "'+1", "'-1", "'@a", 'a=1']);
    expect([unguard("'=1"), unguard("'quoted'")]).toEqual(['=1', "'quoted'"]);
    expect(toCsv([['=HYPERLINK("x")', 'a,b', null]])).toBe('"\'=HYPERLINK(""x"")","a,b",\r\n');
  });
  it('reads quotes, newlines, a byte order mark and no final newline', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x,\ny","say ""hi"""\r\n\r\n,z')).toEqual([['a', 'b'], ['x,\ny', 'say "hi"'], ['', 'z']]);
    expect(parseCsv('5" pipe\n')).toEqual([['5" pipe']]);
    expect(parseCsv('a,')).toEqual([['a', '']]);
  });
  it('round-trips every column', () => {
    const card = make('=Evil', { stage: 'Interview', source: 'Referral', notes: '-2\nlines', next: next('2027-01-18'), history: [{ stage: 'Applied', date: '2027-01-02' }, { stage: 'Interview', date: '2027-01-06' }] });
    const shut = make('Shut', { stage: 'Closed', outcome: 'Rejected', history: [{ stage: 'Closed', date: '2027-01-06', outcome: 'Rejected' }] });
    const [head, ...rows] = parseCsv(exportCsv([card, shut, make('Bare', {})]));
    let n = 0;
    const { cards, skipped } = rowsToCards(rows, guessMapping(head), () => `n${++n}`, born);
    expect(skipped).toBe(0);
    expect(cards[0]).toMatchObject({ company: '=Evil', source: 'Referral', notes: '-2\nlines', stage: 'Interview', next: card.next, history: card.history });
    expect([cards[1].outcome, cards[1].history[0].outcome, cards[2].next]).toEqual(['Rejected', 'Rejected', null]);
  });
  it('guesses other headings, skips empty rows and repairs odd values', () => {
    const mapping = guessMapping(['Employer', 'Job Title', 'Status', 'Date applied', 'Next date']);
    expect([mapping.company, mapping.role, mapping.notes]).toEqual([0, 1, -1]);
    const rows = [['A', 'B', 'applied', '2027-01-03', '2027-01-20'], ['', '', 'Offer'], ['C', '', 'closed', 'soon', '2027-01-20'], ['', 'D', 'what']];
    const { cards, skipped } = rowsToCards(rows, mapping, () => 'x', born);
    expect(skipped).toBe(1);
    expect(cards[0]).toMatchObject({ stage: 'Applied', history: [{ stage: 'Applied', date: '2027-01-03' }], next: { text: 'Follow up', date: '2027-01-20' } });
    expect([cards[1].stage, cards[1].outcome, cards[1].next]).toEqual(['Closed', 'No reply', null]);
    expect(cards[2].stage).toBe('Wishlist');
    expect(rowsToCards(rows, mapping, () => 'x', born)).toMatchObject({ stages: 1, dates: 1 });
  });
});

describe('calendar file', () => {
  it('has a 9 am floating reminder for each dated open card', () => {
    const text = calendar([make('a', { company: 'A; B, C', next: next('2027-01-18') }), make('b', {}), make('c', { stage: 'Closed', next: next('2027-01-18') })], Date.UTC(2027, 0, 15, 10));
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    for (const line of ['DTSTART:20270118T090000', 'DTSTAMP:20270115T100000Z', 'SUMMARY:Follow up - A\\; B\\, C', 'UID:a@pipeline-board', 'BEGIN:VALARM', 'TRIGGER:PT0M']) expect(text).toContain(`${line}\r\n`);
  });
  it('folds long lines at 75 bytes and escapes new lines', () => {
    const lines = fold(`X:${'é'.repeat(100)}`).split('\r\n');
    expect(lines.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(lines.map((l, i) => (i ? l.slice(1) : l)).join('')).toBe(`X:${'é'.repeat(100)}`);
    expect(calendar([make('a', { role: 'x\r\ny', next: next('2027-01-18') })], born)).toContain('DESCRIPTION:x\\ny');
  });
});
