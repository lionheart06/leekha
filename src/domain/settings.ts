import { playerName } from './newGame';
import type { Game } from './types';

export function renamePlayers(game: Game, names: string[], now = Date.now()): Game {
  return {
    ...game,
    players: game.players.map((p, i) => ({ ...p, name: playerName(names[i] ?? '', i) })),
    updatedAt: now,
  };
}
