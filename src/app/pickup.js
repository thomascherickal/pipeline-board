import { button } from '../core/dom.js';
import { requestMove } from './change.js';

/** Keyboard moves: pick up, arrow keys, drop with Enter or Space, Escape or Tab to put it back. Nothing is saved until the drop. */
export function grip(ctx, card, tile) {
  let home = null;
  const column = () => tile.closest('.col');
  const show = (col) => { ctx.stage = col.dataset.stage; column().classList.remove('active'); col.classList.add('active'); };
  const put = (col) => { show(col); col.querySelector('.tiles').append(tile); handle.focus(); };
  const release = () => {
    home = null;
    tile.classList.remove('picked');
    handle.setAttribute('aria-pressed', 'false');
  };
  const refocus = () => document.querySelector(`[data-id="${card.id}"] .grip`)?.focus();
  const toggle = () => {
    if (!home) {
      home = column();
      tile.classList.add('picked');
      handle.setAttribute('aria-pressed', 'true');
      return ctx.announce(`Picked up ${card.company} in ${card.stage}. Left and right arrows move it, Enter drops it, Escape cancels.`);
    }
    const { stage } = column().dataset;
    // Closing still needs an outcome, so the card waits at home until one is chosen.
    if (stage === 'Closed') put(home);
    release();
    if (stage === card.stage) return ctx.announce('Put back.');
    return requestMove(ctx, card, stage, refocus);
  };
  const cancel = () => {
    put(home);
    release();
    ctx.announce(`Move cancelled. ${card.company} stays in ${card.stage}.`);
  };
  const keys = (event) => {
    if (!home) return;
    if (event.key === 'Escape') { event.preventDefault(); return cancel(); }
    if (event.key === 'Tab') return cancel();
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 0, ArrowDown: 0 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const columns = [...column().parentElement.children];
    const col = columns[columns.indexOf(column()) + step];
    if (!step || !col) return;
    put(col);
    ctx.announce(`Over ${col.dataset.stage}.`);
  };
  const handle = button('Pick up', toggle, 'grip', { 'aria-pressed': 'false', 'aria-label': `Pick up ${card.company}`, onkeydown: keys });
  return handle;
}
