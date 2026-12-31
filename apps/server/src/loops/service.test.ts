import { chmod, mkdir, readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { LoopRequest, RoleDetail } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { createContentLibrary } from '../content/index.ts';
import { markdown, questionMd, SCALE_YAML, writeBuiltIn } from '../content/testing.ts';
import { createHistoryService } from '../history/index.ts';
import { roleDetail } from '../plan/testing.ts';
import { createPracticeService, PracticeError } from '../practice/index.ts';
import { BankError } from '../questionBank/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { createLoopService } from './service.ts';

const tempDir = useTempDir();

const TAXONOMY = stringify({
  categories: [
    { id: 'behavioral', name: 'Behavioral', rounds: ['values'], subcategories: [{ id: 'conflict', name: 'Conflict' }] },
    { id: 'open-ended', name: 'Open-ended', rounds: ['recruiter'], subcategories: [{ id: 'intro', name: 'Intro' }] },
    { id: 'coding', name: 'Coding', subcategories: [{ id: 'graphs', name: 'Graphs' }] },
  ],
});

async function setup(roles: Record<string, RoleDetail> = {}) {
  const dir = await tempDir();
  const builtInDir = join(dir, 'content');
  await writeBuiltIn(builtInDir, {
    'taxonomy.yaml': TAXONOMY,
    'scale.yaml': SCALE_YAML,
    'questions/c1.md': questionMd({ id: 'c1', title: 'Disagreement', tags: ['safety'] }),
    'questions/c2.md': questionMd({ id: 'c2', title: 'Another conflict' }),
    'questions/o1.md': questionMd({ id: 'o1', title: 'Pitch', category: 'open-ended', subcategory: 'intro' }, 'Tell me about yourself.'),
    'questions/g1.md': questionMd({ id: 'g1', title: 'Graph', category: 'coding', subcategory: 'graphs' }),
    'personas/bar-raiser.md': markdown({ name: 'Bar raiser', kind: 'interviewer', pushback: 'high' }, 'Probes.'),
    'personas/friendly-recruiter.md': markdown({ name: 'Friendly recruiter', kind: 'interviewer', pushback: 'low' }, 'Warm.'),
  });
  const libraryDir = join(dir, 'library');
  await mkdir(libraryDir);
  const content = await createContentLibrary({ builtInDir, libraryDir });
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml') });
  const roleService = {
    get: async (slug: string) => {
      const detail = roles[slug];
      if (!detail) throw new BankError('not_found', `There is no role "${slug}".`, 404);
      return detail;
    },
    recordPractice: async () => undefined,
    list: async () => ({ roles: [], issues: [] }),
  };
  const clock = { now: Date.UTC(2026, 11, 30, 9, 0) };
  /** Practice, history and loops as the app wires them; a second call is the app after a restart. */
  const services = () => {
    const practice = createPracticeService({ content, ai, smartFilter: async () => undefined, random: () => 0, now: () => clock.now, roles: roleService });
    const history = createHistoryService({ content, practice, feedback: { release: () => undefined } });
    return { practice, history, loops: createLoopService({ content, practice, history, roles: roleService, now: () => clock.now }) };
  };
  return { ...services(), restart: services, content, libraryDir, clock };
}

const request = (rounds: LoopRequest['rounds'], extra: Partial<LoopRequest> = {}): LoopRequest => ({ level: 'senior_em', length: { kind: 'minutes', minutes: 45 }, rounds, ...extra });
const VALUES = { name: 'Values', type: 'behavioral', persona: 'bar-raiser' };
const RECRUITER = { name: 'Recruiter screen', type: 'open-ended', persona: 'friendly-recruiter' };

async function refusal(promise: Promise<unknown>): Promise<BankError> {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(BankError);
  return error as BankError;
}

describe('loops.create', () => {
  it('saves the loop and starts round 1 as an ordinary session with the loop link', async () => {
    const { loops, libraryDir } = await setup();
    const { loop, session } = await loops.create(request([RECRUITER, VALUES]));
    expect(loop).toMatchObject({ id: '2026-12-30-em-loop', title: 'Senior EM loop', next: 2, running: 1 });
    expect(session.setup).toMatchObject({ type: 'open-ended', persona: 'friendly-recruiter', pushback: 'low', source: { kind: 'category' }, length: { kind: 'minutes', minutes: 45 }, feedback: 'end', loop: { id: loop.id, round: 1, of: 2 } });
    const file = await readFile(join(libraryDir, 'loops', `${loop.id}.yaml`), 'utf8');
    expect(file).toContain(`session: ${session.id}`);
    expect(await readFile(session.file, 'utf8')).toContain(`id: ${loop.id}`);
  });

  it('checks every round first and refuses naming the round, saving nothing', async () => {
    const { loops, libraryDir } = await setup();
    const error = await refusal(loops.create(request([VALUES, { name: 'Coding', type: 'coding', persona: 'bar-raiser' }])));
    expect(error.status).toBe(422);
    expect(error.fields?.[0]?.field).toBe('rounds');
    expect(error.message).toMatch(/^Round 2 \(Coding\): No questions match/);
    expect(await readdir(libraryDir)).toEqual([]);
  });

  it('opens round 1 with small talk and saves the choice, but not round 2 (028)', async () => {
    const { loops, practice, libraryDir } = await setup();
    const { loop, session } = await loops.create(request([RECRUITER, VALUES], { smallTalk: true }));

    expect(session.setup.smallTalk).toBe(true);
    expect(await readFile(join(libraryDir, 'loops', `${loop.id}.yaml`), 'utf8')).toContain('small_talk: true');
    await practice.end(session.id);
    const second = await loops.next(loop.id);
    expect(second.session.setup.smallTalk).toBeUndefined();
  });

  it('refuses small talk when round 1 is a coding round, naming round 1 (028)', async () => {
    const { loops } = await setup();

    const error = await refusal(loops.create(request([{ name: 'Coding', type: 'coding', persona: 'bar-raiser' }, VALUES], { smallTalk: true })));

    expect(error.message).toMatch(/^Round 1 \(Coding\): Small talk is offered/);
  });

  it('keeps a question count for rounds not timed by phase', async () => {
    const { loops } = await setup();
    const { session } = await loops.create(request([VALUES], { length: { kind: 'questions', count: 3 } }));
    expect(session.setup.length).toEqual({ kind: 'questions', count: 3 });
  });

  it('runs a role loop for the role, with the round link only for rounds the role has (research R5)', async () => {
    const role = roleDetail('northwind', { rounds: [{ name: 'Values', date: null, done: false }] });
    const { loops } = await setup({ northwind: role });
    const { loop, session } = await loops.create(request([VALUES, RECRUITER], { role: { slug: 'northwind' }, answerBy: 'typing', interviewerVoice: false }));
    expect(loop).toMatchObject({ id: '2026-12-30-northwind-loop', title: 'Northwind Robotics · Senior EM loop', role: { slug: 'northwind', name: 'Northwind Robotics' } });
    expect(session.setup).toMatchObject({ role: { slug: 'northwind', round: 'Values' }, answerBy: 'typing', interviewerVoice: false });
    expect(session.labels.role).toBe('Northwind Robotics');
  });

  it('links a part of a role round listing several interviews to that role round, and keeps it in the file (D-387)', async () => {
    const onsite = 'Onsite: values, recruiter chat';
    const { loops } = await setup({ northwind: roleDetail('northwind', { rounds: [{ name: onsite, date: null, done: false }] }) });
    const { loop, session } = await loops.create(request([{ ...VALUES, name: 'Onsite: values', roleRound: onsite }], { role: { slug: 'northwind' } }));
    expect(session.setup.role).toEqual({ slug: 'northwind', round: onsite });
    expect(await readFile(loop.file, 'utf8')).toContain(`role_round: "${onsite}"`);
  });

  it('ends a round the loop file could not record, so no round runs unseen', async () => {
    const { practice, content, history, libraryDir } = await setup();
    let started = '';
    const loops = createLoopService({
      content,
      history,
      practice: {
        check: practice.check,
        end: practice.end,
        create: async (round) => {
          const session = await practice.create(round);
          started = session.id;
          await chmod(join(libraryDir, 'loops'), 0o555);
          return session;
        },
      },
    });
    try {
      await expect(loops.create(request([VALUES]))).rejects.toThrow();
      expect((await practice.get(started)).status).toBe('ended-early');
    } finally {
      await chmod(join(libraryDir, 'loops'), 0o755);
    }
  });

  it('refuses a closed role', async () => {
    const { loops } = await setup({ northwind: roleDetail('northwind', { stage: 'closed' }) });
    const error = await refusal(loops.create(request([VALUES], { role: { slug: 'northwind' } })));
    expect(error.message).toMatch(/^Round 1 \(Values\): Northwind Robotics is closed/);
  });
});

describe('loops.get', () => {
  it('answers 404 for an unknown loop and 422 naming the file and field of an invalid one', async () => {
    const { loops, libraryDir } = await setup();
    expect((await refusal(loops.get('nope-loop'))).status).toBe(404);
    await mkdir(join(libraryDir, 'loops'));
    await import('node:fs/promises').then((fs) => fs.writeFile(join(libraryDir, 'loops', 'bad-loop.yaml'), 'id: bad-loop\n'));
    const error = await refusal(loops.get('bad-loop'));
    expect(error.status).toBe(422);
    expect(error.message).toContain('bad-loop.yaml: created:');
  });
});

describe('loops.next', () => {
  it('refuses while a round runs, then starts the next round once it ended', async () => {
    const { loops, practice } = await setup();
    const { loop, session } = await loops.create(request([RECRUITER, VALUES]));
    const running = await refusal(loops.next(loop.id));
    expect([running.status, running.code]).toEqual([409, 'round_running']);
    await practice.end(session.id);
    const second = await loops.next(loop.id);
    expect(second.session.setup).toMatchObject({ type: 'behavioral', persona: 'bar-raiser', pushback: 'high', loop: { id: loop.id, round: 2, of: 2 } });
    expect(second.loop).toMatchObject({ running: 2, next: null });
    await practice.end(second.session.id);
    const finished = await refusal(loops.next(loop.id));
    expect([finished.status, finished.code]).toEqual([409, 'loop_finished']);
    expect((await loops.get(loop.id)).finished).toBe(true);
  });

  it('counts an interrupted round as ended so the next can start', async () => {
    const { loops, restart } = await setup();
    const { loop } = await loops.create(request([RECRUITER, VALUES]));
    // After a restart the round's file still says active, so History reads it as interrupted.
    const after = restart().loops;
    expect((await after.get(loop.id)).rounds[0]!.status).toBe('interrupted');
    await expect(after.next(loop.id)).resolves.toMatchObject({ loop: { running: 2 } });
  });

  it('runs a round again when its session folder was deleted (research R9)', async () => {
    const { loops, practice, libraryDir } = await setup();
    const { loop, session } = await loops.create(request([RECRUITER, VALUES]));
    await practice.end(session.id);
    practice.release(session.id);
    await rm(join(libraryDir, 'sessions', session.id), { recursive: true });
    const again = await loops.next(loop.id);
    expect(again.session.setup.loop).toEqual({ id: loop.id, round: 1, of: 2 });
  });

  it('refuses when the role closed since, naming the round', async () => {
    const roles = { northwind: roleDetail('northwind', { rounds: [{ name: 'Values', date: null, done: false }] }) };
    const { loops, practice } = await setup(roles);
    const { loop, session } = await loops.create(request([VALUES, RECRUITER], { role: { slug: 'northwind' } }));
    await practice.end(session.id);
    roles.northwind = roleDetail('northwind', { stage: 'closed' });
    const error = await refusal(loops.next(loop.id));
    expect(error).toBeInstanceOf(PracticeError);
    expect(error.message).toMatch(/^Round 2 \(Recruiter screen\): Northwind Robotics is closed/);
  });
});
