import { useState, type FormEvent } from 'react';

type Props = {
  initialNames: string[];
  submitLabel: string;
  /** Rejects if the game could not be saved. */
  onSubmit: (names: string[]) => Promise<void>;
};

export function GameForm(props: Props) {
  const [names, setNames] = useState(props.initialNames);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await props.onSubmit(names);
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
        {names.map((name, i) => (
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
      {failed && <p role="alert">The game could not be saved. Try again.</p>}
      <button className="primary" type="submit" disabled={saving}>
        {props.submitLabel}
      </button>
    </form>
  );
}
