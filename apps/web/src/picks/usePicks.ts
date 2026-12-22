import type { PicksView } from '@interview-prep/shared';
import { useCallback, useEffect, useState } from 'react';
import type { RequestError, Result } from '../api/request.ts';
import type { Loadable } from '../api/useApi.ts';
import { getPicks, refreshPicks, setNotToday } from './api.ts';

export interface PicksState {
  state: Loadable<PicksView>;
  /** A failed Not today or Try again; the picks stay shown. */
  actionError: RequestError | null;
  busy: boolean;
  notToday: (key: string) => void;
  retry: () => void;
}

/** The picks: loaded at once, then worded when the saved ones are out of date (D-191). */
export function usePicks(): PicksState {
  const [state, setState] = useState<Loadable<PicksView>>({ kind: 'loading' });
  const [actionError, setActionError] = useState<RequestError | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const show = (result: Result<PicksView>) => {
      if (active) setState(result.ok ? { kind: 'ok', data: result.data } : { kind: 'error', error: result.error });
      return result;
    };
    void getPicks().then(show).then((loaded) => {
      if (!active || !loaded.ok || loaded.data.wording !== 'pending') return;
      // A refresh that fails keeps the plain reasons, with the failure as the note.
      void refreshPicks().then((worded) => show(worded.ok ? worded : { ok: true, data: { ...loaded.data, wording: 'template', failure: worded.error.message } }));
    });
    return () => {
      active = false;
    };
  }, []);

  const act = useCallback((run: () => Promise<Result<PicksView>>) => {
    setBusy(true);
    setActionError(null);
    void run().then((result) => {
      setBusy(false);
      if (result.ok) setState({ kind: 'ok', data: result.data });
      else setActionError(result.error);
    });
  }, []);

  return {
    state, actionError, busy,
    notToday: useCallback((key: string) => act(() => setNotToday(key)), [act]),
    retry: useCallback(() => act(() => refreshPicks(true)), [act]),
  };
}
