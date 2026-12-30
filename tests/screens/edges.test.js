import { describe, it, expect, afterEach, vi } from 'vitest';
import { newCard } from '../../src/rules/card.js';
import { start, go, $, $$, upload, byText, settle } from './helpers.js';

afterEach(() => vi.useRealTimers());
const born = new Date(2027, 0, 14).getTime();

describe('edges', () => {
  it('names a card with no company and counts a single day', async () => {
    const cards = [newCard('a', { company: '', role: 'Dev' }, born), newCard('b', { company: '', role: '' }, born)];
    const ctx = await start('', { cards });
    expect($$('.task h3').map((e) => e.textContent)).toEqual(['Dev', 'Untitled']);
    expect($('.task .lead').textContent).toContain('1 day in Wishlist');
    go(ctx, 'card/a');
    expect($('h1').textContent).toBe('Untitled');
  });
  it('imports a clean file with no warnings', async () => {
    await start('csv');
    await upload('Company,Role\nA,B');
    expect($('main .note')).toBeNull();
    expect(byText('Import 1 cards')).toBeDefined();
  });
  it('starts the app from main.js', async () => {
    const booted = vi.fn();
    vi.doMock('../../src/boot.js', () => ({ boot: booted }));
    await import('../../src/main.js');
    expect(booted).toHaveBeenCalledWith(expect.objectContaining({ slug: 'pipeline-board' }), { landing: 'explain' });
    vi.doUnmock('../../src/boot.js');
  });
});

describe('focus', () => {
  it('returns to the screen after a change redraws it', async () => {
    const ctx = await start('', { sample: true });
    byText('Move to tomorrow: Northwind Labs').focus();
    byText('Move to tomorrow: Northwind Labs').click();
    await settle();
    expect(document.activeElement).toBe(ctx.shell.main);
  });
});
