# Product Requirements Document (PRD): Leekha Scoreboard PWA

| Field | Details |
| --- | --- |
| Product Name | Leekha Tally (Working Title) |
| Platform | Progressive Web App (PWA) — Mobile-first (iOS Safari / Android Chrome), installable, offline-capable |
| Target Game | Leekha (and similar fixed-pool trick-taking card games) |
| Status | Draft v1.0 |

## 1. Overview & Problem Statement

### Context

In Leekha, each hand distributes a fixed pool of 36 penalty points:

- Queen of Spades (♠Q): 13 points
- 10 of Diamonds (♦10): 10 points
- Hearts (♥A–♥2): 1 point each (13 total)

Games typically run across multiple rounds until a player crosses a bust threshold (commonly 101 points), with the lowest score winning.

### Pain Points with Current Scorekeeping

- **Manual arithmetic overhead:** Counting high-value penalty cards (♠Q, ♦10) plus individual hearts across 3–5+ players slows down game flow.
- **Partial-entry friction:** Players frequently call out scores for a subset of players while leaving the remainder to be deduced from the 36-point pool—or want to enter exact card breakdowns (e.g., ♠ + ♦ + ♥ count) and see the numeric total computed automatically.
- **Unclear remainder / validation:** Without live pool validation (sum = 36), it is easy to miscalculate or forget who took the remaining points in a hand.
- **Connectivity & table ergonomics:** Games happen around tables, living rooms, or cafes where reliable internet isn't guaranteed and one person acts as scorekeeper on a phone.

### Goal

Build a fast, zero-friction, offline-first Leekha Scoreboard PWA that makes entering round scores—either by direct points, card-token breakdown, or "rest goes to X"—fast, accurate, and legible at a glance.

## 2. Target Audience & User Personas

- **The Table Scorekeeper (Primary):** Holds a phone during a live session, enters round results quickly between hands, fixes typos via inline/row editing, and calls out standings. Values speed, big tap targets, and zero-clutter UI.
- **The Casual Player:** Checks who is closest to 101, verifies round point breakdowns (e.g., whether someone had ♠Q or just a stack of hearts), and reviews past games.

## 3. Core User Stories

- **Start a game:** As a scorekeeper, I can create a game with 3 to 6 players, customize their names, and set the target bust limit (defaulting to 101, with quick presets like 101 or 151).
- **Enter a round fast:** As a scorekeeper, I can enter points per player for a round and immediately see the remaining unallocated points out of 36 so I know what's left or catch math mismatches before saving.
- **Assign remainder ("rest"):** As a scorekeeper, when I enter scores for some players, I can tap a "Remainder / Rest" action on a single player to auto-assign 36 - sum(others).
- **Count by cards or points:** As a scorekeeper, I can either type raw point deltas or toggle/enter card markers (♠Q = 13, ♦10 = 10, ♥ count = 1 each) and have the app compute the round total automatically.
- **Inspect round history:** As a player, I can see each player's cumulative score alongside a compact breakdown of what they took in each round (e.g., ♠ ♦ ♥7 or +21).
- **Edit or undo a round:** As a scorekeeper, I can tap a round row or edit icon to correct an entry and have all subsequent running totals recalculate cleanly.
- **Play offline:** As a scorekeeper, I can start, play, and finish an entire multi-round game with zero network connectivity, and install the app to my home screen.

## 4. Functional Requirements

### 4.1 Game Setup & Configuration

- **Players:** Support 3–6 players (defaulting to 4 slots with editable names and quick player-count switcher).
- **Point Pool Rules:** Default 36 points per round (♠Q = 13, ♦10 = 10, 13 × ♥ = 13). Allow optional custom round pool / rule variants in "Advanced Rules" if a group plays house rules (e.g., shooting the moon / zero-sum variants—disabled/simple by default so standard Leekha stays effortless).
- **Bust Threshold:** Default 101 points; highlight players at or above the threshold (e.g., red/warning state once score >= 101).

### 4.2 Active Scoreboard View

- **Header:** Player names across columns, active dealer/turn indicator (optional), round counter, and navigation/menu controls (< back to games list, game settings, new game).
- **Round Rows:**
  - Display each player's running total prominently.
  - Display a concise round/card summary badge beneath or alongside the score (mirroring card-icon + count notation such as ♠ ♦ ♥1, ♥3, etc., when card breakdown is recorded, or +delta when entered directly).
  - Provide a per-round Edit (✏️) trigger to modify any previous round.
- **Live Round Entry Drawer / Composer:**
  - Shows Pool: X / 36 allocated (Remaining: Y) in real time.
  - **Numeric input mode:** Fast numeric entry per player (0 default), plus a "Rest" button per player that fills max(0, 36 - sum_of_other_players).
  - **Card breakdown mode (optional toggle):** Quick toggles for ♠Q (+13) and ♦10 (+10) plus a stepper/input for ♥ count (+1 each), automatically summing into that player's round points.
  - **Validation warning:** If total round points $\neq 36$ (for standard mode), show a clear non-blocking warning (e.g., "Round total is 34 (2 short of 36)") rather than silently corrupting totals, while still allowing an explicit override if house rules apply.

### 4.3 Game End & History

- **Bust / Game Over Banner:** When one or more players reach or exceed 101 (or configured limit), highlight the bust state and show current standings (lowest score leading).
- **Options on Completion:** "Continue Playing", "Rematch (Same Players)", or "Start New Game".
- **Local Game History:** Persist completed and in-progress games locally so users can reopen recent scoreboards.

## 5. PWA & Technical Architecture Requirements

### 5.1 Progressive Web App Capabilities

- **Web App Manifest (manifest.webmanifest):** App name, short name, theme color, background color, display: standalone, and icons (192x192, 512x512, maskable).
- **Service Worker:** Cache-first / stale-while-revalidate app shell caching so the app loads instantaneously offline after first visit.
- **Installability:** Support Add to Home Screen prompts/flows cleanly on iOS Safari and Android Chrome.

### 5.2 Data Model & Persistence

Store state locally in IndexedDB (with localStorage fallback if needed) so large round histories and multiple saved games survive browser restarts and offline sessions.

**Recommended Core Entities:**

- **Game:** id, createdAt, updatedAt, status (active | finished), targetScore (default 101), poolTotal (default 36), players[] (id, name, order).
- **Round:** id, gameId, roundNumber, entries[] (playerId, points, hasQueenOfSpades, hasTenOfDiamonds, heartsCount, isRemainderAssigned).
- **Derived Totals:** Compute cumulative scores and per-player stats deterministically from Round records so edits/deletes never cause drift.

### 5.3 Non-Functional Requirements

- **Performance:** Interaction-to-next-paint (INP) under 100ms; instant calculation on every keystroke/tap.
- **Usability & Accessibility:** Large touch targets ($\ge 44\text{px}$), high-contrast numbers legible in dim rooms, tabular numerals (font-variant-numeric: tabular-nums) so columns align cleanly as scores change.
- **Privacy:** No account required; all game data stays local on device by default (optional JSON export/import for backup/sharing).

## 6. Suggested Milestones (Phased Rollout)

1. **MVP (Core Scoreboard & Offline PWA):** 3–6 player setup, 36-point pool tracker, "Rest" auto-fill, running totals, round editing, 101 bust highlight, IndexedDB persistence, and manifest + service worker.
2. **v1.1 (Card Breakdown & Polish):** ♠Q / ♦10 / ♥ count input & icon badges on round rows, undo/delete round, export/share summary text.
3. **v1.2 (Stats & Multi-Game Insights):** Win/lowest-score counts across sessions, average points per hand, and optional dealer rotation tracking.
