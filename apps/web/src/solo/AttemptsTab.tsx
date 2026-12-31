import { formatClock, LANGUAGE_NAMES, SOLO_RESULT_LABELS, type SoloAttemptSummary } from '@interview-prep/shared';
import { Link } from 'react-router';

const day = (iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** One line per earlier attempt: date, language, result, hidden tests, time, hints (FR-027). */
export function attemptLine(a: SoloAttemptSummary): string {
  const hidden = a.hidden ? ` · hidden ${a.hidden.passed} of ${a.hidden.total}` : '';
  return `${day(a.startedAt)} · ${LANGUAGE_NAMES[a.language]} · ${SOLO_RESULT_LABELS[a.result].toLowerCase()}${hidden} · ${formatClock(a.solveMs ?? a.timeMs)} · ${plural(a.hints, 'hint')}`;
}

/** Earlier attempts at this problem; each opens read-only in History (wireframe note 2). */
export function AttemptsTab({ attempts, current }: { attempts: readonly SoloAttemptSummary[]; current: string | null }) {
  const earlier = attempts.filter((a) => a.id !== current);
  if (earlier.length === 0) return <p className="hint">No earlier attempts at this problem.</p>;
  return (
    <>
      <ul className="plain-list solo-attempts">
        {earlier.map((a) => <li key={a.id}><Link to={`/history/solo/${encodeURIComponent(a.id)}`}>{attemptLine(a)}</Link></li>)}
      </ul>
      <p className="hint">Each attempt opens read-only in History.</p>
    </>
  );
}
