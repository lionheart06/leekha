import { GameForm } from '../components/GameForm';
import { updateSettings } from '../domain/settings';
import { canChangePlayerCount } from '../domain/standings';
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
      <h1>Game settings</h1>
      {loaded.state === 'failed' && <LoadError />}
      {loaded.state === 'ready' && !data && <p>Game not found.</p>}
      {data && (
        <GameForm
          initialNames={data.game.players.map((p) => p.name)}
          initialTarget={data.game.targetScore}
          countLocked={!canChangePlayerCount(data.rounds)}
          submitLabel="Save settings"
          onSubmit={async (names, targetScore) => {
            await repository.saveGame(updateSettings(data.game, data.rounds, names, targetScore));
            window.location.replace(`#/game/${gameId}`);
          }}
        />
      )}
    </main>
  );
}
