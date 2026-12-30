import { formatClock, type ReportDesign } from '@interview-prep/shared';

/** Each phase with its time against the timebox and the grader's comment (020, reused by 021). */
export function PhaseReview({ phases }: { phases: ReportDesign['phases'] }) {
  return (
    <section className="card" aria-labelledby="phase-review-title">
      <h2 id="phase-review-title">Phase review</h2>
      <div className="phase-review">
        <table className="question-table">
          <thead><tr><th scope="col">Phase</th><th scope="col">Time</th><th scope="col">Comment</th></tr></thead>
          <tbody>
            {phases.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.name}</th>
                <td className={p.used > p.budget ? 'score-low' : undefined}>{p.reached ? `${formatClock(p.used * 1000)} / ${formatClock(p.budget * 1000)}` : 'Not reached'}</td>
                <td>{p.comment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** A system design round's per-phase review and diagram comments (FR-021, contracts/ui.md). */
export function DesignReview({ design }: { design: ReportDesign }) {
  return (
    <>
      <PhaseReview phases={design.phases} />
      {design.comments.length > 0 && (
        <section className="card" aria-labelledby="diagram-comments-title">
          <h2 id="diagram-comments-title">Diagram comments</h2>
          <ul className="plain-list design-comments">{design.comments.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
      )}
    </>
  );
}
