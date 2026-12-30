import { STAGES, OUTCOMES, SOURCES, TYPES, TEXT_FIELDS, repair } from '../rules/card.js';
import { sample } from './sample.js';
import { todayScreen } from './today.js';
import { boardScreen } from './board.js';
import { cardScreen } from './card-screen.js';
import { numbersScreen } from './numbers-screen.js';
import { csvScreen } from './csv-screen.js';

const card = {
  id: 'str',
  ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, 'str'])),
  source: { oneOf: ['', ...SOURCES] },
  stage: { oneOf: STAGES },
  outcome: { opt: { oneOf: OUTCOMES } },
  next: { opt: { text: 'str', date: 'str' } },
  log: { list: { id: 'str', type: { oneOf: TYPES.map(([id]) => id) }, date: 'str', text: 'str' } },
  history: { list: { stage: { oneOf: STAGES }, date: 'str', outcome: { opt: { oneOf: OUTCOMES } } } },
  createdAt: 'num', updatedAt: 'num', sample: { opt: 'bool' },
};

export const app = {
  slug: 'pipeline-board',
  name: 'Pipeline Board',
  about: 'Keep every job application on one board, from wishlist to offer. It goes with Chapter 7 of RECRUITED and its follow-up rhythm: day 3, day 7, day 14, then stop.',
  defaults: {},
  settingsSpec: {},
  collections: { cards: card },
  labels: { cards: 'cards' },
  repair,
  sample,
  routes: [
    { path: '', label: 'Today', render: todayScreen },
    { path: 'board', label: 'Board', render: boardScreen },
    { path: 'numbers', label: 'Numbers', render: numbersScreen },
    { path: 'csv', label: 'CSV', render: csvScreen },
    { path: 'card', render: cardScreen },
  ],
};
