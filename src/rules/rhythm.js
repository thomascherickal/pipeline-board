import { addDays } from './dates.js';
import { isOpen } from './card.js';

/** The follow-up rhythm from the book: day 3, 7 and 14 after the first unanswered message, then stop. */
export const OFFSETS = [3, 7, 14];
export const schedule = (first) => OFFSETS.map((n) => addDays(first, n));

/** Sorting by date keeps log order for same-day entries. */
export const byDate = (log) => [...log].sort((a, b) => a.date.localeCompare(b.date));

/** Messages sent since they last replied. */
export function unanswered(log) {
  const sorted = byDate(log);
  const reset = sorted.findLastIndex((e) => e.type === 'replied');
  return sorted.slice(reset + 1).filter((e) => e.type === 'wrote');
}

/** {date, day} for the next follow-up, {close: true} after day 14, or null when nothing is waiting. */
export function suggest(card, today) {
  const sent = unanswered(card.log);
  if (!isOpen(card) || !sent.length) return null;
  const last = sent.at(-1).date;
  const dates = schedule(sent[0].date);
  const i = dates.findIndex((date, n) => n >= sent.length - 1 && date > last && date >= today);
  return i < 0 ? { close: true } : { date: dates[i], day: OFFSETS[i] };
}
