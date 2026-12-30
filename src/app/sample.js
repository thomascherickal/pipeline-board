import { newCard } from '../rules/card.js';
import { dayOf, addDays } from '../rules/dates.js';
import { EARLY } from './sample-jobs-early.js';
import { INTERVIEWING } from './sample-jobs-interviewing.js';
import { CLOSED } from './sample-jobs-closed.js';

// [company, role, source, location, pay, [stage, days ago]..., log [type, days ago, text]..., next [text, days ahead]]
const FIRST = [
  ['Northwind Labs', 'Backend Engineer', 'Applied', 'Remote', '₹35-45 lakh', [['Applied', 6]], [['wrote', 5, 'Applied through their careers page.']], ['Follow up with Priya', -1]],
  ['Kestrel Health', 'Platform Engineer', 'Referral', 'Bengaluru', '₹48-55 lakh', [['Applied', 20], ['Screen', 12], ['Interview', 4]], [['replied', 14, 'Screen booked.'], ['call', 2, 'System design round.']], ['Send a thank-you note', 0]],
  ['Harbor Analytics', 'Data Engineer', 'Recruiter', 'Remote', '', [['Applied', 15], ['Screen', 11]], [['replied', 12, ''], ['wrote', 9, 'Sent my availability.']]],
  ['Lumen Cloud', 'Site Reliability Engineer', 'Applied', 'Hyderabad', '', [['Applied', 16]], [['wrote', 16, 'Applied.']]],
  ['Marigold Studio', 'Frontend Developer', 'Inbound', 'Remote', '', [['Wishlist', 2]], []],
  ['Ridgeline Systems', 'Staff Engineer', 'Referral', 'Pune', '₹70 lakh', [['Applied', 30], ['Interview', 14], ['Offer', 2]], [['replied', 26, ''], ['call', 3, 'Verbal offer.']], ['Ask for the written offer', 2]],
  ['Orchard Payments', 'API Engineer', 'Applied', 'Remote', '', [['Applied', 2]], [['replied', 1, 'They want a first call.']], ['Call with Sam', 1]],
  ['Tidewater Bank', 'DevOps Engineer', 'Recruiter', 'Mumbai', '', [['Applied', 40], ['Interview', 22], ['Closed', 8, 'Rejected']], [['replied', 34, '']]],
  ['Fennel Works', 'Cloud Engineer', 'Applied', 'Remote', '', [['Applied', 45], ['Closed', 21, 'No reply']], [['wrote', 45, '']]],
];
const ROWS = [...FIRST, ...EARLY, ...INTERVIEWING, ...CLOSED];

export function sample(now) {
  const ago = (n) => addDays(dayOf(now), -n);
  const cards = ROWS.map(([company, role, source, location, pay, stages, log, next], i) => {
    const history = stages.map(([stage, days, outcome]) => (outcome ? { stage, date: ago(days), outcome } : { stage, date: ago(days) }));
    const last = history.at(-1);
    const made = now - (stages[0][1] + 1) * 86400000;
    const fields = {
      company, role, source, location, pay, history, stage: last.stage, sample: true,
      contact: i === 0 ? 'Priya Nair' : '',
      log: log.map(([type, days, text], n) => ({ id: `sample-${i}-${n}`, type, date: ago(days), text })),
      next: next ? { text: next[0], date: ago(-next[1]) } : null,
    };
    if (last.outcome) fields.outcome = last.outcome;
    return newCard(`sample-${i}`, fields, made);
  });
  return { cards };
}
