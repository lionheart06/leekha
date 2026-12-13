import { newId } from './id';
import type { Game } from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

export function validate(names: string[], targetScore: number): void {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) {
    throw new RangeError(`A game needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players: ${names.length}`);
  }
  if (!Number.isInteger(targetScore) || targetScore < 1) {
    throw new RangeError(`Target must be a whole number above 0: ${targetScore}`);
  }
}

export const playerName = (name: string, order: number) => name.trim() || `Player ${order + 1}`;

export function createGame(names: string[], targetScore: number, now = Date.now()): Game {
  validate(names, targetScore);
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    status: 'active',
    targetScore,
    poolTotal: 36,
    players: names.map((name, order) => ({ id: newId(), name: playerName(name, order), order })),
    bustAcknowledged: false,
  };
}
