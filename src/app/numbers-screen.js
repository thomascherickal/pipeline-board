import { h } from '../core/dom.js';
import { numbers } from '../rules/numbers.js';
import { emptyState } from '../ui/empty.js';
import { today } from './change.js';

const tile = (label, value, note) =>
  h('article', { class: 'card stat' }, h('h2', null, label), h('p', { class: value.length > 4 ? 'figure small' : 'figure' }, value), h('p', { class: 'hint' }, note));

export function numbersScreen(ctx) {
  const { cards } = ctx.store.data;
  if (!cards.length) return [h('h1', null, 'Numbers that help'), emptyState(ctx, 'No numbers yet', 'Add jobs and log replies, and the numbers appear here.', 'Add my first job', () => ctx.go('card/new'))];
  const n = numbers(cards, today(ctx));
  return [
    h('h1', null, 'Numbers that help'),
    h('div', { class: 'grid stats' },
      tile('Applications this week', String(n.week), 'Cards that reached Applied since Monday.'),
      tile('Reply rate', n.replyRate === null ? 'Not yet' : `${n.replyRate}%`,
        n.replyRate === null ? 'Add a few more applications to see this' : `Of ${n.applied} cards that reached Applied.`),
      tile('Median days to first reply', n.medianDays === null ? 'Not yet' : String(n.medianDays), 'From Applied to the first "They replied".'),
      tile('Where most cards close', n.closing?.stage ?? 'Not yet', n.closing ? `${n.closing.count} closed from this stage.` : 'Close a card to see this.')),
  ];
}
