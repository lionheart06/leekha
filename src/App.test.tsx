import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { App } from './App';
import { createGame } from './domain/newGame';
import { openLocalStorageRepository } from './storage/localStorage';
import type { OpenedRepository } from './storage/openRepository';

const repo = () => openLocalStorageRepository(localStorage);
function renderApp(repository: OpenedRepository = { ...repo(), isFallback: false }) {
  const open = async () => repository;
  return render(<App open={open} />);
}
const button = (name: string | RegExp) => screen.findByRole('button', { name });

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
});

test('starts with an empty games list', async () => {
  renderApp();
  expect(await screen.findByText('No games yet.')).toBeInTheDocument();
});

test('creates a 4-player game to 101 by default', async () => {
  const user = userEvent.setup();
  renderApp();
  await user.click(await button('New game'));
  expect(screen.getAllByRole('textbox')).toHaveLength(4);
  await user.type(screen.getByLabelText('Player 1'), 'Ann');
  await user.click(await button('Start game'));

  expect(await screen.findByRole('columnheader', { name: 'Ann' })).toBeInTheDocument();
  expect(screen.getByText('Playing to 101')).toBeInTheDocument();
  const [saved] = await repo().listGames();
  expect(saved!.players.map((p) => p.name)).toEqual(['Ann', 'Player 2', 'Player 3', 'Player 4']);
});

test('keeps typed names when the player count and target change', async () => {
  const user = userEvent.setup();
  renderApp();
  await user.click(await button('New game'));
  await user.type(screen.getByLabelText('Player 1'), 'Ann');
  await user.click(await button('6 players'));
  await user.click(await button('3 players'));
  expect(screen.getAllByRole('textbox')).toHaveLength(3);
  expect(screen.getByLabelText('Player 1')).toHaveValue('Ann');

  await user.click(await button('151'));
  await user.click(await button('Start game'));
  expect(await screen.findByText('Playing to 151')).toBeInTheDocument();
});

test('accepts a custom target and blocks an empty one', async () => {
  const user = userEvent.setup();
  renderApp();
  await user.click(await button('New game'));
  const target = screen.getByLabelText('Target score');
  await user.clear(target);
  expect(await button('Start game')).toBeDisabled();
  await user.type(target, '120');
  await user.click(await button('Start game'));
  expect(await screen.findByText('Playing to 120')).toBeInTheDocument();
});

test('reopens a saved game, with its totals, after a reload', async () => {
  const user = userEvent.setup();
  const game = createGame(['Ann', 'Bo', 'Cy'], 101);
  const entries = game.players.map((p, i) => ({
    playerId: p.id,
    points: [13, 10, 13][i]!,
    isRemainderAssigned: false,
  }));
  await repo().saveRound({ id: 'r1', gameId: game.id, roundNumber: 1, entries }, game);

  const first = renderApp();
  await user.click(await button(/Ann, Bo, Cy/));
  expect(await screen.findByRole('row', { name: 'Total 13 10 13' })).toBeInTheDocument();

  first.unmount();
  renderApp();
  expect(await screen.findByRole('row', { name: 'Total 13 10 13' })).toBeInTheDocument();
});

test('goes back to the games list', async () => {
  const user = userEvent.setup();
  await repo().saveGame(createGame(['Ann', 'Bo', 'Cy'], 101));
  renderApp();
  await user.click(await button(/Ann, Bo, Cy/));
  await user.click(await screen.findByRole('link', { name: 'Games' }));
  expect(await button('New game')).toBeInTheDocument();
});

test('says when a game is not found', async () => {
  window.location.hash = '#/game/nope';
  renderApp();
  expect(await screen.findByText('Game not found.')).toBeInTheDocument();
});

test('warns when backup storage is in use', async () => {
  renderApp({ ...repo(), isFallback: true });
  expect(await screen.findByRole('status')).toHaveTextContent('Using backup storage');
});

test('reports saved data that cannot be read, without erasing it', async () => {
  localStorage.setItem('leekha-tally', 'not json');
  renderApp();
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be read');
  expect(localStorage.getItem('leekha-tally')).toBe('not json');
});
