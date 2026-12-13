import { useCallback, useState } from 'react';
import { RoundComposer } from '../components/RoundComposer';
import { ScoreTable } from '../components/ScoreTable';
import { newId } from '../domain/id';
import type { Entry, Game, Round } from '../domain/types';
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

  return (
    <main>
      <a href="#/">Games</a>
      {loaded.state === 'failed' && <LoadError />}
      {loaded.state === 'ready' && !loaded.value && <p>Game not found.</p>}
      {loaded.state === 'ready' && loaded.value && (
        <Board key={gameId} repository={repository} {...loaded.value} />
      )}
    </main>
  );
}

function Board(props: { repository: Repository; game: Game; rounds: Round[] }) {
  const [game, setGame] = useState(props.game);
  const [rounds, setRounds] = useState(props.rounds);
  const roundNumber = (rounds.at(-1)?.roundNumber ?? 0) + 1;

  async function addRound(entries: Entry[]) {
    const round: Round = { id: newId(), gameId: game.id, roundNumber, entries };
    const updated = { ...game, updatedAt: Date.now() };
    await props.repository.saveRound(round, updated);
    setGame(updated);
    setRounds([...rounds, round]);
  }

  return (
    <>
      <p>Playing to {game.targetScore}</p>
      <ScoreTable players={game.players} rounds={rounds} />
      {game.status === 'active' && (
        <RoundComposer
          players={game.players}
          poolTotal={game.poolTotal}
          roundNumber={roundNumber}
          onSave={addRound}
        />
      )}
    </>
  );
}
