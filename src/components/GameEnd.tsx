import { bustPlayerIds, leaderIds } from '../domain/standings';
import type { Player, Totals } from '../domain/types';

type Props = {
  players: Player[];
  totals: Totals;
  targetScore: number;
  /** Absent once the game is finished. */
  onContinue?: () => void;
  onRematch: () => void;
  onNewGame: () => void;
};

export function GameEnd({ players, totals, targetScore, ...actions }: Props) {
  const bust = bustPlayerIds(totals, targetScore);
  const leaders = leaderIds(totals);
  const standings = [...players].sort((a, b) => totals[a.id]! - totals[b.id]!);

  return (
    <section className="game-end" aria-labelledby="game-end-title">
      <h2 id="game-end-title">Game over</h2>
      <ol>
        {standings.map((p) => (
          <li key={p.id}>
            {p.name}: {totals[p.id]}
            {leaders.includes(p.id) && ' (leads)'}
            {bust.includes(p.id) && ' (bust)'}
          </li>
        ))}
      </ol>
      {actions.onContinue && <button onClick={actions.onContinue}>Continue Playing</button>}
      <button onClick={actions.onRematch}>Rematch (same players)</button>
      <button onClick={actions.onNewGame}>Start new game</button>
    </section>
  );
}
