import type { HistoryEntry, HistoryOptions, Named, ReportSummary, SessionStatus } from '@interview-prep/shared';
import type { ContentSnapshot } from '../content/index.ts';
import type { FeedbackRead } from '../feedback/index.ts';
import type { ValidSession } from './sessionIndex.ts';

/** What turns an indexed session into an entry: the content now, and which sessions are running. */
export interface RecordContext {
  snapshot: ContentSnapshot;
  running: (id: string) => boolean;
}

type FrontMatter = ValidSession['read']['record']['frontMatter'];

const named = (id: string, name: string | undefined): Named => ({ id, name: name ?? id });

/** Display names from the current content; the id when one is gone (FR-005). */
export function labelsOf(fm: FrontMatter, snapshot: ContentSnapshot): Pick<HistoryEntry, 'type' | 'level' | 'persona'> {
  const levels = [...snapshot.scale.tracks.em.levels, ...snapshot.scale.tracks.ic.levels];
  return {
    type: named(fm.type, snapshot.taxonomy.categories.find((c) => c.id === fm.type)?.name),
    level: named(fm.level, levels.find((l) => l.id === fm.level)?.name),
    persona: named(fm.persona, snapshot.personas.find((p) => p.id === fm.persona)?.name),
  };
}

export function reportSummary(report: FeedbackRead | undefined): ReportSummary {
  if (!report) return { state: 'none', signal: null };
  return report.ok ? { state: 'ready', signal: report.report.signal } : { state: 'invalid', signal: null };
}

/** A file still marked active is running only if the practice service holds it (else interrupted). */
export function statusOf(fm: FrontMatter, running: (id: string) => boolean): SessionStatus {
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
  };
}

/** The subcategory ids of a session's asked questions in the current content (FR-009). */
export function subcategoriesOf(session: ValidSession, snapshot: ContentSnapshot): Set<string> {
  const ids = session.read.record.frontMatter.questions.map((id) => snapshot.questionsById.get(id)?.subcategory);
  return new Set(ids.filter((id): id is string => id !== undefined));
}

/** Filter choices from the whole record: present types, subcategories and personas (FR-008). */
export function listOptions(sessions: readonly ValidSession[], snapshot: ContentSnapshot): HistoryOptions {
  const fms = sessions.map((s) => s.read.record.frontMatter);
  const types = new Set(fms.map((fm) => fm.type));
  const subcategories = new Set(sessions.flatMap((s) => [...subcategoriesOf(s, snapshot)]));
  const categories = snapshot.taxonomy.categories;
  const known = categories.filter((c) => types.has(c.id)).map((c) => ({ id: c.id, name: c.name }));
  const unknown = [...types].filter((id) => !categories.some((c) => c.id === id)).sort().map((id) => named(id, undefined));
  const personaIds = [...new Set(fms.map((fm) => fm.persona))];
  return {
    types: [...known, ...unknown],
    subcategories: categories.flatMap((c) => c.subcategories.filter((s) => subcategories.has(s.id)).map((s) => ({ id: s.id, name: s.name, type: c.id }))),
    personas: personaIds.map((id) => named(id, snapshot.personas.find((p) => p.id === id)?.name)).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
