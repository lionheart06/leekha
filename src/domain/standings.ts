import type { Game, Player, Round, Totals } from './types';

/** Totals after each round, in round order. */
export function runningTotals(players: Player[], rounds: Round[]): Totals[] {
  let totals: Totals = Object.fromEntries(players.map((p) => [p.id, 0]));
  return [...rounds]
    .sort((a, b) => a.roundNumber - b.roundNumber)
    .map((round) => {
      totals = { ...totals };
      for (const { playerId, points } of round.entries) {
        if (playerId in totals) totals[playerId]! += points;
      }
      return totals;
    });
}

export function totalScores(players: Player[], rounds: Round[]): Totals {
  return runningTotals(players, rounds).at(-1) ?? Object.fromEntries(players.map((p) => [p.id, 0]));
}

export function bustPlayerIds(totals: Totals, targetScore: number): string[] {
  return Object.keys(totals).filter((id) => totals[id]! >= targetScore);
}

/** Lowest total leads; ties share the lead. */
export function leaderIds(totals: Totals): string[] {
  const lowest = Math.min(...Object.values(totals));
  return Object.keys(totals).filter((id) => totals[id] === lowest);
}

export function shouldShowBustBanner(game: Game, totals: Totals): boolean {
  return (
    game.status === 'active' &&
    !game.bustAcknowledged &&
    bustPlayerIds(totals, game.targetScore).length > 0
  );
}

export function continuePlaying(game: Game): Game {
  return { ...game, bustAcknowledged: true };
}

export function finishGame(game: Game): Game {
  return { ...game, status: 'finished' };
}

export function canChangePlayerCount(rounds: Round[]): boolean {
  return rounds.length === 0;
}

/**
 * Once no one is bust (after an edit or a new target), a finished game reopens
 * and "Continue Playing" is forgotten, so that a later bust is announced.
 */
export function afterScoreChange(game: Game, totals: Totals): Game {
  if (bustPlayerIds(totals, game.targetScore).length > 0) return game;
  return { ...game, status: 'active', bustAcknowledged: false };
}
