import { type FeedbackReport, HIRING_SIGNAL_LABELS, HIRING_SIGNALS } from '@interview-prep/shared';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** Constitution VI: the grade is AI-inferred, with its rubric and model (FR-016). */
export function ReportSource({ report }: { report: FeedbackReport }) {
  const { ai } = report;
  return <p className="ai-label">AI-inferred · Rubric: {report.rubric.name} · Graded by {ai.model} ({ai.provider}, {ai.effort} effort) on {day(report.graded)}</p>;
}

/** The six-step hiring signal, marked in text as well as colour (FR-015). */
export function SignalPanel({ report }: { report: FeedbackReport }) {
  const label = HIRING_SIGNAL_LABELS[report.signal];
  return (
    <section className="card" aria-labelledby="signal-title">
      <h2 id="signal-title">Hiring signal</h2>
      <ol className="signal-scale" aria-label="Hiring signal scale">
        {HIRING_SIGNALS.map((s) => (
          <li key={s} className={s === report.signal ? 'signal-step signal-on' : 'signal-step'} aria-current={s === report.signal ? 'true' : undefined}>
            {HIRING_SIGNAL_LABELS[s]}
            {s === report.signal && <span className="visually-hidden"> (this session)</span>}
          </li>
        ))}
      </ol>
      <p className="signal-verdict"><strong>{label} at {report.level.name}</strong></p>
      <p>{report.summary}</p>
    </section>
  );
}

/** Rubric dimensions as 1-5 bars, each with its evidence (FR-015). */
export function RubricPanel({ report }: { report: FeedbackReport }) {
  return (
    <section className="card" aria-labelledby="rubric-title">
      <h2 id="rubric-title">Rubric scores</h2>
      <ul className="plain-list score-list">
        {report.dimensions.map((d) => (
          <li key={d.id}>
            <div className="score-row">
              <span>{d.name}</span>
              <span className="score-bar" role="img" aria-label={`${d.name}: ${d.score} out of 5`}><i style={{ width: `${d.score * 20}%` }} /></span>
              <b className={d.score >= 3 ? 'score-ok' : 'score-low'}>{d.score}</b>
            </div>
            <details className="score-evidence">
              <summary>Evidence</summary>
              <p>{d.comment}</p>
              {d.evidence.length > 0 && <ul className="plain-list">{d.evidence.map((q) => <li key={q}>“{q}”</li>)}</ul>}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 2-4 next steps; adding them to a plan arrives with the coach (FR-019, D-099). */
export function NextSteps({ steps }: { steps: readonly string[] }) {
  return (
    <section className="card" aria-labelledby="next-title">
      <h2 id="next-title">Next steps</h2>
      <ol aria-label="Next steps">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="hint">Adding steps to your prep plan arrives with the coach in M4.</p>
    </section>
  );
}
