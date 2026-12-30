import { daysBetween } from './dates.js';
import { hasNext, stageSince } from './card.js';

const WATCHED = ['Applied', 'Screen', 'Interview'];
const CONTACT = ['wrote', 'replied', 'call'];

/** Whole calendar days since the last contact, or since the card entered its stage. */
export function silentDays(card, today) {
  const dates = card.log.filter((e) => CONTACT.includes(e.type) && e.date <= today).map((e) => e.date);
  return daysBetween(dates.sort().at(-1) ?? stageSince(card), today);
}

/** 'quiet', 'very' or null. A booked call or a next action today or later explains the silence. */
export function quietFlag(card, today) {
  if (!WATCHED.includes(card.stage)) return null;
  if (card.log.some((e) => e.type === 'call' && e.date > today)) return null;
  if (hasNext(card) && card.next.date >= today) return null;
  const days = silentDays(card, today);
  if (days >= 14) return 'very';
  return days >= 7 ? 'quiet' : null;
}

export const FLAG_TEXT = { quiet: 'Quiet', very: 'Very quiet - close the loop or let it go' };
