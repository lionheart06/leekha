import { useCallback } from 'react';
import { InstallHelp } from '../pwa/InstallHelp';
import type { Repository } from '../storage/repository';
import { useLoaded } from '../useLoaded';
import { LoadError } from './LoadError';

export function GamesList({ repository }: { repository: Repository }) {
  const games = useLoaded(useCallback(() => repository.listGames(), [repository]));

  return (
    <main>
      <h1>Leekha Tally</h1>
      <button className="primary" onClick={() => (window.location.hash = '#/new')}>
        New game
      </button>
      {games.state === 'failed' && <LoadError />}
      {games.state === 'ready' && games.value.length === 0 && <p>No games yet.</p>}
      {games.state === 'ready' && (
        <ul className="games">
          {games.value.map((game) => (
            <li key={game.id}>
              <button onClick={() => (window.location.hash = `#/game/${game.id}`)}>
                <strong>{game.players.map((p) => p.name).join(', ')}</strong>
                <span>
                  {game.status === 'active' ? 'In progress' : 'Finished'} · to {game.targetScore} ·{' '}
                  {new Date(game.createdAt).toLocaleDateString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <InstallHelp />
    </main>
  );
}
