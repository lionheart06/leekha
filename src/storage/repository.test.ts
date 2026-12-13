import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Game, Round } from '../domain/types';
import { openIndexedDbRepository } from './indexedDb';
import { openLocalStorageRepository } from './localStorage';
import { openRepository } from './openRepository';
import type { Repository } from './repository';

const game = (id: string, updatedAt = 1): Game => ({
  id,
  createdAt: 1,
  updatedAt,
  status: 'active',
  targetScore: 101,
  poolTotal: 36,
  players: [{ id: 'a', name: 'Ann', order: 0 }],
  bustAcknowledged: false,
});

const round = (id: string, gameId: string, roundNumber: number, points = 36): Round => ({
  id,
  gameId,
  roundNumber,
  entries: [{ playerId: 'a', points, isRemainderAssigned: false }],
});

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  localStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

const backends: [string, () => Promise<Repository>][] = [
  ['IndexedDB', openIndexedDbRepository],
  ['localStorage', async () => openLocalStorageRepository(localStorage)],
];

describe.each(backends)('%s repository', (_name, open) => {
  test('starts empty', async () => {
    const repo = await open();
    expect(await repo.listGames()).toEqual([]);
    expect(await repo.getGame('missing')).toBeUndefined();
    expect(await repo.listRounds('missing')).toEqual([]);
  });

  test('keeps games and rounds after reopening', async () => {
    const first = await open();
    await first.saveGame(game('g'));
    await first.saveRound(round('r1', 'g', 1), game('g', 2));

    const second = await open();
    expect(await second.getGame('g')).toEqual(game('g', 2));
    expect(await second.listRounds('g')).toEqual([round('r1', 'g', 1)]);
  });

  test('lists the most recently updated game first', async () => {
    const repo = await open();
    await repo.saveGame(game('old', 1));
    await repo.saveGame(game('new', 3));
    await repo.saveGame(game('middle', 2));
    expect((await repo.listGames()).map((g) => g.id)).toEqual(['new', 'middle', 'old']);
  });

  test('lists only one game’s rounds, in round order', async () => {
    const repo = await open();
    await repo.saveRound(round('z', 'g', 2), game('g'));
    await repo.saveRound(round('a', 'g', 10), game('g'));
    await repo.saveRound(round('m', 'g', 1), game('g'));
    await repo.saveRound(round('x', 'other', 1), game('other'));
    expect((await repo.listRounds('g')).map((r) => r.roundNumber)).toEqual([1, 2, 10]);
  });

  test('replaces an edited round', async () => {
    const repo = await open();
    await repo.saveRound(round('r1', 'g', 1, 36), game('g'));
    await repo.saveRound(round('r1', 'g', 1, 20), game('g'));
    expect(await repo.listRounds('g')).toEqual([round('r1', 'g', 1, 20)]);
  });
});

describe('localStorage data', () => {
  test.each(['not json', '{"version":2,"games":{},"rounds":{}}'])(
    'is left untouched when it cannot be read: %s',
    async (stored) => {
      localStorage.setItem('leekha-tally', stored);
      const repo = openLocalStorageRepository(localStorage);
      await expect(repo.saveGame(game('g'))).rejects.toThrow();
      expect(localStorage.getItem('leekha-tally')).toBe(stored);
    },
  );
});

describe('openRepository', () => {
  test('asks the browser to keep the data', async () => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal('navigator', { storage: { persist } });
    await openRepository();
    expect(persist).toHaveBeenCalledOnce();
  });

  test('uses IndexedDB when it works', async () => {
    const repo = await openRepository();
    expect(repo.isFallback).toBe(false);
    await repo.saveGame(game('g'));
    expect(await (await openIndexedDbRepository()).getGame('g')).toEqual(game('g'));
    expect(localStorage.length).toBe(0);
  });

  test.each([
    ['is missing', undefined],
    ['fails to open', { open: () => { throw new Error('blocked'); } }],
  ])('falls back to localStorage when IndexedDB %s', async (_case, idb) => {
    vi.stubGlobal('indexedDB', idb);
    const repo = await openRepository();
    expect(repo.isFallback).toBe(true);
    await repo.saveGame(game('g'));
    expect(await openLocalStorageRepository(localStorage).getGame('g')).toEqual(game('g'));
  });
});
