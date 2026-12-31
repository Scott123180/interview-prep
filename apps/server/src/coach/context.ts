import {
  type Attempt,
  type CoachMode,
  type CoachSources,
  type ContextPart,
  type DecidedView,
  equityText,
  formatAmount,
  type OfferView,
  PRIORITY_LABELS,
  type Priority,
  type FeedbackReport,
  type InboxItem,
  type ItemView,
  PLAN_KIND_LABELS,
  type PlanBody,
  type Question,
  type RoleDetail,
  type SessionView,
  WEEKDAY_LABELS,
} from '@interview-prep/shared';

/**
 * What the coach is sent with a message (research R2, D-225): one section per source, each within
 * its own character budget, newest or nearest first; what does not fit is counted as left out.
 * Pure: the data comes from `sources.ts`.
 */

export const BUDGETS = { subject: 9000, plan: 6000, roles: 4000, sessions: 3000, inbox: 2000, stories: 3000, offers: 4000 } as const;
const OFFER_NOTES_CHARS = 300;
const STORY_PART_CHARS = 160;
const MAX_SESSIONS = 10;
const MAX_INBOX = 5;
const MAX_ANSWERS = 3;
const JOB_DESCRIPTION_CHARS = 800;
const INBOX_TEXT_CHARS = 200;

export type SubjectData =
  | { kind: 'session'; id: string; label: string; session: SessionView; report: FeedbackReport | null }
  | { kind: 'question'; id: string; label: string; question: Question; attempts: Attempt[] }
  | { kind: 'offer'; id: string; label: string; offer: OfferView; role: RoleDetail | null }
  | { kind: 'session' | 'question' | 'offer'; id: string; label: string; missing: true };

export interface SessionLine {
  day: string;
  type: string;
  role: string | null;
  round: string | null;
  score: number | null;
  weakest: string[];
}

/** One story as the coach sees it (019): competency names, strength, last rehearsed and the STAR parts, cut. */
export interface StoryLine {
  title: string;
  competencies: string[];
  strength: number | null;
  lastRehearsed: string | null;
  draft: boolean;
  parts: { label: string; text: string }[];
}

export interface ContextInput {
  mode: CoachMode;
  sources: CoachSources;
  subject: SubjectData | null;
  /** The plan (and, for a check-in, the catch-up options); null without a plan. */
  plan: { body: PlanBody; today: string; options: { label: string; summary: string }[] } | null;
  roles: RoleDetail[];
  /** Newest first. */
  sessions: SessionLine[];
  /** Newest first. */
  inbox: InboxItem[];
  /** The story bank (019), by title; empty when the source is off. */
  stories?: StoryLine[];
  /** Offers and priorities (024); null or absent when the source is off. */
  offers?: OffersData | null;
}

/** What the offers source sends (024, research R6). */
export interface OffersData {
  today: string;
  open: OfferView[];
  decided: DecidedView[];
  priorities: Priority[];
}

interface Section {
  part: Omit<ContextPart, 'left'>;
  heading: string;
  units: string[];
  budget: number;
  leftText: (count: number) => string;
  /** Units not offered at all (over the count limit), counted as left out too. */
  extra?: number;
}

export interface BuiltContext {
  parts: ContextPart[];
  text: string;
  line: string;
}

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Units in order while they fit in `budget` (a first unit too long is cut); the rest are counted. */
export function fit(units: readonly string[], budget: number): { kept: string[]; left: number } {
  const kept: string[] = [];
  let used = 0;
  for (const unit of units) {
    const size = unit.length + (kept.length > 0 ? 1 : 0);
    if (used + size > budget) {
      if (kept.length === 0) kept.push(cut(unit, budget));
      break;
    }
    kept.push(unit);
    used += size;
  }
  return { kept, left: units.length - kept.length };
}

// ── Subject (debrief, prep) ──

function reportUnits(report: FeedbackReport): string[] {
  return [
    `Report (${report.rubric.name}, ${report.level.name}): signal ${report.signal}. ${report.summary}`,
    ...report.dimensions.map((d) => `- ${d.name}: ${d.score}/5. ${d.comment}`),
    ...report.questions.map((q) => `Question “${q.title}”: ${q.score}/5. ${q.comment}${q.gaps.length > 0 ? ` Gaps: ${q.gaps.join('; ')}.` : ''}`),
    `Next steps: ${report.nextSteps.join(' ')}`,
  ];
}

function sessionUnits(session: SessionView, report: FeedbackReport | null): string[] {
  const { labels } = session;
  const head = `Session ${session.id}: ${labels.type} mock, level ${labels.level}, interviewer ${labels.persona}${labels.role ? `, for ${labels.role}${session.setup.role?.round ? ` (${session.setup.role.round})` : ''}` : ''}, ${session.startedAt.slice(0, 10)}.`;
  const transcript = session.transcript.map((e) => `${e.speaker === 'you' ? 'You' : 'Interviewer'}${e.question ? ` (Q${e.question})` : ''}: ${e.text}`);
  return [head, ...(report ? reportUnits(report) : ['Not graded yet.']), 'Transcript:', ...transcript];
}

function attemptUnit(attempt: Attempt): string {
  const answers = attempt.entries.filter((e) => e.speaker === 'you').map((e) => e.text).join(' / ');
  const review = attempt.review ? ` Score ${attempt.review.score}/5. ${attempt.review.comment}` : '';
  return `Your answer on ${attempt.startedAt.slice(0, 10)}:${review}\n${answers}`;
}

/** The question's guidance lines that are present: follow-ups, signals, why it is asked and pitfalls (032). */
function questionGuidance(q: Question): string[] {
  return [
    ...(q.followUps.length > 0 ? [`Likely follow-ups: ${q.followUps.join(' ')}`] : []),
    ...(q.signals.length > 0 ? [`Strong answers show: ${q.signals.join('; ')}`] : []),
    ...(q.whyAsked ? [`Why interviewers ask it: ${q.whyAsked}`] : []),
    ...(q.pitfalls.length > 0 ? [`Common pitfalls: ${q.pitfalls.join('; ')}`] : []),
  ];
}

function questionUnits(question: Question, attempts: readonly Attempt[]): string[] {
  const head = [`Question: ${question.title}`, question.text, ...questionGuidance(question)].join('\n');
  return [head, ...attempts.slice(0, MAX_ANSWERS).map(attemptUnit)];
}

function subjectSection(subject: SubjectData): Section {
  const base = { id: 'subject' as const, on: true, available: true };
  if ('missing' in subject) {
    const label = { session: 'This session', question: 'This question', offer: 'This offer' }[subject.kind];
    return { part: { ...base, label, detail: `${label} was deleted.` }, heading: '', units: [], budget: 0, leftText: () => '' };
  }
  if (subject.kind === 'offer') {
    const units = [offerUnit(subject.offer), ...(subject.role ? [roleUnit(subject.role)] : [])];
    return { part: { ...base, label: 'This offer', detail: 'its terms and role' }, heading: 'The offer to focus on', units, budget: BUDGETS.subject, leftText: () => 'its role left out' };
  }
  if (subject.kind === 'session') {
    const detail = subject.report ? 'transcript and report' : 'transcript (not graded yet)';
    return { part: { ...base, label: 'This session', detail }, heading: 'The session to debrief', units: sessionUnits(subject.session, subject.report), budget: BUDGETS.subject, leftText: (n) => `${plural(n, 'later part')} of the transcript left out` };
  }
  const count = Math.min(subject.attempts.length, MAX_ANSWERS);
  const detail = count === 0 ? 'no earlier answers' : `and your ${plural(count, 'earlier answer')}`;
  return { part: { ...base, label: 'This question', detail }, heading: 'The question to prepare', units: questionUnits(subject.question, subject.attempts), budget: BUDGETS.subject, leftText: (n) => `${plural(n, 'older answer')} left out` };
}

// ── Plan ──

function itemLine(item: ItemView, names: ReadonlyMap<string, string>): string {
  const parts = [item.id, item.title, names.get(item.layer) ?? item.layer, PLAN_KIND_LABELS[item.kind].toLowerCase(), `${item.minutes} min`, item.day ? WEEKDAY_LABELS[item.day] : 'any day', item.status === 'todo' ? 'to do' : item.status];
  return `- ${parts.join(' · ')}${item.categoryName ? ` · ${item.categoryName}` : ''}${item.round ? ` · for ${item.round}` : ''}`;
}

function planHead(plan: NonNullable<ContextInput['plan']>, names: ReadonlyMap<string, string>): string[] {
  const { body } = plan;
  const rules = `practice days ${body.rules.practiceDays.map((d) => WEEKDAY_LABELS[d]).join(', ')}; at most ${body.rules.maxMocksPerWeek} mocks a week; foundation at least ${body.rules.foundationFloor}% of each week`;
  return [
    `Today: ${plan.today}. Plan from ${body.start} to ${body.end} (${body.weeks.length} weeks), ${body.weeklyMinutes} minutes a week; ${rules}.`,
    `Schedule: ${body.schedule.label}.${body.schedule.reasons.length > 0 ? ` ${body.schedule.reasons.join(' ')}` : ''}`,
    `Layers: ${body.layers.map((l) => `${l.id} = ${names.get(l.id)}${l.next ? ` (next round: ${l.next.name} on ${l.next.date})` : ''}`).join('; ')}.`,
  ];
}

function planUnits(plan: NonNullable<ContextInput['plan']>): string[] {
  const { body } = plan;
  const names = new Map(body.layers.map((l) => [l.id, l.name]));
  const from = body.currentWeek ?? 1;
  const missed = body.weeks.filter((w) => w.number < from).flatMap((w) => w.items.filter((i) => i.status === 'todo').map((i) => `${itemLine(i, names)} (week ${w.number}, missed)`));
  const weeks = body.weeks.filter((w) => w.number >= from).map((w) => [`Week ${w.number} (${w.start} to ${w.end}${w.current ? ', this week' : ''}): ${w.plannedMinutes} of ${w.availableMinutes} minutes planned${w.flags.length > 0 ? `; ${w.flags.map((f) => f.message).join(' ')}` : ''}`, ...w.items.map((i) => itemLine(i, names))].join('\n'));
  const readiness = body.readiness.length === 0 ? [] : [`Readiness: ${body.readiness.map((r) => `${[r.layerName, r.round, r.categoryName].filter(Boolean).join(' · ')}: ${r.label} (target ${r.target})`).join('; ')}`];
  const options = plan.options.length === 0 ? [] : [`Catch-up options the app offers: ${plan.options.map((o) => `${o.label}: ${o.summary}`).join(' | ')}`];
  return [...planHead(plan, names), ...options, ...(missed.length > 0 ? [`Not done in earlier weeks:\n${missed.join('\n')}`] : []), ...weeks, ...readiness];
}

function planSection(input: ContextInput): Section {
  const part = { id: 'plan' as const, label: 'Prep plan', on: input.sources.plan, available: true };
  const plan = input.plan;
  if (!input.sources.plan || !plan) return { part: { ...part, detail: input.sources.plan ? 'no plan yet' : '' }, heading: '', units: [], budget: 0, leftText: () => '' };
  const { body } = plan;
  const items = body.weeks.reduce((n, w) => n + w.items.length, 0);
  const where = body.currentWeek ? `week ${body.currentWeek} of ${body.weeks.length}` : `${body.weeks.length} weeks`;
  const doneNow = body.weeks.find((w) => w.current)?.items;
  const progress = doneNow ? `, ${doneNow.filter((i) => i.status === 'done').length} of ${doneNow.length} done this week` : '';
  return { part: { ...part, detail: `${where}, ${plural(items, 'item')}${progress}, ${body.schedule.label.toLowerCase()}` }, heading: 'Prep plan', units: planUnits(plan), budget: BUDGETS.plan, leftText: () => 'later weeks left out' };
}

// ── Roles, sessions, inbox ──

function roleUnit({ role, themes }: RoleDetail): string {
  const rounds = role.rounds.map((r) => `${r.name}${r.date ? ` ${r.date}` : ''}${r.done ? ' (done)' : ''}`).join('; ') || 'none yet';
  const lines = [`${role.company} · ${role.title} · stage ${role.stage}${role.levelName ? ` · their level ${role.levelName}` : ''}${role.level ? ` · app level ${role.level.id}` : ''}`, `Rounds: ${rounds}`];
  const confirmed = themes?.status === 'confirmed' ? themes.themes.map((t) => t.name) : [];
  if (confirmed.length > 0) lines.push(`Themes: ${confirmed.join(', ')}`);
  if (role.jobDescription) lines.push(`Job description: ${cut(role.jobDescription.replace(/\s+/g, ' '), JOB_DESCRIPTION_CHARS)}`);
  return lines.join('\n');
}

function rolesSection(input: ContextInput): Section {
  const on = input.sources.roles !== null;
  const detail = !on ? '' : input.roles.length === 0 ? 'none ticked' : input.roles.map((r) => r.role.company).join(', ');
  return { part: { id: 'roles', label: 'Roles', on, available: true, detail }, heading: 'Roles', units: on ? input.roles.map(roleUnit) : [], budget: BUDGETS.roles, leftText: (n) => `${plural(n, 'role')} left out` };
}

function sessionLine(s: SessionLine): string {
  const score = s.score === null ? 'not graded' : `mean score ${s.score.toFixed(1)}/5`;
  return `- ${s.day} · ${s.type}${s.role ? ` · for ${s.role}${s.round ? ` (${s.round})` : ''}` : ''} · ${score}${s.weakest.length > 0 ? ` · weakest: ${s.weakest.join(', ')}` : ''}`;
}

function sessionsSection(input: ContextInput): Section {
  const on = input.sources.sessions;
  const shown = input.sessions.slice(0, MAX_SESSIONS);
  return {
    part: { id: 'sessions', label: 'Recent sessions and reports', on, available: true, detail: on ? plural(shown.length, 'session') : '' }, heading: 'Recent sessions', units: on ? shown.map(sessionLine) : [],
    budget: BUDGETS.sessions, leftText: (n) => `${plural(n, 'older session')} left out`, extra: on ? input.sessions.length - shown.length : 0,
  };
}

function inboxUnit(item: InboxItem): string {
  const summary = item.extraction?.summary ? ` ${item.extraction.summary}` : '';
  return `- ${item.received.slice(0, 10)} · ${item.title} (${item.status}).${summary} Text: ${cut(item.text.replace(/\s+/g, ' '), INBOX_TEXT_CHARS)}`;
}

function inboxSection(input: ContextInput): Section {
  const on = input.sources.inbox;
  const shown = input.inbox.slice(0, MAX_INBOX);
  return {
    part: { id: 'inbox', label: 'Inbox items', on, available: true, detail: on ? plural(shown.length, 'item') : '' }, heading: 'Inbox items', units: on ? shown.map(inboxUnit) : [],
    budget: BUDGETS.inbox, leftText: (n) => `${plural(n, 'older item')} left out`, extra: on ? input.inbox.length - shown.length : 0,
  };
}

function storyUnit(s: StoryLine): string {
  const facts = [s.competencies.join(', ') || 'no competencies', s.strength === null ? 'strength not rated' : `strength ${s.strength}/5`, s.lastRehearsed ? `last rehearsed ${s.lastRehearsed}` : 'never rehearsed', ...(s.draft ? ['draft'] : [])];
  const parts = s.parts.filter((p) => p.text.trim()).map((p) => `${p.label}: ${cut(p.text.replace(/\s+/g, ' '), STORY_PART_CHARS)}`);
  return [`- "${s.title}" · ${facts.join(' · ')}`, ...parts.map((p) => `  ${p}`)].join('\n');
}

function storiesSection(input: ContextInput): Section {
  const on = input.sources.stories;
  const stories = input.stories ?? [];
  return {
    part: { id: 'stories', label: 'Story bank', on, available: true, detail: on ? plural(stories.length, 'story', 'stories') : '' }, heading: 'Story bank', units: on ? stories.map(storyUnit) : [],
    budget: BUDGETS.stories, leftText: (n) => `${plural(n, 'story', 'stories')} left out`,
  };
}

// ── Offers (024) ──

function yearOneText(v: OfferView): string {
  const { cash, options, rsu } = v.yearOne;
  if (cash === null) return 'unknown (no base)';
  return `${formatAmount(cash)}${options ? ' + options (not valued)' : ''}${rsu === 'cliff' ? ' (no RSUs vest in year 1)' : ''}`;
}

function levelText(v: OfferView): string {
  if (!v.levelName) return 'app level not set';
  return `app level ${v.levelName}${v.askedFor ? `, below the role level ${v.askedFor}` : ''}`;
}

/** One offer in one line: terms, estimate, levels and the deadline (research R6). */
export function offerUnit(v: OfferView): string {
  const o = v.offer;
  const amount = (n: number | null) => (n === null ? 'none' : formatAmount(n));
  const equity = equityText(o.equity);
  const team = o.teamMatch ? 'team match still to come' : o.team ? `team ${[o.team.name, o.team.size === null ? null : `${o.team.size} people`].filter(Boolean).join(', ')}` : 'team not given';
  const deadline = o.decideBy === null ? 'no decide-by date' : `decide by ${o.decideBy} (${v.daysLeft! < 0 ? 'passed' : v.daysLeft === 0 ? 'today' : `${v.daysLeft} days left`})`;
  const role = `role: ${v.role.title}${v.role.level ? `; their role level ${v.role.level.name}` : ''}`;
  const parts = [levelText(v), o.currency, `base ${amount(o.base)}`, `bonus target ${o.bonusPercent === null ? 'none' : `${o.bonusPercent}%`}`, `equity ${o.equity ? `${equity.main} (${equity.terms})` : 'none'}`, `sign-on ${amount(o.signOn)}`, `year 1 estimate ${yearOneText(v)}`, team, ...(o.work ? [`work ${o.work}`] : []), deadline];
  return `- ${v.head} (${role}): ${parts.join('; ')}${o.notes ? `. Notes: ${cut(o.notes.replace(/\s+/g, ' '), OFFER_NOTES_CHARS)}` : ''}`;
}

function offersUnits(data: OffersData): string[] {
  const priorities = data.priorities.length === 0 ? 'No priorities given.' : `Priorities: ${data.priorities.map((p) => PRIORITY_LABELS[p]).join(', ')}.`;
  const none = data.open.length > 0 ? [] : [data.decided.length > 0 ? 'There are no open offers.' : 'There are no offers.'];
  const decided = data.decided.length === 0 ? [] : [`Decided: ${data.decided.map((d) => `${d.head} (${d.reason})`).join('; ')}.`];
  return [priorities, ...none, ...data.open.map(offerUnit), ...decided];
}

function offersSection(input: ContextInput): Section {
  const on = input.sources.offers === true;
  const data = on ? input.offers : null;
  const detail = data ? `${plural(data.open.length, 'open offer')}, ${data.priorities.length === 0 ? 'no priorities' : plural(data.priorities.length, 'priority', 'priorities')}` : '';
  return {
    part: { id: 'offers', label: 'Offers and priorities', on, available: true, detail }, heading: 'Offers and priorities', units: data ? offersUnits(data) : [],
    budget: BUDGETS.offers, leftText: (n) => `${plural(n, 'offer')} left out`,
  };
}

/** The summary sentence (FR-009): the parts that send text, or only the messages. */
export function summaryLine(sent: readonly ContextPart[]): string {
  if (sent.length === 0) return 'Only your messages are sent.';
  return `Sent with your next message: ${sent.map((p) => `${p.label.toLowerCase()} (${p.detail}${p.left ? `; ${p.left}` : ''})`).join('; ')}.`;
}

/** The sections, their summary parts and the exact text (empty when nothing is sent). */
export function buildContext(input: ContextInput): BuiltContext {
  const sections = [...(input.subject ? [subjectSection(input.subject)] : []), planSection(input), rolesSection(input), sessionsSection(input), inboxSection(input), storiesSection(input), offersSection(input)];
  const texts: string[] = [];
  const sent: ContextPart[] = [];
  const parts: ContextPart[] = sections.map((s) => {
    const { kept, left } = fit(s.units, s.budget);
    const out = left + (s.extra ?? 0);
    const part = { ...s.part, left: out > 0 ? s.leftText(out) : null };
    if (kept.length > 0) {
      texts.push(`## ${s.heading}\n${kept.join('\n')}`);
      sent.push(part);
    }
    return part;
  });
  return { parts, text: texts.join('\n\n'), line: summaryLine(sent) };
}
