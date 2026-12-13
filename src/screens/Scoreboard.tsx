import { useCallback } from 'react';
import { totalScores } from '../domain/standings';
import type { Repository } from '../storage/repository';
import { useLoaded } from '../useLoaded';
import { LoadError } from './LoadError';

export function Scoreboard({ repository, gameId }: { repository: Repository; gameId: string }) {
  const loaded = useLoaded(
    useCallback(async () => {
      const [game, rounds] = await Promise.all([
        repository.getGame(gameId),
        repository.listRounds(gameId),
      ]);
      return game && { game, rounds };
    }, [repository, gameId]),
  );

  if (loaded.state === 'loading') return null;
  const data = loaded.state === 'ready' ? loaded.value : undefined;
  const totals = data && totalScores(data.game.players, data.rounds);

  return (
    <main>
      <a href="#/">Games</a>
      {loaded.state === 'failed' && <LoadError />}
      {loaded.state === 'ready' && !data && <p>Game not found.</p>}
      {data && totals && (
        <>
          <p>Playing to {data.game.targetScore}</p>
          <table>
            <thead>
              <tr>
                <td />
                {data.game.players.map((p) => (
                  <th key={p.id} scope="col">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Total</th>
                {data.game.players.map((p) => (
                  <td key={p.id}>{totals[p.id]}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
