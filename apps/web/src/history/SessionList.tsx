import { type CoachChatEntry, type HistoryEntry, loopRoundLabel, type PlanSpan, type SearchMatch } from '@interview-prep/shared';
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

function SessionRow({ entry }: { entry: HistoryEntry }) {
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
