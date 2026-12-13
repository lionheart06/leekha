import { describe, expect, test } from 'vitest';
import { createGame } from './newGame';
import { renamePlayers } from './settings';
import { afterScoreChange, continuePlaying, finishGame } from './standings';

const game = createGame(['Ann', 'Bo', 'Cy', 'Di'], 1000);
const ids = (g: typeof game) => g.players.map((p) => p.id);

describe('renamePlayers', () => {
  test('changes names only', () => {
    const next = renamePlayers(game, [' Al ', '', 'Cy', 'Di'], 2000);
    expect(next.players.map((p) => p.name)).toEqual(['Al', 'Player 2', 'Cy', 'Di']);
    expect(ids(next)).toEqual(ids(game));
    expect(next).toMatchObject({ id: game.id, createdAt: 1000, updatedAt: 2000, targetScore: 101 });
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
