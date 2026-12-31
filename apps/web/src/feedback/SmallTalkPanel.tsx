import type { ReportSmallTalk } from '@interview-prep/shared';

/** The small-talk rating (028, FR-017): separate from the interview's rubric scores. */
export function SmallTalkPanel({ smallTalk }: { smallTalk: ReportSmallTalk }) {
  return (
    <section className="card" aria-labelledby="small-talk-report-title">
      <h2 id="small-talk-report-title">Small talk</h2>
      {'failure' in smallTalk ? (
        <p>{`Small talk could not be rated: ${smallTalk.failure} Grade again to try once more.`}</p>
      ) : (
        <>
          <p className="ai-label">{`AI-inferred · Rubric: ${smallTalk.rubric.name} · not part of the interview score`}</p>
          <p className="signal-verdict"><strong>{`Rating ${smallTalk.rating}/5`}</strong></p>
          <ul className="plain-list score-list">
            {smallTalk.dimensions.map((d) => (
              <li key={d.id}>
                <div className="score-row">
                  <span>{d.name}</span>
                  <span className="score-bar" role="img" aria-label={`${d.name}: ${d.score} out of 5`}><i style={{ width: `${d.score * 20}%` }} /></span>
                  <b className={d.score >= 3 ? 'score-ok' : 'score-low'}>{d.score}</b>
                </div>
                <p className="hint">{d.comment}</p>
              </li>
            ))}
          </ul>
          <p>{smallTalk.summary}</p>
          <p><strong>Tip:</strong> {smallTalk.tip}</p>
        </>
      )}
    </section>
  );
}
