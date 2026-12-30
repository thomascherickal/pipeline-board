import { h, button, field, fill } from '../core/dom.js';
import { valid, addDays, nice } from '../rules/dates.js';
import { suggest } from '../rules/rhythm.js';
import { TYPES, hasNext, moveCard } from '../rules/card.js';
import { choose } from '../ui/dialog.js';
import { change, find, today, setNext, newEntry } from './change.js';

const WORDS = Object.fromEntries(TYPES);

/** Why a contact date is not allowed, or null. Only a call may be in the future. */
export function dateProblem(type, date, now) {
  if (!valid(date)) return 'Pick a date.';
  return ['wrote', 'replied'].includes(type) && date > now ? 'A message you have sent or received cannot be dated in the future.' : null;
}

/** Asks for the next step. The date is only a suggestion; any date can be picked. */
export function askNext(ctx, id, { title, text, date, hint }) {
  const what = h('input', { value: text, autocomplete: 'off' });
  const when = h('input', { type: 'date', value: date });
  // The toast area sits behind a modal dialog, so the problem is shown inside it.
  const problem = h('p', { class: 'bad', role: 'alert' });
  const body = h('div', null, hint ? h('p', null, hint) : null, field('Next step', what), field('Date', when), problem);
  choose(title, body, (close) => [button('Save next step', () => {
    if (!what.value.trim() || !valid(when.value)) return fill(problem, 'Give the next step a few words and a date.');
    close();
    return setNext(ctx, id, { text: what.value.trim(), date: when.value }, 'Next step saved.');
  }, 'primary')]);
}

export function askClose(ctx, card) {
  choose('That was the last follow-up', h('p', null, `No reply from ${card.company}. Close the card, or keep it open without another follow-up.`),
    (close) => [button('Close as No reply', () => {
      close();
      change(ctx, card.id, (c) => moveCard(c, 'Closed', today(ctx), 'No reply'), `Closed ${card.company}.`);
    }, 'primary')]);
}

/** Adds an activity entry, then asks what comes next according to the rhythm. */
export async function logEntry(ctx, id, type, date, text) {
  const now = today(ctx);
  await change(ctx, id, (c) => {
    const done = type !== 'note' && date <= now && hasNext(c) && c.next.date <= date;
    return { ...c, log: [...c.log, newEntry(type, date, text)], next: type === 'replied' || done ? null : c.next };
  }, `${WORDS[type]}: added.`);
  const card = find(ctx, id);
  if (card.stage === 'Closed') return;
  if (type === 'replied') askNext(ctx, id, { title: 'They replied. What is next?', text: 'Reply to them', date: addDays(now, 1) });
  if (type !== 'wrote') return;
  const idea = suggest(card, now);
  // A message back-dated to before their last reply leaves nothing waiting.
  if (!idea) return;
  if (idea.close) return askClose(ctx, card);
  askNext(ctx, id, { title: 'Set your follow-up', text: 'Follow up', date: idea.date, hint: `Suggested: day ${idea.day}, ${nice(idea.date)}.` });
}

/** One tap clears the next action; the question afterwards is optional. */
export async function done(ctx, card) {
  const now = today(ctx);
  if (hasNext(card)) await change(ctx, card.id, (c) => ({ ...c, next: null, log: [...c.log, newEntry('note', now, `Done: ${c.next.text}`)] }), `Done: ${card.next.text}.`);
  choose(`What happened with ${card.company}?`, h('p', null, 'Log it to get your next step, or cancel to leave it.'),
    (close) => [['wrote', 'I wrote'], ['replied', 'They replied'], ['call', 'We spoke']].map(([type, label]) =>
      button(label, () => { close(); logEntry(ctx, card.id, type, now, ''); })));
}
