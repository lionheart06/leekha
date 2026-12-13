import { describe, expect, test } from 'vitest';
import { createGame } from './newGame';

const names = (g: ReturnType<typeof createGame>) => g.players.map((p) => p.name);

describe('createGame', () => {
  test('makes an active game to 101 with a 36-point pool', () => {
    const game = createGame(['Ann', 'Bo', 'Cy', 'Di'], 1000);
    expect(game).toMatchObject({
      status: 'active',
      targetScore: 101,
      poolTotal: 36,
      createdAt: 1000,
      updatedAt: 1000,
      bustAcknowledged: false,
    });
    expect(game.players.map((p) => p.order)).toEqual([0, 1, 2, 3]);
  });

  test('trims names and fills in blank ones', () => {
    expect(names(createGame(['  Ann ', '', '   ', 'Di']))).toEqual(['Ann', 'Player 2', 'Player 3', 'Di']);
  });

  test('always has four players', () => {
    expect(names(createGame(['Ann']))).toEqual(['Ann', 'Player 2', 'Player 3', 'Player 4']);
    expect(names(createGame(['a', 'b', 'c', 'd', 'e', 'f']))).toEqual(['a', 'b', 'c', 'd']);
  });

  test('gives every game and player its own id', () => {
    const [a, b] = [createGame([], 1), createGame([], 1)];
    expect(a.id).not.toBe(b.id);
    expect(new Set(a.players.map((p) => p.id)).size).toBe(4);
  });
});
