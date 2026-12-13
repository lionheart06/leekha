import { bustPlayerIds, runningTotals, totalScores } from '../domain/standings';
import type { Player, Round } from '../domain/types';

type Props = {
  players: Player[];
  rounds: Round[];
  targetScore: number;
  onEdit: (round: Round) => void;
};

/** Totals stay pinned at the top while the rounds scroll. */
export function ScoreTable({ players, rounds, targetScore, onEdit }: Props) {
  const totals = totalScores(players, rounds);
  const history = runningTotals(players, rounds);
  const bust = bustPlayerIds(totals, targetScore);

  return (
    <table>
      <thead>
        <tr>
          <th scope="col" className="round">
            <span className="visually-hidden">Round</span>
          </th>
          {players.map((p) => (
            <th key={p.id} scope="col">
              {p.name}
            </th>
          ))}
        </tr>
        <tr className="totals">
          <th scope="row">Total</th>
          {players.map((p) => (
            <td key={p.id} className={bust.includes(p.id) ? 'bust' : undefined}>
              {totals[p.id]}
            </td>
          ))}
        </tr>
      </thead>
      <tbody>
        {rounds.map((round, i) => (
          <tr key={round.id}>
            <th scope="row">
              <button
                className="edit"
                aria-label={`Edit round ${round.roundNumber}`}
                onClick={() => onEdit(round)}
              >
                {round.roundNumber}
              </button>
            </th>
            {players.map((p) => (
              <td key={p.id}>
                <span>{history[i]![p.id]}</span>
                <span className="delta">
                  +{round.entries.find((e) => e.playerId === p.id)?.points ?? 0}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
