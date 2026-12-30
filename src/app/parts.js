import { h, button } from '../core/dom.js';
import { download, dateStamp } from '../core/files.js';
import { nice } from '../rules/dates.js';
import { hasNext, daysInStage } from '../rules/card.js';
import { quietFlag, FLAG_TEXT } from '../rules/quiet.js';
import { calendar } from '../rules/ics.js';

export const flagChip = (card, now) => {
  const flag = quietFlag(card, now);
  return flag ? h('span', { class: `chip ${flag === 'very' ? 'bad' : 'warn'}` }, FLAG_TEXT[flag]) : null;
};

export const nextLine = (card) => (hasNext(card)
  ? h('p', { class: 'next' }, h('strong', null, card.next.text), ` - ${nice(card.next.date)}`)
  : card.stage === 'Closed'
    ? h('p', { class: 'next' }, `Outcome: ${card.outcome}`)
    : h('p', { class: 'next' }, h('span', { class: 'chip warn' }, 'No next step')));

export const daysText = (card, now) => {
  const n = daysInStage(card, now);
  return `${n} ${n === 1 ? 'day' : 'days'} in ${card.stage}`;
};

export const companyLink = (card) =>
  h('a', { href: `#/card/${card.id}` }, card.company || card.role || 'Untitled');

export const icsButton = (ctx, cards, label, extra) =>
  button(label, () => download(`pipeline-board-${dateStamp(ctx.now())}.ics`, calendar(cards, ctx.now()), 'text/calendar'), '', extra);

export const alertNote = () =>
  h('p', { class: 'hint' }, 'The app cannot send alerts while it is closed. Add the .ics file to your calendar for a 9 am reminder.');
