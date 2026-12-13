# leekha

Leekha Tally: an offline-first scoreboard PWA for the card game Leekha.

- [Requirements](docs/PRD.md)
- [MVP plan](docs/MVP_PLAN.md)

## Development

The browser tests need Chromium once: `npx playwright install chromium`.

Needs Node 22.12 or later (`nvm use` picks the version in `.nvmrc`).

```sh
npm install
npm run dev     # local server
npm test        # unit and component tests
npm run lint
npm run build   # type-check and production build
npm run e2e     # browser tests of the production build, offline included
```
