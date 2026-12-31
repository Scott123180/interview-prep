import { useCallback, useState } from 'react';
import { readSizes, type Sizes, type WorkspaceKind, writeSizes } from './splitter.ts';

const storage = () => (typeof window === 'undefined' ? undefined : window.localStorage);

/** The workspace sizes, kept in this browser for the next round or attempt (FR-004). */
export function useWorkspaceSizes(kind: WorkspaceKind) {
  const [sizes, setSizes] = useState<Sizes>(() => readSizes(storage(), kind));
  const set = useCallback((key: keyof Sizes, value: number) => {
    setSizes((current) => {
      const next = { ...current, [key]: value };
      writeSizes(storage(), kind, next);
      return next;
    });
  }, [kind]);
  return { sizes, setProblem: (v: number) => set('problem', v), setConsole: (v: number) => set('console', v) };
}
