import type { Entry, Player } from './types';

export function emptyEntries(players: Player[]): Entry[] {
  return players.map((p) => ({ playerId: p.id, points: 0, isRemainderAssigned: false }));
}

export function isValidPoints(points: number): boolean {
  return Number.isInteger(points) && points >= 0;
}

function sum(entries: Entry[]): number {
  return entries.reduce((total, e) => total + e.points, 0);
}

/** Recalculates the player holding Rest, if there is one. */
function fillRest(entries: Entry[], poolTotal: number): Entry[] {
  const others = sum(entries.filter((e) => !e.isRemainderAssigned));
  return entries.map((e) =>
    e.isRemainderAssigned ? { ...e, points: Math.max(0, poolTotal - others) } : e,
  );
}

/** Gives Rest to one player. A previous holder's filled-in score is cleared. */
export function assignRest(entries: Entry[], playerId: string, poolTotal: number): Entry[] {
  return fillRest(
    entries.map((e) => ({
      ...e,
      points: e.isRemainderAssigned ? 0 : e.points,
      isRemainderAssigned: e.playerId === playerId,
    })),
    poolTotal,
  );
}

/** Typing a score into the Rest holder releases Rest. */
export function setPoints(
  entries: Entry[],
  playerId: string,
  points: number,
  poolTotal: number,
): Entry[] {
  if (!isValidPoints(points)) {
    throw new RangeError(`Points must be a whole number, 0 or more: ${points}`);
  }
  return fillRest(
    entries.map((e) =>
      e.playerId === playerId ? { ...e, points, isRemainderAssigned: false } : e,
    ),
    poolTotal,
  );
}

export function poolStatus(entries: Entry[], poolTotal: number) {
  const allocated = sum(entries);
  const remaining = poolTotal - allocated;
  return { allocated, remaining, isBalanced: remaining === 0 };
}

export function poolWarning(entries: Entry[], poolTotal: number): string | null {
  const { allocated, remaining, isBalanced } = poolStatus(entries, poolTotal);
  if (isBalanced) return null;
  const gap = remaining > 0 ? `${remaining} short of` : `${-remaining} over`;
  return `Round total is ${allocated} (${gap} ${poolTotal})`;
}
