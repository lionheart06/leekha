import { useSyncExternalStore } from 'react';

export type Route = { screen: 'games' } | { screen: 'new' } | { screen: 'game' | 'settings'; id: string };

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The screen lives in the URL hash, so reload and the back button both work. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  if (hash === '#/new') return { screen: 'new' };
  const [, id, settings] = /^#\/game\/([^/]+)(\/settings)?$/.exec(hash) ?? [];
  return id ? { screen: settings ? 'settings' : 'game', id } : { screen: 'games' };
}
