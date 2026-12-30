import { isOpen, hasNext } from './card.js';
import { quietFlag } from './quiet.js';

/** Each open card appears once: overdue, due today, gone quiet, then no next step. */
export function todayLists(cards, today) {
  const lists = { overdue: [], due: [], quiet: [], none: [] };
  for (const card of cards.filter(isOpen)) {
    const next = hasNext(card) ? card.next.date : null;
    if (next && next < today) lists.overdue.push(card);
    else if (next === today) lists.due.push(card);
    else if (quietFlag(card, today)) lists.quiet.push(card);
    else if (!next) lists.none.push(card);
  }
  lists.overdue.sort((a, b) => a.next.date.localeCompare(b.next.date));
  return lists;
}
