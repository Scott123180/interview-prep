import { describe, expect, it } from 'vitest';
import type { TranscriptEntry } from './practiceApi.ts';
import { parseTranscript, renderTranscript, SessionFrontMatterSchema } from './sessionFile.ts';

const frontMatter = {
  id: '2026-12-21-behavioral-hiring-manager',
  started: '2026-12-21T09:30:00.000Z',
  ended: '2026-12-21T09:52:10.000Z',
  status: 'completed',
  type: 'behavioral',
  level: 'senior_em',
  persona: 'hiring-manager',
  pushback: 'medium',
  feedback: 'end',
  length: { minutes: 35 },
  source: { kind: 'category', subcategory: 'conflict' },
  ai: { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' },
  paused_ms: 0,
  questions: ['behavioral-disagree-with-manager', 'behavioral-cross-team-conflict'],
};

const fieldOf = (value: unknown) => {
  const result = SessionFrontMatterSchema.safeParse(value);
  return result.success ? undefined : result.error.issues[0]!.path.join('.');
};

describe('SessionFrontMatterSchema', () => {
  it('accepts the documented example and defaults paused_ms and questions', () => {
    expect(SessionFrontMatterSchema.safeParse(frontMatter).success).toBe(true);
    const { paused_ms: _p, questions: _q, ended: _e, ...minimal } = frontMatter;
    expect(SessionFrontMatterSchema.parse({ ...minimal, status: 'active' })).toMatchObject({ paused_ms: 0, questions: [] });
  });

  it('names the field of each problem', () => {
    expect(fieldOf({ ...frontMatter, status: 'paused' })).toBe('status');
    expect(fieldOf({ ...frontMatter, length: { minutes: 35, questions: 3 } })).toBe('length');
    expect(fieldOf({ ...frontMatter, source: { kind: 'collection' } })).toBe('source.collection');
    expect(fieldOf({ ...frontMatter, questions: ['Not An Id'] })).toBe('questions.0');
    expect(fieldOf({ ...frontMatter, started: 'yesterday' })).toBe('started');
  });

  it('requires the interview fields of an interview session, naming the field (036)', () => {
    const { persona: _p, ...noPersona } = frontMatter;
    expect(fieldOf(noPersona)).toBe('persona');
    const { ai: _a, ...noAi } = frontMatter;
    expect(fieldOf(noAi)).toBe('ai');
  });

  it('accepts a solo attempt without persona, pushback, feedback, length or AI (036, D-560)', () => {
    const solo = {
      id: '2026-12-31-solo-coding-merge-meetings', started: '2026-12-31T09:00:00.000Z', status: 'active', type: 'solo-coding', level: 'staff',
      source: { kind: 'question', question: 'coding-merge-meetings' }, questions: ['coding-merge-meetings'], solo: { language: 'python' },
    };
    expect(SessionFrontMatterSchema.parse(solo).solo).toMatchObject({ language: 'python', timer: 'off', time_ms: 0 });
  });
});

const entries: TranscriptEntry[] = [
  { speaker: 'interviewer', kind: 'question', question: 1, text: 'Hi, thanks for joining. Tell me about a time you disagreed with your manager.' },
  { speaker: 'you', kind: 'answer', question: 1, text: 'At the time our team was small.\n\nSecond paragraph.\n**You:** quoted\n## not a heading\n\\ backslash\n# hash' },
  { speaker: 'interviewer', kind: 'follow-up', question: 1, text: 'What would you do differently?' },
  { speaker: 'you', kind: 'answer', question: 1, text: '**Bold start** and more.' },
  { speaker: 'interviewer', kind: 'question', question: 2, text: 'Thanks. Next: a cross-team conflict?' },
  { speaker: 'you', kind: 'answer', question: 2, text: 'Sure.' },
  { speaker: 'interviewer', kind: 'closing', question: null, text: "That's all. Thank you!" },
];
const titles = ['Disagreeing with your manager', 'Cross-team conflict'];

describe('transcript', () => {
  it('renders readable Markdown sections and speakers', () => {
    const body = renderTranscript('Behavioral', entries, titles);
    expect(body).toContain('# Behavioral mock interview\n\n## Question 1 · Disagreeing with your manager\n\n**Interviewer:** Hi, thanks');
    expect(body).toContain('**Interviewer (follow-up):** What would you do differently?');
    expect(body).toContain('\\**You:** quoted\n\\## not a heading\n\\\\ backslash\n\\# hash');
    expect(body).toContain("## Closing\n\n**Interviewer:** That's all. Thank you!");
  });

  it('reads back exactly what it wrote, including text that looks like headings or speakers', () => {
    expect(parseTranscript(renderTranscript('Behavioral', entries, titles))).toEqual({ ok: true, entries, titles });
  });

  it('reads an empty transcript (a session that has not started)', () => {
    expect(parseTranscript(renderTranscript('Behavioral', [], []))).toEqual({ ok: true, entries: [], titles: [] });
  });

  it('names the line of text outside any message', () => {
    const result = parseTranscript('# X mock interview\n\n## Question 1 · T\n\nstray text\n');
    expect(result).toEqual({ ok: false, line: 5, message: expect.stringContaining('outside a message') });
  });

  it('names the line of a question section out of order and of an answer in the closing', () => {
    expect(parseTranscript('## Question 2 · T\n')).toMatchObject({ ok: false, line: 1 });
    expect(parseTranscript('## Closing\n\n**You:** hi\n')).toMatchObject({ ok: false, line: 3 });
  });
});

describe('role sessions (011)', () => {
  it('reads the role and round a session was for', () => {
    const parsed = SessionFrontMatterSchema.parse({ ...frontMatter, role: 'northwind', round: 'Onsite' });
    expect([parsed.role, parsed.round]).toEqual(['northwind', 'Onsite']);
    expect(SessionFrontMatterSchema.parse(frontMatter).role).toBeUndefined();
  });

  it('names the role field when it is not a slug', () => {
    expect(fieldOf({ ...frontMatter, role: 'Not a slug' })).toBe('role');
  });
});

describe('voice answers in the front matter (016)', () => {
  const entry = { answer: 1, seconds: 104.2, words: 251, wpm: 145, fillers: { total: 3, counts: { um: 2, 'you know': 1 } }, pauses: { count: 1, longest: 4.2 } };

  it('reads answer_by and delivery entries, with or without audio', () => {
    const parsed = SessionFrontMatterSchema.parse({ ...frontMatter, answer_by: 'push-to-talk', delivery: [entry, { ...entry, answer: 2, audio: 'audio/answer-2.webm' }] });
    expect(parsed.answer_by).toBe('push-to-talk');
    expect(parsed.delivery).toHaveLength(2);
  });

  it('reads interviewer_voice (017)', () => {
    expect(SessionFrontMatterSchema.parse({ ...frontMatter, interviewer_voice: true }).interviewer_voice).toBe(true);
    expect(SessionFrontMatterSchema.parse(frontMatter).interviewer_voice).toBeUndefined();
  });

  it('reads a file written before voice answers with an empty delivery list', () => {
    expect(SessionFrontMatterSchema.parse(frontMatter).delivery).toEqual([]);
  });

  it('names the field of a bad delivery entry', () => {
    expect(fieldOf({ ...frontMatter, delivery: [{ ...entry, answer: 0 }] })).toBe('delivery.0.answer');
    expect(fieldOf({ ...frontMatter, delivery: [{ ...entry, audio: '../secret.webm' }] })).toBe('delivery.0.audio');
    expect(fieldOf({ ...frontMatter, answer_by: 'telepathy' })).toBe('answer_by');
  });
});

describe('time to start in the front matter (026)', () => {
  it('reads time_to_start entries', () => {
    const parsed = SessionFrontMatterSchema.parse({ ...frontMatter, time_to_start: [{ answer: 1, seconds: 4.2 }] });
    expect(parsed.time_to_start).toEqual([{ answer: 1, seconds: 4.2 }]);
  });

  it('reads a file written before time to start with an empty list', () => {
    expect(SessionFrontMatterSchema.parse(frontMatter).time_to_start).toEqual([]);
  });

  it('names the field of a bad entry', () => {
    expect(fieldOf({ ...frontMatter, time_to_start: [{ answer: 1, seconds: -2 }] })).toBe('time_to_start.0.seconds');
  });
});

describe('story sessions (019)', () => {
  it('keeps the rehearsed story in the front matter', () => {
    expect(SessionFrontMatterSchema.parse({ ...frontMatter, story: 'on-call-turnaround' }).story).toBe('on-call-turnaround');
    expect(SessionFrontMatterSchema.safeParse({ ...frontMatter, story: 'Not An Id' }).success).toBe(false);
  });
});

describe('loop rounds (023)', () => {
  it('keeps the loop link in the front matter', () => {
    const loop = { id: '2026-12-30-em-loop', round: 2, of: 4 };
    expect(SessionFrontMatterSchema.parse({ ...frontMatter, loop }).loop).toEqual(loop);
    expect(SessionFrontMatterSchema.parse(frontMatter).loop).toBeUndefined();
  });

  it('names the field of a round past the count', () => {
    expect(fieldOf({ ...frontMatter, loop: { id: 'x-loop', round: 3, of: 2 } })).toBe('loop.round');
  });
});

describe('system design sessions (020)', () => {
  it('reads the design block with its timeline, diagram text and snapshots', () => {
    const design = { phase: 'estimates', timeline: [{ phase: 'requirements', at_ms: 0 }, { phase: 'estimates', at_ms: 300000 }], diagram: 'Components: Client', snapshots: [{ answer: 1, diagram: 'Components: Client' }] };
    expect(SessionFrontMatterSchema.parse({ ...frontMatter, type: 'system-design', design }).design).toEqual(design);
  });

  it('names the field of an invalid phase', () => {
    expect(fieldOf({ ...frontMatter, design: { phase: 'coding', timeline: [{ phase: 'requirements', at_ms: 0 }] } })).toBe('design.phase');
  });

  it('reads files without a design block as before', () => {
    expect(SessionFrontMatterSchema.parse(frontMatter).design).toBeUndefined();
  });
});

describe('small talk in the transcript (028)', () => {
  const smallTalk: TranscriptEntry[] = [
    { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi! How has your week been?' },
    { speaker: 'you', kind: 'answer', question: 0, text: 'Busy but good. Yours?' },
    { speaker: 'interviewer', kind: 'question', question: 1, text: 'Great. Tell me about a disagreement.' },
    { speaker: 'you', kind: 'answer', question: 1, text: 'We disagreed on scope.' },
  ];

  it('writes the small talk as its own section before question 1 and reads it back', () => {
    const body = renderTranscript('Behavioral', smallTalk, ['Disagreement']);

    expect(body).toContain('## Small talk\n\n**Interviewer:** Hi! How has your week been?\n\n**You:** Busy but good. Yours?\n\n## Question 1 · Disagreement');
    expect(parseTranscript(body)).toEqual({ ok: true, entries: smallTalk, titles: ['Disagreement'] });
  });

  it('refuses a small talk section after a question', () => {
    const result = parseTranscript('## Question 1 · Q\n\n**Interviewer:** Hi\n\n## Small talk\n\n**Interviewer:** Hello');

    expect(result).toMatchObject({ ok: false, line: 5 });
  });

  it('records the small talk choice in the front matter', () => {
    expect(SessionFrontMatterSchema.parse({ ...frontMatter, small_talk: true }).small_talk).toBe(true);
    expect(SessionFrontMatterSchema.parse(frontMatter).small_talk).toBeUndefined();
  });

  it('reads notes and coach hints, empty when absent (029)', () => {
    const parsed = SessionFrontMatterSchema.parse({
      ...frontMatter,
      answer_notes: [{ answer: 1, question: 1, score: 4, text: 'Clear result.' }],
      coach_hints: [{ question: 1, at_ms: 1000, text: 'Try your launch story.', story: { slug: 'launch', title: 'Launch' } }],
    });
    expect(parsed.answer_notes).toEqual([{ answer: 1, question: 1, score: 4, text: 'Clear result.' }]);
    expect(parsed.coach_hints).toEqual([{ question: 1, at_ms: 1000, text: 'Try your launch story.', story: { slug: 'launch', title: 'Launch' }, auto: false }]);
    expect(SessionFrontMatterSchema.parse(frontMatter)).toMatchObject({ answer_notes: [], coach_hints: [] });
  });
});
