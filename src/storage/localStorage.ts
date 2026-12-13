import type { Game, Round } from '../domain/types';
import { byNewest, byRoundNumber, type Repository } from './repository';

const KEY = 'leekha-tally';

type Data = { version: 1; games: Record<string, Game>; rounds: Record<string, Round> };

/** Everything lives under one key, so each write is all or nothing. */
export function openLocalStorageRepository(storage: Storage): Repository {
  // Throws on data it can't read, so that it is never overwritten.
  function read(): Data {
    const stored = storage.getItem(KEY);
    if (stored === null) return { version: 1, games: {}, rounds: {} };
    const data = JSON.parse(stored) as Data;
    if (data.version !== 1) throw new Error(`Unknown saved data version: ${data.version}`);
    return data;
  }

  function write(change: (data: Data) => void): void {
    const data = read();
    change(data);
    storage.setItem(KEY, JSON.stringify(data));
  }

  return {
    listGames: async () => Object.values(read().games).sort(byNewest),
    getGame: async (id) => read().games[id],
    saveGame: async (game) => write((data) => void (data.games[game.id] = game)),
    listRounds: async (gameId) =>
      Object.values(read().rounds)
        .filter((r) => r.gameId === gameId)
        .sort(byRoundNumber),
    saveRound: async (round, game) =>
      write((data) => {
        data.games[game.id] = game;
        data.rounds[round.id] = round;
      }),
  };
}
