import type { SpeechRole } from '@interview-prep/shared';
import type { Result } from '../api/request.ts';
import type { AudioOutput } from './output.ts';

/** Sentences to speak in order, fetched ahead while the current one plays (plan Complexity Tracking). */

export type SpeechFetcher = (text: string, role: SpeechRole) => Promise<Result<Blob>>;

export interface QueueState {
  speaking: boolean;
  /** The sentence playing now (from 0) and how many are queued. */
  index: number;
  total: number;
  error?: string;
  /** The browser refused to play without a user gesture. */
  blocked?: boolean;
}

export const IDLE: QueueState = { speaking: false, index: 0, total: 0 };

interface Options {
  output: AudioOutput;
  fetcher: SpeechFetcher;
  onChange: (state: QueueState) => void;
  /** After the last sentence, a stop or a failure. */
  onIdle?: () => void;
}

export function createSpeechQueue({ output, fetcher, onChange, onIdle }: Options) {
  let items: Array<Promise<Result<Blob>>> = [];
  let position = 0;
  let generation = 0;
  let running = false;

  function finish(extra: Partial<QueueState> = {}): void {
    generation += 1;
    items = [];
    position = 0;
    running = false;
    onChange({ ...IDLE, ...extra });
    onIdle?.();
  }

  async function play(gen: number, item: Promise<Result<Blob>>): Promise<boolean> {
    const result = await item;
    if (gen !== generation) return false;
    if (!result.ok) return void finish({ error: result.error.message }), false;
    const outcome = await output.play(result.data).done;
    if (gen !== generation) return false;
    if (outcome === 'ended') return true;
    finish(outcome === 'blocked' ? { blocked: true } : outcome === 'error' ? { error: 'The audio could not be played.' } : {});
    return false;
  }

  async function run(): Promise<void> {
    running = true;
    const gen = generation;
    while (position < items.length) {
      onChange({ speaking: true, index: position, total: items.length });
      if (!(await play(gen, items[position]!))) return;
      position += 1;
    }
    finish();
  }

  function add(texts: readonly string[], role: SpeechRole): void {
    if (texts.length === 0) return;
    items.push(...texts.map((t) => fetcher(t, role)));
    if (running) onChange({ speaking: true, index: position, total: items.length });
    else void run();
  }

  function stop(): void {
    // The output is shared by the whole app: an idle queue must not stop another one's playback.
    if (!running) return;
    output.stop();
    finish();
  }

  return {
    add,
    /** Replace whatever is queued or playing. */
    speak(texts: readonly string[], role: SpeechRole): void {
      if (running) {
        generation += 1;
        items = [];
        position = 0;
        running = false;
        output.stop();
      }
      add(texts, role);
    },
    stop,
  };
}

export type SpeechQueue = ReturnType<typeof createSpeechQueue>;
