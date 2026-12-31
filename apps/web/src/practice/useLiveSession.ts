import type { SessionView, TurnEvent } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { endSession, getSession, pauseSession, resumeSession, setRoundPhase, streamTurn } from './api.ts';

const POLL_MS = 1000;

export interface LiveState {
  view: SessionView | undefined;
  /** When `view` arrived (for the local clock). */
  viewAt: number;
  loadError: string;
  /** The interviewer's words so far in the running turn; null when no turn streams. */
  streaming: string | null;
  /** The answer just sent, shown until the session view includes it. */
  sentAnswer: string;
  error: string;
}

/** The session waits for an interviewer turn that nobody is running. */
export const canStart = (v: SessionView) => v.status === 'active' && v.phase === 'interviewer' && !v.busy && !v.paused && v.failure === null;

/** One live session in the browser: view, streaming turns, pause, end, reload recovery (FR-012 to FR-024). */
export function useLiveSession(id: string) {
  const [state, setState] = useState<LiveState>({ view: undefined, viewAt: 0, loadError: '', streaming: null, sentAnswer: '', error: '' });
  const turning = useRef(false);
  const [pollTick, setPollTick] = useState(0);
  const setView = useCallback((view: SessionView) => setState((s) => ({ ...s, view, viewAt: Date.now() })), []);

  const onEvent = useCallback((event: TurnEvent) => {
    if (event.type === 'text') return setState((s) => ({ ...s, streaming: (s.streaming ?? '') + event.text }));
    setState((s) => ({ ...s, view: event.session, viewAt: Date.now(), streaming: null, sentAnswer: '' }));
  }, []);

  const runTurn = useCallback(async (answer?: string, recording?: string, startMs?: number): Promise<boolean> => {
    if (turning.current) return false;
    turning.current = true;
    setState((s) => ({ ...s, streaming: '', sentAnswer: answer ?? '', error: '' }));
    let ended = false;
    const result = await streamTurn(id, answer, (event) => {
      if (event.type !== 'text') ended = true;
      onEvent(event);
    }, recording, startMs);
    turning.current = false;
    if (result.ok && ended) return true;
    // A refused request, or a stream that closed without done or failure: stop showing a reply, re-read.
    setState((s) => ({ ...s, streaming: null, sentAnswer: '', error: result.ok ? s.error : result.error.message }));
    const fresh = await getSession(id);
    if (fresh.ok) setView(fresh.data);
    return result.ok;
  }, [id, onEvent, setView]);

  const applyLoaded = useCallback((result: Awaited<ReturnType<typeof getSession>>) => {
    if (!result.ok) return setState((s) => ({ ...s, loadError: result.error.message }));
    setView(result.data);
    if (canStart(result.data)) void runTurn();
  }, [runTurn, setView]);

  useEffect(() => {
    let active = true;
    void getSession(id).then((result) => active && applyLoaded(result));
    return () => {
      active = false;
    };
  }, [id, applyLoaded]);

  // A reply that kept running on the server while this page was away: re-read until it is done (D-080).
  const waiting = state.view?.busy === true && state.streaming === null;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => void getSession(id).then((result) => {
      // A failed read keeps polling; the reply is still running on the server.
      if (result.ok) applyLoaded(result);
      else setPollTick((n) => n + 1);
    }), POLL_MS);
    return () => clearTimeout(timer);
  }, [waiting, state.view, pollTick, id, applyLoaded]);

  const act = useCallback(async (call: (id: string) => ReturnType<typeof pauseSession>) => {
    const result = await call(id);
    if (result.ok) setView(result.data);
    else setState((s) => ({ ...s, error: result.error.message }));
    return result.ok;
  }, [id, setView]);

  return {
    state,
    send: (answer: string, recording?: string, startMs?: number) => runTurn(answer, recording, startMs),
    retry: () => runTurn(),
    pause: () => act(pauseSession),
    resume: () => act(resumeSession),
    end: () => act(endSession),
    setPhase: (phase: string) => act((id) => setRoundPhase(id, phase)),
    /** A view a round's own call returned (a run, a hint, a nudge; 021). */
    setView,
    /** Show a round call's error like other session errors (021). */
    setError: (error: string) => setState((s) => ({ ...s, error })),
  };
}
