import { GRADE_LIMITS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { capGrade } from './limits.ts';
import { grade } from './testing.ts';

const many = (n: number, prefix = 'p') => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

describe('capGrade (026, D-442)', () => {
  it('leaves a grade within the limits unchanged', () => {
    const within = grade();
    expect(capGrade(within)).toEqual(within);
  });

  it('keeps the first items up to each list limit', () => {
    const over = grade();
    over.dimensions[0]!.evidence = many(6, 'e');
    const q = over.questions[0]!;
    q.strengths = many(5, 's');
    q.gaps = many(6, 'g');
    q.highlights = many(9, 'h').map((quote) => ({ quote, kind: 'vague' as const, note: '' }));
    q.outline = many(7, 'o').map((text) => ({ label: 'S', text }));
    over.nextSteps = many(5, 'n');
    over.storyPoints = many(22).map((_, i) => ({ number: i + 1, landed: true, note: '' }));

    const capped = capGrade(over);

    expect(capped.dimensions[0]!.evidence).toEqual(many(4, 'e'));
    expect(capped.questions[0]!.strengths).toEqual(many(4, 's'));
    expect(capped.questions[0]!.gaps).toEqual(many(4, 'g'));
    expect(capped.questions[0]!.highlights.map((h) => h.quote)).toEqual(many(8, 'h'));
    expect(capped.questions[0]!.outline.map((o) => o.text)).toEqual(many(6, 'o'));
    expect(capped.nextSteps).toEqual(many(4, 'n'));
    expect(capped.storyPoints).toHaveLength(GRADE_LIMITS.storyPoints);
  });

  it('cuts a long summary at a word boundary and ends it with an ellipsis', () => {
    const long = grade();
    long.summary = 'wordy '.repeat(150).trim();

    const { summary } = capGrade(long);

    expect(summary.length).toBeLessThanOrEqual(GRADE_LIMITS.summary);
    expect(summary.endsWith('wordy…')).toBe(true);
  });
});
