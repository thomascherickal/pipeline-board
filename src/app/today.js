import { h, button } from '../core/dom.js';
import { nice } from '../rules/dates.js';
import { hasNext, isOpen } from '../rules/card.js';
import { todayLists } from '../rules/today.js';
import { emptyState } from '../ui/empty.js';
import { today, tomorrow, watchDay } from './change.js';
import { done } from './follow-up.js';
import { companyLink, nextLine, flagChip, daysText, icsButton, alertNote } from './parts.js';

const SECTIONS = [['overdue', 'Overdue', 'bad'], ['due', 'Due today', 'warn'], ['quiet', 'Gone quiet', 'quiet'], ['none', 'No next step', 'none']];

const row = (ctx, card, now) => {
  const named = (label) => ({ 'aria-label': `${label}: ${card.company}` });
  return h('li', { class: 'card task' },
    h('div', { class: 'what' }, h('h3', null, companyLink(card)), h('p', { class: 'lead' }, `${card.role} - ${daysText(card, now)}`), nextLine(card), flagChip(card, now)),
    h('div', { class: 'row actions' },
      button('Done', () => done(ctx, card), 'primary', named('Done')),
      button('Move to tomorrow', () => tomorrow(ctx, card), '', named('Move to tomorrow')),
      h('a', { class: 'btn', href: `#/card/${card.id}`, ...named('Open') }, 'Open'),
      hasNext(card) ? icsButton(ctx, [card], '.ics', named('Calendar file')) : null));
};

export function todayScreen(ctx) {
  const { cards } = ctx.store.data;
  const now = today(ctx);
  watchDay(ctx);
  const title = h('h1', null, 'What do I need to do today?');
  if (!cards.length) return [title, emptyState(ctx, 'Your board is empty', 'Add one job you have applied for, or want to. A company and a role are enough to start.', 'Add my first job', () => ctx.go('card/new'))];
  const lists = todayLists(cards, now);
  const shown = SECTIONS.filter(([key]) => lists[key].length);
  return [
    title,
    h('div', { class: 'row spread' }, h('p', { class: 'lead' }, nice(now)), button('Add a job', () => ctx.go('card/new'), 'primary')),
    h('ul', { class: 'tally' }, SECTIONS.map(([key, label, tone]) => h('li', { class: `tone-${tone}` }, h('strong', null, String(lists[key].length)), label))),
    shown.length
      ? shown.map(([key, label, tone]) => h('section', { class: `group tone-${tone}` }, h('h2', null, `${label} (${lists[key].length})`), h('ul', { class: 'tasks' }, lists[key].map((c) => row(ctx, c, now)))))
      : h('p', { class: 'card all-clear' }, 'Nothing due. Well done.'),
    cards.some((c) => isOpen(c) && hasNext(c)) ? h('section', { class: 'card' }, icsButton(ctx, cards, 'Download all reminders (.ics)'), alertNote()) : null,
  ];
}
