/** Calendar days as local YYYY-MM-DD strings. All arithmetic is on UTC of Y/M/D, so clock changes never count. */
const pad = (n) => String(n).padStart(2, '0');
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const utc = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

export const dayOf = (now) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const valid = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(utc(s)) && iso(utc(s)) === s;
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);
export const addDays = (s, n) => iso(utc(s) + n * 86400000);
/** Monday of the week that holds this day. */
export const weekStart = (s) => addDays(s, -((new Date(utc(s)).getUTCDay() + 6) % 7));
export const nice = (s) => {
  const d = new Date(utc(s));
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
