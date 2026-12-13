import { describe, expect, test } from 'vitest';
import { createGame } from './newGame';
import { updateSettings } from './settings';
import { afterScoreChange, continuePlaying, finishGame } from './standings';
import type { Round } from './types';

const game = createGame(['Ann', 'Bo', 'Cy'], 101, 1000);
const played: Round[] = [{ id: 'r', gameId: game.id, roundNumber: 1, entries: [] }];
const ids = (g: typeof game) => g.players.map((p) => p.id);

describe('updateSettings', () => {
  test('renames and retargets, keeping player ids', () => {
    const next = updateSettings(game, played, [' Al ', '', 'Cy'], 151, 2000);
    expect(next.players.map((p) => p.name)).toEqual(['Al', 'Player 2', 'Cy']);
    expect(ids(next)).toEqual(ids(game));
    expect(next).toMatchObject({ id: game.id, createdAt: 1000, updatedAt: 2000, targetScore: 151 });
  });

  test('adds players before the first round', () => {
    const next = updateSettings(game, [], ['Ann', 'Bo', 'Cy', 'Di'], 101);
    expect(ids(next).slice(0, 3)).toEqual(ids(game));
    expect(new Set(ids(next)).size).toBe(4);
  });

  test('keeps the player count once there is a round', () => {
    expect(() => updateSettings(game, played, ['a', 'b', 'c', 'd'], 101)).toThrow(RangeError);
  });

  test('refuses a bad target', () => {
    expect(() => updateSettings(game, played, ['a', 'b', 'c'], 0)).toThrow(RangeError);
  });
});

describe('afterScoreChange', () => {
  const [a] = ids(game);

  test('reopens a finished game once no one is bust', () => {
    const next = afterScoreChange(finishGame(continuePlaying(game)), { [a!]: 90 });
    expect(next).toMatchObject({ status: 'active', bustAcknowledged: false });
  });

  test('leaves a game alone while someone is bust', () => {
    const finished = finishGame(game);
    expect(afterScoreChange(finished, { [a!]: 101 })).toEqual(finished);
  });
});
