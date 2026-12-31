import { z } from 'zod';

/** Delivery metrics of a voice answer (specs/016-voice-answers/data-model.md, research R6, D-250). */

export const DEFAULT_FILLERS: readonly string[] = ['um', 'uh', 'er', 'ah', 'hmm', 'like', 'you know', 'i mean', 'sort of', 'kind of', 'basically', 'actually', 'literally'];

/** A long pause is a gap of at least this many seconds between two words. */
export const LONG_PAUSE_SEC = 2;

export const FillerSchema = z.string().regex(/^[a-z0-9']+( [a-z0-9']+)*$/, 'Use lower-case words separated by single spaces.').max(40);
export const FillersFileSchema = z.object({ fillers: z.array(FillerSchema).min(1).max(100) });

export const DeliveryMetricsSchema = z.object({
  seconds: z.number().min(0),
  words: z.number().int().min(0),
  wpm: z.number().int().min(0),
  fillers: z.object({ total: z.number().int().min(0), counts: z.record(z.string(), z.number().int().min(1)) }),
  pauses: z.object({ count: z.number().int().min(0), longest: z.number().min(0) }),
});
export type DeliveryMetrics = z.infer<typeof DeliveryMetricsSchema>;

/** One saved voice answer: `answer` is the nth "You" message of the transcript (from 1). */
export const DeliveryEntrySchema = DeliveryMetricsSchema.extend({
  answer: z.number().int().min(1),
  audio: z.string().regex(/^audio\/answer-\d+\.(webm|ogg|m4a|wav)$/, 'Use audio/answer-<n>.webm.').optional(),
});
export type DeliveryEntry = z.infer<typeof DeliveryEntrySchema>;

/**
 * Kept answer audio by transcript entry index: answer n is the session's nth "You" entry
 * (D-272). The value is the file name in the session's `audio/` folder.
 */
export function answerRecordings(entries: readonly { speaker: string }[], delivery: readonly DeliveryEntry[]): Map<number, string> {
  const audio = new Map(delivery.filter((d) => d.audio).map((d) => [d.answer, d.audio!.slice('audio/'.length)]));
  const found = new Map<number, string>();
  let answer = 0;
  entries.forEach((e, i) => {
    if (e.speaker !== 'you') return;
    answer += 1;
    const file = audio.get(answer);
    if (file) found.set(i, file);
  });
  return found;
}

/** Time to start answering (026): seconds from the delivered question to the start of answer `answer`. */
export const TimeToStartEntrySchema = z.object({ answer: z.number().int().min(1), seconds: z.number().min(0) });
export type TimeToStartEntry = z.infer<typeof TimeToStartEntrySchema>;
/** The longest time to start a browser may report (one hour). */
export const MAX_START_MS = 3_600_000;

export interface StartSummary {
  answers: number;
  /** Seconds, one decimal. */
  average: number;
  longest: TimeToStartEntry;
}

/** The average and the longest time to start (the first of equal longest), or null without any. */
export function summarizeStarts(entries: readonly TimeToStartEntry[]): StartSummary | null {
  if (entries.length === 0) return null;
  const longest = entries.reduce((max, e) => (e.seconds > max.seconds ? e : max));
  const average = round1(entries.reduce((n, e) => n + e.seconds, 0) / entries.length);
  return { answers: entries.length, average, longest: { answer: longest.answer, seconds: longest.seconds } };
}

export interface TimedWord {
  start: number;
  end: number;
  word: string;
}

export interface DeliverySummary {
  answers: number;
  seconds: number;
  words: number;
  wpm: number;
  fillers: number;
  fillersPerMinute: number;
  pauses: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const tokens = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

/** Fillers as whole words; phrases are tried longest first and their words are consumed. */
export function countFillers(text: string, fillers: readonly string[]): DeliveryMetrics['fillers'] {
  const phrases = [...new Set(fillers)].map((f) => f.split(' ')).sort((a, b) => b.length - a.length);
  const words = tokens(text);
  const counts: Record<string, number> = {};
  let total = 0;
  for (let i = 0; i < words.length; ) {
    const hit = phrases.find((p) => p.every((w, k) => words[i + k] === w));
    if (!hit) {
      i += 1;
      continue;
    }
    const key = hit.join(' ');
    counts[key] = (counts[key] ?? 0) + 1;
    total += 1;
    i += hit.length;
  }
  return { total, counts };
}

function pausesOf(words: readonly TimedWord[]): DeliveryMetrics['pauses'] {
  let count = 0;
  let longest = 0;
  for (let i = 1; i < words.length; i += 1) {
    const gap = words[i]!.start - words[i - 1]!.end;
    if (gap >= LONG_PAUSE_SEC - 1e-9) {
      count += 1;
      longest = Math.max(longest, gap);
    }
  }
  return { count, longest: round1(longest) };
}

/** Metrics for the text that is sent, timed by the recording (deterministic, SC-003). */
export function computeDelivery(text: string, timing: { durationSec: number; words: readonly TimedWord[] }, fillers: readonly string[]): DeliveryMetrics {
  const { words } = timing;
  const span = words.length > 0 ? words.at(-1)!.end - words[0]!.start : timing.durationSec;
  const seconds = round1(Math.max(0, span));
  const count = wordCount(text);
  return {
    seconds,
    words: count,
    wpm: seconds > 0 ? Math.round(count / (seconds / 60)) : 0,
    fillers: countFillers(text, fillers),
    pauses: pausesOf(words),
  };
}

/** Session totals over the voice answers (never stored). */
export function summarizeDelivery(entries: readonly DeliveryMetrics[]): DeliverySummary {
  const seconds = round1(entries.reduce((n, e) => n + e.seconds, 0));
  const words = entries.reduce((n, e) => n + e.words, 0);
  const fillers = entries.reduce((n, e) => n + e.fillers.total, 0);
  const minutes = seconds / 60;
  return {
    answers: entries.length,
    seconds,
    words,
    wpm: minutes > 0 ? Math.round(words / minutes) : 0,
    fillers,
    fillersPerMinute: minutes > 0 ? round1(fillers / minutes) : 0,
    pauses: entries.reduce((n, e) => n + e.pauses.count, 0),
  };
}
