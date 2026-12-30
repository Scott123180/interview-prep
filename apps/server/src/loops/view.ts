import { type LoopFile, type LoopRoundView, type LoopView, loopDebrief, roundLength, type SessionLength } from '@interview-prep/shared';
import type { SessionFact } from '../history/index.ts';

/** Display names, with the id as fallback when something is gone from the content. */
export interface LoopNames {
  type(id: string): string;
  persona(id: string): string;
  level(id: string): string;
  /** The loop's role and its company, or null for General. */
  role: { slug: string; name: string } | null;
}

const lengthOf = (file: LoopFile['length']): SessionLength => ('minutes' in file ? { kind: 'minutes', minutes: file.minutes } : { kind: 'questions', count: file.questions });
const oneDecimal = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

function roundView(round: LoopFile['rounds'][number], index: number, length: SessionLength, facts: ReadonlyMap<string, SessionFact>, names: LoopNames): LoopRoundView {
  const fact = round.session === undefined ? undefined : facts.get(round.session);
  const timed = roundLength(round.type, length);
  const report = fact?.signal ? { signal: fact.signal, score: oneDecimal(fact.score) } : null;
  return {
    number: index + 1,
    name: round.name,
    type: { id: round.type, name: names.type(round.type) },
    persona: { id: round.persona, name: names.persona(round.persona) },
    minutes: timed.kind === 'minutes' ? timed.minutes : null,
    session: fact?.id ?? null,
    status: fact?.status ?? 'not-started',
    report,
    gradable: fact !== undefined && fact.status !== 'active' && fact.answered && report === null,
  };
}

/** The loop as the page shows it, derived from its file and the sessions' facts (data-model.md LoopView). */
export function loopView(loop: LoopFile, file: string, facts: ReadonlyMap<string, SessionFact>, names: LoopNames): LoopView {
  const length = lengthOf(loop.length);
  const rounds = loop.rounds.map((r, i) => roundView(r, i, length, facts, names));
  const running = rounds.find((r) => r.status === 'active')?.number ?? null;
  const next = rounds.find((r) => r.status === 'not-started')?.number ?? null;
  const level = { id: loop.level, name: names.level(loop.level) };
  return {
    id: loop.id,
    file,
    title: names.role ? `${names.role.name} · ${level.name} loop` : `${level.name} loop`,
    role: names.role,
    level,
    createdAt: loop.created,
    rounds,
    next,
    running,
    finished: next === null && running === null,
    // A round ended before any answer has nothing to grade; the debrief goes by the other rounds.
    debrief: next === null && running === null ? loopDebrief(rounds.filter((r) => r.report !== null || r.gradable)) : null,
  };
}
