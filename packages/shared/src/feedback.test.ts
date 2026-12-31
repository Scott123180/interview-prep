import { describe, expect, it } from 'vitest';
import {
  FeedbackFrontMatterSchema,
  type FeedbackReport,
  FeedbackViewSchema,
  fromFrontMatter,
  GradeEventSchema,
  GradeRequestSchema,
  GradeSchema,
  HIRING_SIGNAL_LABELS,
  HIRING_SIGNALS,
  ReportDesignSchema,
  ReportSmallTalkSchema,
  SmallTalkGradeSchema,
  toFrontMatter,
} from './feedback.ts';

const grade = {
  signal: 'lean-hire',
  summary: 'Clear stories. Results are missing.',
  dimensions: [{ id: 'structure', score: 4, comment: 'Clear.', evidence: ['I set up weekly one-on-ones'] }],
  questions: [
    {
      number: 1,
      score: 2,
      comment: 'Say what changed.',
      strengths: ['Owned it'],
      gaps: ['No result'],
      highlights: [{ quote: 'things got better', kind: 'vague', note: 'How much?' }],
      outline: [
        { label: 'Situation', text: 'Six-person team' },
        { label: 'Result', text: '[add: a number]' },
      ],
    },
  ],
  nextSteps: ['Close with a number', 'Rehearse the on-call story'],
};

const report: FeedbackReport = {
  session: '2026-12-21-behavioral-hiring-manager',
  graded: '2026-12-21T10:00:00.000Z',
  level: { id: 'senior_em', name: 'Senior EM' },
  rubric: { id: 'behavioral-em', name: 'Behavioral (EM)' },
  ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' },
  signal: 'lean-hire',
  summary: grade.summary,
  dimensions: [{ id: 'structure', name: 'Structure', score: 4, comment: 'Clear.', evidence: [] }],
  questions: [{ ...grade.questions[0]!, id: 'people-underperformer', title: 'Underperformer' } as FeedbackReport['questions'][number]],
  nextSteps: grade.nextSteps,
  quotes: { repaired: 0, dropped: 0 },
};

describe('hiring signals', () => {
  it('has six steps from strong no to strong hire with the wireframe labels', () => {
    expect(HIRING_SIGNALS.map((s) => HIRING_SIGNAL_LABELS[s])).toEqual(['Strong no', 'No', 'Lean no', 'Lean hire', 'Hire', 'Strong hire']);
  });
});

describe('GradeSchema', () => {
  it('accepts a complete grade', () => {
    expect(GradeSchema.safeParse(grade).success).toBe(true);
  });

  it('accepts more items than the report keeps and a long summary, which grading trims (026, D-442)', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => `Point ${i + 1}`);
    const long = {
      ...grade,
      summary: 'word '.repeat(140).trim(),
      dimensions: [{ ...grade.dimensions[0]!, evidence: many(6) }],
      questions: [{ ...grade.questions[0]!, gaps: many(6), strengths: many(5), outline: many(7).map((text) => ({ label: 'S', text })), highlights: many(9).map((quote) => ({ quote, kind: 'vague', note: '' })) }],
      nextSteps: many(5),
    };
    expect(GradeSchema.safeParse(long).success).toBe(true);
  });

  it('rejects scores outside 1-5, an unknown signal, too few next steps and a one-point outline', () => {
    const bad = [
      { ...grade, dimensions: [{ ...grade.dimensions[0], score: 0 }] },
      { ...grade, questions: [{ ...grade.questions[0], score: 6 }] },
      { ...grade, signal: 'maybe' },
      { ...grade, nextSteps: ['One'] },
      { ...grade, questions: [{ ...grade.questions[0], outline: [{ label: 'S', text: 'x' }] }] },
    ];
    for (const value of bad) expect(GradeSchema.safeParse(value).success, JSON.stringify(value)).toBe(false);
  });
});

describe('feedback file front matter', () => {
  it('round-trips a report through the snake_case front matter', () => {
    const front = toFrontMatter(report);

    expect(front).toHaveProperty('next_steps', report.nextSteps);
    expect(fromFrontMatter(FeedbackFrontMatterSchema.parse(front))).toEqual(report);
  });

  it('names the field of a bad score', () => {
    // A deep copy: the front matter shares the report's question objects, and other tests reuse the report (031, shuffled runs).
    const front = JSON.parse(JSON.stringify(toFrontMatter(report))) as { questions: { score: number }[] };
    front.questions[0]!.score = 9;

    const result = FeedbackFrontMatterSchema.safeParse(front);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path.join('.')).toBe('questions.0.score');
  });
});

describe('API shapes', () => {
  it('accepts an empty grade request or replace: true', () => {
    expect(GradeRequestSchema.parse({})).toEqual({});
    expect(GradeRequestSchema.parse({ replace: true })).toEqual({ replace: true });
  });

  it('accepts step events and rejects unknown steps', () => {
    expect(GradeEventSchema.safeParse({ type: 'step', step: 'checking' }).success).toBe(true);
    expect(GradeEventSchema.safeParse({ type: 'step', step: 'thinking' }).success).toBe(false);
  });

  it('requires a known state in the view', () => {
    const view = { state: 'done' };

    expect(FeedbackViewSchema.safeParse(view).success).toBe(false);
  });
});

describe('story rehearsal grades (019)', () => {
  it('accepts storyPoints and a report story section round trip', () => {
    expect(GradeSchema.safeParse({ ...grade, storyPoints: [{ number: 1, landed: true, note: 'Clear.' }] }).success).toBe(true);
    expect(GradeSchema.safeParse({ ...grade, storyPoints: [{ number: 0, landed: true, note: '' }] }).success).toBe(false);
  });
});

describe('system design grades (020)', () => {
  const design = {
    phases: [{ id: 'requirements', name: 'Requirements', budget: 300, used: 420, reached: true, comment: 'Good scope.' }],
    comments: ['The cache has no eviction policy.'],
  };

  it('accepts phase comments and diagram comments in a grade, extra ones included (the report trims them)', () => {
    expect(GradeSchema.safeParse({ ...grade, phases: [{ id: 'api', comment: 'Thin.' }], diagramComments: ['Label the queue.'] }).success).toBe(true);
    expect(GradeSchema.safeParse({ ...grade, phases: Array.from({ length: 8 }, () => ({ id: 'api', comment: 'x' })), diagramComments: Array.from({ length: 7 }, () => 'x') }).success).toBe(true);
    expect(ReportDesignSchema.safeParse({ phases: [], comments: Array.from({ length: 7 }, () => 'x') }).success).toBe(false);
  });

  it('keeps the design section through the front matter round trip', () => {
    const withDesign = { ...(JSON.parse(JSON.stringify(report)) as typeof report), questions: [{ ...report.questions[0]!, score: 2 }], design };
    expect(fromFrontMatter(FeedbackFrontMatterSchema.parse(toFrontMatter(withDesign)))).toEqual(withDesign);
    expect(FeedbackFrontMatterSchema.safeParse({ ...toFrontMatter(report), design: { ...design, comments: ['x'.repeat(301)] } }).success).toBe(false);
  });
});

describe('small-talk rating (028)', () => {
  const rated = {
    rubric: { id: 'small-talk', name: 'Small talk' },
    rating: 3.5,
    dimensions: [{ id: 'warmth', name: 'Warmth and rapport', score: 4, comment: 'Friendly.' }, { id: 'brevity', name: 'Brevity', score: 3, comment: 'A bit long.' }],
    summary: 'Easy and friendly.',
    tip: 'Ask something back.',
  };

  it('accepts the grader answer with any number of dimensions and long text (grading trims)', () => {
    const answer = { dimensions: [{ id: 'warmth', score: 4, comment: 'Friendly.' }], summary: 'x'.repeat(900), tip: 'y'.repeat(500) };

    expect(SmallTalkGradeSchema.safeParse(answer).success).toBe(true);
    expect(SmallTalkGradeSchema.safeParse({ ...answer, dimensions: [] }).success).toBe(false);
    expect(SmallTalkGradeSchema.safeParse({ ...answer, dimensions: [{ id: 'warmth', score: 6, comment: 'x' }] }).success).toBe(false);
  });

  it('keeps a rating or a failure through the snake_case front matter', () => {
    // A fresh question: an earlier test changes the shared report's score in place.
    const base = { ...report, questions: [{ ...report.questions[0]!, score: 2 }] };
    for (const smallTalk of [rated, { failure: 'The grader did not answer in time.' }]) {
      const front = toFrontMatter({ ...base, smallTalk });

      expect(front).toHaveProperty('small_talk', smallTalk);
      expect(fromFrontMatter(FeedbackFrontMatterSchema.parse(front))).toEqual({ ...base, smallTalk });
    }
  });

  it('refuses a rating outside 1-5 and an over-long tip', () => {
    expect(ReportSmallTalkSchema.safeParse({ ...rated, rating: 5.5 }).success).toBe(false);
    expect(ReportSmallTalkSchema.safeParse({ ...rated, tip: 'y'.repeat(301) }).success).toBe(false);
  });
});
