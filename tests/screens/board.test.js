import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, $, $$, press, answer, settle, toast, card } from './helpers.js';

afterEach(() => vi.useRealTimers());
const column = (stage) => $(`.col[data-stage="${stage}"]`);
const drag = (el, event, data) => {
  const e = new Event(event, { bubbles: true, cancelable: true });
  if (data) e.dataTransfer = data;
  el.dispatchEvent(e);
  return e;
};

describe('board', () => {
  it('starts empty', async () => {
    const ctx = await start('board');
    await press('Add my first job');
    expect(ctx.win.location.hash).toBe('#/card/new');
  });
  it('shows six counted columns and switches the column on phones', async () => {
    const ctx = await start('board', { sample: true });
    expect($$('.col h2').map((e) => e.textContent)).toEqual(['Wishlist 13', 'Applied 25', 'Screen 16', 'Interview 15', 'Offer 6', 'Closed 15']);
    expect(column('Applied').classList.contains('active')).toBe(true);
    await press('Screen 16');
    expect(column('Screen').classList.contains('active')).toBe(true);
    expect(document.activeElement.textContent).toBe('Screen 16');
    await press('Add a job');
    expect(ctx.win.location.hash).toBe('#/card/new');
  });
  it('moves from the menu, records the date and offers undo', async () => {
    const ctx = await start('board', { sample: true });
    await press('Move Northwind Labs');
    await answer('Screen');
    expect(card(ctx, 'sample-0').history.at(-1)).toEqual({ stage: 'Screen', date: '2027-01-15' });
    expect(toast()).toContain('Moved Northwind Labs to Screen.');
    await press('Undo');
    expect([card(ctx, 'sample-0').stage, card(ctx, 'sample-0').history]).toEqual(['Applied', [{ stage: 'Applied', date: '2027-01-09' }]]);
  });
  it('asks how it ended before closing, and cancelling changes nothing', async () => {
    const ctx = await start('board', { sample: true });
    await press('Move Northwind Labs');
    await answer('Closed');
    await answer('Cancel');
    expect(card(ctx, 'sample-0').stage).toBe('Applied');
    await press('Move Northwind Labs');
    await answer('Closed');
    await answer('Declined by me');
    expect([card(ctx, 'sample-0').outcome, card(ctx, 'sample-0').next]).toEqual(['Declined by me', null]);
  });
  it('moves by dragging', async () => {
    const ctx = await start('board', { sample: true });
    drag($('[data-id="sample-0"]'), 'dragstart', { setData: vi.fn() });
    expect(drag(column('Offer'), 'dragover').defaultPrevented).toBe(true);
    drag(column('Offer'), 'drop');
    await settle();
    expect(card(ctx, 'sample-0').stage).toBe('Offer');
    drag($('[data-id="sample-0"]'), 'dragstart');
    drag(column('Offer'), 'drop');
    drag(column('Screen'), 'drop');
    await settle();
    expect(card(ctx, 'sample-0').stage).toBe('Offer');
  });
});
