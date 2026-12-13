import { useState, type FormEvent } from 'react';
import { createGame, MAX_PLAYERS, MIN_PLAYERS } from '../domain/newGame';
import type { Repository } from '../storage/repository';

const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);
const TARGETS = [101, 151];

export function NewGame({ repository }: { repository: Repository }) {
  const [count, setCount] = useState(4);
  const [names, setNames] = useState<string[]>(Array(MAX_PLAYERS).fill(''));
  const [target, setTarget] = useState('101');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const validTarget = Number.isInteger(Number(target)) && Number(target) > 0;

  async function start(event: FormEvent) {
    event.preventDefault();
    if (!validTarget || saving) return;
    setSaving(true);
    try {
      const game = createGame(names.slice(0, count), Number(target));
      await repository.saveGame(game);
      // Replace, so Back from the game goes to the list and not to this form.
      window.location.replace(`#/game/${game.id}`);
    } catch (error) {
      console.error(error);
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <main>
      <a href="#/">Games</a>
      <h1>New game</h1>
      <form onSubmit={start}>
        <fieldset>
          <legend>Players</legend>
          <div className="choices">
            {COUNTS.map((n) => (
              <button
                type="button"
                key={n}
                aria-label={`${n} players`}
                aria-pressed={n === count}
                onClick={() => setCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
          {names.slice(0, count).map((name, i) => (
            <label key={i}>
              Player {i + 1}
              <input
                value={name}
                maxLength={20}
                autoComplete="off"
                autoCapitalize="words"
                onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
              />
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Bust limit</legend>
          <div className="choices">
            {TARGETS.map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={target === String(t)}
                onClick={() => setTarget(String(t))}
              >
                {t}
              </button>
            ))}
          </div>
          <label>
            Target score
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
        </fieldset>
        {failed && <p role="alert">The game could not be saved. Try again.</p>}
        <button className="primary" type="submit" disabled={!validTarget || saving}>
          Start game
        </button>
      </form>
    </main>
  );
}
