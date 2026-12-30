import { h, button } from '../core/dom.js';
import { STAGES } from '../rules/card.js';
import { choose } from '../ui/dialog.js';
import { emptyState } from '../ui/empty.js';
import { today, find, requestMove, watchDay } from './change.js';
import { grip } from './pickup.js';
import { companyLink, nextLine, flagChip, daysText } from './parts.js';

export function moveMenu(ctx, card) {
  choose(`Move ${card.company}`, '', (close) => STAGES.filter((s) => s !== card.stage)
    .map((stage) => button(stage, () => { close(); requestMove(ctx, card, stage); })));
}

function tile(ctx, card, now) {
  const el = h('article', {
    class: 'card tile', 'data-id': card.id, draggable: 'true',
    ondragstart: (e) => { ctx.dragging = card.id; e.dataTransfer?.setData('text/plain', card.id); },
  },
  h('h3', null, companyLink(card)),
  h('p', null, card.role),
  h('p', { class: 'hint' }, daysText(card, now)),
  nextLine(card),
  flagChip(card, now));
  el.append(h('div', { class: 'row' },
    button('Move', () => moveMenu(ctx, card), '', { 'aria-label': `Move ${card.company}` }),
    grip(ctx, card, el)));
  return el;
}

export function boardScreen(ctx) {
  const { cards } = ctx.store.data;
  const now = today(ctx);
  watchDay(ctx);
  if (!cards.length) return [h('h1', null, 'Board'), emptyState(ctx, 'No cards yet', 'Six columns, from wishlist to closed. Add a job to begin.', 'Add my first job', () => ctx.go('card/new'))];
  ctx.stage ??= 'Applied';
  const inStage = (stage) => cards.filter((c) => c.stage === stage);
  const pick = (stage) => { ctx.stage = stage; ctx.rerender(); document.querySelector(`.stages [data-stage="${stage}"]`)?.focus(); };
  const drop = (stage) => (event) => {
    event.preventDefault();
    const card = find(ctx, ctx.dragging);
    ctx.dragging = null;
    if (card) requestMove(ctx, card, stage);
  };
  return [
    h('div', { class: 'row spread' }, h('h1', null, 'Board'), button('Add a job', () => ctx.go('card/new'), 'primary')),
    h('div', { class: 'stages', role: 'group', 'aria-label': 'Column shown' }, STAGES.map((stage) =>
      button(`${stage} ${inStage(stage).length}`, () => pick(stage), '', { 'data-stage': stage, 'aria-pressed': String(stage === ctx.stage) }))),
    h('div', { class: 'board' }, STAGES.map((stage) =>
      h('section', { class: `col${stage === ctx.stage ? ' active' : ''}`, 'data-stage': stage, 'aria-label': stage, ondragover: (e) => e.preventDefault(), ondrop: drop(stage) },
        h('h2', null, stage, ' ', h('span', { class: 'count' }, String(inStage(stage).length))),
        h('div', { class: 'tiles' }, inStage(stage).map((c) => tile(ctx, c, now)))))),
  ];
}
