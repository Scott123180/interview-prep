import type { PhaseView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { phaseLabel, phaseTime, tickPhases } from './phaseClock.ts';

interface PhaseTrackerProps {
  /** The round's phases (020 design, 021 coding). */
  phases: readonly PhaseView[];
  /** The phase the interviewer suggests moving to, if any. */
  suggested: { id: string; name: string } | null;
  /** When the view arrived; the current phase's time ticks on from it while `running`. */
  viewAt: number;
  running: boolean;
  /** Phase changes are refused once the session ended. */
  disabled: boolean;
  onPhase: (phase: string) => void;
}

function usePassed(viewAt: number, running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return running ? Math.max(0, now - viewAt) : 0;
}

/** The interviewer's suggestion to move on, with Move on (D-324). */
function Suggestion({ suggested: next, disabled, onPhase }: Pick<PhaseTrackerProps, 'suggested' | 'disabled' | 'onPhase'>) {
  return (
    <div className="design-suggestion">
      <p role="status" className="hint">{next ? `The interviewer suggests moving to ${next.name}.` : ''}</p>
      {next && <button type="button" className="button" disabled={disabled} onClick={() => onPhase(next.id)}>Move on</button>}
    </div>
  );
}

/** Phases with their timeboxes; click one to make it current (wireframe note 1, FR-010 to FR-012, D-333). */
export function PhaseTracker({ phases: given, suggested, viewAt, running, disabled, onPhase }: PhaseTrackerProps) {
  const phases = tickPhases(given, usePassed(viewAt, running));
  const index = phases.findIndex((p) => p.state === 'current');
  const next = phases[index + 1];
  return (
    <section className="card design-phases" aria-labelledby="phases-title">
      <h2 id="phases-title">Phases</h2>
      <ol className="phase-list">
        {phases.map((p) => (
          <li key={p.id}>
            <button
              type="button" className={`phase phase-${p.state}`} aria-label={phaseLabel(p)} aria-current={p.state === 'current' ? 'step' : undefined}
              disabled={disabled} onClick={() => p.state !== 'current' && onPhase(p.id)}
            >
              <span className="phase-name">{p.name}</span>
              <span className="phase-time">{p.state === 'current' ? phaseTime(p) : p.state === 'upcoming' ? `${Math.round(p.budgetMs / 60_000)}m` : p.state}</span>
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="button" disabled={disabled || !next} onClick={() => next && onPhase(next.id)}>Next phase</button>
      <p className="hint">Click a phase to make it current.</p>
      <Suggestion suggested={suggested} disabled={disabled} onPhase={onPhase} />
    </section>
  );
}
