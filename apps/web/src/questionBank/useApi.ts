import { useCallback, useEffect, useState } from 'react';
import type { RequestError, Result } from '../api/request.ts';

export type Loadable<T> = { kind: 'loading' } | { kind: 'ok'; data: T } | { kind: 'error'; error: RequestError };

/**
 * Run `load` once per `key` (a string naming what it loads); `reload` runs it again. Results of
 * superseded loads are dropped; the previous data stays shown while a new load runs.
 */
export function useApi<T>(load: () => Promise<Result<T>>, key = ''): { state: Loadable<T>; reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ kind: 'loading' });
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    let active = true;
    void load().then((result) => {
      if (active) setState(result.ok ? { kind: 'ok', data: result.data } : { kind: 'error', error: result.error });
    });
    return () => {
      active = false;
    };
    // `load` is a new closure each render; `key` says when it loads something else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, generation]);
  const reload = useCallback(() => setGeneration((g) => g + 1), []);
  return { state, reload };
}

/** The data when loaded, else undefined. */
export const dataOf = <T,>(state: Loadable<T>): T | undefined => (state.kind === 'ok' ? state.data : undefined);
