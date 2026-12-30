import { h, button, field, select, fill } from '../core/dom.js';
import { newId } from '../core/files.js';
import { STAGES, newCard, duplicateOf } from '../rules/card.js';
import { cardFields } from './card-fields.js';

export function duplicateNote(cards, draft) {
  const other = duplicateOf(cards, draft);
  return other ? h('p', { class: 'note warn' }, `You already have an open card for ${other.role} at ${other.company}. `, h('a', { href: `#/card/${other.id}` }, 'Open it')) : null;
}

export function newScreen(ctx) {
  const draft = newCard('new', { company: '', role: '' }, ctx.now());
  const warning = h('div', { 'aria-live': 'polite' });
  const check = () => fill(warning, duplicateNote(ctx.store.data.cards, draft));
  const add = async () => {
    if (!draft.company.trim()) return ctx.toast('Add the company name first.');
    const id = newId();
    const card = newCard(id, { ...draft, history: [{ stage: draft.stage, date: draft.history[0].date }] }, ctx.now());
    await ctx.store.update((d) => { d.cards.push(card); });
    return ctx.go(`card/${id}`);
  };
  const stage = select(draft.stage, STAGES.filter((s) => s !== 'Closed'), { onchange: (e) => { draft.stage = e.target.value; } });
  return [
    h('h1', null, 'Add a job'),
    h('form', { class: 'card', onsubmit: (e) => { e.preventDefault(); add(); } },
      warning,
      field('Stage', stage),
      cardFields(draft, check),
      h('div', { class: 'row' }, h('button', { type: 'submit', class: 'btn primary' }, 'Add card'), button('Cancel', () => ctx.go('board')))),
  ];
}
