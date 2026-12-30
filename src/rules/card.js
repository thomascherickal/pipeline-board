import { dayOf, valid, daysBetween } from './dates.js';

export const STAGES = ['Wishlist', 'Applied', 'Screen', 'Interview', 'Offer', 'Closed'];
export const OUTCOMES = ['Accepted', 'Declined by me', 'Rejected', 'No reply', 'Role closed'];
export const SOURCES = ['Inbound', 'Referral', 'Applied', 'Recruiter'];
export const TYPES = [['wrote', 'I wrote'], ['replied', 'They replied'], ['call', 'Call or interview'], ['note', 'Note']];
export const TEXT_FIELDS = ['company', 'role', 'link', 'source', 'location', 'pay', 'contact', 'notes', 'jd'];

export const isOpen = (card) => card.stage !== 'Closed';
export const hasNext = (card) => Boolean(card.next?.text && valid(card.next.date));

export function newCard(id, fields, now) {
  const stage = fields.stage ?? 'Wishlist';
  const blank = Object.fromEntries(TEXT_FIELDS.map((key) => [key, '']));
  return { ...blank, next: null, log: [], history: [{ stage, date: dayOf(now) }], createdAt: now, updatedAt: now, ...fields, id, stage };
}

/** Returns a new card. Every move is written to the history; closing needs an outcome. */
export function moveCard(card, stage, date, outcome) {
  if (stage === card.stage) return card;
  const closed = stage === 'Closed';
  const entry = closed ? { stage, date, outcome } : { stage, date };
  const out = { ...card, stage, history: [...card.history, entry], next: closed ? null : card.next };
  delete out.outcome;
  if (closed) out.outcome = outcome;
  return out;
}

export const stageSince = (card) => card.history.at(-1)?.date ?? dayOf(card.createdAt);
export const daysInStage = (card, today) => Math.max(0, daysBetween(stageSince(card), today));

const key = (card) => `${card.company.trim().toLowerCase()}\u0000${card.role.trim().toLowerCase()}`;
export const duplicateOf = (cards, card) =>
  card.company.trim() && cards.find((c) => c.id !== card.id && isOpen(c) && key(c) === key(card));

export const safeLink = (url) => (/^https?:\/\/[^\s]+$/i.test(url.trim()) ? url.trim() : null);

/** Mends what a hand-edited backup could break. Never throws. */
export function repair(doc) {
  for (const card of doc.cards) {
    const born = dayOf(card.createdAt);
    const mend = (entry) => (valid(entry.date) ? entry : { ...entry, date: born });
    card.log = card.log.map(mend);
    card.history = card.history.map(mend);
    if (!card.history.length) card.history = [{ stage: card.stage, date: born }];
    if (card.next && !hasNext(card)) card.next = null;
    if (isOpen(card)) delete card.outcome;
  }
  return doc;
}
