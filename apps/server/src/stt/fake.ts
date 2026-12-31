import { readFile } from 'node:fs/promises';
import { DEFAULT_STT_SETTINGS, STT_AVAILABLE_STATES, SttStateSchema, type SttStatus, type Transcript } from '@interview-prep/shared';
import { parse } from 'yaml';
import { z } from 'zod';
import { STT_FAILURE_KINDS, SttFailure } from './failures.ts';
import type { SttProvider } from './provider.ts';

/** Scripted speech to text for tests and E2E (`STT_PROVIDER=fake`, `STT_FAKE_SCRIPT=<yaml>`). */
export const FakeSttScriptSchema = z.object({
  state: SttStateSchema.optional(),
  transcripts: z.array(z.union([z.object({ text: z.string() }).strict(), z.object({ fail: z.enum(STT_FAILURE_KINDS) }).strict()])).optional(),
});
export type FakeSttScript = z.infer<typeof FakeSttScriptSchema>;

const DEFAULT_TEXT = 'The situation was a launch date disagreement, and I brought data to the team.';
const WORD_SEC = 0.35;
const GAP_SEC = 0.15;
const PAUSE_SEC = 2.5;

/** Words with deterministic timings starting at 0.5 s; a `--` token inserts a long pause. */
export function timedWords(script: string): { text: string; words: Transcript['words'] } {
  const words: Transcript['words'] = [];
  let at = 0.5;
  for (const token of script.split(/\s+/).filter(Boolean)) {
    if (token === '--') {
      at += PAUSE_SEC;
      continue;
    }
    words.push({ start: Math.round(at * 100) / 100, end: Math.round((at + WORD_SEC) * 100) / 100, word: token });
    at += WORD_SEC + GAP_SEC;
  }
  return { text: words.map((w) => w.word).join(' '), words };
}

export async function loadFakeSttScript(file: string): Promise<FakeSttScript> {
  return FakeSttScriptSchema.parse(parse(await readFile(file, 'utf8')));
}

function fakeStatus(state: SttStatus['state']): SttStatus {
  const extra = state === 'not_installed' ? { command: 'uv sync --project sidecars/stt' } : state === 'downloading' ? { download: { receivedMb: 120, totalMb: 480 } } : {};
  return { state, message: state === 'ready' ? 'Ready (test mode)' : `Test mode: ${state.replace('_', ' ')}`, model: DEFAULT_STT_SETTINGS.model, device: null, available: STT_AVAILABLE_STATES.includes(state), ...extra };
}

export function createFakeStt(script: FakeSttScript = {}): SttProvider & { calls: number[] } {
  const calls: number[] = [];
  const items = script.transcripts ?? [{ text: DEFAULT_TEXT }];
  const status = async () => fakeStatus(script.state ?? 'ready');
  return {
    id: 'fake',
    calls,
    status,
    start: status,
    download: status,
    restart: status,
    stop: async () => undefined,
    async transcribe(audio) {
      const item = items[Math.min(calls.length, items.length - 1)]!;
      calls.push(audio.length);
      if ('fail' in item) throw new SttFailure(item.fail, `Scripted ${item.fail}`);
      const { text, words } = timedWords(item.text);
      return { text, words, segments: [{ start: words[0]?.start ?? 0, end: words.at(-1)?.end ?? 0, text }], durationSec: (words.at(-1)?.end ?? 0) + 0.5, model: 'fake', device: 'fake', elapsedMs: 0 };
    },
  };
}
