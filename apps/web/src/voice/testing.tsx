import type { RecordingView } from '@interview-prep/shared';
import type { ActiveRecording, Recorder, RecordingResult } from './recorder.ts';

/** Test-only microphone: records instantly, reports levels on demand, and can be refused. */
export function fakeRecorder(options: { durationMs?: number; refuse?: Error } = {}) {
  const log = { starts: 0, stops: 0, cancels: 0 };
  let onLevel: ((level: number) => void) | undefined;
  const recorder: Recorder = {
    async start(listener) {
      log.starts += 1;
      if (options.refuse) throw options.refuse;
      onLevel = listener;
      const active: ActiveRecording = {
        async stop(): Promise<RecordingResult> {
          log.stops += 1;
          return { blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }), mime: 'audio/webm', durationMs: options.durationMs ?? 2000 };
        },
        cancel: () => void (log.cancels += 1),
      };
      return active;
    },
  };
  return { recorder, log, level: (value: number) => onLevel?.(value) };
}

export function recordingView(text = 'Um, the launch slipped, you know.', overrides: Partial<RecordingView> = {}): RecordingView {
  return {
    id: 'rec-1',
    transcript: { text, durationSec: 3, segments: [], words: [], model: 'fake', device: 'fake', elapsedMs: 4 },
    delivery: { seconds: 3, words: 6, wpm: 120, fillers: { total: 2, counts: { um: 1, 'you know': 1 } }, pauses: { count: 0, longest: 0 } },
    ...overrides,
  };
}
