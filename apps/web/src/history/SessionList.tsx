import { type HistoryEntry, loopRoundLabel, type SearchMatch } from '@interview-prep/shared';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { dayLabel, reportLabel, statusLabel } from './format.ts';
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

function Row({ entry }: { entry: HistoryEntry }) {
  const count = `${entry.questionCount} ${entry.questionCount === 1 ? 'question' : 'questions'}`;
  const facts = [entry.role ? `for ${entry.role.name}` : '', entry.type.name, entry.level.name, entry.persona.name, count, statusLabel(entry)].filter(Boolean).join(' · ');
  return (
    <li className="history-row">
      <div className="history-row-main">
        <Link className="history-link" to={`/history/${encodeURIComponent(entry.id)}`}>{dayLabel(entry.startedAt)}</Link>
        <span className="history-facts">{facts}</span>
        <span className={entry.report.state === 'ready' ? 'tag tag-signal' : 'tag'}>{reportLabel(entry.report)}</span>
      </div>
      {entry.loop && <Link className="history-loop" to={`/loops/${encodeURIComponent(entry.loop.id)}`}>{loopRoundLabel(entry.loop)}</Link>}
      {entry.match && <Snippet match={entry.match} />}
    </li>
  );
}

/** Sessions under one heading per calendar week, newest first (FR-004, D-105). */
export function SessionList({ sessions, now }: { sessions: readonly HistoryEntry[]; now: Date }) {
  return groupByWeek(sessions, now).map((week) => (
    <section key={week.start.toISOString()} className="history-week" aria-label={week.label}>
      <h2>{week.label}</h2>
      <ul className="history-list">{week.sessions.map((e) => <Row key={e.id} entry={e} />)}</ul>
    </section>
  ));
}
