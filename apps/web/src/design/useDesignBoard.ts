import type { DesignSaveRequest, SceneElement } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { saveDesign } from './api.ts';

export const BOARD_SAVE_DELAY_MS = 800;

export interface DesignBoard {
  /** "", "Saving…", "Saved", or the error message of the last save. */
  status: string;
  failed: boolean;
  /** The diagram as the interviewer reads it, from the last save. */
  diagram: string;
  changeScene: (elements: readonly SceneElement[]) => void;
  changeNotes: (text: string) => void;
  /** Save what is pending now; sending an answer waits for this (D-325). */
  flush: () => Promise<void>;
}

/** The scene and notes of a design round, saved together about a second after the last change (FR-008, FR-016). */
export function useDesignBoard(id: string, initialDiagram: string): DesignBoard {
  const [status, setStatus] = useState({ text: '', failed: false });
  const [diagram, setDiagram] = useState(initialDiagram);
  const pending = useRef<DesignSaveRequest>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // One save at a time, in order: a slow earlier save must never land after a later one.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const body = pending.current;
    if (body.scene === undefined && body.notes === undefined) return queue.current;
    pending.current = {};
    setStatus({ text: 'Saving…', failed: false });
    queue.current = queue.current.then(async () => {
      const result = await saveDesign(id, body);
      if (result.ok) setDiagram(result.data.diagram);
      // A failed save keeps its changes pending (newer ones win) so the next save or flush retries them.
      else pending.current = { ...body, ...pending.current };
      setStatus(result.ok ? { text: 'Saved', failed: false } : { text: result.error.message, failed: true });
    });
    return queue.current;
  }, [id]);

  useEffect(() => () => void flush(), [flush]);

  const schedule = useCallback((change: DesignSaveRequest) => {
    pending.current = { ...pending.current, ...change };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), BOARD_SAVE_DELAY_MS);
  }, [flush]);

  return {
    status: status.text,
    failed: status.failed,
    diagram,
    changeScene: useCallback((elements) => schedule({ scene: { elements: elements.filter((e) => e.isDeleted !== true) } }), [schedule]),
    changeNotes: useCallback((notes) => schedule({ notes }), [schedule]),
    flush,
  };
}
