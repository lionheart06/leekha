import { useCallback } from 'react';
import { GamesList } from './screens/GamesList';
import { LoadError } from './screens/LoadError';
import { NewGame } from './screens/NewGame';
import { Scoreboard } from './screens/Scoreboard';
import { Settings } from './screens/Settings';
import { openRepository, type OpenedRepository } from './storage/openRepository';
import { useLoaded } from './useLoaded';
import { useRoute } from './useRoute';

export function App({ open = openRepository }: { open?: () => Promise<OpenedRepository> }) {
  const opened = useLoaded(useCallback(() => open(), [open]));
  const route = useRoute();

  if (opened.state === 'loading') return null;
  if (opened.state === 'failed') return <LoadError />;
  const repository = opened.value;

  return (
    <>
      {repository.isFallback && (
        <p role="status" className="notice">
          Using backup storage. Games saved earlier may not appear. Reopen the app to try again.
        </p>
      )}
      {route.screen === 'games' && <GamesList repository={repository} />}
      {route.screen === 'new' && <NewGame repository={repository} />}
      {route.screen === 'game' && <Scoreboard repository={repository} gameId={route.id} />}
      {route.screen === 'settings' && <Settings repository={repository} gameId={route.id} />}
    </>
  );
}
