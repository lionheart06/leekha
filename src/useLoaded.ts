import { useEffect, useState } from 'react';

export type Loaded<T> = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; value: T };

/** `load` must be stable between renders (useCallback or module level). */
export function useLoaded<T>(load: () => Promise<T>): Loaded<T> {
  const [result, setResult] = useState<{ load: () => Promise<T>; loaded: Loaded<T> }>();

  useEffect(() => {
    let current = true;
    const done = (loaded: Loaded<T>) => {
      if (current) setResult({ load, loaded });
    };
    load().then(
      (value) => done({ state: 'ready', value }),
      (error) => {
        console.error(error);
        done({ state: 'failed' });
      },
    );
    return () => {
      current = false;
    };
  }, [load]);

  return result?.load === load ? result.loaded : { state: 'loading' };
}
