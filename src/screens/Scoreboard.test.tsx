import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { App } from '../App';
import { createGame } from '../domain/newGame';
import { finishGame } from '../domain/standings';
import type { Game } from '../domain/types';
import { openLocalStorageRepository } from '../storage/localStorage';
import type { OpenedRepository } from '../storage/openRepository';

const repo = () => openLocalStorageRepository(localStorage);

async function openGame(overrides: Partial<OpenedRepository> = {}, game?: Game) {
  const saved = game ?? createGame(['Ann', 'Bo', 'Cy', 'Di'], 1000);
  await repo().saveGame(saved);
  window.location.hash = `#/game/${saved.id}`;
  const repository = { ...repo(), isFallback: false, ...overrides };
  const open = async () => repository;
  render(<App open={open} />);
  await screen.findByRole('table');
  return { game: saved, user: userEvent.setup() };
}

const score = (name: string) => screen.getByRole('textbox', { name });
const button = (name: string) => screen.getByRole('button', { name });
/** Each table row as the text of its cells. */
const rows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .map((row) => [...row.children].map((cell) => cell.textContent));

async function enter(user: ReturnType<typeof userEvent.setup>, ...points: string[]) {
  for (const [i, name] of ['Ann', 'Bo', 'Cy'].entries()) {
    if (points[i]) await user.type(score(name), points[i]);
  }
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
});

describe('round entry', () => {
  test('counts the pool as scores are typed', async () => {
    const { user } = await openGame();
    expect(screen.getByText('Pool: 0 / 36 allocated (Remaining: 36)')).toBeInTheDocument();
    await enter(user, '13', '10');
    expect(screen.getByText('Pool: 23 / 36 allocated (Remaining: 13)')).toBeInTheDocument();
  });

  test('takes whole numbers only', async () => {
    const { user } = await openGame();
    await user.type(score('Ann'), '-1.5x');
    expect(score('Ann')).toHaveValue('15');
  });

  test('gives the rest to one player and keeps it up to date', async () => {
    const { user } = await openGame();
    await enter(user, '13', '10');
    await user.click(button('Rest to Cy'));
    expect(score('Cy')).toHaveValue('13');
    expect(button('Rest to Cy')).toHaveAttribute('aria-pressed', 'true');
    await user.clear(score('Bo'));
    expect(score('Cy')).toHaveValue('23');
  });

  test('saves a round, shows it, and starts a fresh one', async () => {
    const { game, user } = await openGame();
    await enter(user, '13', '10', '13');
    await user.click(button('Save round 1'));

    expect(await screen.findByRole('button', { name: 'Save round 2' })).toBeInTheDocument();
    expect(rows()).toEqual([
      ['Round', 'Ann', 'Bo', 'Cy', 'Di'],
      ['Total', '13', '10', '13', '0'],
      ['1', '13+13', '10+10', '13+13', '0+0'],
    ]);
    expect(score('Ann')).toHaveValue('');
    const [round] = await repo().listRounds(game.id);
    expect(round!.entries.map((e) => e.points)).toEqual([13, 10, 13, 0]);
    expect((await repo().getGame(game.id))!.updatedAt).toBeGreaterThan(1000);
  });

  test('shows running totals down the rounds', async () => {
    const { user } = await openGame();
    await enter(user, '13', '10', '13');
    await user.click(button('Save round 1'));
    await screen.findByRole('button', { name: 'Save round 2' });
    await enter(user, '36');
    await user.click(button('Save round 2'));
    await screen.findByRole('button', { name: 'Save round 3' });

    expect(rows().slice(1)).toEqual([
      ['Total', '49', '10', '13', '0'],
      ['1', '13+13', '10+10', '13+13', '0+0'],
      ['2', '49+36', '10+0', '13+0', '0+0'],
    ]);
  });

  test('asks before saving a round that does not total 36', async () => {
    const { game, user } = await openGame();
    await enter(user, '13', '10', '11');
    await user.click(button('Save round 1'));
    expect(screen.getByRole('alert')).toHaveTextContent('Round total is 34 (2 short of 36)');
    expect(await repo().listRounds(game.id)).toEqual([]);

    await user.click(button('Save anyway'));
    expect(await screen.findByRole('button', { name: 'Save round 2' })).toBeInTheDocument();
    expect(await repo().listRounds(game.id)).toHaveLength(1);
  });

  test('asks again if a score changes after the warning', async () => {
    const { user } = await openGame();
    await enter(user, '13');
    await user.click(button('Save round 1'));
    await user.type(score('Bo'), '2');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save anyway' })).not.toBeInTheDocument();
  });

  test('locks the scores while a round is being saved', async () => {
    let finishSaving = () => {};
    const { user } = await openGame({
      saveRound: () => new Promise<void>((resolve) => (finishSaving = resolve)),
    });
    await enter(user, '36');
    await user.click(button('Save round 1'));
    expect(score('Ann')).toBeDisabled();
    expect(button('Rest to Bo')).toBeDisabled();

    finishSaving();
    expect(await screen.findByRole('button', { name: 'Save round 2' })).toBeEnabled();
    expect(score('Ann')).toBeEnabled();
  });

  test('keeps the scores when a save fails', async () => {
    const { user } = await openGame({
      saveRound: async () => {
        throw new Error('full');
      },
    });
    await enter(user, '36');
    await user.click(button('Save round 1'));
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be saved');
    expect(score('Ann')).toHaveValue('36');
    expect(rows()).toHaveLength(2);
  });

  test('is not offered for a finished game', async () => {
    await openGame({}, finishGame(createGame(['Ann', 'Bo', 'Cy', 'Di'])));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
