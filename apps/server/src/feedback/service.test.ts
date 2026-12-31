import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { DesignView, GradeEvent, TranscriptEntry } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { describe, expect, it, vi } from 'vitest';
import { AiFailure, type AiRuntime, createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { questionMd, writeBuiltIn } from '../content/testing.ts';
import { createPracticeService } from '../practice/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createFeedbackService } from './service.ts';
import { grade, sessionFileText, transcript } from './testing.ts';

const tempDir = useTempDir();
const ID = '2026-12-21-behavioral-hiring-manager';
const NOW = Date.UTC(2026, 11, 21, 10, 0);

const RUBRIC = stringify({
  name: 'Behavioral (EM)',
  categories: ['behavioral'],
  tracks: ['em'],
  dimensions: [
    { id: 'structure', name: 'Structure (STAR)', description: 'STAR.', expectations: { senior_em: 'Crisp.' }, signals: ['Ends with a result'] },
    { id: 'specifics', name: 'Specifics and metrics', description: 'Numbers.', signals: ['Quantifies'] },
  ],
});

/** Holds every grader call until `release()`. */
function gated(ai: AiRuntime) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  const runtime: AiRuntime = {
    ...ai,
    forJob(job) {
      const inner = ai.forJob(job);
      return { ...inner, complete: async (request) => (await gate, inner.complete(request)) };
    },
  };
  return { runtime, release };
}

/** The first `failures` grader calls fail with the given kind; later calls answer as scripted. */
function failingFirst(ai: AiRuntime, kinds: AiFailure['kind'][]) {
  let calls = 0;
  return {
    ...ai,
    forJob(job) {
      const inner = ai.forJob(job);
      return {
        ...inner,
        complete: async (request) => {
          const kind = kinds[calls++];
          if (kind) throw new AiFailure(kind, 'fake', `No structured output; the model wrote: "attempt ${calls}"`);
          return inner.complete(request);
        },
      };
    },
  } satisfies AiRuntime;
}

const NORTHWIND = { company: 'Northwind Robotics', values: [{ name: 'Safety first', description: 'Stop the line.', sources: ['https://x.example/v'] }] };

const SMALL_TALK_RUBRIC = stringify({
  name: 'Small talk',
  categories: ['behavioral'],
  dimensions: [
    { id: 'warmth', name: 'Warmth and rapport', description: 'Friendly.', signals: ['Returns the greeting'] },
    { id: 'brevity', name: 'Brevity', description: 'Short.', signals: ['Short'] },
  ],
});
const SMALL_TALK: TranscriptEntry[] = [
  { speaker: 'interviewer', kind: 'small-talk', question: 0, text: 'Hi! Did you have a good weekend?' },
  { speaker: 'you', kind: 'answer', question: 0, text: 'I went sailing on the lake, thanks.' },
];
const SMALL_TALK_GRADE = { dimensions: [{ id: 'warmth', score: 4, comment: 'Friendly.' }, { id: 'brevity', score: 5, comment: 'Short.' }], summary: 'Warm and brief.', tip: 'Ask something back.' };

async function setup(options: { script?: FakeScript; live?: boolean; gate?: boolean; now?: () => number; forRole?: boolean; design?: DesignView; failFirst?: AiFailure['kind'][]; smallTalk?: boolean } = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, { 'questions/people-underperformer.md': questionMd({ id: 'people-underperformer', title: 'Managing an underperformer' }), 'rubrics/behavioral-em.yaml': RUBRIC, 'rubrics/small-talk.yaml': SMALL_TALK_RUBRIC });
  const libraryDir = join(dir, 'library');
  const folder = join(libraryDir, 'sessions', ID);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, 'session.md'), sessionFileText(ID, 'completed', options.smallTalk ? [...SMALL_TALK, ...transcript] : transcript));
  await writeFile(join(folder, 'scratchpad.md'), 'secret scratchpad notes');
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const fake = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), fakeScript: options.script ?? { complete: { 'grader/system': grade() } } });
  const gate = gated(fake);
  const ai = options.gate ? gate.runtime : options.failFirst ? failingFirst(fake, options.failFirst) : fake;
  const sessions = createPracticeService({ content, ai, smartFilter: async () => undefined });
  // A live (still running) session is the only kind with status `active` (006).
  const live = options.live ? { get: async (id: string) => ({ ...(await sessions.get(id)), status: 'active' as const }) } : sessions;
  // A session practiced for a role whose values were accepted from research (018).
  const forRole = { get: async (id: string) => { const s = await sessions.get(id); return { ...s, setup: { ...s.setup, role: { slug: 'northwind' } } }; } };
  // A system design round (020) carries its phases, diagram text and notes in the view.
  const forDesign = { get: async (id: string) => ({ ...(await sessions.get(id)), design: options.design }) };
  const practice = options.forRole ? forRole : options.design ? forDesign : live;
  const roleValues = async (slug: string) => (slug === 'northwind' ? NORTHWIND : undefined);
  const service = createFeedbackService({ content, ai, practice: { saveAnswerNote: sessions.saveAnswerNote, ...practice }, roleValues, now: options.now ?? (() => NOW) });
  return { service, fake, release: gate.release, file: join(folder, 'feedback.md') };
}

async function collect(events: AsyncIterable<GradeEvent>): Promise<GradeEvent[]> {
  const all: GradeEvent[] = [];
  for await (const event of events) all.push(event);
  return all;
}

const graderCalls = (fake: AiRuntime) => fake.fake!.calls.filter((c) => c.kind === 'complete');
const fileExists = (file: string) => readFile(file).then(() => true, () => false);

describe('small-talk rating (028)', () => {
  const doneReport = (events: GradeEvent[]) => {
    const last = events.at(-1);
    return last?.type === 'done' ? last.feedback.report : null;
  };

  it('rates the small talk in a separate request and saves it with the report', async () => {
    const { service, fake, file } = await setup({ smallTalk: true, script: { complete: { 'grader/system': grade(), 'grader/small-talk': SMALL_TALK_GRADE } } });

    const report = doneReport(await collect(await service.grade(ID, false)));

    expect(report?.smallTalk).toMatchObject({ rating: 4.5, summary: 'Warm and brief.', tip: 'Ask something back.' });
    expect(report?.dimensions.map((d) => d.id)).toEqual(['structure', 'specifics']);
    const calls = graderCalls(fake);
    expect(calls.map((c) => c.promptId).sort()).toEqual(['grader/small-talk', 'grader/system']);
    expect(calls.find((c) => c.promptId === 'grader/system')?.prompt).not.toContain('sailing');
    expect(calls.find((c) => c.promptId === 'grader/small-talk')?.prompt).toContain('sailing');
    expect(await readFile(file, 'utf8')).toContain('small_talk:');
  });

  it('keeps the main report when the small-talk rating fails, with the reason', async () => {
    const { service, file } = await setup({ smallTalk: true, script: { complete: { 'grader/system': grade(), 'grader/small-talk': { fail: 'usage_limit' } } } });

    const report = doneReport(await collect(await service.grade(ID, false)));

    expect(report?.signal).toBe('lean-hire');
    expect(report?.smallTalk).toEqual({ failure: expect.any(String) });
    expect(await fileExists(file)).toBe(true);
  });

  it('makes no small-talk request for a session without small talk', async () => {
    const { service, fake } = await setup();

    const report = doneReport(await collect(await service.grade(ID, false)));

    expect(report?.smallTalk).toBeUndefined();
    expect(graderCalls(fake).map((c) => c.promptId)).toEqual(['grader/system']);
  });
});

describe('feedback view', () => {
  it('has no report before grading, with the rubric and grader it would use', async () => {
    const { service, file } = await setup();

    const view = await service.view(ID);

    expect(view).toMatchObject({ state: 'none', file, report: null, blocked: null, failure: null, rubric: { id: 'behavioral-em', name: 'Behavioral (EM)' } });
    expect(view.grader).toEqual({ provider: 'fake', model: 'claude-opus-5-5', effort: 'high' });
  });

  it('says why a running interview cannot be graded', async () => {
    const { service } = await setup({ live: true });

    expect((await service.view(ID)).blocked).toBe('This interview is still running. End it to get your report.');
    await expect(service.grade(ID, false)).rejects.toMatchObject({ code: 'session_active', status: 409 });
  });

  it('shows a hand-broken report file as invalid, naming the field', async () => {
    const { service, file } = await setup();
    await writeFile(file, '---\nsignal: maybe\n---\n');

    const view = await service.view(ID);

    expect(view.state).toBe('invalid');
    expect(view.issue).toMatchObject({ file, field: 'session' });
  });
});

describe('grading', () => {
  it('streams its steps, then saves feedback.md and returns the ready report', async () => {
    const { service, file } = await setup();

    const events = await collect(await service.grade(ID, false));

    expect(events.filter((e) => e.type === 'step').map((e) => e.step)).toEqual(['preparing', 'grading', 'checking', 'saving']);
    const done = events.at(-1);
    expect(done?.type).toBe('done');
    const report = done?.type === 'done' ? done.feedback.report : null;
    expect(report).toMatchObject({ session: ID, graded: new Date(NOW).toISOString(), signal: 'lean-hire', level: { id: 'senior_em', name: 'Senior EM' }, rubric: { id: 'behavioral-em' }, ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'high' } });
    expect(await readFile(file, 'utf8')).toContain('signal: lean-hire');
  });

  it('makes one grader call with the transcript and never the scratchpad', async () => {
    const { service, fake } = await setup();

    await collect(await service.grade(ID, false));

    const calls = graderCalls(fake);
    expect(calls.map((c) => c.promptId)).toEqual(['grader/system']);
    expect(calls[0]?.prompt).toContain('I hired four engineers in a quarter');
    expect(calls[0]?.prompt).not.toContain('secret scratchpad notes');
  });

  it('reads the report back from the file and lists questions no longer in the library', async () => {
    const { service } = await setup();
    await collect(await service.grade(ID, false));

    const view = await service.view(ID);

    expect(view.state).toBe('ready');
    expect(view.report?.questions.map((q) => q.id)).toEqual(['people-underperformer', 'people-hiring']);
    expect(view.missingQuestions).toEqual(['people-hiring', 'behavioral-failure']);
  });

  it("grades a role session with the role's company values and names them in the report (018)", async () => {
    const valuesGrade = grade({ dimensions: [...grade().dimensions, { id: 'company-values', score: 3, comment: 'Safety shows.', evidence: [] }] });
    const { service, fake } = await setup({ forRole: true, script: { complete: { 'grader/system': valuesGrade } } });

    const events = await collect(await service.grade(ID, false));

    expect(graderCalls(fake)[0]?.prompt).toContain('# Company values (Northwind Robotics)');
    const report = events.at(-1)?.type === 'done' ? (events.at(-1) as Extract<GradeEvent, { type: 'done' }>).feedback.report : null;
    expect(report?.values).toEqual({ company: 'Northwind Robotics', names: ['Safety first'] });
    expect(report?.dimensions.at(-1)).toMatchObject({ id: 'company-values', name: 'Company values', score: 3 });
    expect((await service.view(ID)).report?.values).toEqual({ company: 'Northwind Robotics', names: ['Safety first'] });
  });

  it('grades a general session without company values', async () => {
    const { service, fake } = await setup();
    const events = await collect(await service.grade(ID, false));
    expect(graderCalls(fake)[0]?.prompt).not.toContain('Company values');
    expect(events.at(-1)?.type === 'done' && (events.at(-1) as Extract<GradeEvent, { type: 'done' }>).feedback.report?.values).toBeUndefined();
  });

  it('lists asked questions no longer in the library before any grade', async () => {
    const { service } = await setup();

    expect((await service.view(ID)).missingQuestions).toEqual(['people-hiring', 'behavioral-failure']);
  });
});

describe('grading failures and grading again', () => {
  it('reports a typed failure, writes nothing and keeps the failure for the view', async () => {
    const { service, file } = await setup({ script: { complete: { 'grader/system': { fail: 'usage_limit' } } } });

    const events = await collect(await service.grade(ID, false));

    const last = events.at(-1);
    expect(last?.type === 'failure' ? last.failure.kind : undefined).toBe('usage_limit');
    expect(await fileExists(file)).toBe(false);
    expect((await service.view(ID)).failure?.kind).toBe('usage_limit');
  });

  it('treats a grade with mostly invented quotes as unusable', async () => {
    const invented = grade();
    for (const d of invented.dimensions) d.evidence = ['never said this'];
    for (const q of invented.questions) q.highlights = [{ quote: 'nor this', kind: 'strong', note: '' }];
    const { service, file } = await setup({ script: { complete: { 'grader/system': invented } } });

    const last = (await collect(await service.grade(ID, false))).at(-1);

    expect(last?.type === 'failure' ? last.failure.kind : undefined).toBe('invalid_output');
    expect(await fileExists(file)).toBe(false);
  });

  it('asks once more after an unusable answer and saves the second grade (026, D-442)', async () => {
    const { service, file } = await setup({ failFirst: ['invalid_output'] });

    const events = await collect(await service.grade(ID, false));

    expect(events.filter((e) => e.type === 'step').map((e) => (e.type === 'step' ? e.step : ''))).toContain('retrying');
    expect(events.at(-1)?.type).toBe('done');
    expect(await fileExists(file)).toBe(true);
  });

  it('fails with the technical detail when the second answer is unusable too', async () => {
    const { service, file } = await setup({ failFirst: ['invalid_output', 'invalid_output'] });

    const last = (await collect(await service.grade(ID, false))).at(-1);

    expect(last?.type === 'failure' ? last.failure : undefined).toMatchObject({ kind: 'invalid_output', detail: 'No structured output; the model wrote: "attempt 2"' });
    expect((await service.view(ID)).failure?.detail).toBe('No structured output; the model wrote: "attempt 2"');
    expect(await fileExists(file)).toBe(false);
  });

  it('does not retry other failures such as a timeout', async () => {
    const { service, fake } = await setup({ failFirst: ['timeout'] });

    const last = (await collect(await service.grade(ID, false))).at(-1);

    expect(last?.type === 'failure' ? last.failure.kind : undefined).toBe('timeout');
    expect(graderCalls(fake)).toHaveLength(0);
  });

  it('keeps the first items up to the report limits of a grade with too many', async () => {
    const many = grade();
    many.questions[0]!.gaps = ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'];
    many.nextSteps = ['n1', 'n2', 'n3', 'n4', 'n5'];
    const { service } = await setup({ script: { complete: { 'grader/system': many } } });

    const last = (await collect(await service.grade(ID, false))).at(-1);

    const report = last?.type === 'done' ? last.feedback.report : null;
    expect(report?.questions[0]?.gaps).toEqual(['g1', 'g2', 'g3', 'g4']);
    expect(report?.nextSteps).toEqual(['n1', 'n2', 'n3', 'n4']);
  });

  it('refuses to replace a report unless asked, then overwrites it', async () => {
    let now = NOW;
    const { service, file } = await setup({ now: () => now });
    await collect(await service.grade(ID, false));

    await expect(service.grade(ID, false)).rejects.toMatchObject({ code: 'report_exists', status: 409 });
    now += 60_000;
    await collect(await service.grade(ID, true));

    expect(await readFile(file, 'utf8')).toContain(new Date(now).toISOString());
  });

  it('keeps the old report when grading again fails', async () => {
    const { service, file } = await setup({ script: { complete: { 'grader/system': { fail: 'timeout' } } } });
    await writeFile(file, 'old report');

    await collect(await service.grade(ID, true));

    expect(await readFile(file, 'utf8')).toBe('old report');
  });

  it('joins a running grade instead of starting another', async () => {
    const { service, fake, release } = await setup({ gate: true });
    const first = await service.grade(ID, false);
    const second = await service.grade(ID, false);

    expect((await service.view(ID)).state).toBe('grading');
    release();
    const [a, b] = await Promise.all([collect(first), collect(second)]);

    expect(a.at(-1)?.type).toBe('done');
    expect(b.at(-1)?.type).toBe('done');
    expect(graderCalls(fake)).toHaveLength(1);
  });

  it('finishes and saves a grade whose reader went away', async () => {
    const { service, release, file } = await setup({ gate: true });
    const events = await service.grade(ID, false);
    for await (const event of events) {
      expect(event.type).toBe('step');
      break;
    }

    release();
    await service.idle(ID);

    expect(await fileExists(file)).toBe(true);
  });

  it('closes its readers without crashing when the view cannot be read after grading', async () => {
    const { service, file } = await setup();
    await mkdir(file);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const events = await collect(await service.grade(ID, true));
    await service.idle(ID);

    expect(events.every((e) => e.type === 'step')).toBe(true);
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });
});


describe('release before a delete', () => {
  it('refuses while the session is being graded, then allows it once grading ends', async () => {
    const { service, release } = await setup({ gate: true });
    const events = collect(await service.grade(ID, false));

    expect(() => service.release(ID)).toThrow(expect.objectContaining({ code: 'session_busy', status: 409 }));
    release();
    await events;
    expect(() => service.release(ID)).not.toThrow();
  });

  it('forgets the last grading failure so a later session with the same id starts clean', async () => {
    const { service } = await setup({ script: { complete: { 'grader/system': { fail: 'usage_limit' } } } });
    await collect(await service.grade(ID, false));

    service.release(ID);

    expect((await service.view(ID)).failure).toBeNull();
  });
});

describe('a session deleted while it is graded', () => {
  it('writes no report and leaves no folder behind', async () => {
    const { service, release, file } = await setup({ gate: true });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const events = collect(await service.grade(ID, false));

    await rm(dirname(file), { recursive: true });
    release();
    const last = (await events).at(-1);

    expect(last?.type).toBe('failure');
    expect(await fileExists(dirname(file))).toBe(false);
    errors.mockRestore();
  });

  it('refuses a delete while a grade is still reading the session', async () => {
    const { service } = await setup();

    const pending = service.grade(ID, false);
    expect(() => service.release(ID)).toThrow(expect.objectContaining({ code: 'session_busy' }));
    await collect(await pending);
  });
});


describe('grading a system design round (020)', () => {
  const MIN = 60_000;
  const design: DesignView = {
    phase: 'wrap-up',
    phases: [
      { id: 'requirements', name: 'Requirements', budgetMs: 5 * MIN, usedMs: 6 * MIN, state: 'done' },
      { id: 'wrap-up', name: 'Wrap-up', budgetMs: 5 * MIN, usedMs: MIN, state: 'current' },
    ],
    suggested: null,
    diagram: 'Components: Client; Shortener service',
    notes: '- 100M redirects/day',
  };

  it('sends the phase timeline, diagram text and notes, and saves the phase review and diagram comments', async () => {
    const script = { complete: { 'grader/system': grade({ phases: [{ id: 'requirements', comment: 'Scoped well, a minute over.' }], diagramComments: ['Add a cache in front of the store.'] }) } };
    const { service, fake, file } = await setup({ design, script });
    const events = await collect(await service.grade(ID, false));
    const prompt = graderCalls(fake)[0]?.prompt ?? '';
    expect(prompt).toContain('# System design');
    expect(prompt).toContain('Components: Client; Shortener service');
    expect(prompt).toContain('- 100M redirects/day');
    expect(prompt).toContain('- Requirements: 6:00 used of 5:00 (done), id requirements');
    const done = events.at(-1);
    const report = done?.type === 'done' ? done.feedback.report : null;
    expect(report?.design).toEqual({
      phases: [
        { id: 'requirements', name: 'Requirements', budget: 300, used: 360, reached: true, comment: 'Scoped well, a minute over.' },
        { id: 'wrap-up', name: 'Wrap-up', budget: 300, used: 60, reached: true, comment: '' },
      ],
      comments: ['Add a cache in front of the store.'],
    });
    const text = await readFile(file, 'utf8');
    expect(text).toContain('## Phase review');
    expect(text).toContain('| Requirements | 6:00 of 5:00 | Scoped well, a minute over. |');
    expect(text).toContain('## Diagram comments');
    expect(text).toContain('- Add a cache in front of the store.');
  });

  it('leaves the design section out for other sessions', async () => {
    const { service, fake } = await setup();
    const events = await collect(await service.grade(ID, false));
    expect(graderCalls(fake)[0]?.prompt).not.toContain('# System design');
    const done = events.at(-1);
    expect(done?.type === 'done' ? done.feedback.report?.design : 'x').toBeUndefined();
  });
});
