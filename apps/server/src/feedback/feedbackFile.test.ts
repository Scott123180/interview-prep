import type { FeedbackReport } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { readFeedbackText, renderFeedbackFile } from './feedbackFile.ts';
import { grade } from './testing.ts';

const FILE = '/library/sessions/s/feedback.md';

function report(): FeedbackReport {
  const g = grade();
  return {
    session: '2026-12-21-behavioral-hiring-manager',
    graded: '2026-12-21T10:00:00.000Z',
    level: { id: 'senior_em', name: 'Senior EM' },
    rubric: { id: 'behavioral-em', name: 'Behavioral (engineering managers)' },
    ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
    signal: g.signal,
    summary: g.summary,
    dimensions: g.dimensions.map((d) => ({ ...d, name: d.id === 'structure' ? 'Structure (STAR)' : 'Specifics | metrics' })),
    questions: g.questions.map((q) => ({ ...q, id: `q${q.number}`, title: `Question title ${q.number}` })),
    nextSteps: g.nextSteps,
    quotes: { repaired: 1, dropped: 2 },
  };
}

describe('feedback.md', () => {
  it('reads back exactly the report it was rendered from', () => {
    const text = renderFeedbackFile(report(), 'Behavioral');

    expect(readFeedbackText(text, FILE)).toEqual({ ok: true, report: report() });
  });

  it('starts the body with a note that only the front matter is read, then a readable report', () => {
    const body = renderFeedbackFile(report(), 'Behavioral').split(/^---$/m)[2] ?? '';

    expect(body.trimStart().startsWith('<!-- Generated from the front matter above')).toBe(true);
    expect(body).toContain('# Feedback report · Behavioral mock');
    expect(body).toContain('**Hiring signal:** Lean hire at Senior EM');
    expect(body).toContain('| Specifics \\| metrics | 2/5 |');
    expect(body).toContain('## Question 1 · Question title 1 (2/5)');
    expect(body).toContain('- vague: "Things got a lot better after that." (Say what changed.)');
    expect(body).toContain('1. **Situation:** On-call rotation, one engineer missing pages');
    expect(body).toContain('## Next steps');
    expect(body).toContain('AI-inferred with the Behavioral (engineering managers) rubric by claude-opus-5-5 (claude, high effort)');
  });

  it('adds a readable small-talk section, rated or failed, and reads it back (028)', () => {
    const rated = { ...report(), smallTalk: { rubric: { id: 'small-talk', name: 'Small talk' }, rating: 4.5, dimensions: [{ id: 'warmth', name: 'Warmth and rapport', score: 4, comment: 'Friendly.' }], summary: 'Warm and brief.', tip: 'Ask something back.' } };
    const text = renderFeedbackFile(rated, 'Behavioral');

    expect(readFeedbackText(text, FILE)).toEqual({ ok: true, report: rated });
    expect(text).toContain('## Small talk (4.5/5)\n\nWarm and brief.');
    expect(text).toContain('- Warmth and rapport: 4/5. Friendly.');
    expect(text).toContain('**Tip:** Ask something back.');
    expect(renderFeedbackFile({ ...report(), smallTalk: { failure: 'Timed out.' } }, 'Behavioral')).toContain('## Small talk\n\nCould not be rated: Timed out.');
  });

  it('names the file and the dotted field of an invalid value', () => {
    const text = renderFeedbackFile(report(), 'Behavioral').replace('signal: lean-hire', 'signal: maybe');

    const read = readFeedbackText(text, FILE);

    expect(read.ok).toBe(false);
    expect(read.ok ? undefined : read.issue).toMatchObject({ file: FILE, field: 'signal' });
  });

  it('reports a file without front matter', () => {
    const read = readFeedbackText('Just text', FILE);

    expect(read.ok ? undefined : read.issue).toMatchObject({ file: FILE, field: '(file)' });
  });
});
