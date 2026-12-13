import { useCallback } from 'react';
import type { Repository } from './storage/repository';
import { useLoaded } from './useLoaded';

/** A game with its rounds; the value is undefined if there is no such game. */
export function useGame(repository: Repository, gameId: string) {
  return useLoaded(
    useCallback(async () => {
      const [game, rounds] = await Promise.all([
        repository.getGame(gameId),
        repository.listRounds(gameId),
      ]);
      return game && { game, rounds };
    }, [repository, gameId]),
  );
}
