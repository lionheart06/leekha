import { openIndexedDbRepository } from './indexedDb';
import { openLocalStorageRepository } from './localStorage';
import type { Repository } from './repository';

export async function openRepository(): Promise<Repository> {
  try {
    return await openIndexedDbRepository();
  } catch (error) {
    console.warn('IndexedDB is unavailable, using localStorage', error);
    return openLocalStorageRepository(window.localStorage);
  }
}
