import type { Attempt } from '@interview-prep/shared';
import { dayLabel, reportLabel } from './format.ts';
import { Entries } from './TranscriptSections.tsx';

function Items({ label, items }: { label: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <h4>{label}</h4>
      <ul className="plain-list" aria-label={label}>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </>
  );
}

function Column({ attempt }: { attempt: Attempt }) {
  const { review } = attempt;
  return (
    <article className="card compare-column" aria-labelledby={`compare-${attempt.sessionId}-${attempt.number}`}>
      <h3 id={`compare-${attempt.sessionId}-${attempt.number}`}>{`${dayLabel(attempt.startedAt)} · ${attempt.persona.name}`}</h3>
      <p className="hint">{reportLabel(attempt.report)}{review ? ` · ${review.score}/5` : ''}</p>
      <Entries entries={attempt.entries} />
      {review && (
        <>
          <h4>Coach</h4>
          <p>{review.comment}</p>
          <Items label="Strengths" items={review.strengths} />
          <Items label="Gaps" items={review.gaps} />
        </>
      )}
    </article>
  );
}

/** Two attempts side by side, the older first (FR-022). */
export function CompareAttempts({ pair }: { pair: readonly [Attempt, Attempt] }) {
  const ordered = [...pair].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  return (
    <section className="compare" aria-label="Comparison">
      {ordered.map((a) => <Column key={`${a.sessionId}#${a.number}`} attempt={a} />)}
    </section>
  );
}
