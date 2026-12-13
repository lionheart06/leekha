import { openIndexedDbRepository } from './indexedDb';
import { openLocalStorageRepository } from './localStorage';
import type { Repository } from './repository';

export type OpenedRepository = Repository & { isFallback: boolean };

export async function openRepository(): Promise<OpenedRepository> {
  // Asks the browser not to clear saved games when space runs low. Best effort.
  navigator.storage?.persist?.().catch(() => {});
  try {
    return { ...(await openIndexedDbRepository()), isFallback: false };
  } catch (error) {
    console.warn('IndexedDB is unavailable, using localStorage', error);
    return { ...openLocalStorageRepository(window.localStorage), isFallback: true };
  }
}
