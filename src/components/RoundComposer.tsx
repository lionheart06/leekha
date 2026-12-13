import { useState, type FormEvent } from 'react';
import { assignRest, emptyEntries, poolStatus, poolWarning, setPoints } from '../domain/round';
import type { Entry, Player } from '../domain/types';

type Props = {
  players: Player[];
  poolTotal: number;
  roundNumber: number;
  /** Set when correcting a saved round. */
  editing?: { entries: Entry[]; onCancel: () => void };
  /** Rejects if the round could not be saved. */
  onSave: (entries: Entry[]) => Promise<void>;
};

export function RoundComposer({ players, poolTotal, roundNumber, editing, onSave }: Props) {
  const [entries, setEntries] = useState(() => editing?.entries ?? emptyEntries(players));
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const { allocated, remaining, isBalanced } = poolStatus(entries, poolTotal);

  function change(next: Entry[]) {
    setEntries(next);
    setConfirming(false);
    setFailed(false);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!isBalanced && !confirming) {
      setConfirming(true);
      return;
    }
    setSaving(true);
    try {
      await onSave(entries);
      change(emptyEntries(players));
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <form className="composer" onSubmit={save}>
      <h2>{editing ? `Edit round ${roundNumber}` : `Round ${roundNumber}`}</h2>
      <p aria-live="polite">
        Pool: {allocated} / {poolTotal} allocated (Remaining: {remaining})
      </p>
      {/* Locked while saving, as the form is cleared once the save finishes. */}
      <fieldset className="entries" disabled={saving}>
        {players.map((player) => {
          const entry = entries.find((e) => e.playerId === player.id)!;
          return (
            <div className="entry" key={player.id}>
              <span className="name" aria-hidden="true">
                {player.name}
              </span>
              {/* Zero shows as a placeholder, so there is nothing to delete before typing. */}
              <input
                aria-label={player.name}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={entry.points || entry.isRemainderAssigned ? entry.points : ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                  change(setPoints(entries, player.id, Number(digits), poolTotal));
                }}
              />
              <button
                type="button"
                aria-label={`Rest to ${player.name}`}
                aria-pressed={entry.isRemainderAssigned}
                onClick={() => change(assignRest(entries, player.id, poolTotal))}
              >
                Rest
              </button>
            </div>
          );
        })}
      </fieldset>
      {confirming && <p role="alert">{poolWarning(entries, poolTotal)}</p>}
      {failed && <p role="alert">The round could not be saved. Try again.</p>}
      <button className="primary" type="submit" disabled={saving}>
        {confirming ? 'Save anyway' : editing ? 'Save changes' : `Save round ${roundNumber}`}
      </button>
      {editing && (
        <button type="button" className="cancel" onClick={editing.onCancel}>
          Cancel
        </button>
      )}
    </form>
  );
}
