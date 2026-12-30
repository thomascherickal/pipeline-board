import { h, button } from '../core/dom.js';
import { TEXT_FIELDS } from '../rules/card.js';
import { nice } from '../rules/dates.js';
import { autosaver } from '../ui/autosave.js';
import { today, find, removeCard } from './change.js';
import { moveMenu } from './board.js';
import { cardFields } from './card-fields.js';
import { nextStep } from './next-step.js';
import { activity } from './activity.js';
import { newScreen, duplicateNote } from './card-new.js';
import { flagChip, daysText } from './parts.js';

/** Autosaves only the text fields, so it can never overwrite a move or a log entry. */
function details(ctx, card) {
  const draft = Object.fromEntries(TEXT_FIELDS.map((key) => [key, card[key]]));
  const saved = h('span', { class: 'lead', 'aria-live': 'polite' }, 'Saved');
  const auto = autosaver(ctx, async () => {
    await ctx.store.update((d) => {
      const found = d.cards.find((c) => c.id === card.id);
      if (found) Object.assign(found, draft, { updatedAt: ctx.now() });
    });
    saved.textContent = 'Saved';
    // Leaving the screen saves too: redraw whatever is showing now with the new text.
    if (ctx.win.location.hash !== `#/card/${card.id}`) ctx.rerender();
  });
  ctx.flush = auto.flush;
  ctx.onLeave(() => { ctx.flush = null; });
  const touch = () => { saved.textContent = 'Saving'; auto.touch(); };
  const section = h('section', { class: 'card' },
    h('div', { class: 'row spread' }, h('h2', null, 'Details'), saved), cardFields(draft, touch));
  return { section, flush: auto.flush };
}

export function cardScreen(ctx, [id]) {
  if (id === 'new') return newScreen(ctx);
  const card = find(ctx, id);
  if (!card) return [h('h1', null, 'That card is gone'), h('a', { href: '#/board' }, 'Back to the board')];
  const now = today(ctx);
  const { section, flush } = details(ctx, card);
  return [
    h('div', { class: 'card-head' },
      h('h1', null, card.company || 'Untitled'),
      h('p', { class: 'lead' }, card.role),
      h('div', { class: 'row' }, h('span', { class: 'chip' }, card.stage), card.outcome ? h('span', { class: 'chip' }, card.outcome) : null, h('span', { class: 'lead' }, daysText(card, now)), flagChip(card, now)),
      h('div', { class: 'row' },
        button('Move', async () => { await flush(); moveMenu(ctx, find(ctx, id)); }),
        button('Delete card', async () => { await flush(); removeCard(ctx, id); }, 'danger'))),
    duplicateNote(ctx.store.data.cards, card),
    h('div', { class: 'card-cols' },
      h('div', null, card.stage === 'Closed' ? null : nextStep(ctx, card, flush), activity(ctx, card, flush)),
      h('div', null, section,
        h('section', { class: 'card' }, h('h2', null, 'History'),
          h('ol', { class: 'history' }, card.history.map((e) => h('li', null, `${e.stage}${e.outcome ? ` (${e.outcome})` : ''} - ${nice(e.date)}`)))))),
  ];
}
