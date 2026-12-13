import { openDB, type DBSchema } from 'idb';
import type { Game, Round } from '../domain/types';
import { byNewest, byRoundNumber, type Repository } from './repository';

const DB_NAME = 'leekha-tally';
const DB_VERSION = 1;

interface Schema extends DBSchema {
  games: { key: string; value: Game };
  rounds: { key: string; value: Round; indexes: { gameId: string } };
}

export async function openIndexedDbRepository(): Promise<Repository> {
  const db = await openDB<Schema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore('games', { keyPath: 'id' });
      db.createObjectStore('rounds', { keyPath: 'id' }).createIndex('gameId', 'gameId');
    },
  });

  return {
    listGames: async () => (await db.getAll('games')).sort(byNewest),
    getGame: (id) => db.get('games', id),
    saveGame: async (game) => {
      await db.put('games', game);
    },
    listRounds: async (gameId) =>
      (await db.getAllFromIndex('rounds', 'gameId', gameId)).sort(byRoundNumber),
    saveRound: async (round, game) => {
      const tx = db.transaction(['games', 'rounds'], 'readwrite');
      await Promise.all([
        tx.objectStore('games').put(game),
        tx.objectStore('rounds').put(round),
        tx.done,
      ]);
    },
  };
}
