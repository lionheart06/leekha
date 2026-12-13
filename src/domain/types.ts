export type Player = { id: string; name: string; order: number };

export type Game = {
  id: string;
  createdAt: number;
  updatedAt: number;
  status: 'active' | 'finished';
  targetScore: number;
  poolTotal: number;
  players: Player[];
  bustAcknowledged: boolean;
};

export type Entry = {
  playerId: string;
  points: number;
  isRemainderAssigned: boolean;
  // reserved for v1.1
  hasQueenOfSpades?: boolean;
  hasTenOfDiamonds?: boolean;
  heartsCount?: number;
};

export type Round = { id: string; gameId: string; roundNumber: number; entries: Entry[] };

/** Cumulative score per player id. */
export type Totals = Record<string, number>;
