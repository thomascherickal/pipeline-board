# Pipeline Board

Keep every job application on one board, from wishlist to offer. A free, offline, installable web app, and a companion to Chapter 7 of [RECRUITED](https://thomascherickal.com/recruited).

**Use it:** <https://thomascherickal.github.io/pipeline-board/>

![Pipeline Board showing today's tasks with sample data](./docs/screenshots/desktop.webp)

## What it does

- Opens on today's tasks: overdue, due today, gone quiet and no next step.
- A six-column board. Move cards by dragging, by menu or by keyboard.
- A card per job with an activity log, a saved copy of the job description and the day 3, 7, 14 follow-up rhythm.
- Calendar reminders (.ics), CSV import and export, full backup and restore.
- Six themes, from 360 pixels wide.

## Run it

No build step and no runtime dependency. You need Node 20 or newer for the development tools.

```bash
npm install
npm start
```

Then open the address it prints.

## Test it

```bash
npm test
```

This checks file lengths, runs the unit and integration tests with a 100% coverage gate, then the browser tests (desktop, phone and tablet) in your installed Google Chrome. `npm run mutate` plants deliberate faults in the rules and checks that a test catches each one.

After changing any shipped file, run `npm run precache` so the offline copy is refreshed.

## Privacy promise

No accounts, no analytics, no cookies and no tracking. Your data is stored only in your browser. The AI assistant is optional: it works only with your own OpenRouter key, talks only to openrouter.ai, and only once you open it. Otherwise the app asks the network for nothing but its own files, and a strict Content Security Policy enforces it. It never reads or posts to any job site, and never sends a message for you.

## Licence

MIT. Copyright Thomas Cherickal, The Digital Futurist: [thomascherickal.com](https://thomascherickal.com/), [thedigitalfuturist.com](https://thedigitalfuturist.com/), [thomascherickal.github.io](https://thomascherickal.github.io).

The heading fonts in `styles/fonts/` are bundled with the app and keep their own open licences, listed in `styles/fonts/OFL.txt`.
