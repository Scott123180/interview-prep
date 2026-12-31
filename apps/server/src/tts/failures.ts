/** Typed text-to-speech failures (spec FR-004). `message` is shown as is; `detail` is for logs. */
export const TTS_FAILURE_KINDS = ['not_installed', 'no_voice', 'voice_missing', 'downloading', 'download_failed', 'crashed', 'timeout', 'bad_text', 'failed'] as const;
export type TtsFailureKind = (typeof TTS_FAILURE_KINDS)[number];

export class TtsFailure extends Error {
  readonly kind: TtsFailureKind;
  readonly detail: string;

  constructor(kind: TtsFailureKind, message: string, detail = '') {
    super(message);
    this.name = 'TtsFailure';
    this.kind = kind;
    this.detail = detail;
  }
}

export const isTtsFailure = (error: unknown): error is TtsFailure => error instanceof TtsFailure;

export const notInstalled = (command: string) => new TtsFailure('not_installed', `Voices aren't set up yet. Run this in a terminal, then press Check again in Settings › Voices: ${command}`);
export const crashed = (detail: string) => new TtsFailure('crashed', 'The voice engine stopped unexpectedly. Try again, or press Restart voices in Settings › Voices.', detail);
export const timedOut = (what: 'start' | 'answer') => new TtsFailure('timeout', `The voice engine didn't ${what} in time. Try again.`);
export const badText = (message: string) => new TtsFailure('bad_text', message);
