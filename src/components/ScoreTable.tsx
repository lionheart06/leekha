import { runningTotals, totalScores } from '../domain/standings';
import type { Player, Round } from '../domain/types';

/** Totals stay pinned at the top while the rounds scroll. */
export function ScoreTable({ players, rounds }: { players: Player[]; rounds: Round[] }) {
  const totals = totalScores(players, rounds);
  const history = runningTotals(players, rounds);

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
            <td key={p.id}>{totals[p.id]}</td>
          ))}
        </tr>
      </thead>
      <tbody>
        {rounds.map((round, i) => (
          <tr key={round.id}>
            <th scope="row">{round.roundNumber}</th>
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
