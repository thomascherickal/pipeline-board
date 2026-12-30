import { h, button, field, fill, select } from '../core/dom.js';
import { download, dateStamp, newId } from '../core/files.js';
import { duplicateOf } from '../rules/card.js';
import { parseCsv } from '../rules/csv.js';
import { COLUMNS, exportCsv, guessMapping, rowsToCards } from '../rules/csv-map.js';

/** Column matching and a preview. Nothing is added until the last button. */
function matcher(ctx, [header, ...rows]) {
  const mapping = guessMapping(header);
  const preview = h('div', { class: 'stack', 'aria-live': 'polite' });
  const draw = () => {
    const { cards, skipped, stages, dates } = rowsToCards(rows, mapping, newId, ctx.now());
    const twins = cards.filter((c) => duplicateOf(ctx.store.data.cards, c)).length;
    const add = async () => {
      const ids = new Set(cards.map((c) => c.id));
      await ctx.store.update((d) => { d.cards.push(...cards); });
      ctx.go('board');
      ctx.toast(`${cards.length} cards imported.`, async () => {
        await ctx.store.update((d) => { d.cards = d.cards.filter((c) => !ids.has(c.id)); });
        ctx.rerender();
      });
    };
    fill(preview,
      h('h3', null, 'Preview'),
      h('div', { class: 'scroll-x', tabindex: '0', role: 'region', 'aria-label': 'Preview' }, h('table', null,
        h('thead', null, h('tr', null, ['Company', 'Role', 'Stage'].map((t) => h('th', null, t)))),
        h('tbody', null, cards.slice(0, 5).map((c) => h('tr', null, [c.company, c.role, c.stage].map((v) => h('td', null, v))))))),
      skipped ? h('p', { class: 'note warn' }, `${skipped} rows have no company or role and will be skipped.`) : null,
      stages ? h('p', { class: 'note warn' }, `${stages} rows have a stage this app does not know and will go to Wishlist.`) : null,
      dates ? h('p', { class: 'note warn' }, `${dates} rows have a date that is not written as YYYY-MM-DD and will be left out.`) : null,
      twins ? h('p', { class: 'note warn' }, `${twins} of these match an open card with the same company and role.`) : null,
      button(`Import ${cards.length} cards`, add, 'primary', { disabled: !cards.length }));
  };
  const choices = [['-1', 'Skip'], ...header.map((name, i) => [String(i), name || `Column ${i + 1}`])];
  draw();
  return [
    h('p', null, `Match your columns. ${rows.length} rows found.`),
    h('div', { class: 'pairs' }, COLUMNS.map(([key, label]) =>
      field(label, select(String(mapping[key]), choices, { onchange: (e) => { mapping[key] = Number(e.target.value); draw(); } })))),
    preview,
  ];
}

export function csvScreen(ctx) {
  const found = h('div');
  const read = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const rows = parseCsv(await file.text());
    fill(found, rows.length < 2 ? h('p', { class: 'note bad', role: 'alert' }, 'That file needs a heading row and at least one job. Nothing was changed.') : matcher(ctx, rows));
  };
  const { cards } = ctx.store.data;
  return [
    h('h1', null, 'CSV'),
    h('section', { class: 'card' }, h('h2', null, 'Export your cards'),
      h('p', null, 'One row per card, for a spreadsheet. The activity log stays in the full backup under Your data.'),
      button('Export CSV', () => download(`pipeline-board-cards-${dateStamp(ctx.now())}.csv`, exportCsv(cards), 'text/csv'), 'primary', { disabled: !cards.length })),
    h('section', { class: 'card' }, h('h2', null, 'Import from CSV'),
      field('CSV file', h('input', { type: 'file', accept: '.csv,text/csv', onchange: read })), found),
  ];
}
