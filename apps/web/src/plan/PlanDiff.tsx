import { type DiffEntry, type DiffTarget, hoursText, type PlanDiffView } from '@interview-prep/shared';
import { hoursOf } from './format.ts';

/**
 * What a plan change would do (specs/014-replan/contracts/ui.md, PlanDiff): items dropped, kept,
 * moved and added with their reasons, hours per week and practice toward readiness targets.
 * Shared with the coach's plan proposals (015).
 */

const MARKS: Record<DiffEntry['kind'], { mark: string; spoken: string }> = {
  drop: { mark: '−', spoken: 'Dropped' },
  keep: { mark: '=', spoken: 'Kept' },
  move: { mark: '→', spoken: 'Moved' },
  add: { mark: '+', spoken: 'Added' },
};

function entryText(e: DiffEntry): string {
  if (e.kind === 'move') return `${e.title} moves from week ${e.fromWeek} to week ${e.toWeek}`;
  if (e.kind === 'add') return `${e.title} (week ${e.toWeek})`;
  return e.title;
}

function ChangeRow({ entry }: { entry: DiffEntry }) {
  const { mark, spoken } = MARKS[entry.kind];
  return (
    <li className={`diff-row diff-${entry.kind}`}>
      <span className="diff-mark" aria-hidden="true">{mark}</span>
      <span className="visually-hidden">{`${spoken}: `}</span>
      <span className="diff-title">{entryText(entry)}</span>
      <span className="tag tag-muted">{entry.layerName}</span>
      <span className="hint diff-reason">{entry.reason}</span>
    </li>
  );
}

const targetName = (t: DiffTarget) => [t.layerName, t.round, t.categoryName].filter(Boolean).join(' · ');

function Targets({ targets }: { targets: readonly DiffTarget[] }) {
  if (targets.length === 0) return <p className="hint">Your plan has no readiness targets.</p>;
  return (
    <ul className="diff-targets" aria-label="Readiness targets">
      {targets.map((t) => (
        <li key={targetName(t)}>
          {`${targetName(t)}: ${hoursText(t.minutesBefore)} → ${hoursText(t.minutesAfter)} of practice`}
          {t.minutesAfter === 0 && t.minutesBefore > 0 && <span className="tag tag-signal">No practice left</span>}
        </li>
      ))}
    </ul>
  );
}

function Hours({ weeks }: { weeks: PlanDiffView['weeks'] }) {
  return (
    <table className="diff-hours">
      <caption>Hours per week</caption>
      <thead><tr><th scope="col">Week</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
      <tbody>
        {weeks.map((w) => (
          <tr key={w.number}>
            <th scope="row">{`Week ${w.number}`}</th>
            <td>{w.availableBefore === 0 ? 'Not in the plan' : hoursOf(w.plannedBefore, w.availableBefore)}</td>
            <td>{hoursOf(w.plannedAfter, w.availableAfter)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** `title` replaces the option heading (the coach's proposal card, 015). */
export function PlanDiff({ preview, title }: { preview: PlanDiffView; title?: string }) {
  const label = title ?? `What ${preview.label} changes`;
  return (
    <section className="card plan-diff" aria-label={label}>
      <h2>{title ?? `What “${preview.label.toLowerCase()}” changes`}</h2>
      <p className="hint">{preview.summary}</p>
      {preview.changes.length === 0 ? <p>No items are dropped, moved or added.</p> : (
        <ul className="diff-list" aria-label="Changes">{preview.changes.map((e) => <ChangeRow key={`${e.kind}-${e.id}`} entry={e} />)}</ul>
      )}
      {preview.warnings.length > 0 && <div className="notice-warning">{preview.warnings.map((w) => <p key={w}>{w}</p>)}</div>}
      <Hours weeks={preview.weeks} />
      <h3>Readiness targets</h3>
      <Targets targets={preview.readiness} />
    </section>
  );
}
