import type { AnswerBy } from '@interview-prep/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Transcriber } from './api.ts';
import { type ActiveRecording, MicError, type RecordingResult, useRecorder } from './recorder.ts';
import { createSilenceDetector } from './silence.ts';
import { initialVoiceState, MAX_RECORDING_MS, MIN_RECORDING_MS, pressAction, releaseAction, type VoiceEvent, voiceReducer, type VoiceState } from './voiceState.ts';

export const NOTHING_HEARD = 'Nothing was heard. Try again.';
/** The live screen shows one input per mode (026, D-420): a microphone problem points to the mode choice. */
export const OR_TYPE = 'Or choose Typing under Answer by.';

export interface VoiceAnswerOptions {
  /** Turns the recording into text: a live session's upload, or local transcription only (027). */
  transcribe: Transcriber;
  /** Where Typing is chosen, added to a microphone problem (default: under Answer by). */
  orType?: string;
  mode: Exclude<AnswerBy, 'typing'>;
  /** Answering is possible now (the interviewer asked, not paused, speech to text available). */
  canRecord: boolean;
  /** Changes with every interviewer turn; hands-free listens once per turn. */
  turnKey: number;
  /** The recording id is set when the audio was kept (live sessions). */
  onSend: (text: string, recording: string | undefined) => Promise<boolean>;
  /** The interviewer's voice is playing: hands-free waits for it to end (017, D-271). */
  speaking?: boolean;
  /** Runs before the microphone opens, to stop playback so it is never recorded (017, D-271). */
  beforeRecord?: () => void;
  /**
   * The answer started at this time (026, D-444): the press in push to talk; in hands free, which
   * listens by itself, the first heard word (the recording start plus the word's offset).
   */
  onAnswerStart?: (at: number) => void;
}

interface Failed {
  result: RecordingResult;
  handsFree: boolean;
  /** When the recording started (ms). */
  startedAt: number;
}

/** The ticking time since `since` (ms), or 0 when not running. */
function useElapsed(since: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [since]);
  return since === null ? 0 : Math.max(0, now - since);
}

/**
 * One voice answer at a time: record, transcribe locally, review, send (spec FR-009 to FR-015).
 * Kept as one hook so the recording, its timers and the review share one state (plan Complexity Tracking).
 */
export function useVoiceAnswer(options: VoiceAnswerOptions) {
  const recorder = useRecorder();
  const [state, setState] = useState<VoiceState>(initialVoiceState);
  const current = useRef<VoiceState>(initialVoiceState);
  const opts = useRef(options);
  const active = useRef<Promise<ActiveRecording | undefined> | undefined>(undefined);
  const failed = useRef<Failed | undefined>(undefined);
  const [level, setLevel] = useState(0);
  const [sending, setSending] = useState(false);
  useLayoutEffect(() => {
    opts.current = options;
  });

  const dispatch = useCallback((event: VoiceEvent) => {
    current.current = voiceReducer(current.current, event);
    setState(current.current);
  }, []);

  const transcribe = useCallback(async ({ result, handsFree, startedAt }: Failed) => {
    dispatch({ type: 'transcribing' });
    const reply = await opts.current.transcribe(result.blob, result.mime);
    if (!reply.ok) {
      failed.current = { result, handsFree, startedAt };
      return dispatch({ type: 'fail', message: reply.error.message, canRetry: reply.error.code === 'stt_failed' || reply.error.code === 'unreachable' });
    }
    failed.current = undefined;
    if (!reply.data.transcript.text.trim()) return dispatch({ type: 'reset', notice: NOTHING_HEARD });
    const first = reply.data.transcript.words[0];
    if (handsFree && first) opts.current.onAnswerStart?.(startedAt + Math.round(first.start * 1000));
    dispatch({ type: 'transcribed', recording: reply.data, handsFree });
  }, [dispatch]);

  const stop = useCallback(async () => {
    const opening = active.current;
    const state = current.current;
    active.current = undefined;
    const recording = await opening;
    if (!recording || state.kind !== 'recording') return;
    const result = await recording.stop();
    setLevel(0);
    if (result.durationMs < MIN_RECORDING_MS || result.blob.size === 0) return dispatch({ type: 'reset', notice: NOTHING_HEARD });
    await transcribe({ result, handsFree: state.handsFree, startedAt: state.pressedAt });
  }, [dispatch, transcribe]);

  const start = useCallback((handsFree: boolean) => {
    const detector = handsFree ? createSilenceDetector() : undefined;
    opts.current.beforeRecord?.();
    const at = Date.now();
    if (!handsFree) opts.current.onAnswerStart?.(at);
    dispatch({ type: 'record', at, handsFree });
    const onLevel = (value: number) => {
      setLevel(value);
      if (detector?.push(value, Date.now()) === 'end' && active.current === opening) void stop();
    };
    const opening: Promise<ActiveRecording | undefined> = recorder.start(onLevel).catch((error: unknown) => {
      if (active.current === opening) active.current = undefined;
      dispatch({ type: 'reset', notice: `${error instanceof MicError ? error.message : 'The microphone could not start.'} ${opts.current.orType ?? OR_TYPE}` });
      return undefined;
    });
    active.current = opening;
  }, [dispatch, recorder, stop]);

  /** Drop a recording in progress without transcribing it. */
  const cancel = useCallback((notice?: string) => {
    const opening = active.current;
    active.current = undefined;
    void opening?.then((recording) => recording?.cancel());
    setLevel(0);
    dispatch(notice ? { type: 'reset', notice } : { type: 'reset' });
  }, [dispatch]);

  const send = useCallback(async () => {
    const state = current.current;
    if (state.kind !== 'review' || !state.text.trim()) return;
    setSending(true);
    const ok = await opts.current.onSend(state.text.trim(), state.recording.id);
    setSending(false);
    dispatch(ok ? { type: 'reset' } : { type: 'cancelCountdown' });
  }, [dispatch]);

  useVoiceEffects({ state, options, start, stop, cancel, send, dispatch });

  return {
    state,
    level,
    sending,
    elapsedMs: useElapsed(state.kind === 'recording' ? state.pressedAt : null),
    press: () => {
      const action = pressAction(current.current);
      if (action === 'start' && opts.current.canRecord) start(opts.current.mode === 'hands-free');
      if (action === 'stop') void stop();
    },
    release: () => {
      const action = releaseAction(current.current, Date.now());
      if (action === 'stop') void stop();
      if (action === 'latch') dispatch({ type: 'latch' });
    },
    edit: (text: string) => dispatch({ type: 'edit', text }),
    send: () => void send(),
    reRecord: () => {
      if (!opts.current.canRecord) return;
      start(opts.current.mode === 'hands-free');
      dispatch({ type: 'latch' });
    },
    discard: () => cancel(),
    cancelCountdown: () => dispatch({ type: 'cancelCountdown' }),
    retry: () => failed.current && void transcribe(failed.current),
  };
}

interface EffectInputs {
  state: VoiceState;
  options: VoiceAnswerOptions;
  start: (handsFree: boolean) => void;
  stop: () => Promise<void>;
  cancel: (notice?: string) => void;
  send: () => Promise<void>;
  dispatch: (event: VoiceEvent) => void;
}

/** Timers and automatic steps: the 10-minute cap, the hands-free start and countdown, and clean-up. */
function useVoiceEffects({ state, options, start, stop, cancel, send, dispatch }: EffectInputs) {
  const { mode, canRecord, turnKey, speaking = false } = options;
  const recordingSince = state.kind === 'recording' ? state.pressedAt : null;
  useEffect(() => {
    if (recordingSince === null) return;
    const timer = setTimeout(() => void stop(), Math.max(0, MAX_RECORDING_MS - (Date.now() - recordingSince)));
    return () => clearTimeout(timer);
  }, [recordingSince, stop]);

  // A pause or the end of the interview drops a recording in progress (spec edge cases).
  const recording = state.kind === 'recording';
  useEffect(() => {
    if (recording && !canRecord) cancel();
  }, [recording, canRecord, cancel]);

  // A new interviewer turn drops a transcript left in review (say, after a typed answer), so it is
  // never sent for the next question and hands-free can listen again.
  const seenTurn = useRef(turnKey);
  const stale = state.kind === 'review' || state.kind === 'failed';
  useEffect(() => {
    if (seenTurn.current === turnKey) return;
    seenTurn.current = turnKey;
    if (stale) dispatch({ type: 'reset' });
  }, [turnKey, stale, dispatch]);

  // Hands-free listens once per turn, after the interviewer's voice ends; a press counts as that once.
  const listenedFor = useRef<number | undefined>(undefined);
  const idle = state.kind === 'idle';
  useEffect(() => {
    if (recording) listenedFor.current = turnKey;
  }, [recording, turnKey]);
  useEffect(() => {
    if (mode !== 'hands-free' || !canRecord || speaking || !idle || listenedFor.current === turnKey) return;
    // Wait a tick: the turn's last sentence is queued by the page's effect, which runs after this
    // one; once it plays, `speaking` turns true and cancels the start, so it is never recorded.
    const timer = setTimeout(() => {
      listenedFor.current = turnKey;
      start(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [mode, canRecord, speaking, idle, turnKey, start]);

  const countdown = state.kind === 'review' ? state.countdown : null;
  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => (countdown === 0 ? void send() : dispatch({ type: 'tick' })), countdown === 0 ? 0 : 1000);
    return () => clearTimeout(timer);
  }, [countdown, send, dispatch]);

  useEffect(() => () => cancel(), [mode, cancel]);
}
