import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, $, byText, press, answer, settle, card } from './helpers.js';

afterEach(() => vi.useRealTimers());
const grip = () => byText('Pick up Northwind Labs');
const key = (name) => {
  const e = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  grip().dispatchEvent(e);
  return e;
};
const stageNow = () => $('[data-id="sample-0"]').closest('.col').dataset.stage;

describe('keyboard moves', () => {
  it('picks up, moves with arrows and drops', async () => {
    const ctx = await start('board', { sample: true });
    expect(key('ArrowRight').defaultPrevented).toBe(false);
    grip().click();
    expect(grip().getAttribute('aria-pressed')).toBe('true');
    expect(key('ArrowUp').defaultPrevented).toBe(true);
    key('a');
    key('ArrowRight');
    key('ArrowRight');
    expect([stageNow(), document.activeElement === grip()]).toEqual(['Interview', true]);
    expect(card(ctx, 'sample-0').stage).toBe('Applied');
    grip().click();
    await settle();
    expect(card(ctx, 'sample-0').stage).toBe('Interview');
    expect(document.activeElement).toBe(grip());
  });
  it('puts the card back on Escape or Tab, and stops at the first column', async () => {
    const ctx = await start('board', { sample: true });
    grip().click();
    key('ArrowLeft');
    key('ArrowLeft');
    expect(stageNow()).toBe('Wishlist');
    expect(key('Escape').defaultPrevented).toBe(true);
    expect([stageNow(), grip().getAttribute('aria-pressed')]).toEqual(['Applied', 'false']);
    grip().click();
    key('ArrowRight');
    expect(key('Tab').defaultPrevented).toBe(false);
    expect(stageNow()).toBe('Applied');
    grip().click();
    grip().click();
    await settle();
    expect(card(ctx, 'sample-0').history).toHaveLength(1);
  });
  it('asks for an outcome when dropped on Closed', async () => {
    const ctx = await start('board', { sample: true });
    grip().click();
    for (let i = 0; i < 5; i += 1) key('ArrowRight');
    grip().click();
    await answer('Rejected');
    expect([card(ctx, 'sample-0').stage, card(ctx, 'sample-0').outcome]).toEqual(['Closed', 'Rejected']);
    await press('Closed 16');
  });
});
