import { button } from '../core/dom.js';
import { newId } from '../core/files.js';
import { dayOf, addDays } from '../rules/dates.js';
import { moveCard, OUTCOMES, hasNext, TEXT_FIELDS } from '../rules/card.js';
import { choose } from '../ui/dialog.js';

export const today = (ctx) => dayOf(ctx.now());
export const find = (ctx, id) => ctx.store.data.cards.find((c) => c.id === id);

/** Redrawing drops keyboard focus, so put it back at the start of the screen. */
export function redraw(ctx) {
  ctx.rerender();
  if (document.activeElement === document.body) ctx.shell.main.focus({ preventScroll: true });
}

/** Screens that depend on the date redraw when the app is looked at on a later day. */
export function watchDay(ctx) {
  const shown = today(ctx);
  const check = () => { if (today(ctx) !== shown) redraw(ctx); };
  const events = [[ctx.win, 'focus'], [ctx.win.document, 'visibilitychange']];
  events.forEach(([target, name]) => target.addEventListener(name, check));
  ctx.onLeave(() => events.forEach(([target, name]) => target.removeEventListener(name, check)));
}

/** What was typed but not yet saved on a card screen, kept across redraws. */
export const draftOf = (ctx, id) => ((ctx.drafts ??= {})[id] ??= {});

export function keep(draft, key, control) {
  if (key in draft) control.value = draft[key];
  const note = () => { draft[key] = control.value; };
  control.addEventListener('input', note);
  control.addEventListener('change', note);
  return control;
}

const replace = (ctx, id, make) => ctx.store.update((d) => {
  const i = d.cards.findIndex((c) => c.id === id);
  if (i >= 0) d.cards[i] = { ...make(d.cards[i]), updatedAt: ctx.now() };
});

/** Every change to a card goes through here: stamped, saved, redrawn and offered back with Undo. */
export async function change(ctx, id, edit, message) {
  const before = structuredClone(find(ctx, id));
  if (!before) return;
  await replace(ctx, id, edit);
  // A new next step replaces whatever was half typed into the old one.
  if (JSON.stringify(find(ctx, id).next) !== JSON.stringify(before.next)) {
    delete draftOf(ctx, id).what;
    delete draftOf(ctx, id).when;
  }
  redraw(ctx);
  ctx.toast(message, async () => {
    await ctx.flush?.();
    // Typed details are never part of a change, so Undo leaves them as they are now.
    await replace(ctx, id, (now) => ({ ...before, ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, now[key]])) }));
    redraw(ctx);
  });
}

/** Closing asks how it ended first; cancelling leaves the card where it was. */
export function requestMove(ctx, card, stage, after = () => {}) {
  const go = async (outcome) => {
    await change(ctx, card.id, (c) => moveCard(c, stage, today(ctx), outcome), `Moved ${card.company} to ${stage}.`);
    after();
  };
  if (stage === card.stage) return after();
  if (stage !== 'Closed') return go();
  return choose(`How did ${card.company} end?`, '', (close) => OUTCOMES.map((o) => button(o, () => { close(); go(o); })));
}

export const setNext = (ctx, id, next, message) => change(ctx, id, (c) => ({ ...c, next }), message);

export const tomorrow = (ctx, card) => setNext(ctx, card.id,
  { text: hasNext(card) ? card.next.text : 'Follow up', date: addDays(today(ctx), 1) },
  `${card.company} moved to tomorrow.`);

export const newEntry = (type, date, text) => ({ id: newId(), type, date, text });

export async function removeCard(ctx, id) {
  const card = find(ctx, id);
  if (!card) return;
  await ctx.store.update((d) => { d.cards = d.cards.filter((c) => c.id !== id); });
  ctx.go('board');
  ctx.toast('Card deleted.', async () => {
    await ctx.store.update((d) => { d.cards.push(card); });
    ctx.rerender();
  });
}
