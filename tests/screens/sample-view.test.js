import { describe, it, expect, afterEach, vi } from 'vitest';
import { start, $, $$, settle } from './helpers.js';

afterEach(() => vi.useRealTimers());

describe('the Sample Data tab', () => {
  it('shows every sample card grouped by stage, then adds them all', async () => {
    const ctx = await start('sample-data');
    expect($$('main h2').map((h) => h.textContent)).toEqual(['Cards (90)']);
    expect($$('.sample-group h3').map((h) => h.textContent)).toEqual(['Applied (25)', 'Closed (15)', 'Interview (15)', 'Offer (6)', 'Screen (16)', 'Wishlist (13)']);
    expect($$('.sample-card')).toHaveLength(90);
    const find = (text) => $$('.sample-card').find((c) => c.textContent.includes(text));
    const texts = (el) => [...el.querySelectorAll('h4, p')].map((p) => p.textContent);
    expect(texts(find('Northwind Labs'))).toEqual(['Northwind Labs, Backend Engineer', 'Remote, ₹35-45 lakh', 'Next: Follow up with Priya, Thu 14 Jan', 'Applied through their careers page.', 'Applied']);
    expect(find('Fennel Works').textContent).toContain('Outcome: No reply');
    expect(texts(find('Marigold Studio'))).toEqual(['Marigold Studio, Frontend Developer', 'Remote', 'Inbound']);
    $('#sample-add-all').click();
    await settle();
    expect(ctx.store.data.cards).toHaveLength(90);
  });
});
