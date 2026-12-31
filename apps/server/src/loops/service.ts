import { type LoopFile, type LoopRequest, type LoopStarted, type LoopView, localDay, type PracticeSetup, roundLength, type SessionView } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { HistoryService, SessionFact } from '../history/index.ts';
import { PracticeError, type PracticeService } from '../practice/index.ts';
import { BankError } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { createLoopFiles } from './file.ts';
import { loopView, type LoopNames } from './view.ts';

export interface LoopServiceOptions {
  content: ContentLibrary;
  practice: Pick<PracticeService, 'check' | 'create' | 'end'>;
  history: Pick<HistoryService, 'facts'>;
  roles?: Pick<RoleService, 'get'>;
  now?: () => number;
}


type Round = LoopFile['rounds'][number];

const fileLength = (length: LoopRequest['length']): LoopFile['length'] => (length.kind === 'minutes' ? { minutes: length.minutes } : { questions: length.count });
const setupLength = (length: LoopFile['length']): PracticeSetup['length'] => ('minutes' in length ? { kind: 'minutes', minutes: length.minutes } : { kind: 'questions', count: length.questions });

/** A refusal of one round, named for the person (research R4). */
function roundRefusal(error: unknown, number: number, round: Round): unknown {
  if (!(error instanceof BankError) || error.status !== 422) return error;
  return new PracticeError('validation_failed', `Round ${number} (${round.name}): ${error.message}`, 422, 'rounds');
}

/** Full loops (specs/023-full-loop/contracts/api.md): plan, start round by round, and read back. */
export function createLoopService(options: LoopServiceOptions) {
  const { content, practice, history, roles } = options;
  const now = options.now ?? Date.now;
  const files = createLoopFiles(content);

  /** The role's round names, or none when the role cannot be read (practice then refuses the role itself). */
  async function roleRounds(slug: string | undefined): Promise<Set<string>> {
    if (!slug || !roles) return new Set();
    const detail = await roles.get(slug).catch(() => undefined);
    return new Set(detail?.role.rounds.map((r) => r.name) ?? []);
  }

  /** The practice setup of one round (research R5). */
  function setupFor(loop: Omit<LoopFile, 'id'>, round: Round, own: ReadonlySet<string>, number: number): PracticeSetup {
    const pushback = content.snapshot().personas.find((p) => p.id === round.persona)?.pushback ?? 'medium';
    const roleRound = round.role_round ?? round.name;
    const role = loop.role ? { role: own.has(roleRound) ? { slug: loop.role, round: roleRound } : { slug: loop.role } } : {};
    return {
      type: round.type,
      level: loop.level,
      persona: round.persona,
      pushback,
      source: { kind: 'category' },
      length: roundLength(round.type, setupLength(loop.length)),
      feedback: 'end',
      ...role,
      ...(loop.answer_by ? { answerBy: loop.answer_by } : {}),
      ...(loop.interviewer_voice !== undefined ? { interviewerVoice: loop.interviewer_voice } : {}),
      // Small talk opens round 1 only (028, D-466).
      ...(loop.small_talk && number === 1 ? { smallTalk: true } : {}),
    };
  }

  async function names(loop: LoopFile): Promise<LoopNames> {
    const snapshot = content.snapshot();
    const levels = [...snapshot.scale.tracks.em.levels, ...snapshot.scale.tracks.ic.levels];
    const company = loop.role && roles ? await roles.get(loop.role).then((d) => d.role.company, () => undefined) : undefined;
    return {
      type: (id) => snapshot.taxonomy.categories.find((c) => c.id === id)?.name ?? id,
      persona: (id) => snapshot.personas.find((p) => p.id === id)?.name ?? id,
      level: (id) => levels.find((l) => l.id === id)?.name ?? id,
      role: loop.role ? { slug: loop.role, name: company ?? loop.role } : null,
    };
  }

  async function viewOf(loop: LoopFile, file: string): Promise<LoopView> {
    const facts = new Map<string, SessionFact>((await history.facts()).map((f) => [f.id, f]));
    return loopView(loop, file, facts, await names(loop));
  }

  async function read(id: string): Promise<{ loop: LoopFile; file: string }> {
    const read = await files.read(id);
    if (read.ok) return read;
    if ('missing' in read) throw new PracticeError('not_found', `There is no loop "${id}".`, 404);
    throw new PracticeError('validation_failed', `${read.issue.file}: ${read.issue.field}: ${read.issue.message}`, 422, read.issue.field);
  }

  /** Start round `number` (1-based) and record its session in the file. */
  async function start(loop: LoopFile, number: number): Promise<SessionView> {
    const round = loop.rounds[number - 1]!;
    const setup = { ...setupFor(loop, round, await roleRounds(loop.role), number), loop: { id: loop.id, round: number, of: loop.rounds.length } };
    const session = await practice.create(setup).catch((error: unknown) => Promise.reject(roundRefusal(error, number, round)));
    const rounds = loop.rounds.map((r, i) => (i === number - 1 ? { ...r, session: session.id } : r));
    // A round the file cannot record must not run unseen: end it (nothing is answered yet) and refuse.
    await files.write({ ...loop, rounds }).catch(async (error: unknown) => {
      await practice.end(session.id).catch(() => undefined);
      throw error;
    });
    return session;
  }

  async function checkAll(body: Omit<LoopFile, 'id'>): Promise<void> {
    const own = await roleRounds(body.role);
    for (const [i, round] of body.rounds.entries()) {
      await practice.check(setupFor(body, round, own, i + 1)).catch((error: unknown) => Promise.reject(roundRefusal(error, i + 1, round)));
    }
  }

  function trackOf(level: string): string {
    return content.scale().tracks.em.levels.some((l) => l.id === level) ? 'em' : 'ic';
  }

  async function create(request: LoopRequest): Promise<LoopStarted> {
    const body: Omit<LoopFile, 'id'> = {
      created: new Date(now()).toISOString(),
      ...(request.role ? { role: request.role.slug } : {}),
      level: request.level,
      length: fileLength(request.length),
      ...(request.answerBy ? { answer_by: request.answerBy } : {}),
      ...(request.interviewerVoice !== undefined ? { interviewer_voice: request.interviewerVoice } : {}),
      ...(request.smallTalk ? { small_talk: true } : {}),
      rounds: request.rounds.map(({ name, type, persona, roleRound }) => ({ name, type, persona, ...(roleRound ? { role_round: roleRound } : {}) })),
    };
    await checkAll(body);
    const loop = await files.create(localDay(new Date(now())), request.role?.slug ?? trackOf(request.level), body);
    // No partial loop is saved (SC-004): if round 1 still cannot start, the file goes too.
    const session = await start(loop, 1).catch(async (error: unknown) => {
      await files.remove(loop.id).catch(() => undefined);
      throw error;
    });
    const saved = await read(loop.id);
    return { loop: await viewOf(saved.loop, saved.file), session };
  }

  async function get(id: string): Promise<LoopView> {
    const { loop, file } = await read(id);
    return viewOf(loop, file);
  }

  /** Start the first round without a session (research R9); one at a time per loop. */
  const next = (id: string): Promise<LoopStarted> =>
    files.serialized(async () => {
      const { loop, file } = await read(id);
      const view = await viewOf(loop, file);
      if (view.running !== null) throw new PracticeError('round_running', `Round ${view.running} of this loop is still running. End it first.`, 409);
      if (view.next === null) throw new PracticeError('loop_finished', 'Every round of this loop has run.', 409);
      const session = await start(loop, view.next);
      const saved = await read(id);
      return { loop: await viewOf(saved.loop, saved.file), session };
    });

  return { create, get, next };
}

export type LoopService = ReturnType<typeof createLoopService>;
