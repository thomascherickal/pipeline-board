/** RFC 4180 style CSV, with a guard so a pasted name can never run as a spreadsheet formula. */
const RISKY = /^[=+\-@]/;
export const guard = (value) => (RISKY.test(value) ? `'${value}` : value);
export const unguard = (value) => (value.startsWith("'") && RISKY.test(value.slice(1)) ? value.slice(1) : value);

const quote = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
export const toCsv = (rows) => rows.map((row) => row.map((v) => quote(guard(String(v ?? '')))).join(',')).join('\r\n') + '\r\n';

/** Rows of text cells. Quoted cells may hold commas, newlines and doubled quotes. Blank lines are dropped. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === ',' || c === '\n') {
      row.push(cell);
      cell = '';
      if (c === '\n') { rows.push(row); row = []; }
    } else cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows.filter((r) => r.some((v) => v.trim()));
}
