import { useState, type FormEvent } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../domain/newGame';

const COUNTS = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);
const TARGETS = [101, 151];

type Props = {
  initialNames?: string[];
  initialTarget?: number;
  countLocked?: boolean;
  submitLabel: string;
  /** Rejects if the game could not be saved. */
  onSubmit: (names: string[], targetScore: number) => Promise<void>;
};

export function GameForm(props: Props) {
  const [count, setCount] = useState(props.initialNames?.length ?? 4);
  const [names, setNames] = useState(() =>
    Array.from({ length: MAX_PLAYERS }, (_, i) => props.initialNames?.[i] ?? ''),
  );
  const [target, setTarget] = useState(String(props.initialTarget ?? 101));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const validTarget = Number.isInteger(Number(target)) && Number(target) > 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!validTarget || saving) return;
    setSaving(true);
    try {
      await props.onSubmit(names.slice(0, count), Number(target));
    } catch (error) {
      console.error(error);
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <legend>Players</legend>
        {!props.countLocked && (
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
        )}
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
        {props.submitLabel}
      </button>
    </form>
  );
}
