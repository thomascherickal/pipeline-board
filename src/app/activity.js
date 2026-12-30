import { h, button, field, select } from '../core/dom.js';
import { nice } from '../rules/dates.js';
import { TYPES } from '../rules/card.js';
import { byDate } from '../rules/rhythm.js';
import { today, change, draftOf, keep } from './change.js';
import { logEntry, dateProblem } from './follow-up.js';

const WORDS = Object.fromEntries(TYPES);

function entry(ctx, card, item, flush) {
  const edit = async (log, message) => { await flush(); return change(ctx, card.id, (c) => ({ ...c, log: log(c.log) }), message); };
  const redate = (e) => {
    const date = e.target.value;
    const problem = dateProblem(item.type, date, today(ctx));
    if (problem) { e.target.value = item.date; return ctx.toast(problem); }
    return edit((log) => log.map((x) => (x.id === item.id ? { ...x, date } : x)), 'Date changed.');
  };
  return h('li', { class: `entry ${item.type}` },
    h('p', null, h('strong', null, WORDS[item.type]), ` - ${nice(item.date)}`),
    item.text ? h('p', { class: 'pre' }, item.text) : null,
    h('div', { class: 'row' },
      h('input', { type: 'date', value: item.date, 'aria-label': `Date of ${WORDS[item.type]}`, onchange: redate }),
      button('Delete', () => edit((log) => log.filter((x) => x.id !== item.id), 'Entry deleted.'), 'danger', { 'aria-label': `Delete ${WORDS[item.type]} of ${nice(item.date)}` })));
}

export function activity(ctx, card, flush) {
  const draft = draftOf(ctx, card.id);
  const kind = keep(draft, 'kind', select('wrote', TYPES));
  const when = keep(draft, 'on', h('input', { type: 'date', value: today(ctx) }));
  const text = keep(draft, 'details', h('textarea', { rows: 2 }));
  const add = async () => {
    const problem = dateProblem(kind.value, when.value, today(ctx));
    if (problem) return ctx.toast(problem);
    await flush();
    delete draft.kind;
    delete draft.on;
    delete draft.details;
    return logEntry(ctx, card.id, kind.value, when.value, text.value.trim());
  };
  return h('section', { class: 'card' }, h('h2', null, 'Activity'),
    h('div', { class: 'pairs' }, field('What happened', kind), field('On', when)),
    field('Details (optional)', text),
    h('div', { class: 'row' }, button('Add to log', add, 'primary')),
    card.log.length
      ? h('ul', { class: 'log' }, byDate(card.log).reverse().map((item) => entry(ctx, card, item, flush)))
      : h('p', { class: 'lead' }, 'Nothing logged yet.'));
}
