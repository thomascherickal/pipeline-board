import { describe, it, expect, afterEach, vi } from 'vitest';
import { newCard } from '../../src/rules/card.js';
import { start, $, $$, press, answer, settle, labelled, type, toast, card, byText } from './helpers.js';
import { change, removeCard } from '../../src/app/change.js';

afterEach(() => vi.useRealTimers());
const make = (fields) => newCard('a', { company: 'Acme', role: 'Dev', stage: 'Applied', ...fields }, new Date(2027, 0, 1).getTime());
const log = async (kind, date, text = '') => {
  type(labelled('What happened'), kind, 'change');
  type(labelled('On'), date);
  type(labelled('Details'), text);
  await press('Add to log');
};
const entry = (t, date) => ({ id: t + date, type: t, date, text: '' });

describe('activity', () => {
  it('rejects a future or missing date for messages but not for calls', async () => {
    const ctx = await start('card/a', { cards: [make({})] });
    await log('wrote', '2027-01-20');
    expect(toast()).toContain('cannot be dated in the future');
    await log('replied', '');
    expect(toast()).toContain('Pick a date');
    await log('call', '2027-01-20', 'Interview booked');
    expect(card(ctx, 'a').log).toHaveLength(1);
    expect($('dialog')).toBeNull();
    expect($('.log').textContent).toContain('Interview booked');
  });
  it('asks for the next step when they reply, clearing the old one', async () => {
    const ctx = await start('card/a', { cards: [make({ next: { text: 'Follow up', date: '2027-01-18' } })] });
    await log('replied', '2027-01-15', 'Yes please');
    expect($('dialog').textContent).toContain('What is next?');
    expect(card(ctx, 'a').next).toBeNull();
    await answer('Save next step');
    expect(card(ctx, 'a').next).toEqual({ text: 'Reply to them', date: '2027-01-16' });
    await log('note', '2027-01-15');
    expect(card(ctx, 'a').next.text).toBe('Reply to them');
  });
  it('asks nothing for a message back-dated to before their reply', async () => {
    const ctx = await start('card/a', { cards: [make({ log: [entry('replied', '2027-01-12')] })] });
    await log('wrote', '2027-01-10');
    expect($('dialog')).toBeNull();
    expect(card(ctx, 'a').log).toHaveLength(2);
  });
  it('suggests closing after day 14 and closes as No reply', async () => {
    const ctx = await start('card/a', { cards: [make({ log: [entry('wrote', '2027-01-01')] })] });
    await log('wrote', '2027-01-15');
    expect($('dialog').textContent).toContain('That was the last follow-up');
    await answer('Cancel');
    await press('Close as No reply');
    await answer('Close as No reply');
    expect([card(ctx, 'a').stage, card(ctx, 'a').outcome, card(ctx, 'a').history.at(-1).outcome]).toEqual(['Closed', 'No reply', 'No reply']);
  });
  it('changes a date, refuses a future one, and deletes with undo', async () => {
    const ctx = await start('card/a', { cards: [make({ log: [entry('wrote', '2027-01-10'), entry('note', '2027-01-09')] })] });
    const date = () => $('.entry.wrote input');
    type(date(), '2027-02-01', 'change');
    await settle();
    expect([date().value, toast().includes('future')]).toEqual(['2027-01-10', true]);
    type(date(), '2027-01-08', 'change');
    await settle();
    expect(card(ctx, 'a').log[0].date).toBe('2027-01-08');
    await press('Delete I wrote of Fri 8 Jan');
    expect($$('.entry')).toHaveLength(1);
    await press('Undo');
    expect($$('.entry')).toHaveLength(2);
  });
});

describe('next step', () => {
  it('uses the suggested date, validates and saves', async () => {
    const ctx = await start('card/a', { cards: [make({ log: [entry('wrote', '2027-01-14')] })] });
    await press('Save next step');
    expect(toast()).toContain('a few words and a date');
    await press('Use this date');
    expect([labelled('What you will do').value, labelled('When').value]).toEqual(['Follow up', '2027-01-17']);
    await press('Save next step');
    expect(card(ctx, 'a').next).toEqual({ text: 'Follow up', date: '2027-01-17' });
    await press('Use this date');
    await press('Add to calendar (.ics)');
    expect(URL.createObjectURL).toHaveBeenCalled();
  });
  it('ignores changes to cards that no longer exist, even through undo', async () => {
    const ctx = await start('', { cards: [make({})] });
    await change(ctx, 'zzz', (c) => c, 'x');
    await removeCard(ctx, 'zzz');
    await change(ctx, 'a', (c) => ({ ...c, pay: '1' }), 'Changed.');
    const undo = byText('Undo');
    await ctx.store.update((d) => { d.cards = []; });
    undo.click();
    await settle();
    expect(ctx.store.data.cards).toEqual([]);
  });
});
