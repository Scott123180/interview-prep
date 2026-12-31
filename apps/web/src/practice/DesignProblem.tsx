import type { DesignView, PhaseView, SessionView } from '@interview-prep/shared';

const budget = (p: PhaseView) => `${Math.round(p.budgetMs / 60_000)}m`;

/** The question as the interviewer first asked it (after any small talk). */
const briefOf = (view: SessionView) => view.transcript.find((e) => e.speaker === 'interviewer' && e.kind === 'question')?.text ?? '';

/**
 * The Problem tab of a design round: the question, the interviewer's opening brief and the suggested
 * time of every phase, readable even when the header drops upcoming times (wireframe note 2, D-581).
 */
export function DesignProblem({ view, hideText }: { view: SessionView & { design: DesignView }; hideText: boolean }) {
  const brief = briefOf(view);
  return (
    <div className="design-problem">
      <h2>{view.questions[0]?.title ?? 'Starting…'}</h2>
      {brief && <p className="msg-text">{hideText ? <span className="hint">Text hidden</span> : brief}</p>}
      <h3 id="design-times-title" className="hint">Suggested times</h3>
      <ul className="design-times" aria-labelledby="design-times-title">
        {view.design.phases.map((p) => (
          <li key={p.id} aria-current={p.state === 'current' ? 'step' : undefined}>{p.name} {budget(p)}</li>
        ))}
      </ul>
    </div>
  );
}
