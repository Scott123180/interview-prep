import type { RecordingView } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { COUNTDOWN_SEC, HOLD_MS, initialVoiceState, pressAction, releaseAction, voiceReducer, type VoiceState } from './voiceState.ts';

const recording: RecordingView = {
  id: 'r1',
  transcript: { text: 'Um, hello.', durationSec: 2, segments: [], words: [], model: 'fake', device: 'fake', elapsedMs: 5 },
  delivery: { seconds: 1, words: 2, wpm: 120, fillers: { total: 1, counts: { um: 1 } }, pauses: { count: 0, longest: 0 } },
};
const run = (state: VoiceState, ...events: Parameters<typeof voiceReducer>[1][]) => events.reduce(voiceReducer, state);
const recordingAt = (at: number, latched = false): VoiceState => ({ kind: 'recording', pressedAt: at, latched, handsFree: false });

describe('push-to-talk press and release', () => {
  it('starts recording on a press when idle, in review or after a failure', () => {
    expect(pressAction(initialVoiceState)).toBe('start');
    expect(pressAction({ kind: 'review', recording, text: 'x', countdown: null })).toBe('start');
    expect(pressAction({ kind: 'failed', message: 'x', canRetry: false })).toBe('start');
    expect(pressAction({ kind: 'transcribing' })).toBe('none');
  });

  it('stops on release after a hold of at least 400 ms', () => {
    expect(releaseAction(recordingAt(1000), 1000 + HOLD_MS)).toBe('stop');
  });

  it('latches on a short tap, and the next press stops', () => {
    expect(releaseAction(recordingAt(1000), 1000 + HOLD_MS - 1)).toBe('latch');
    const latched = voiceReducer(recordingAt(1000), { type: 'latch' });
    expect(latched).toMatchObject({ kind: 'recording', latched: true });
    expect(releaseAction(latched, 9999)).toBe('none');
    expect(pressAction(latched)).toBe('stop');
  });

  it('a hands-free recording ignores releases and stops on a press', () => {
    const handsFree: VoiceState = { kind: 'recording', pressedAt: 0, latched: true, handsFree: true };
    expect(releaseAction(handsFree, 5000)).toBe('none');
    expect(pressAction(handsFree)).toBe('stop');
  });
});

describe('voice turn states', () => {
  it('goes idle → recording → transcribing → review, and back to idle when sent', () => {
    const review = run(initialVoiceState, { type: 'record', at: 0 }, { type: 'transcribing' }, { type: 'transcribed', recording, handsFree: false });
    expect(review).toEqual({ kind: 'review', recording, text: 'Um, hello.', countdown: null });
    expect(voiceReducer(review, { type: 'reset' })).toEqual({ kind: 'idle' });
  });

  it('keeps edits in review', () => {
    const review = run(initialVoiceState, { type: 'transcribed', recording, handsFree: false }, { type: 'edit', text: 'Hello.' });
    expect(review).toMatchObject({ kind: 'review', text: 'Hello.' });
  });

  it('starts a countdown in hands-free review that ticks and can be cancelled', () => {
    const review = run(initialVoiceState, { type: 'transcribed', recording, handsFree: true });
    expect(review).toMatchObject({ countdown: COUNTDOWN_SEC });
    expect(voiceReducer(review, { type: 'tick' })).toMatchObject({ countdown: COUNTDOWN_SEC - 1 });
    expect(voiceReducer(review, { type: 'cancelCountdown' })).toMatchObject({ kind: 'review', countdown: null });
  });

  it('editing the transcript stops the countdown', () => {
    const review = run(initialVoiceState, { type: 'transcribed', recording, handsFree: true }, { type: 'edit', text: 'Changed' });
    expect(review).toMatchObject({ countdown: null });
  });

  it('records a failure with or without Try again', () => {
    expect(voiceReducer({ kind: 'transcribing' }, { type: 'fail', message: 'Speech to text stopped.', canRetry: true })).toEqual({ kind: 'failed', message: 'Speech to text stopped.', canRetry: true });
  });

  it('can show a notice when it returns to idle (nothing heard, microphone blocked)', () => {
    expect(voiceReducer(recordingAt(0), { type: 'reset', notice: 'Nothing was heard. Try again.' })).toEqual({ kind: 'idle', notice: 'Nothing was heard. Try again.' });
  });
});
