import type { InstalledVoice } from '@interview-prep/shared';

/** The engine's own state; the runtime adds voices, roles and downloads to make the full status. */
export interface TtsEngineStatus {
  state: 'not_installed' | 'stopped' | 'starting' | 'ready' | 'failed';
  message: string;
  command?: string;
}

export interface SynthesisRequest {
  text: string;
  voice: string;
  speed: number;
}

/**
 * Text to speech behind one interface (constitution V, spec FR-001). Feature code uses the runtime
 * (`tts/index.ts`), never a concrete provider. Every failure is a TtsFailure; no provider falls
 * back to another engine or another voice.
 */
export interface TtsProvider {
  readonly id: 'local' | 'fake';
  status(): Promise<TtsEngineStatus>;
  voices(): Promise<InstalledVoice[]>;
  /** WAV bytes of the text spoken with the voice at the speed. */
  synthesize(request: SynthesisRequest): Promise<Uint8Array>;
  /** Download one offered voice; progress in bytes. */
  download(voice: string, onProgress: (received: number, total: number) => void): Promise<void>;
  /** Start the engine without loading a voice (start at launch). Never throws. */
  start(): Promise<void>;
  restart(): Promise<void>;
  stop(): Promise<void>;
}
