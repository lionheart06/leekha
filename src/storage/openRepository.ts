import { openIndexedDbRepository } from './indexedDb';
import { openLocalStorageRepository } from './localStorage';
import type { Repository } from './repository';

export type OpenedRepository = Repository & { isFallback: boolean };

export async function openRepository(): Promise<OpenedRepository> {
  try {
    return { ...(await openIndexedDbRepository()), isFallback: false };
  } catch (error) {
    console.warn('IndexedDB is unavailable, using localStorage', error);
    return { ...openLocalStorageRepository(window.localStorage), isFallback: true };
  }
}
