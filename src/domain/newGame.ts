import type { Game } from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

// Not crypto.randomUUID, which is missing over plain HTTP (phone testing on a LAN).
const newId = () => Math.random().toString(36).slice(2, 12);

export function createGame(names: string[], targetScore: number, now = Date.now()): Game {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) {
    throw new RangeError(`A game needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players: ${names.length}`);
  }
  if (!Number.isInteger(targetScore) || targetScore < 1) {
    throw new RangeError(`Target must be a whole number above 0: ${targetScore}`);
  }
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    status: 'active',
    targetScore,
    poolTotal: 36,
    players: names.map((name, order) => ({
      id: newId(),
      name: name.trim() || `Player ${order + 1}`,
      order,
    })),
    bustAcknowledged: false,
  };
}
