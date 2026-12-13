import { GameForm } from '../components/GameForm';
import { renamePlayers } from '../domain/settings';
import type { Repository } from '../storage/repository';
import { useGame } from '../useGame';
import { LoadError } from './LoadError';

export function Settings({ repository, gameId }: { repository: Repository; gameId: string }) {
  const loaded = useGame(repository, gameId);
  if (loaded.state === 'loading') return null;
  const data = loaded.state === 'ready' ? loaded.value : undefined;

  return (
    <main>
      <a href={`#/game/${gameId}`}>Back to game</a>
      <h1>Player names</h1>
      {loaded.state === 'failed' && <LoadError />}
      {loaded.state === 'ready' && !data && <p>Game not found.</p>}
      {data && (
        <GameForm
          initialNames={data.game.players.map((p) => p.name)}
          submitLabel="Save names"
          onSubmit={async (names) => {
            await repository.saveGame(renamePlayers(data.game, names));
            window.location.replace(`#/game/${gameId}`);
          }}
        />
      )}
    </main>
  );
}
