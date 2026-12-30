// One test for each bug found in review.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, $$, press, answer, settle, labelled, type, upload, card, byText } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('regressions', () => {
  it('leaves a keyboard-moved card at home when closing is cancelled', async () => {
    const ctx = await start('board', { sample: true });
    const grip = () => byText('Pick up Northwind Labs');
    grip().click();
    for (let i = 0; i < 5; i += 1) grip().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    grip().click();
    await answer('Cancel');
    expect($('[data-id="sample-0"]').closest('.col').dataset.stage).toBe('Applied');
    grip().click();
    expect(grip().getAttribute('aria-pressed')).toBe('true');
    expect(card(ctx, 'sample-0').stage).toBe('Applied');
  });
  it.each(['', 'board'])('redraws screen "%s" when looked at the next day', async (hash) => {
    const ctx = await start(hash, { sample: true });
    const before = $('main').textContent;
    ctx.win.dispatchEvent(new Event('focus'));
    expect($('main').textContent).toBe(before);
    vi.setSystemTime(new Date(2027, 0, 16, 8));
    document.dispatchEvent(new Event('visibilitychange'));
    expect($('main').textContent).not.toBe(before);
    go(ctx, 'csv');
    vi.setSystemTime(new Date(2027, 0, 17, 8));
    ctx.win.dispatchEvent(new Event('focus'));
    expect($('h1').textContent).toBe('CSV');
  });
  it('keeps typed details when a change is undone, even before they are saved', async () => {
    const ctx = await start('card/sample-0', { sample: true });
    await press('Save next step');
    type(labelled('Notes'), 'saved note');
    await settle();
    type(labelled('Pay range'), 'unsaved pay');
    await press('Undo');
    expect([card(ctx, 'sample-0').notes, card(ctx, 'sample-0').pay]).toEqual(['saved note', 'unsaved pay']);
    expect(labelled('Pay range').value).toBe('unsaved pay');
  });
  it('keeps half-typed activity and next step across a redraw', async () => {
    const ctx = await start('card/sample-0', { sample: true });
    type(labelled('Details (optional)'), 'half typed');
    type(labelled('What you will do'), 'ring them');
    type($('.entry input'), '2027-01-09', 'change');
    await settle();
    expect([labelled('Details (optional)').value, labelled('What you will do').value]).toEqual(['half typed', 'ring them']);
    await press('Add to log');
    await answer('Cancel');
    expect(labelled('Details (optional)').value).toBe('');
    expect(card(ctx, 'sample-0').log.at(-1).text).toBe('half typed');
  });
  it('says how many CSV rows it could not fully read', async () => {
    await start('csv');
    await upload('Company,Stage,Next date\nA,Phone screen,03/02/2027');
    expect($$('main .note').map((n) => n.textContent)).toEqual([expect.stringContaining('1 rows have a stage'), expect.stringContaining('1 rows have a date')]);
  });
});
