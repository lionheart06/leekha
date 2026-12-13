import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { App } from '../App';
import { createGame } from '../domain/newGame';
import { openLocalStorageRepository } from '../storage/localStorage';

const repo = () => openLocalStorageRepository(localStorage);

/** Opens a game of Ann, Bo and Cy with the given rounds already played. */
async function openGame(...scores: number[][]) {
  const game = createGame(['Ann', 'Bo', 'Cy'], 101, 1000);
  await repo().saveGame(game);
  for (const [i, points] of scores.entries()) {
    const entries = game.players.map((p, j) => ({
      playerId: p.id,
      points: points[j]!,
      isRemainderAssigned: false,
    }));
    await repo().saveRound({ id: `r${i}`, gameId: game.id, roundNumber: i + 1, entries }, game);
  }
  window.location.hash = `#/game/${game.id}`;
  const open = async () => ({ ...repo(), isFallback: false });
  render(<App open={open} />);
  await screen.findByRole('table');
  return { game, user: userEvent.setup() };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const score = (name: string) => screen.getByRole('textbox', { name });
const banner = () => screen.queryByRole('region', { name: 'Game over' });
const total = (column: number) =>
  within(screen.getByRole('table')).getByRole('row', { name: /^Total/ }).children[column]!;

const nearlyBust = [
  [36, 0, 0],
  [36, 0, 0],
];
const bust = [...nearlyBust, [36, 0, 0]];

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
});

describe('editing a round', () => {
  test('recalculates the totals and saves the change', async () => {
    const { game, user } = await openGame([13, 10, 13], [36, 0, 0]);
    await user.click(button('Edit round 1'));
    expect(score('Ann')).toHaveValue('13');
    await user.clear(score('Ann'));
    await user.click(button('Rest to Ann'));
    await user.clear(score('Bo'));
    await user.type(score('Bo'), '20');
    await user.click(button('Save changes'));

    expect(await screen.findByRole('button', { name: 'Save round 3' })).toBeInTheDocument();
    expect(total(1)).toHaveTextContent('39');
    expect(total(2)).toHaveTextContent('20');
    const rounds = await repo().listRounds(game.id);
    expect(rounds).toHaveLength(2);
    expect(rounds[0]!.entries.map((e) => e.points)).toEqual([3, 20, 13]);
  });

  test('can be cancelled, keeping the half-entered new round', async () => {
    const { user } = await openGame([13, 10, 13]);
    await user.type(score('Ann'), '7');
    await user.click(button('Edit round 1'));
    await user.clear(score('Ann'));
    await user.click(button('Cancel'));
    expect(score('Ann')).toHaveValue('7');
    expect(total(1)).toHaveTextContent('13');
  });
});

describe('going bust', () => {
  test('shows standings, lowest first, and marks the bust player', async () => {
    const { user } = await openGame(...nearlyBust);
    expect(banner()).not.toBeInTheDocument();
    await user.type(score('Ann'), '36');
    await user.click(button('Save round 3'));

    const region = await screen.findByRole('region', { name: 'Game over' });
    expect(within(region).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Bo: 0 (leads)',
      'Cy: 0 (leads)',
      'Ann: 108 (bust)',
    ]);
    expect(total(1)).toHaveClass('bust');
    expect(total(2)).not.toHaveClass('bust');
  });

  test('goes away when an edit fixes the mistake', async () => {
    const { user } = await openGame(...bust);
    await user.click(button('Edit round 3'));
    await user.clear(score('Ann'));
    await user.type(score('Bo'), '36');
    await user.click(button('Save changes'));
    await screen.findByRole('button', { name: 'Save round 4' });
    expect(banner()).not.toBeInTheDocument();
  });

  test('stays hidden after Continue Playing', async () => {
    const { game, user } = await openGame(...bust);
    await user.click(button('Continue Playing'));
    await screen.findByRole('button', { name: 'Save round 4' });
    expect(banner()).not.toBeInTheDocument();
    expect(await repo().getGame(game.id)).toMatchObject({
      status: 'active',
      bustAcknowledged: true,
    });
  });

  test('Rematch finishes this game and starts one with the same players', async () => {
    const { game, user } = await openGame(...bust);
    await user.click(button('Rematch (same players)'));
    expect(await screen.findByRole('button', { name: 'Save round 1' })).toBeInTheDocument();
    const games = await repo().listGames();
    expect(games).toHaveLength(2);
    expect(games[0]!.players.map((p) => p.name)).toEqual(['Ann', 'Bo', 'Cy']);
    expect((await repo().getGame(game.id))!.status).toBe('finished');
  });

  test('New game finishes this one and opens setup', async () => {
    const { game, user } = await openGame(...bust);
    await user.click(button('Start new game'));
    expect(await screen.findByRole('button', { name: 'Start game' })).toBeInTheDocument();
    expect((await repo().getGame(game.id))!.status).toBe('finished');
  });

  test('a finished game keeps its standings and can be corrected', async () => {
    const { game, user } = await openGame(...bust);
    await user.click(button('Start new game'));
    await screen.findByRole('button', { name: 'Start game' });
    window.location.hash = `#/game/${game.id}`;

    await screen.findByRole('region', { name: 'Game over' });
    expect(screen.queryByRole('button', { name: 'Continue Playing' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    await user.click(button('Edit round 3'));
    await user.clear(score('Ann'));
    await user.click(button('Save changes'));
    await user.click(button('Save anyway'));
    expect(await screen.findByRole('button', { name: 'Save round 4' })).toBeInTheDocument();
  });
});

describe('game settings', () => {
  test('renames players and changes the target, updating the banner', async () => {
    const { user } = await openGame(...bust);
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    const name = await screen.findByLabelText('Player 1');
    expect(screen.queryByRole('button', { name: '4 players' })).not.toBeInTheDocument();
    await user.clear(name);
    await user.type(name, 'Al');
    await user.click(button('151'));
    await user.click(button('Save settings'));

    expect(await screen.findByRole('columnheader', { name: 'Al' })).toBeInTheDocument();
    expect(screen.getByText('Playing to 151')).toBeInTheDocument();
    expect(banner()).not.toBeInTheDocument();
  });

  test('can add a player before the first round', async () => {
    const { user } = await openGame();
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.click(await screen.findByRole('button', { name: '4 players' }));
    await user.type(screen.getByLabelText('Player 4'), 'Di');
    await user.click(button('Save settings'));
    expect(await screen.findByRole('columnheader', { name: 'Di' })).toBeInTheDocument();
  });
});
