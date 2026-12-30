import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, press, answer, settle, labelled, type, toast, card, byText } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('new card', () => {
  it('needs a company, warns about a duplicate without blocking, and adds', async () => {
    const ctx = await start('card/new', { sample: true });
    await press('Add card');
    expect(toast()).toContain('company name');
    type(labelled('Company'), 'northwind labs');
    type(labelled('Role'), 'Backend Engineer');
    expect($('.note.warn').textContent).toContain('already have an open card');
    type(labelled('Stage'), 'Applied', 'change');
    type(labelled('Source'), 'Referral', 'change');
    await press('Add card');
    const added = ctx.store.data.cards.at(-1);
    expect([added.company, added.stage, added.source, added.history]).toEqual(['northwind labs', 'Applied', 'Referral', [{ stage: 'Applied', date: '2027-01-15' }]]);
    expect(ctx.win.location.hash).toBe(`#/card/${added.id}`);
  });
  it('can be cancelled', async () => {
    const ctx = await start('card/new');
    await press('Cancel');
    expect(ctx.win.location.hash).toBe('#/board');
  });
});

describe('card screen', () => {
  it('says when a card is gone', async () => {
    await start('card/nope');
    expect($('h1').textContent).toBe('That card is gone');
  });
  it('autosaves details and offers the posting link once it is a web address', async () => {
    const ctx = await start('card/sample-0', { sample: true });
    type(labelled('Pay range'), '50 lakh');
    type(labelled('Link to the posting'), 'https://example.com/job');
    type(labelled('Job description'), 'Build things.');
    await settle();
    expect([card(ctx, 'sample-0').pay, card(ctx, 'sample-0').jd]).toEqual(['50 lakh', 'Build things.']);
    ctx.rerender();
    expect(byText('Open the posting').getAttribute('href')).toBe('https://example.com/job');
  });
  it('saves on leaving and redraws the next screen with the new text', async () => {
    const ctx = await start('card/sample-0', { sample: true });
    type(labelled('Company'), 'Northwind Ltd');
    go(ctx, 'board');
    await settle();
    expect($('main').textContent).toContain('Northwind Ltd');
  });
  it('does not bring back a card deleted while a save was waiting', async () => {
    const ctx = await start('card/sample-0', { sample: true });
    type(labelled('Company'), 'Ghost');
    await ctx.store.update((d) => { d.cards = d.cards.filter((c) => c.id !== 'sample-0'); });
    await settle();
    expect(card(ctx, 'sample-0')).toBeUndefined();
  });
  it('deletes with undo, and moves', async () => {
    const ctx = await start('card/sample-0', { sample: true });
    await press('Delete card');
    expect([card(ctx, 'sample-0'), ctx.win.location.hash]).toEqual([undefined, '#/board']);
    await press('Undo');
    expect(card(ctx, 'sample-0').company).toBe('Northwind Labs');
    go(ctx, 'card/sample-0');
    await press('Move');
    await answer('Screen');
    expect(card(ctx, 'sample-0').stage).toBe('Screen');
  });
  it('shows the outcome and no next step on a closed card, and logging asks nothing', async () => {
    const ctx = await start('card/sample-7', { sample: true });
    expect($('.card-head').textContent).toContain('Rejected');
    expect($('main').textContent).not.toContain('Next step');
    await press('Add to log');
    expect($('dialog')).toBeNull();
    expect(card(ctx, 'sample-7').log).toHaveLength(2);
  });
});
