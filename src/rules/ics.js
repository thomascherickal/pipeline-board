import { isOpen, hasNext } from './card.js';

/** A calendar file with a reminder at 9 am local ("floating") time for every dated next action. */
const escape = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** Lines longer than 75 bytes continue on the next line after a space. */
export function fold(line) {
  const size = new TextEncoder();
  let out = '';
  let used = 0;
  for (const char of line) {
    const bytes = size.encode(char).length;
    if (used + bytes > 75) {
      out += '\r\n ';
      used = 1;
    }
    out += char;
    used += bytes;
  }
  return out;
}

const event = (card, stamp) => [
  'BEGIN:VEVENT',
  `UID:${card.id}@pipeline-board`,
  `DTSTAMP:${stamp}`,
  `DTSTART:${card.next.date.replaceAll('-', '')}T090000`,
  'DURATION:PT30M',
  `SUMMARY:${escape(`${card.next.text} - ${card.company}`)}`,
  `DESCRIPTION:${escape(card.role)}`,
  'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(card.next.text)}`, 'TRIGGER:PT0M', 'END:VALARM',
  'END:VEVENT',
];

export function calendar(cards, now) {
  const stamp = new Date(now).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const events = cards.filter((c) => isOpen(c) && hasNext(c)).flatMap((c) => event(c, stamp));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pipeline Board//EN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
