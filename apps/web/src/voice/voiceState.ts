import type { Transcript } from '@interview-prep/shared';

/** The voice turn as a pure state machine (wireframe live-behavioral note 3, spec FR-009 to FR-015). */

/** What a transcriber returns: the transcript, and the saved recording's id when the audio was kept (a live session's `RecordingView`). */
export interface VoiceTake {
  id?: string;
  transcript: Transcript;
}

/** A press shorter than this latches recording until the next press (D-254). */
export const HOLD_MS = 400;
export const MIN_RECORDING_MS = 500;
export const MAX_RECORDING_MS = 10 * 60_000;
export const COUNTDOWN_SEC = 5;

export type VoiceState =
  | { kind: 'idle'; notice?: string }
  | { kind: 'recording'; pressedAt: number; latched: boolean; handsFree: boolean }
  | { kind: 'transcribing' }
  | { kind: 'review'; recording: VoiceTake; text: string; countdown: number | null }
  | { kind: 'failed'; message: string; canRetry: boolean };

export type VoiceEvent =
  | { type: 'record'; at: number; handsFree?: boolean }
  | { type: 'latch' }
  | { type: 'transcribing' }
  | { type: 'transcribed'; recording: VoiceTake; handsFree: boolean }
  | { type: 'edit'; text: string }
  | { type: 'tick' }
  | { type: 'cancelCountdown' }
  | { type: 'fail'; message: string; canRetry: boolean }
  | { type: 'reset'; notice?: string };

export const initialVoiceState: VoiceState = { kind: 'idle' };

/** What a press of the mic (pointer, Space or Enter) should do. */
export function pressAction(state: VoiceState): 'start' | 'stop' | 'none' {
  if (state.kind === 'recording') return state.latched ? 'stop' : 'none';
  return state.kind === 'transcribing' ? 'none' : 'start';
}

/** What releasing the press should do: stop after a hold, latch after a tap. */
export function releaseAction(state: VoiceState, at: number): 'stop' | 'latch' | 'none' {
  if (state.kind !== 'recording' || state.latched) return 'none';
  return at - state.pressedAt >= HOLD_MS ? 'stop' : 'latch';
}

function inReview(state: VoiceState, event: VoiceEvent): VoiceState {
  if (state.kind !== 'review') return state;
  if (event.type === 'edit') return { ...state, text: event.text, countdown: null };
  if (event.type === 'tick') return state.countdown === null ? state : { ...state, countdown: Math.max(0, state.countdown - 1) };
  if (event.type === 'cancelCountdown') return { ...state, countdown: null };
  return state;
}

export function voiceReducer(state: VoiceState, event: VoiceEvent): VoiceState {
  switch (event.type) {
    case 'record':
      return { kind: 'recording', pressedAt: event.at, latched: event.handsFree === true, handsFree: event.handsFree === true };
    case 'latch':
      return state.kind === 'recording' ? { ...state, latched: true } : state;
    case 'transcribing':
      return { kind: 'transcribing' };
    case 'transcribed':
      return { kind: 'review', recording: event.recording, text: event.recording.transcript.text, countdown: event.handsFree ? COUNTDOWN_SEC : null };
    case 'fail':
      return { kind: 'failed', message: event.message, canRetry: event.canRetry };
    case 'reset':
      return event.notice ? { kind: 'idle', notice: event.notice } : { kind: 'idle' };
    default:
      return inReview(state, event);
  }
}
