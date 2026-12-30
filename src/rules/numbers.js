import { daysBetween, weekStart } from './dates.js';
import { STAGES } from './card.js';

const appliedOn = (card) => card.history.find((h) => h.stage === 'Applied')?.date;

function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** The stage most cards were in just before they closed. Ties go to the earlier stage. */
function closingStage(cards) {
  const counts = new Map();
  for (const card of cards.filter((c) => c.stage === 'Closed')) {
    const from = card.history[card.history.findLastIndex((h) => h.stage === 'Closed') - 1]?.stage;
    if (from) counts.set(from, (counts.get(from) ?? 0) + 1);
  }
  const [best] = [...counts].sort((a, b) => b[1] - a[1] || STAGES.indexOf(a[0]) - STAGES.indexOf(b[0]));
  return best ? { stage: best[0], count: best[1] } : null;
}

export function numbers(cards, today) {
  const applied = cards.filter(appliedOn);
  const replied = applied.filter((c) => c.log.some((e) => e.type === 'replied'));
  const waits = replied.flatMap((c) => {
    const from = appliedOn(c);
    const first = c.log.filter((e) => e.type === 'replied' && e.date >= from).map((e) => e.date).sort()[0];
    return first ? [daysBetween(from, first)] : [];
  });
  const from = weekStart(today);
  return {
    week: applied.filter((c) => appliedOn(c) >= from && appliedOn(c) <= today).length,
    applied: applied.length,
    replyRate: applied.length >= 5 ? Math.round((replied.length * 100) / applied.length) : null,
    medianDays: median(waits),
    closing: closingStage(cards),
  };
}
