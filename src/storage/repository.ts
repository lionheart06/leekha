import type { Game, Round } from '../domain/types';

export type Repository = {
  /** Most recently updated first. */
  listGames(): Promise<Game[]>;
  getGame(id: string): Promise<Game | undefined>;
  saveGame(game: Game): Promise<void>;
  /** In round order. */
  listRounds(gameId: string): Promise<Round[]>;
  /** Adds or replaces a round, saving its game in the same write. */
  saveRound(round: Round, game: Game): Promise<void>;
};

export const byNewest = (a: Game, b: Game) => b.updatedAt - a.updatedAt;
export const byRoundNumber = (a: Round, b: Round) => a.roundNumber - b.roundNumber;
