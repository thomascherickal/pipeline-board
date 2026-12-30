import { h, button, field } from '../core/dom.js';
import { valid, nice } from '../rules/dates.js';
import { hasNext } from '../rules/card.js';
import { suggest } from '../rules/rhythm.js';
import { today, setNext, draftOf, keep } from './change.js';
import { askClose } from './follow-up.js';
import { icsButton, alertNote } from './parts.js';

export function nextStep(ctx, card, flush) {
  const draft = draftOf(ctx, card.id);
  const what = keep(draft, 'what', h('input', { value: card.next?.text ?? '', autocomplete: 'off' }));
  const when = keep(draft, 'when', h('input', { type: 'date', value: card.next?.date ?? '' }));
  const save = async () => {
    if (!what.value.trim() || !valid(when.value)) return ctx.toast('Give the next step a few words and a date.');
    await flush();
    delete draft.what;
    delete draft.when;
    return setNext(ctx, card.id, { text: what.value.trim(), date: when.value }, 'Next step saved.');
  };
  const idea = suggest(card, today(ctx));
  const offer = idea?.close
    ? h('div', { class: 'note warn' }, h('p', null, 'That was the last follow-up in the rhythm, with no reply.'), button('Close as No reply', async () => { await flush(); askClose(ctx, card); }))
    : idea && h('p', { class: 'note' }, `Suggested follow-up: day ${idea.day}, ${nice(idea.date)}. `,
      button('Use this date', () => { when.value = idea.date; what.value ||= 'Follow up'; Object.assign(draft, { what: what.value, when: when.value }); what.focus(); }));
  return h('section', { class: 'card' }, h('h2', null, 'Next step'),
    offer,
    h('div', { class: 'pairs' }, field('What you will do', what), field('When', when)),
    h('div', { class: 'row' }, button('Save next step', save, 'primary'), hasNext(card) ? icsButton(ctx, [card], 'Add to calendar (.ics)') : null),
    alertNote());
}
