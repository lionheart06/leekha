import { useSyncExternalStore } from 'react';

export type Route = { screen: 'games' } | { screen: 'new' } | { screen: 'game'; id: string };

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The screen lives in the URL hash, so reload and the back button both work. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  if (hash === '#/new') return { screen: 'new' };
  const id = /^#\/game\/(.+)$/.exec(hash)?.[1];
  return id ? { screen: 'game', id } : { screen: 'games' };
}
