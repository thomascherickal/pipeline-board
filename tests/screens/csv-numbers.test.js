import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, go, $, $$, press, settle, type, upload, toast, byText } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('numbers', () => {
  it('starts empty', async () => {
    const ctx = await start('numbers');
    await press('Add my first job');
    expect(ctx.win.location.hash).toBe('#/card/new');
  });
  it('shows the four figures, or says what is missing', async () => {
    const ctx = await start('numbers', { sample: true });
    expect($$('.figure').map((e) => e.textContent)).toEqual(['8', '51%', '3', 'Interview']);
    await ctx.store.update((d) => { d.cards = d.cards.filter((c) => c.id === 'sample-4'); });
    ctx.rerender();
    expect($$('.figure').map((e) => e.textContent)).toEqual(['0', 'Not yet', 'Not yet', 'Not yet']);
    expect($('main').textContent).toContain('Add a few more applications to see this');
  });
});

describe('csv', () => {
  it('exports every card, and only when there are some', async () => {
    const ctx = await start('csv');
    expect(byText('Export CSV').disabled).toBe(true);
    go(ctx, 'csv');
    await ctx.store.update((d) => Object.assign(d, ctx.app.sample(Date.now())));
    ctx.rerender();
    await press('Export CSV');
    expect(await URL.createObjectURL.mock.calls[0][0].text()).toContain('Northwind Labs,Backend Engineer,Applied');
  });
  it('matches columns, previews, imports and can undo', async () => {
    const ctx = await start('csv', { sample: true });
    await upload(null);
    await upload('only a heading');
    expect($('[role="alert"]').textContent).toContain('Nothing was changed');
    await upload('Employer,Title,Status,\nNorthwind Labs,Backend Engineer,Applied,x\n=New,Dev,Screen,\n,,,y');
    expect($('table').textContent).toContain('=New');
    expect($('main').textContent).toContain('1 rows have no company or role');
    expect($('main').textContent).toContain('1 of these match an open card');
    const company = $$('select').find((s) => s.closest('.field')?.textContent.startsWith('Company'));
    const role = $$('select').find((s) => s.closest('.field')?.textContent.startsWith('Role'));
    type(company, '-1', 'change');
    type(role, '-1', 'change');
    expect(byText('Import 0 cards').disabled).toBe(true);
    type(company, '0', 'change');
    type(role, '1', 'change');
    await press('Import 2 cards');
    expect([ctx.store.data.cards.length, ctx.win.location.hash]).toEqual([92, '#/board']);
    expect(toast()).toContain('2 cards imported.');
    await press('Undo');
    await settle();
    expect(ctx.store.data.cards).toHaveLength(90);
  });
});
