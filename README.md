# Pipeline Board

Keep every job application on one board, from wishlist to offer. A free, offline, installable web app for job hunters juggling ten to sixty live applications, and a companion to Chapter 7 of [RECRUITED](https://thomascherickal.com/recruited). It opens on one question: what do I need to do today?

**Use it:** <https://thomascherickal.github.io/pipeline-board/>

![Pipeline Board showing today's tasks with sample data](./docs/screenshots/desktop.webp)

## Features

- **Today:** what is overdue, due today, gone quiet or missing a next step.
- **Board:** Wishlist, Applied, Screen, Interview, Offer, Closed. Drag, menu or keyboard moves, with Undo.
- **Job cards:** details, a saved job description and a dated activity log.
- **Follow-up rhythm:** day 3, 7 and 14, then close. It only suggests.
- **Numbers:** reply rate, median days to first reply, where cards close.
- **Files:** calendar (.ics) reminders, CSV import and export, full backup.

## How to use it

Add example jobs from the Sample Data tab, or press Add a job. Each morning, work down Today. The app cannot alert you while closed, so use the calendar file.

## Privacy and offline

Your data stays in your browser, in IndexedDB. There is no sign-in, no analytics and no cookies. Export a JSON backup from Your data and import it on another device. It works offline after one visit.

## Themes

Dark, Light, Playful, Professional, Artistic and Techno. Professional is the default.

## AI assistant (optional)

It works only with your own OpenRouter API key, never a subscription. Once used, it talks only to openrouter.ai.

## Install

- Chrome or Edge: choose Install app.
- Android: browser menu, then Install app.
- iPhone and iPad: Share, then Add to Home Screen.

## Tech stack

Plain JavaScript, no build step, IndexedDB and a service worker.

## Run and test

Node 20 or newer is needed for the tools.

```bash
npm install
npm start      # local server
npm test       # unit tests (100% coverage gate), then browser tests in Chrome
npm run mutate # plants faults, checks tests catch them
```

After changing any shipped file, run `npm run precache` to refresh the offline copy.

## Licence

MIT. Copyright Thomas Cherickal, The Digital Futurist: [thomascherickal.com](https://thomascherickal.com/), [thedigitalfuturist.com](https://thedigitalfuturist.com/), [thomascherickal.github.io](https://thomascherickal.github.io).

The heading fonts in `styles/fonts/` are bundled with the app and keep their own open licences, listed in `styles/fonts/OFL.txt`.
