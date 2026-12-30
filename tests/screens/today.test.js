import { describe, it, expect, afterEach, vi } from 'vitest';
import { newCard } from '../../src/rules/card.js';
import { start, $, $$, press, answer, settle, labelled, type, card, byText } from './helpers.js';

afterEach(() => vi.useRealTimers());
const born = new Date(2027, 0, 1).getTime();

describe('today screen', () => {
  it('starts empty and loads sample data', async () => {
    const ctx = await start();
    expect($('.empty').textContent).toContain('Your board is empty');
    await press('Add my first job');
    expect(ctx.win.location.hash).toBe('#/card/new');
    ctx.win.location.hash = '#/';
    ctx.rerender();
    await press('Try sample data');
    expect($('h1').textContent).toBe('What do I need to do today?');
    expect($$('.group h2').map((e) => e.textContent)).toEqual(['Overdue (5)', 'Due today (10)', 'Gone quiet (11)', 'No next step (10)']);
    await press('Add a job');
    expect(ctx.win.location.hash).toBe('#/card/new');
  });
  it('finishes a task in one tap, then offers to log what happened and set the follow-up', async () => {
    const ctx = await start('', { sample: true });
    await press('Done: Northwind Labs');
    expect(card(ctx, 'sample-0').next).toBeNull();
    expect(card(ctx, 'sample-0').log.at(-1).text).toBe('Done: Follow up with Priya');
    await answer('I wrote');
    const dialog = $('dialog');
    expect(dialog.textContent).toContain('Suggested: day 7, Sun 17 Jan');
    type(labelled('Next step', dialog), ' ');
    await answer('Save next step');
    expect($('dialog [role="alert"]').textContent).toContain('a few words and a date');
    type(labelled('Next step', dialog), 'Chase Priya');
    await answer('Save next step');
    expect($('dialog')).toBeNull();
    expect(card(ctx, 'sample-0').next).toEqual({ text: 'Chase Priya', date: '2027-01-17' });
  });
  it('lets the person just cancel, and undo the Done', async () => {
    const ctx = await start('', { sample: true });
    await press('Done: Northwind Labs');
    await answer('Cancel');
    await press('Undo');
    expect(card(ctx, 'sample-0').next.text).toBe('Follow up with Priya');
    await press('Done: Marigold Studio');
    expect($('dialog').textContent).toContain('What happened with Marigold Studio?');
    await answer('We spoke');
    expect(card(ctx, 'sample-4').log.map((e) => e.type)).toEqual(['call']);
  });
  it('moves a task to tomorrow with or without an earlier next step', async () => {
    const ctx = await start('', { sample: true });
    await press('Move to tomorrow: Northwind Labs');
    expect(card(ctx, 'sample-0').next).toEqual({ text: 'Follow up with Priya', date: '2027-01-16' });
    await press('Move to tomorrow: Marigold Studio');
    expect(card(ctx, 'sample-4').next).toEqual({ text: 'Follow up', date: '2027-01-16' });
  });
  it('downloads one reminder or all of them as a calendar file', async () => {
    await start('', { sample: true });
    await press('Calendar file: Northwind Labs');
    await press('Download all reminders (.ics)');
    await settle();
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
    expect(await URL.createObjectURL.mock.calls[1][0].text()).toContain('DTSTART:20270116T090000');
  });
  it('says well done when nothing is due', async () => {
    await start('', { cards: [{ ...newCard('a', { company: '', role: '', stage: 'Closed', outcome: 'Accepted' }, born) }] });
    expect($('.all-clear').textContent).toBe('Nothing due. Well done.');
    expect(byText('Download all reminders (.ics)')).toBeUndefined();
  });
});
