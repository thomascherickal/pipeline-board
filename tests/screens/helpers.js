import { vi } from 'vitest';
import { boot } from '../../src/boot.js';
import { app } from '../../src/app/app.js';

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
const named = (b, text) => b.getAttribute('aria-label') === text || b.textContent === text;
export const byText = (text, root = document) => [...root.querySelectorAll('button, a')].find((b) => named(b, text));
export const click = (text) => byText(text).click();
/** Clicks inside the open dialog. */
export const answer = async (text) => {
  byText(text, $('dialog')).click();
  await settle();
};
export const press = async (text) => {
  click(text);
  await settle();
};
export const labelled = (text, root = document) => {
  const label = [...root.querySelectorAll('label')].find((l) => l.textContent.startsWith(text));
  return document.getElementById(label.getAttribute('for'));
};
export const type = (el, value, event = 'input') => {
  el.value = value;
  el.dispatchEvent(new Event(event, { bubbles: true }));
};
export const upload = async (text) => {
  const input = $('input[type="file"]');
  Object.defineProperty(input, 'files', { configurable: true, value: text === null ? [] : [{ text: async () => text }] });
  input.dispatchEvent(new Event('change'));
  await settle();
};
// The database runs on real setImmediate, so it is left unfaked and drained here.
export const drain = async () => {
  for (let i = 0; i < 25; i += 1) await new Promise(setImmediate);
};
export const settle = async () => {
  await drain();
  await vi.advanceTimersByTimeAsync(600);
  await drain();
};
export const TIMERS = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'];
export const toast = () => $('.toast')?.textContent ?? '';

export async function start(hash = '', { sample = false, cards } = {}) {
  vi.useFakeTimers({ now: new Date(2027, 0, 15, 10), toFake: TIMERS });
  document.body.innerHTML = '<div id="app"></div>';
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
    if (!this.download) this.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  const location = { hash: `#/${hash}`, reload: vi.fn() };
  const win = Object.assign(new EventTarget(), { location, navigator: { userAgent: '' }, localStorage, document, history: { replaceState: vi.fn() } });
  const ctx = await boot(app, { win });
  if (sample || cards) {
    await ctx.store.update((d) => { d.cards = cards ?? app.sample(Date.now()).cards; });
    ctx.rerender();
  }
  return ctx;
}
export const go = (ctx, to) => {
  ctx.win.location.hash = `#/${to}`;
  ctx.win.dispatchEvent(new Event('hashchange'));
};
export const card = (ctx, id) => ctx.store.data.cards.find((c) => c.id === id);
