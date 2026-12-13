import { GameForm } from '../components/GameForm';
import { createGame, PLAYER_COUNT } from '../domain/newGame';
import type { Repository } from '../storage/repository';

export function NewGame({ repository }: { repository: Repository }) {
  async function start(names: string[]) {
    const game = createGame(names);
    await repository.saveGame(game);
    // Replace, so Back from the game goes to the list and not to this form.
    window.location.replace(`#/game/${game.id}`);
  }

  return (
    <main>
      <a href="#/">Games</a>
      <h1>New game</h1>
      <GameForm
        initialNames={Array<string>(PLAYER_COUNT).fill('')}
        submitLabel="Start game"
        onSubmit={start}
      />
    </main>
  );
}
