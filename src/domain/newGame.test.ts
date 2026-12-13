import { describe, expect, test } from 'vitest';
import { createGame } from './newGame';

describe('createGame', () => {
  test('makes an active game with a 36-point pool', () => {
    const game = createGame(['Ann', 'Bo', 'Cy'], 151, 1000);
    expect(game).toMatchObject({
      status: 'active',
      targetScore: 151,
      poolTotal: 36,
      createdAt: 1000,
      updatedAt: 1000,
      bustAcknowledged: false,
    });
    expect(game.players.map((p) => [p.name, p.order])).toEqual([['Ann', 0], ['Bo', 1], ['Cy', 2]]);
  });

  test('trims names and fills in blank ones', () => {
    const game = createGame(['  Ann ', '', '   ', 'Di'], 101);
    expect(game.players.map((p) => p.name)).toEqual(['Ann', 'Player 2', 'Player 3', 'Di']);
  });

  test('gives every game and player its own id', () => {
    const [a, b] = [createGame(['', '', ''], 101, 1), createGame(['', '', ''], 101, 1)];
    expect(a.id).not.toBe(b.id);
    expect(new Set(a.players.map((p) => p.id)).size).toBe(3);
  });

  test.each([2, 7])('refuses %s players', (n) => {
    expect(() => createGame(Array(n).fill(''), 101)).toThrow(RangeError);
  });

  test.each([0, -5, 1.5, NaN])('refuses a target of %s', (target) => {
    expect(() => createGame(['', '', ''], target)).toThrow(RangeError);
  });
});
