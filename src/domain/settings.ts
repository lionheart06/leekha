import { newId } from './id';
import { playerName, validate } from './newGame';
import { afterScoreChange, canChangePlayerCount, totalScores } from './standings';
import type { Game, Round } from './types';

export function updateSettings(
  game: Game,
  rounds: Round[],
  names: string[],
  targetScore: number,
  now = Date.now(),
): Game {
  validate(names, targetScore);
  if (names.length !== game.players.length && !canChangePlayerCount(rounds)) {
    throw new RangeError('The player count is fixed once a round has been played');
  }
  const players = names.map((name, order) => ({
    id: game.players[order]?.id ?? newId(),
    name: playerName(name, order),
    order,
  }));
  const updated = { ...game, players, targetScore, updatedAt: now };
  return afterScoreChange(updated, totalScores(players, rounds));
}
