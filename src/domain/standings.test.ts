import { describe, expect, test } from 'vitest';
import {
  bustPlayerIds,
  canChangePlayerCount,
  continuePlaying,
  finishGame,
  leaderIds,
  runningTotals,
  shouldShowBustBanner,
  syncBustAcknowledged,
  totalScores,
} from './standings';
import type { Game, Round } from './types';

const players = ['a', 'b', 'c'].map((id, order) => ({ id, name: id, order }));

const game: Game = {
  id: 'g',
  createdAt: 0,
  updatedAt: 0,
  status: 'active',
  targetScore: 101,
  poolTotal: 36,
  players,
  bustAcknowledged: false,
};

const round = (roundNumber: number, ...points: number[]): Round => ({
  id: `r${roundNumber}`,
  gameId: 'g',
  roundNumber,
  entries: points.map((p, i) => ({ playerId: players[i]!.id, points: p, isRemainderAssigned: false })),
});

describe('totals', () => {
  test('start at zero', () => {
    expect(totalScores(players, [])).toEqual({ a: 0, b: 0, c: 0 });
  });

  test('accumulate in round order', () => {
    expect(runningTotals(players, [round(2, 0, 30, 6), round(1, 13, 10, 13)])).toEqual([
      { a: 13, b: 10, c: 13 },
      { a: 13, b: 40, c: 19 },
    ]);
  });

  test('follow an edited round', () => {
    const rounds = [round(1, 36, 0, 0), round(2, 36, 0, 0), round(3, 36, 0, 0)];
    expect(bustPlayerIds(totalScores(players, rounds), 101)).toEqual(['a']);
    const edited = [rounds[0]!, rounds[1]!, round(3, 0, 36, 0)];
    expect(totalScores(players, edited)).toEqual({ a: 72, b: 36, c: 0 });
    expect(bustPlayerIds(totalScores(players, edited), 101)).toEqual([]);
  });
});

describe('standings', () => {
  test('a player is bust at the target, not below it', () => {
    expect(bustPlayerIds({ a: 100, b: 101, c: 120 }, 101)).toEqual(['b', 'c']);
  });

  test('the lowest total leads', () => {
    expect(leaderIds({ a: 40, b: 12, c: 30 })).toEqual(['b']);
  });

  test('tied players share the lead', () => {
    expect(leaderIds({ a: 12, b: 12, c: 30 })).toEqual(['a', 'b']);
  });
});

describe('game end', () => {
  const bust = { a: 101, b: 20, c: 30 };
  const safe = { a: 90, b: 20, c: 30 };

  test('shows the banner only when someone is bust', () => {
    expect(shouldShowBustBanner(game, bust)).toBe(true);
    expect(shouldShowBustBanner(game, safe)).toBe(false);
  });

  test('Continue Playing keeps the game active and hides the banner', () => {
    const next = continuePlaying(game);
    expect(next.status).toBe('active');
    expect(shouldShowBustBanner(next, bust)).toBe(false);
  });

  test('announces a new bust after an edit removed the old one', () => {
    const dismissed = continuePlaying(game);
    expect(syncBustAcknowledged(dismissed, bust)).toBe(dismissed);
    expect(shouldShowBustBanner(syncBustAcknowledged(dismissed, safe), bust)).toBe(true);
  });

  test('a finished game shows no banner', () => {
    expect(finishGame(game).status).toBe('finished');
    expect(shouldShowBustBanner(finishGame(game), bust)).toBe(false);
  });

  test('player count is fixed once there is a round', () => {
    expect(canChangePlayerCount([])).toBe(true);
    expect(canChangePlayerCount([round(1, 36, 0, 0)])).toBe(false);
  });
});
