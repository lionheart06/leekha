import { useState } from 'react';
import { GameEnd } from '../components/GameEnd';
import { RoundComposer } from '../components/RoundComposer';
import { ScoreTable } from '../components/ScoreTable';
import { newId } from '../domain/id';
import { createGame } from '../domain/newGame';
import {
  afterScoreChange,
  continuePlaying,
  finishGame,
  shouldShowBustBanner,
  totalScores,
} from '../domain/standings';
import type { Entry, Game, Round } from '../domain/types';
import type { Repository } from '../storage/repository';
import { useGame } from '../useGame';
import { LoadError } from './LoadError';

export function Scoreboard({ repository, gameId }: { repository: Repository; gameId: string }) {
  const loaded = useGame(repository, gameId);
  if (loaded.state === 'loading') return null;

  return (
    <main>
      <nav>
        <a href="#/">Games</a>
        {loaded.state === 'ready' && loaded.value && (
          <>
            <a href={`#/game/${gameId}/settings`}>Settings</a>
            <a href="#/new">New game</a>
          </>
        )}
      </nav>
      {loaded.state === 'failed' && <LoadError />}
      {loaded.state === 'ready' && !loaded.value && <p>Game not found.</p>}
      {loaded.state === 'ready' && loaded.value && (
        <Board key={gameId} repository={repository} {...loaded.value} />
      )}
    </main>
  );
}

function Board(props: { repository: Repository; game: Game; rounds: Round[] }) {
  const { repository } = props;
  const [game, setGame] = useState(props.game);
  const [rounds, setRounds] = useState(props.rounds);
  const [editing, setEditing] = useState<Round>();
  const [failed, setFailed] = useState(false);
  const totals = totalScores(game.players, rounds);
  const nextNumber = (rounds.at(-1)?.roundNumber ?? 0) + 1;
  const finished = game.status === 'finished';

  /** Adds a round, or replaces the one with the same id. */
  async function saveRound(round: Round) {
    const next = rounds.some((r) => r.id === round.id)
      ? rounds.map((r) => (r.id === round.id ? round : r))
      : [...rounds, round];
    const updated = {
      ...afterScoreChange(game, totalScores(game.players, next)),
      updatedAt: Date.now(),
    };
    await repository.saveRound(round, updated);
    setGame(updated);
    setRounds(next);
  }

  async function attempt(action: () => Promise<void>) {
    setFailed(false);
    try {
      await action();
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }

  async function finish() {
    const updated = { ...finishGame(game), updatedAt: Date.now() };
    await repository.saveGame(updated);
    setGame(updated);
  }

  const keepPlaying = () =>
    attempt(async () => {
      const updated = continuePlaying(game);
      await repository.saveGame(updated);
      setGame(updated);
    });

  const rematch = () =>
    attempt(async () => {
      await finish();
      const next = createGame(
        game.players.map((p) => p.name),
        game.targetScore,
      );
      await repository.saveGame(next);
      window.location.hash = `#/game/${next.id}`;
    });

  const startNew = () =>
    attempt(async () => {
      await finish();
      window.location.hash = '#/new';
    });

  return (
    <>
      <p>Playing to {game.targetScore}</p>
      <ScoreTable
        players={game.players}
        rounds={rounds}
        targetScore={game.targetScore}
        onEdit={setEditing}
      />
      {(finished || shouldShowBustBanner(game, totals)) && (
        <GameEnd
          players={game.players}
          totals={totals}
          targetScore={game.targetScore}
          onContinue={finished ? undefined : keepPlaying}
          onRematch={rematch}
          onNewGame={startNew}
        />
      )}
      {failed && <p role="alert">That could not be saved. Try again.</p>}
      {editing && (
        <RoundComposer
          key={editing.id}
          players={game.players}
          poolTotal={game.poolTotal}
          roundNumber={editing.roundNumber}
          editing={{ entries: editing.entries, onCancel: () => setEditing(undefined) }}
          onSave={async (entries: Entry[]) => {
            await saveRound({ ...editing, entries });
            setEditing(undefined);
          }}
        />
      )}
      {!finished && (
        // Hidden rather than removed while editing, to keep what was typed.
        <div hidden={editing !== undefined}>
          <RoundComposer
            players={game.players}
            poolTotal={game.poolTotal}
            roundNumber={nextNumber}
            onSave={(entries) =>
              saveRound({ id: newId(), gameId: game.id, roundNumber: nextNumber, entries })
            }
          />
        </div>
      )}
    </>
  );
}
