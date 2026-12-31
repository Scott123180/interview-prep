import type { CoachMode, CoachSources, CoachSubject, HistoryEntry, HistoryQuery, RoleDetail } from '@interview-prep/shared';
import type { ContentLibrary } from '../content/index.ts';
import type { FeedbackService } from '../feedback/index.ts';
import type { HistoryService, SessionFact } from '../history/index.ts';
import type { Inbox } from '../inbox/index.ts';
import type { OfferService } from '../offers/index.ts';
import type { PlanService } from '../plan/index.ts';
import type { RoleService } from '../roles/index.ts';
import type { StoryService } from '../stories/index.ts';
import { keyPointsOf } from '@interview-prep/shared';
import type { ContextInput, OffersData, SessionLine, StoryLine, SubjectData } from './context.ts';

/**
 * Reads what the coach may be sent from the other modules' public interfaces, on every message
 * (FR-010). Only the sources that are on are read.
 */
export interface SourceDeps {
  content: Pick<ContentLibrary, 'snapshot'>;
  plans: Pick<PlanService, 'view' | 'catchUp'>;
  roles: Pick<RoleService, 'list' | 'get'>;
  history: Pick<HistoryService, 'list' | 'facts' | 'attempts'>;
  feedback: Pick<FeedbackService, 'view'>;
  inbox: Pick<Inbox, 'view'>;
  /** The story bank (019); without it the story source sends nothing. */
  stories?: Pick<StoryService, 'list' | 'competencies'>;
  /** Offers (024); without it the offers source sends nothing and offer subjects read as deleted. */
  offers?: Pick<OfferService, 'view'>;
}

const isActive = (r: { archived: boolean; stage: string }) => !r.archived && r.stage !== 'closed';
const dayText = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** "Behavioral mock — Dec 9, 2026 · Northwind Robotics". */
export const sessionLabel = (e: Pick<HistoryEntry, 'type' | 'startedAt' | 'role'>) => `${e.type.name} mock — ${dayText(e.startedAt)}${e.role ? ` · ${e.role.name}` : ''}`;

function weakest(fact: SessionFact | undefined): string[] {
  return [...(fact?.dimensions ?? [])].filter((d) => d.score <= 2).sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.name);
}

export function createSources(deps: SourceDeps) {
  async function activeRoles(): Promise<{ slug: string; name: string }[]> {
    return (await deps.roles.list()).roles.filter(isActive).map((r) => ({ slug: r.slug, name: `${r.company} · ${r.title}` }));
  }

  /** Newest finished sessions with at least one answer, newest first. */
  async function recentSessions(): Promise<HistoryEntry[]> {
    const [list, facts] = await Promise.all([deps.history.list({} as HistoryQuery), deps.history.facts()]);
    const answered = new Set(facts.filter((f) => f.answered && f.status !== 'active').map((f) => f.id));
    // A solo coding attempt (036) is not an interview: there is no transcript or report to debrief.
    return list.sessions.filter((e) => answered.has(e.id) && !e.solo).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  async function offersData(): Promise<OffersData | null> {
    if (!deps.offers) return null;
    const view = await deps.offers.view();
    return { today: view.today, open: view.open, decided: view.decided, priorities: view.priorities };
  }

  /** The offer a conversation is about (024): its view from the comparison, and its role. */
  async function offerSubject(id: string): Promise<SubjectData> {
    const data = await offersData();
    const offer = data && [...data.open, ...data.decided].find((v) => v.offer.slug === id);
    if (!offer) return { kind: 'offer', id, label: id, missing: true };
    const role = await deps.roles.get(id).catch(() => null);
    return { kind: 'offer', id, label: offer.head, offer, role };
  }

  async function subject(value: CoachSubject | null): Promise<SubjectData | null> {
    if (!value) return null;
    if (value.kind === 'offer') return offerSubject(value.id);
    if (value.kind === 'session') {
      const view = await deps.feedback.view(value.id).catch(() => undefined);
      if (!view) return { kind: 'session', id: value.id, label: value.id, missing: true };
      const label = `${view.session.labels.type} mock — ${dayText(view.session.startedAt)}`;
      return { kind: 'session', id: value.id, label, session: view.session, report: view.report };
    }
    const question = deps.content.snapshot().questionsById.get(value.id);
    if (!question) return { kind: 'question', id: value.id, label: value.id, missing: true };
    const attempts = (await deps.history.attempts(value.id)).attempts.filter((a) => a.entries.some((e) => e.speaker === 'you'));
    return { kind: 'question', id: value.id, label: question.title, question, attempts: attempts.sort((a, b) => b.startedAt.localeCompare(a.startedAt)) };
  }

  async function plan(mode: CoachMode): Promise<ContextInput['plan']> {
    const view = await deps.plans.view();
    if (!view.plan) return null;
    const checkIn = mode === 'check-in' && view.plan.currentWeek !== null;
    const options = checkIn ? (await deps.plans.catchUp().catch(() => undefined))?.options.filter((o) => o.available).map((o) => ({ label: o.label, summary: o.summary })) : [];
    return { body: view.plan, today: view.today, options: options ?? [] };
  }

  async function roleDetails(slugs: readonly string[] | null): Promise<RoleDetail[]> {
    if (!slugs) return [];
    return (await Promise.all(slugs.map((s) => deps.roles.get(s).catch(() => undefined)))).filter((d) => d !== undefined);
  }

  async function sessionLines(): Promise<SessionLine[]> {
    const [entries, facts] = await Promise.all([recentSessions(), deps.history.facts()]);
    const byId = new Map(facts.map((f) => [f.id, f]));
    return entries.map((e) => ({ day: e.startedAt.slice(0, 10), type: e.type.name, role: e.role?.name ?? null, round: e.round, score: byId.get(e.id)?.score ?? null, weakest: weakest(byId.get(e.id)) }));
  }

  async function inboxItems(): Promise<ContextInput['inbox']> {
    const view = await deps.inbox.view();
    return view.items.filter((i) => i.status !== 'dismissed').sort((a, b) => b.received.localeCompare(a.received));
  }

  /** Every story by title, with competency names (D-309). */
  async function storyLines(): Promise<StoryLine[]> {
    if (!deps.stories) return [];
    const [stories, competencies] = await Promise.all([deps.stories.list(), deps.stories.competencies()]);
    const names = new Map(competencies.map((c) => [c.id, c.name]));
    return [...stories].sort((a, b) => a.title.localeCompare(b.title)).map((s) => ({
      title: s.title, competencies: s.competencies.map((c) => names.get(c) ?? c), strength: s.strength, lastRehearsed: s.lastRehearsed, draft: s.draft,
      parts: keyPointsOf(s).map((p) => ({ label: p.label, text: p.text })),
    }));
  }

  /** The context data for one message: only the sources that are on are read. */
  async function gather(mode: CoachMode, sources: CoachSources, value: CoachSubject | null): Promise<ContextInput> {
    const [subjectData, planData, roles, sessions, inbox, stories, offers] = await Promise.all([
      subject(value), sources.plan ? plan(mode) : null, roleDetails(sources.roles), sources.sessions ? sessionLines() : [], sources.inbox ? inboxItems() : [], sources.stories ? storyLines() : [],
      sources.offers === true ? offersData() : null,
    ]);
    return { mode, sources, subject: subjectData, plan: planData, roles, sessions, inbox, stories, offers };
  }

  /** Open offers by role slug, for the subject line of a new conversation. */
  async function openOffers(): Promise<{ slug: string; label: string }[]> {
    return ((await offersData())?.open ?? []).map((v) => ({ slug: v.offer.slug, label: v.head }));
  }

  return { activeRoles, recentSessions, subject, gather, openOffers };
}

export type Sources = ReturnType<typeof createSources>;
