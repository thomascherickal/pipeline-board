import { h, field, select } from '../core/dom.js';
import { SOURCES, safeLink } from '../rules/card.js';
import { link } from '../ui/links.js';

const INPUTS = [['company', 'Company'], ['role', 'Role'], ['link', 'Link to the posting'], ['location', 'Location or remote'], ['pay', 'Pay range'], ['contact', 'Contact name']];

/** The text fields of a card. `draft` is changed in place and `onchange` is told. */
export function cardFields(draft, onchange) {
  const set = (key) => (e) => { draft[key] = e.target.value; onchange(key); };
  const input = ([key, label]) => field(label, h('input', { name: key, value: draft[key], autocomplete: 'off', oninput: set(key) }));
  const area = (key, label, rows, hint) => field(label, h('textarea', { name: key, rows, value: draft[key], oninput: set(key) }), hint);
  const posting = safeLink(draft.link);
  return [
    h('div', { class: 'pairs' }, INPUTS.map(input),
      field('Source', select(draft.source, [['', 'Not set'], ...SOURCES], { onchange: set('source') }))),
    posting ? h('p', null, link('Open the posting', posting)) : null,
    area('notes', 'Notes', 3),
    area('jd', 'Job description', 6, 'Paste a copy here, because postings disappear.'),
  ];
}
