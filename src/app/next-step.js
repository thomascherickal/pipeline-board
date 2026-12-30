import { h, button, field } from '../core/dom.js';
import { valid, nice } from '../rules/dates.js';
import { hasNext } from '../rules/card.js';
import { suggest } from '../rules/rhythm.js';
import { today, setNext } from './change.js';
import { askClose } from './follow-up.js';
import { icsButton, alertNote } from './parts.js';

export function nextStep(ctx, card, flush) {
  const what = h('input', { value: card.next?.text ?? '', autocomplete: 'off' });
  const when = h('input', { type: 'date', value: card.next?.date ?? '' });
  const save = async () => {
    if (!what.value.trim() || !valid(when.value)) return ctx.toast('Give the next step a few words and a date.');
    await flush();
    return setNext(ctx, card.id, { text: what.value.trim(), date: when.value }, 'Next step saved.');
  };
  const idea = suggest(card, today(ctx));
  const offer = idea?.close
    ? h('div', { class: 'note warn' }, h('p', null, 'Day 14 has passed with no reply.'), button('Close as No reply', async () => { await flush(); askClose(ctx, card); }))
    : idea && h('p', { class: 'note' }, `Suggested follow-up: day ${idea.day}, ${nice(idea.date)}. `,
      button('Use this date', () => { when.value = idea.date; what.value ||= 'Follow up'; what.focus(); }));
  return h('section', { class: 'card' }, h('h2', null, 'Next step'),
    offer,
    h('div', { class: 'pairs' }, field('What you will do', what), field('When', when)),
    h('div', { class: 'row' }, button('Save next step', save, 'primary'), hasNext(card) ? icsButton(ctx, [card], 'Add to calendar (.ics)') : null),
    alertNote());
}
