import type { SttStatus, Transcript } from '@interview-prep/shared';

/**
 * Speech to text behind one interface (constitution V, spec FR-001). Feature code uses the
 * runtime (`stt/index.ts`), never a concrete provider. Every failure is an SttFailure; no
 * provider ever falls back to another.
 */
export interface SttProvider {
  readonly id: 'local' | 'fake';
  status(): Promise<SttStatus>;
  /** Start the engine without loading a model (start at launch). Never throws. */
  start(): Promise<SttStatus>;
  transcribe(audio: Uint8Array): Promise<Transcript>;
  download(): Promise<SttStatus>;
  restart(): Promise<SttStatus>;
  stop(): Promise<void>;
}
