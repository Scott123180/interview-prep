import { COACH_CHATS_TYPE, type HistoryEntry, type HistoryOptions, type Named, type ReportSummary, type SessionStatus, SOLO_CODING_TYPE, SOLO_TYPE_NAME, type SoloSummary, soloResult } from '@interview-prep/shared';
import type { ContentSnapshot } from '../content/index.ts';
import type { FeedbackRead } from '../feedback/index.ts';
import { localDay } from './filter.ts';
import { NO_PLAN, type PlanContext } from './planContext.ts';
import type { ValidSession } from './sessionIndex.ts';

/** What turns an indexed session into an entry: the content now, and which sessions are running. */
export interface RecordContext {
  snapshot: ContentSnapshot;
  running: (id: string) => boolean;
  /** Role slug → company, for sessions practiced for a role (011). */
  roleNames?: ReadonlyMap<string, string>;
  /** The current plan (030): plan weeks and the items each session counted for. */
  plan?: PlanContext;
}

type FrontMatter = ValidSession['read']['record']['frontMatter'];

const named = (id: string, name: string | undefined): Named => ({ id, name: name ?? id });

/** A solo attempt has no interviewer (036). */
const NO_PERSONA: Named = { id: '', name: 'No interviewer' };
const typeName = (id: string, snapshot: ContentSnapshot) => (id === SOLO_CODING_TYPE ? SOLO_TYPE_NAME : snapshot.taxonomy.categories.find((c) => c.id === id)?.name);

/** Display names from the current content; the id when one is gone (FR-005). */
export function labelsOf(fm: FrontMatter, snapshot: ContentSnapshot): Pick<HistoryEntry, 'type' | 'level' | 'persona'> {
  const levels = [...snapshot.scale.tracks.em.levels, ...snapshot.scale.tracks.ic.levels];
  return {
    type: named(fm.type, typeName(fm.type, snapshot)),
    level: named(fm.level, levels.find((l) => l.id === fm.level)?.name),
    persona: fm.persona === undefined ? NO_PERSONA : named(fm.persona, snapshot.personas.find((p) => p.id === fm.persona)?.name),
  };
}

/** A solo attempt's problem title and result (036, FR-046); null for interviews. */
export function soloSummaryOf(session: ValidSession, snapshot: ContentSnapshot): SoloSummary | null {
  const fm = session.read.record.frontMatter;
  if (!fm.solo) return null;
  const solo = fm.solo;
  const question = fm.questions[0] ?? '';
  return { problem: snapshot.questionsById.get(question)?.title ?? question, result: soloResult(solo), language: solo.solved?.language ?? solo.language, timeMs: solo.solved?.at_ms ?? solo.time_ms, hints: solo.hints.length };
}

export function reportSummary(report: FeedbackRead | undefined): ReportSummary {
  if (!report) return { state: 'none', signal: null };
  return report.ok ? { state: 'ready', signal: report.report.signal } : { state: 'invalid', signal: null };
}

/** A file still marked active is running only if the practice service holds it (else interrupted). A solo attempt is never running: solved or not (D-559). */
export function statusOf(fm: FrontMatter, running: (id: string) => boolean): SessionStatus {
  if (fm.solo) return fm.solo.solved ? 'completed' : 'ended-early';
  if (fm.status !== 'active') return fm.status;
  return running(fm.id) ? 'active' : 'interrupted';
}

const durationOf = (fm: FrontMatter) => (fm.ended === undefined ? null : Math.max(0, Date.parse(fm.ended) - Date.parse(fm.started) - fm.paused_ms));

/** One History row (data-model.md HistoryEntry); `match` is set by the search. */
export function toEntry(session: ValidSession, ctx: RecordContext): HistoryEntry {
  const fm = session.read.record.frontMatter;
  return {
    id: session.id,
    startedAt: fm.started,
    endedAt: fm.ended ?? null,
    status: statusOf(fm, ctx.running),
    ...labelsOf(fm, ctx.snapshot),
    questionCount: fm.questions.length,
    durationMs: durationOf(fm),
    report: reportSummary(session.report),
    match: null,
    role: fm.role === undefined ? null : named(fm.role, ctx.roleNames?.get(fm.role)),
    round: fm.round ?? null,
    loop: fm.loop ?? null,
    planWeek: (ctx.plan ?? NO_PLAN).weekOf(localDay(fm.started)),
    planItems: (ctx.plan ?? NO_PLAN).itemsOf(session.id),
    solo: soloSummaryOf(session, ctx.snapshot),
  };
}

/** The subcategory ids of a session's asked questions in the current content (FR-009). */
export function subcategoriesOf(session: ValidSession, snapshot: ContentSnapshot): Set<string> {
  const ids = session.read.record.frontMatter.questions.map((id) => snapshot.questionsById.get(id)?.subcategory);
  return new Set(ids.filter((id): id is string => id !== undefined));
}

/** Role slug → name: the company, plus the title when another role has the same company (011). */
export function roleNamesOf(roles: readonly { slug: string; company: string; title: string }[]): Map<string, string> {
  const shared = (company: string) => roles.filter((r) => r.company === company).length > 1;
  return new Map(roles.map((r) => [r.slug, shared(r.company) ? `${r.company} · ${r.title}` : r.company]));
}

const COACH_CHATS_OPTION: Named = { id: COACH_CHATS_TYPE, name: 'Coach chats' };

/** Filter choices from the whole record: present types (then "Coach chats" when there are any, 030), subcategories, personas and roles (FR-008; 011 FR-022). */
export function listOptions(sessions: readonly ValidSession[], snapshot: ContentSnapshot, roleNames: ReadonlyMap<string, string> = new Map(), hasChats = false): HistoryOptions {
  const fms = sessions.map((s) => s.read.record.frontMatter);
  const types = new Set(fms.map((fm) => fm.type));
  const subcategories = new Set(sessions.flatMap((s) => [...subcategoriesOf(s, snapshot)]));
  const categories = snapshot.taxonomy.categories;
  const known = categories.filter((c) => types.has(c.id)).map((c) => ({ id: c.id, name: c.name }));
  const solo = types.has(SOLO_CODING_TYPE) ? [{ id: SOLO_CODING_TYPE, name: SOLO_TYPE_NAME }] : [];
  const unknown = [...types].filter((id) => id !== SOLO_CODING_TYPE && !categories.some((c) => c.id === id)).sort().map((id) => named(id, undefined));
  const personaIds = [...new Set(fms.flatMap((fm) => (fm.persona === undefined ? [] : [fm.persona])))];
  const roleIds = [...new Set(fms.flatMap((fm) => (fm.role === undefined ? [] : [fm.role])))];
  return {
    types: [...known, ...solo, ...unknown, ...(hasChats ? [COACH_CHATS_OPTION] : [])],
    subcategories: categories.flatMap((c) => c.subcategories.filter((s) => subcategories.has(s.id)).map((s) => ({ id: s.id, name: s.name, type: c.id }))),
    personas: personaIds.map((id) => named(id, snapshot.personas.find((p) => p.id === id)?.name)).sort((a, b) => a.name.localeCompare(b.name)),
    roles: roleIds.map((id) => named(id, roleNames.get(id))).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
