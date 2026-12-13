# Leekha Tally: MVP Implementation Plan

Draft, 13 December 2026. Based on [PRD.md](PRD.md), draft v1.0.

## Scope

**In:** setup for 3–6 players, 36-point pool tracker, Rest auto-fill, running totals, round editing, bust highlight and game-over options, saved games list, IndexedDB persistence, manifest and service worker.

**Out (v1.1 and later):** card breakdown input and card badges, delete/undo round, export and import, custom pools and house rules, stats, dealer tracking.

## Proposed stack

| Concern | Choice | Reason |
| --- | --- | --- |
| Language and UI | TypeScript, React | Small component tree, widely known |
| Build | Vite | Fast, static output |
| PWA | vite-plugin-pwa (Workbox) | Generates the manifest and precache list |
| Storage | `idb` | Thin promise wrapper over IndexedDB |
| Styling | Plain CSS with variables | Few screens, no framework needed |
| Tests | Vitest, Testing Library, Playwright | Unit, component and offline end-to-end |

No backend and no state library.

## Layout

```
src/
  domain/    types, scoring rules (pure functions)
  storage/   repository interface, IndexedDB, localStorage fallback
  screens/   GamesList, NewGame, Scoreboard
  components/ RoundComposer, RoundRow, TotalsHeader, BustBanner
public/      icons
e2e/         Playwright tests
```

## Data model

```ts
type Player = { id: string; name: string; order: number };

type Game = {
  id: string; createdAt: number; updatedAt: number;
  status: 'active' | 'finished';
  targetScore: number;       // default 101
  poolTotal: number;         // 36 in the MVP
  players: Player[];
  bustAcknowledged: boolean; // set by "Continue Playing"
};

type Entry = {
  playerId: string; points: number; isRemainderAssigned: boolean;
  // reserved for v1.1
  hasQueenOfSpades?: boolean; hasTenOfDiamonds?: boolean; heartsCount?: number;
};

type Round = { id: string; gameId: string; roundNumber: number; entries: Entry[] };
```

Totals are never stored. They are computed from rounds.

## Rules

- Points are whole numbers, 0 or more.
- Rest sets one player to `max(0, poolTotal - sum of others)`. Only one player per round holds Rest, and it recalculates when other entries change.
- A round that doesn't total 36 shows a warning and needs a second, explicit "Save anyway".
- A player is bust when their total is `>= targetScore`.
- The leader is the lowest total. Tied players share the lead.
- Editing a round recalculates totals and bust state.
- "Continue Playing" keeps the game active and hides the banner. "Rematch" and "New Game" mark it finished.
- Player count is fixed once a game has a round. Names and target can still change.

## Build phases

Each phase ends with passing tests and something that runs.

| # | Phase | Work | Done when |
| --- | --- | --- | --- |
| 1 | Scaffold | Vite project, lint, test runner, CI | A blank app builds and tests run in CI |
| 2 | Scoring logic | Totals, pool status, Rest, bust, leader | Unit tests cover every rule above |
| 3 | Storage | Repository, IndexedDB, fallback, schema version | Games and rounds survive a reload |
| 4 | Setup and games list | Player count, names, target presets 101/151, resume game | A game can be created and reopened |
| 5 | Scoreboard and entry | Totals header, round rows with `+delta`, composer, Rest, warning | A full game can be scored |
| 6 | Editing and game end | Edit round, settings, bust banner, rematch | Edits update totals and banner correctly |
| 7 | PWA | Manifest, icons, service worker, install help, update prompt | Installs and runs offline on iOS and Android |
| 8 | Polish and release | Dim-room contrast, 44px targets, tabular numerals, deploy | Acceptance checks pass on real phones |

## Platform risks

- **iOS storage eviction:** Safari can clear data for a site that goes unused for a while. Home screen installs are much safer, so encourage installing and call `navigator.storage.persist()`.
- **iOS install:** there is no install prompt, so show "Share, then Add to Home Screen" instructions.
- **Updates mid-game:** never reload automatically. Offer an update button.
- **Six players on a narrow phone:** test the layout at 320px and 360px widths early, in phase 5.
- **Hosting:** Netlify, which serves over HTTPS as service workers require. Build command `npm run build`, publish directory `dist`.

## Acceptance checks

- Create a 4-player game, score rounds to a bust, and start a rematch.
- Use Rest, save an off-total round with the override, and edit an earlier round.
- Repeat the above in airplane mode after one online visit.
- Close and reopen the installed app and find the game intact.
- Interaction to next paint stays under 100ms on a mid-range phone.

## Decisions to confirm

The plan assumes the answer in the second column.

| Question | Assumed |
| --- | --- |
| Card breakdown in the MVP? It is a core story but listed under v1.1. | No, v1.1 |
| Delete the last round in the MVP? Without it, an accidental round can only be edited. | No, v1.1 |
| Stack: React and TypeScript? | Yes |
| Where to host? | Netlify |
