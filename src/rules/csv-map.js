import { STAGES, OUTCOMES, SOURCES, newCard, hasNext, stageSince } from './card.js';
import { valid, dayOf } from './dates.js';
import { toCsv, unguard } from './csv.js';

/** [key, column heading, other headings people use] */
export const COLUMNS = [
  ['company', 'Company', ['employer', 'organisation', 'organization']], ['role', 'Role', ['title', 'job title', 'position']],
  ['stage', 'Stage', ['status']], ['outcome', 'Outcome', ['result']], ['source', 'Source', []], ['location', 'Location', ['remote']],
  ['pay', 'Pay', ['salary', 'pay range']], ['contact', 'Contact', ['contact name', 'recruiter']], ['link', 'Link', ['url', 'job link', 'posting']],
  ['nextText', 'Next action', ['next step']], ['nextDate', 'Next date', ['next action date', 'due']],
  ['since', 'Stage since', []], ['appliedOn', 'Applied on', ['date applied', 'applied date']],
  ['notes', 'Notes', ['comments']], ['jd', 'Job description', ['description']],
];

const cellsOf = (c) => ({
  ...c,
  nextText: hasNext(c) ? c.next.text : '',
  nextDate: hasNext(c) ? c.next.date : '',
  since: stageSince(c),
  appliedOn: c.history.find((h) => h.stage === 'Applied')?.date ?? '',
});

export const exportCsv = (cards) =>
  toCsv([COLUMNS.map(([, label]) => label), ...cards.map((c) => COLUMNS.map(([key]) => cellsOf(c)[key]))]);

/** Best guess of which column holds what: {key: index or -1}. */
export function guessMapping(header) {
  const names = header.map((h) => h.trim().toLowerCase());
  return Object.fromEntries(COLUMNS.map(([key, label, others]) => [key, names.findIndex((n) => [label.toLowerCase(), ...others].includes(n))]));
}

const oneOf = (list, value) => list.find((v) => v.toLowerCase() === value.toLowerCase());

function toCard(get, id, now) {
  const stage = oneOf(STAGES, get('stage')) ?? 'Wishlist';
  const fields = Object.fromEntries(['company', 'role', 'location', 'pay', 'contact', 'link', 'notes', 'jd'].map((k) => [k, get(k)]));
  const since = valid(get('since')) ? get('since') : dayOf(now);
  const history = [{ stage, date: since }];
  const applied = get('appliedOn');
  if (valid(applied)) {
    if (stage === 'Applied') history[0].date = applied;
    else history.unshift({ stage: 'Applied', date: applied });
  }
  const next = { text: get('nextText') || 'Follow up', date: get('nextDate') };
  const card = newCard(id, { ...fields, source: oneOf(SOURCES, get('source')) ?? '', stage, history, next: valid(next.date) && stage !== 'Closed' ? next : null }, now);
  if (stage === 'Closed') card.outcome = history.at(-1).outcome = oneOf(OUTCOMES, get('outcome')) ?? 'No reply';
  return card;
}

const DATES = ['nextDate', 'since', 'appliedOn'];

/** Turns data rows into cards, counting values it could not read. Rows with neither a company nor a role are skipped and counted. */
export function rowsToCards(rows, mapping, makeId, now) {
  const cards = [];
  let skipped = 0;
  let stages = 0;
  let dates = 0;
  for (const row of rows) {
    const get = (key) => unguard((row[mapping[key]] ?? '').trim());
    if (!get('company') && !get('role')) { skipped += 1; continue; }
    cards.push(toCard(get, makeId(), now));
    if (get('stage') && !oneOf(STAGES, get('stage'))) stages += 1;
    if (DATES.some((key) => get(key) && !valid(get(key)))) dates += 1;
  }
  return { cards, skipped, stages, dates };
}
