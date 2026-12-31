/** Typed speech-to-text failures (spec FR-006). `message` is shown as is; `detail` is for logs. */
export const STT_FAILURE_KINDS = ['not_installed', 'download_needed', 'downloading', 'crashed', 'timeout', 'no_gpu', 'bad_audio', 'failed'] as const;
export type SttFailureKind = (typeof STT_FAILURE_KINDS)[number];

export class SttFailure extends Error {
  readonly kind: SttFailureKind;
  readonly detail: string;

  constructor(kind: SttFailureKind, message: string, detail = '') {
    super(message);
    this.name = 'SttFailure';
    this.kind = kind;
    this.detail = detail;
  }
}

export const isSttFailure = (error: unknown): error is SttFailure => error instanceof SttFailure;

export const notInstalled = (command: string) => new SttFailure('not_installed', `Speech to text isn't set up yet. Run this in a terminal, then press Check again in Settings › Speech to text: ${command}`);
export const downloadNeeded = (model: string, sizeMb: number) => new SttFailure('download_needed', `The ${model} speech model isn't on this computer yet (about ${sizeMb} MB). Download it in Settings › Speech to text.`);
export const crashed = (detail: string) => new SttFailure('crashed', 'Speech to text stopped unexpectedly. Try again, or press Restart speech to text in Settings › Speech to text.', detail);
export const timedOut = (what: string) => new SttFailure('timeout', `Speech to text didn't ${what} in time. Try again.`);
