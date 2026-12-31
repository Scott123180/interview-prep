import { describe, expect, it } from 'vitest';
import {
  ANSWER_NOTE_MAX,
  AnswerNoteRequestSchema,
  AnswerNoteSchema,
  answerNumberAt,
  CoachHintAnswerSchema,
  CoachHintRequestSchema,
  CoachHintSchema,
  coachHintFromFile,
  coachHintToFile,
  HINT_TEXT_MAX,
  hintsFor,
} from './liveFeedback.ts';
import type { TranscriptEntry } from './practiceApi.ts';

const hint = { question: 1, atMs: 65_000, text: 'Use your on-call story.', story: { slug: 'on-call', title: 'On-call turnaround' }, auto: false };

describe('AnswerNoteSchema', () => {
  it('accepts a note with a score from 1 to 5 and text up to the limit', () => {
    expect(AnswerNoteSchema.parse({ answer: 2, question: 1, score: 3, text: 'Good start.' })).toEqual({ answer: 2, question: 1, score: 3, text: 'Good start.' });
  });

  it('refuses a score outside 1 to 5, a note on question 0 and text over the limit', () => {
    expect(AnswerNoteSchema.safeParse({ answer: 1, question: 1, score: 6, text: 'x' }).success).toBe(false);
    expect(AnswerNoteSchema.safeParse({ answer: 1, question: 0, score: 3, text: 'x' }).success).toBe(false);
    expect(AnswerNoteSchema.safeParse({ answer: 1, question: 1, score: 3, text: 'x'.repeat(ANSWER_NOTE_MAX + 1) }).success).toBe(false);
  });
});

describe('CoachHintSchema', () => {
  it('accepts a hint with or without a story', () => {
    expect(CoachHintSchema.parse(hint)).toEqual(hint);
    expect(CoachHintSchema.parse({ ...hint, story: null }).story).toBeNull();
  });

  it('refuses text over the limit', () => {
    expect(CoachHintSchema.safeParse({ ...hint, text: 'x'.repeat(HINT_TEXT_MAX + 1) }).success).toBe(false);
  });

  it('round-trips through the file shape', () => {
    expect(coachHintToFile(hint)).toEqual({ question: 1, at_ms: 65_000, text: hint.text, story: hint.story, auto: false });
    expect(coachHintFromFile(coachHintToFile(hint))).toEqual(hint);
    expect(coachHintFromFile(coachHintToFile({ ...hint, story: null }))).toEqual({ ...hint, story: null });
    expect(coachHintToFile({ ...hint, story: null })).not.toHaveProperty('story');
  });
});

describe('the AI answer shapes', () => {
  it('reads a coach hint answer whose story may be empty', () => {
    expect(CoachHintAnswerSchema.parse({ hint: 'Say the number.', story: '' })).toEqual({ hint: 'Say the number.', story: '' });
  });
});

describe('requests', () => {
  it('limits the draft sent with a hint request', () => {
    expect(CoachHintRequestSchema.parse({})).toEqual({});
    expect(CoachHintRequestSchema.parse({ auto: true, draft: 'So far' })).toEqual({ auto: true, draft: 'So far' });
    expect(CoachHintRequestSchema.safeParse({ draft: 'x'.repeat(20_001) }).success).toBe(false);
  });

  it('needs an answer number of at least 1 for a note', () => {
    expect(AnswerNoteRequestSchema.safeParse({ answer: 0 }).success).toBe(false);
    expect(AnswerNoteRequestSchema.parse({ answer: 3 })).toEqual({ answer: 3 });
  });
});

describe('helpers', () => {
  const entries: TranscriptEntry[] = [
    { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi!' },
    { speaker: 'you', kind: 'answer', question: 0, text: 'Hello.' },
    { speaker: 'interviewer', kind: 'question', question: 1, text: 'Q1?' },
    { speaker: 'you', kind: 'answer', question: 1, text: 'A1' },
  ];

  it('numbers a candidate entry as the nth answer of the transcript, small talk included', () => {
    expect(answerNumberAt(entries, 3)).toBe(2);
    expect(answerNumberAt(entries, 1)).toBe(1);
  });

  it('lists the hints of one question', () => {
    expect(hintsFor([hint, { ...hint, question: 2 }], 2)).toEqual([{ ...hint, question: 2 }]);
  });
});
