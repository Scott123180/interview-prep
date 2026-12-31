import { type AnswerBy, computeDelivery, type DeliveryMetrics } from '@interview-prep/shared';
import { type KeyboardEvent, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router';
import { formatSeconds } from './DeliveryPanel.tsx';
import { OR_TYPE, useVoiceAnswer, type VoiceAnswerOptions } from './useVoiceAnswer.ts';
import type { VoiceState } from './voiceState.ts';

type Voice = ReturnType<typeof useVoiceAnswer>;

/** The panel's words; the live screen's are the defaults (027: the coach sets its own). */
export interface VoiceCopy {
  /** The region's accessible name. */
  region: string;
  /** The mic's label while idle. */
  start: string;
  send: string;
  /** The status while the transcript is in review. */
  review: string;
  pushIdle: string;
  handsFreeIdle: string;
  /** While the other side's voice plays (hands-free waits). */
  speaking: string;
  /** Where Typing is chosen, added to a microphone problem. */
  orType: string;
}

export const ANSWER_COPY: VoiceCopy = {
  region: 'Voice answer',
  start: 'Start answering',
  send: 'Send answer',
  review: 'Check your answer',
  pushIdle: 'Hold the mic or Space to answer. A short press starts, the next press stops.',
  handsFreeIdle: 'Listening starts when the interviewer finishes. Or press the mic.',
  speaking: 'The interviewer is speaking…',
  orType: OR_TYPE,
};

export interface VoicePanelProps extends Omit<VoiceAnswerOptions, 'canRecord' | 'orType'> {
  /** Why answering is not possible now (interviewer replying, paused); undefined when it is. */
  blocked: string | undefined;
  /** Why speech to text cannot be used; undefined when it can. */
  unavailable: string | undefined;
  /** The filler words (config/fillers.yaml). */
  fillers: readonly string[];
  /** The answer in review (its text as edited and its delivery), for the answer shape panel. */
  onReview: (review: VoiceReview | undefined) => void;
  onRestart: () => void;
  /** Whether a recording is in progress (the interviewer voice disables Replay meanwhile, D-271). */
  onRecording?: (recording: boolean) => void;
  copy?: Partial<VoiceCopy>;
}

export interface VoiceReview {
  text: string;
  delivery: DeliveryMetrics;
}

// The drawing canvas pans with Space (037, D-582).
const IGNORE_SPACE = 'input, textarea, select, button, a, [contenteditable="true"], [role="radio"], [role="button"], .excalidraw';

/** Space held anywhere but a text field, a control or the drawing canvas is push-to-talk (D-254). */
/** Ctrl+Shift+M (Cmd+Shift+M) starts and stops push to talk, also from inside the code editor (036, wireframe note 8). */
const isToggle = (event: globalThis.KeyboardEvent) => (event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'KeyM';

function useSpaceToTalk(voice: Voice, enabled: boolean) {
  const latest = useRef(voice);
  useLayoutEffect(() => {
    latest.current = voice;
  });
  useEffect(() => {
    if (!enabled) return;
    const target = (event: globalThis.KeyboardEvent) => event.key === ' ' && !(event.target instanceof Element && event.target.closest(IGNORE_SPACE));
    const down = (event: globalThis.KeyboardEvent) => {
      const toggle = isToggle(event);
      if (!toggle && !target(event)) return;
      event.preventDefault();
      if (event.repeat) return;
      latest.current.press();
      // The shortcut is always a tap, however long the keys are held: it latches a start and does nothing after a stop.
      if (toggle) latest.current.release();
    };
    const up = (event: globalThis.KeyboardEvent) => target(event) && latest.current.release();
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
    };
  }, [enabled]);
}

function idleText(copy: VoiceCopy, mode: Exclude<AnswerBy, 'typing'>, why: string | undefined, speaking: boolean): string {
  if (why) return why;
  if (mode === 'hands-free' && speaking) return copy.speaking;
  return mode === 'hands-free' ? copy.handsFreeIdle : copy.pushIdle;
}

function statusText(copy: VoiceCopy, state: VoiceState, mode: Exclude<AnswerBy, 'typing'>, why: string | undefined, speaking: boolean): string {
  switch (state.kind) {
    case 'idle':
      return state.notice ?? idleText(copy, mode, why, speaking);
    case 'recording':
      if (state.handsFree) return 'Listening… stops after 3 s of silence. Press the mic to stop now.';
      return state.latched ? 'Recording — press again to stop' : 'Recording — release to stop';
    case 'transcribing':
      return 'Transcribing locally…';
    case 'review':
      return copy.review;
    case 'failed':
      return state.message;
  }
}

const ACTIVATE = new Set([' ', 'Enter']);

const MicIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

const StopIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

function MicButton({ voice, disabled, label }: { voice: Voice; disabled: boolean; label: string }) {
  const recording = voice.state.kind === 'recording';
  const key = (event: KeyboardEvent, act: () => void) => {
    if (!ACTIVATE.has(event.key)) return;
    event.preventDefault();
    if (!event.repeat) act();
  };
  return (
    <button
      type="button"
      className={recording ? 'mic-button mic-recording' : 'mic-button'}
      aria-label={recording ? 'Stop recording' : label}
      aria-pressed={recording}
      aria-describedby="voice-status"
      disabled={disabled && !recording}
      onPointerDown={(e) => { e.preventDefault(); voice.press(); }}
      onPointerUp={() => voice.release()}
      onKeyDown={(e) => key(e, voice.press)}
      onKeyUp={(e) => key(e, voice.release)}
    >
      {recording ? <StopIcon /> : <MicIcon />}
    </button>
  );
}

function Meter({ level }: { level: number }) {
  const value = Math.min(100, Math.round(level * 400));
  return (
    <div className="mic-meter" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span style={{ width: `${value}%` }} />
    </div>
  );
}

function ReviewPanel({ voice, state, send }: { voice: Voice; state: Extract<VoiceState, { kind: 'review' }>; send: string }) {
  return (
    <section className="voice-review" aria-label="Review before sending">
      <div className="field">
        <label htmlFor="voice-transcript">Transcript</label>
        <textarea id="voice-transcript" className="input textarea answer-input" rows={5} value={state.text} disabled={voice.sending} onChange={(e) => voice.edit(e.target.value)} />
      </div>
      {state.countdown !== null && (
        <p className="voice-countdown" role="status">
          {`Sending in ${state.countdown}…`} <button type="button" className="button" onClick={voice.cancelCountdown}>Cancel auto-send</button>
        </p>
      )}
      <div className="actions">
        <button type="button" className="button-primary" disabled={voice.sending || state.text.trim() === ''} onClick={voice.send}>{send}</button>
        <button type="button" className="button" disabled={voice.sending} onClick={voice.reRecord}>Re-record</button>
        <button type="button" className="button" disabled={voice.sending} onClick={voice.discard}>Discard</button>
      </div>
    </section>
  );
}

function Failure({ voice, state, onRestart }: { voice: Voice; state: Extract<VoiceState, { kind: 'failed' }>; onRestart: () => void }) {
  return (
    <div className="actions">
      {state.canRetry && <button type="button" className="button" onClick={voice.retry}>Try again</button>}
      <button type="button" className="button" onClick={onRestart}>Restart speech to text</button>
      <button type="button" className="button" onClick={voice.discard}>Discard</button>
    </div>
  );
}

/** Voice answers in the live session: mic, timer, level, review and send (wireframe live-behavioral notes 3-4). */
export function VoicePanel({ blocked, unavailable, fillers, onReview, onRestart, onRecording, copy: words, ...options }: VoicePanelProps) {
  const why = unavailable ?? blocked;
  const copy = { ...ANSWER_COPY, ...words };
  const voice = useVoiceAnswer({ ...options, orType: copy.orType, canRecord: why === undefined });
  const { state } = voice;
  // Delivery follows the edited text: words and fillers from it, timing from the recording (FR-016).
  const transcript = state.kind === 'review' ? state.recording.transcript : undefined;
  const text = state.kind === 'review' ? state.text : '';
  const review = useMemo(() => (transcript ? { text, delivery: computeDelivery(text, transcript, fillers) } : undefined), [transcript, text, fillers]);
  useEffect(() => {
    onReview(review);
    return () => onReview(undefined);
  }, [review, onReview]);
  useSpaceToTalk(voice, options.mode === 'push-to-talk' && why === undefined);
  const recording = state.kind === 'recording';
  // The cleanup also runs on unmount (say, switching to Typing mid-recording), so Replay is not left disabled.
  useEffect(() => {
    if (!recording) return;
    onRecording?.(true);
    return () => onRecording?.(false);
  }, [recording, onRecording]);
  return (
    <section className="card voice-panel" aria-label={copy.region}>
      <div className="voice-row">
        <MicButton voice={voice} label={copy.start} disabled={why !== undefined || state.kind === 'transcribing'} />
        <div className="voice-state">
          <p id="voice-status" role="status" className={state.kind === 'failed' ? 'status status-error' : 'status'}>{statusText(copy, state, options.mode, why, options.speaking === true)}</p>
          {unavailable && state.kind === 'idle' && <p className="hint"><Link to="/settings#speech-title">Set up speech to text in Settings</Link></p>}
          {state.kind === 'recording' && (
            <div className="voice-live">
              <span className="voice-timer" aria-label="Recording time">{formatSeconds(voice.elapsedMs / 1000)}</span>
              <Meter level={voice.level} />
            </div>
          )}
        </div>
      </div>
      {state.kind === 'review' && <ReviewPanel voice={voice} state={state} send={copy.send} />}
      {state.kind === 'failed' && <Failure voice={voice} state={state} onRestart={onRestart} />}
    </section>
  );
}
