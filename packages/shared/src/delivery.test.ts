import { describe, expect, it } from 'vitest';
import { answerRecordings, computeDelivery, countFillers, DEFAULT_FILLERS, summarizeDelivery, summarizeStarts, TimeToStartEntrySchema, wordCount } from './delivery.ts';

const timed = (words: Array<[number, number, string]>) => words.map(([start, end, word]) => ({ start, end, word }));

describe('wordCount', () => {
  it('counts tokens holding a letter or digit', () => {
    expect(wordCount('Um, I shipped it — in 2 weeks!')).toBe(7);
    expect(wordCount('  … — ')).toBe(0);
  });
});

describe('countFillers', () => {
  it('matches whole words case-insensitively', () => {
    expect(countFillers('Um, UM and umbrella; uh.', ['um', 'uh'])).toEqual({ total: 3, counts: { um: 2, uh: 1 } });
  });

  it('matches phrases longest first and counts each occurrence once', () => {
    const fillers = ['you know', 'know', 'i mean'];
    expect(countFillers('You know, I mean, I know you know.', fillers)).toEqual({ total: 4, counts: { 'you know': 2, 'i mean': 1, know: 1 } });
  });

  it('keeps apostrophes inside words so "like" in "I\'d like" still counts as configured', () => {
    expect(countFillers("I'd like that, like, a lot", ['like'])).toEqual({ total: 2, counts: { like: 2 } });
  });

  it('returns no counts when nothing matches', () => {
    expect(countFillers('Clear and direct.', DEFAULT_FILLERS)).toEqual({ total: 0, counts: {} });
  });
});

describe('computeDelivery', () => {
  const words = timed([[1.0, 1.4, 'Um,'], [1.5, 2.0, 'we'], [4.5, 5.0, 'shipped'], [5.1, 7.0, 'it.']]);

  it('uses the speaking span for length and pace', () => {
    const d = computeDelivery('Um, we shipped it.', { durationSec: 10, words }, ['um']);
    expect(d.seconds).toBe(6);
    expect(d.words).toBe(4);
    expect(d.wpm).toBe(40);
  });

  it('counts gaps of two seconds or more between words as long pauses', () => {
    const d = computeDelivery('Um, we shipped it.', { durationSec: 10, words }, ['um']);
    expect(d.pauses).toEqual({ count: 1, longest: 2.5 });
  });

  it('counts words and fillers from the sent text, not the transcript', () => {
    const d = computeDelivery('We shipped it, you know, on time.', { durationSec: 10, words }, ['um', 'you know']);
    expect(d.words).toBe(7);
    expect(d.fillers).toEqual({ total: 1, counts: { 'you know': 1 } });
  });

  it('falls back to the recording length without word timings', () => {
    const d = computeDelivery('one two three', { durationSec: 30, words: [] }, []);
    expect(d).toMatchObject({ seconds: 30, wpm: 6, pauses: { count: 0, longest: 0 } });
  });

  it('gives zero pace for a zero-length recording', () => {
    expect(computeDelivery('hello', { durationSec: 0, words: [] }, []).wpm).toBe(0);
  });

  it('is deterministic for the same input', () => {
    const input = { durationSec: 10, words };
    expect(computeDelivery('Um, we shipped it.', input, DEFAULT_FILLERS)).toEqual(computeDelivery('Um, we shipped it.', input, DEFAULT_FILLERS));
  });
});

describe('summarizeDelivery', () => {
  const metrics = (seconds: number, words: number, fillers: number, pauses: number) => ({
    seconds, words, wpm: 0, fillers: { total: fillers, counts: {} }, pauses: { count: pauses, longest: 0 },
  });

  it('totals the voice answers', () => {
    const s = summarizeDelivery([metrics(60, 150, 3, 1), metrics(120, 270, 6, 2)]);
    expect(s).toEqual({ answers: 2, seconds: 180, words: 420, wpm: 140, fillers: 9, fillersPerMinute: 3, pauses: 3 });
  });

  it('is empty-safe', () => {
    expect(summarizeDelivery([])).toEqual({ answers: 0, seconds: 0, words: 0, wpm: 0, fillers: 0, fillersPerMinute: 0, pauses: 0 });
  });
});

describe('answerRecordings (017)', () => {
  const metrics = { seconds: 1, words: 1, wpm: 60, fillers: { total: 0, counts: {} }, pauses: { count: 0, longest: 0 } };
  it('maps each answer with kept audio to its transcript entry: answer n is the nth of your entries', () => {
    const entries = [
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Q' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'A1' },
      { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'F' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'A2' },
      { speaker: 'you', kind: 'answer', question: 2, text: 'A3' },
    ] as const;
    const delivery = [{ answer: 1, ...metrics }, { answer: 2, ...metrics, audio: 'audio/answer-2.webm' }, { answer: 3, ...metrics, audio: 'audio/answer-3.wav' }];
    expect(answerRecordings(entries, delivery)).toEqual(new Map([[3, 'answer-2.webm'], [4, 'answer-3.wav']]));
    expect(answerRecordings(entries, [])).toEqual(new Map());
  });
});


describe('time to start (026)', () => {
  it('accepts an answer number and seconds, and rejects answer 0 or negative seconds', () => {
    expect(TimeToStartEntrySchema.safeParse({ answer: 1, seconds: 4.2 }).success).toBe(true);
    expect(TimeToStartEntrySchema.safeParse({ answer: 0, seconds: 1 }).success).toBe(false);
    expect(TimeToStartEntrySchema.safeParse({ answer: 1, seconds: -1 }).success).toBe(false);
  });

  it('summarizes nothing as null', () => {
    expect(summarizeStarts([])).toBeNull();
  });

  it('gives the average to one decimal and the first of the equal longest', () => {
    const summary = summarizeStarts([{ answer: 1, seconds: 2 }, { answer: 2, seconds: 7.5 }, { answer: 3, seconds: 7.5 }, { answer: 4, seconds: 1.2 }]);
    expect(summary).toEqual({ answers: 4, average: 4.6, longest: { answer: 2, seconds: 7.5 } });
  });
});
