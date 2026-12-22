import { readFile } from 'node:fs/promises';
import type { InstalledVoice } from '@interview-prep/shared';
import { parse } from 'yaml';
import { z } from 'zod';
import { TTS_FAILURE_KINDS, TtsFailure } from './failures.ts';
import type { TtsEngineStatus, TtsProvider } from './provider.ts';
import { describeVoice } from './voices.ts';
import { silentWav } from './wav.ts';

/** Scripted text to speech for tests and E2E (`TTS_PROVIDER=fake`, `TTS_FAKE_SCRIPT=<yaml>`). */
export const FakeTtsScriptSchema = z.object({
  state: z.enum(['not_installed', 'stopped', 'starting', 'ready', 'failed']).optional(),
  voices: z.array(z.string()).optional(),
  fail: z.enum(TTS_FAILURE_KINDS).optional(),
});
export type FakeTtsScript = z.infer<typeof FakeTtsScriptSchema>;

/** Short silent audio: 0.15 s plus 0.03 s per word, at most 0.8 s (quick `ended` events in E2E). */
const secondsFor = (text: string) => Math.min(0.8, 0.15 + 0.03 * text.split(/\s+/).filter(Boolean).length);

export async function loadFakeTtsScript(file: string): Promise<FakeTtsScript> {
  return FakeTtsScriptSchema.parse(parse(await readFile(file, 'utf8')));
}

function fakeStatus(state: TtsEngineStatus['state']): TtsEngineStatus {
  const extra = state === 'not_installed' ? { command: 'uv sync --project sidecars/tts' } : {};
  return { state, message: state === 'ready' ? 'Ready (test mode)' : `Test mode: ${state.replace('_', ' ')}`, ...extra };
}

export function createFakeTts(script: FakeTtsScript = {}): TtsProvider & { spoken: string[] } {
  const installed = new Set(script.voices ?? ['en_US-lessac-medium']);
  const spoken: string[] = [];
  const voices = async (): Promise<InstalledVoice[]> => [...installed].sort().map((id) => describeVoice(id, id.split('-')[0]!));
  return {
    id: 'fake',
    spoken,
    status: async () => fakeStatus(script.state ?? 'ready'),
    voices,
    async synthesize({ text, voice }) {
      if (script.fail) throw new TtsFailure(script.fail, `Scripted ${script.fail}`);
      if (!installed.has(voice)) throw new TtsFailure('voice_missing', `Test mode: no voice ${voice}.`);
      spoken.push(text);
      return silentWav(secondsFor(text));
    },
    async download(voice, onProgress) {
      onProgress(1, 1);
      installed.add(voice);
    },
    start: async () => undefined,
    restart: async () => undefined,
    stop: async () => undefined,
  };
}
