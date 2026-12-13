import { newId } from './id';
import type { Game } from './types';

export const PLAYER_COUNT = 4;
export const TARGET_SCORE = 101;

export const playerName = (name: string, order: number) => name.trim() || `Player ${order + 1}`;

export function createGame(names: string[], now = Date.now()): Game {
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    status: 'active',
    targetScore: TARGET_SCORE,
    poolTotal: 36,
    players: Array.from({ length: PLAYER_COUNT }, (_, order) => ({
      id: newId(),
      name: playerName(names[order] ?? '', order),
      order,
    })),
    bustAcknowledged: false,
  };
}
