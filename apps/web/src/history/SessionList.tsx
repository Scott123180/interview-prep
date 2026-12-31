import { type CoachChatEntry, formatClock, type HistoryEntry, LANGUAGE_NAMES, loopRoundLabel, type PlanSpan, type SearchMatch, SOLO_RESULT_LABELS } from '@interview-prep/shared';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { dayLabel, reportLabel, statusLabel } from './format.ts';
import type { HistoryRecord } from './records.ts';
import { groupByWeek } from './weeks.ts';

/** The snippet text with each matched range in a `mark` (FR-010). */
export function Snippet({ match }: { match: SearchMatch }) {
  const parts: { text: string; marked: boolean }[] = [];
  let at = 0;
  for (const { start, end } of match.marks) {
    if (start > at) parts.push({ text: match.text.slice(at, start), marked: false });
    parts.push({ text: match.text.slice(start, end), marked: true });
    at = end;
  }
  if (at < match.text.length) parts.push({ text: match.text.slice(at), marked: false });
  return <p className="history-snippet">{parts.map((p, i) => (p.marked ? <mark key={i}>{p.text}</mark> : <Fragment key={i}>{p.text}</Fragment>))}</p>;
}

/** "Plan ✓" with the items it counted for as hover and screen-reader text (FR-009). */
function PlanTag({ items }: { items: HistoryEntry['planItems'] }) {
  if (items.length === 0) return null;
  const detail = `Counted for the plan: ${items.map((i) => i.title).join(', ')}`;
  return <span className="tag tag-plan" title={detail}>Plan ✓<span className="visually-hidden">{` ${detail}`}</span></span>;
}

/** A solo coding attempt (036): the problem and its result, no persona or report (FR-042, FR-046). */
function SoloRow({ entry, solo }: { entry: HistoryEntry; solo: NonNullable<HistoryEntry['solo']> }) {
  const hints = `${solo.hints} ${solo.hints === 1 ? 'hint' : 'hints'}`;
  const facts = [entry.type.name, solo.problem, LANGUAGE_NAMES[solo.language], formatClock(solo.timeMs), hints].join(' · ');
  return (
    <li className="history-row">
      <div className="history-row-main">
        <Link className="history-link" to={`/history/solo/${encodeURIComponent(entry.id)}`}>{dayLabel(entry.startedAt)}</Link>
        <span className="history-facts">{facts}</span>
        <PlanTag items={entry.planItems} />
        <span className={solo.result === 'not-solved' ? 'tag' : 'tag tag-signal'}>{SOLO_RESULT_LABELS[solo.result]}</span>
      </div>
      {entry.match && <Snippet match={entry.match} />}
    </li>
  );
}

function SessionRow({ entry }: { entry: HistoryEntry }) {
  if (entry.solo) return <SoloRow entry={entry} solo={entry.solo} />;
  const count = `${entry.questionCount} ${entry.questionCount === 1 ? 'question' : 'questions'}`;
  const facts = [entry.role ? `for ${entry.role.name}` : '', entry.type.name, entry.level.name, entry.persona.name, count, statusLabel(entry)].filter(Boolean).join(' · ');
  return (
    <li className="history-row">
      <div className="history-row-main">
        <Link className="history-link" to={`/history/${encodeURIComponent(entry.id)}`}>{dayLabel(entry.startedAt)}</Link>
        <span className="history-facts">{facts}</span>
        <PlanTag items={entry.planItems} />
        <span className={entry.report.state === 'ready' ? 'tag tag-signal' : 'tag'}>{reportLabel(entry.report)}</span>
      </div>
      {entry.loop && <Link className="history-loop" to={`/loops/${encodeURIComponent(entry.loop.id)}`}>{loopRoundLabel(entry.loop)}</Link>}
      {entry.match && <Snippet match={entry.match} />}
    </li>
  );
}

/** A coach conversation (030): opens on the Coach screen; applied plan changes link to the plan (FR-002, FR-003). */
function ChatRow({ entry }: { entry: CoachChatEntry }) {
  const messages = `${entry.messageCount} ${entry.messageCount === 1 ? 'message' : 'messages'}`;
  return (
    <li className="history-row history-chat">
      <div className="history-row-main">
        <Link className="history-link" to={`/coach/${encodeURIComponent(entry.id)}`}>{dayLabel(entry.startedAt)}</Link>
        <span className="history-facts">{['Coach', entry.modeName, entry.title, messages].join(' · ')}</span>
        {entry.planChanges.length > 0 && <span className="tag tag-plan">Plan changed</span>}
      </div>
      {entry.planChanges.length > 0 && <p className="history-plan-changes">{entry.planChanges.join('; ')} <Link to="/plan">See plan</Link></p>}
      {entry.match && <Snippet match={entry.match} />}
    </li>
  );
}

/** Sessions and coach chats under one heading per week, newest first: plan weeks inside the plan, else calendar weeks (FR-008, D-105). */
export function SessionList({ records, now, plan }: { records: readonly HistoryRecord[]; now: Date; plan: PlanSpan | null }) {
  return groupByWeek(records, now, plan).map((week) => (
    <section key={week.start.toISOString()} className="history-week" aria-label={week.label}>
      <h2>{week.label}</h2>
      <ul className="history-list">{week.sessions.map((r) => (r.kind === 'session' ? <SessionRow key={`s-${r.id}`} entry={r.entry} /> : <ChatRow key={`c-${r.id}`} entry={r.entry} />))}</ul>
    </section>
  ));
}
