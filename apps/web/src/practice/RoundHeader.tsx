import { loopRoundLabel, type PhaseView, type SessionView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { type HeaderFit, useHeaderFit } from '../coding/workspace/index.ts';
import { phaseLabel, phaseTime, tickPhases } from '../design/phaseClock.ts';
import { useClockText } from './SessionHeader.tsx';

export interface RoundControls {
  busy: boolean;
  onPause: () => void;
  onResume: () => void;
  /** End the interview; `beforeEnd` saves the code first. */
  onEnd: (beforeEnd?: () => Promise<void>) => void;
}

interface RoundHeaderProps {
  view: SessionView;
  viewAt: number;
  phases: readonly PhaseView[];
  onPhase: (phase: string) => void;
  controls: RoundControls;
  beforeEnd: () => Promise<void>;
  onHelp: () => void;
}

const providerName = (p: string) => (p === 'fake' ? 'fake provider (test mode)' : p === 'claude' ? 'Claude' : 'Gemini');

/** "Claude · <model> · effort low · Senior": shown wide, else in the round name's tooltip (D-557). */
export const aiLine = (view: SessionView) =>
  `${providerName(view.ai.provider)} · ${view.ai.model} · effort ${view.ai.effort} · ${view.labels.level}${view.labels.role ? ` · For ${view.labels.role}` : ''}`;

function usePassed(viewAt: number, running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return running ? Math.max(0, now - viewAt) : 0;
}

const ROUND_FITS: readonly HeaderFit[] = ['full', 'mid', 'short', 'menu', 'tight'];

const budget = (p: PhaseView) => `${Math.round(p.budgetMs / 60_000)}m`;

/** Pills that never shrink: done ticked, the current one with its time, upcoming with their timebox (dropped when the header is short of room). */
function PhaseStepper({ phases, disabled, onPhase }: { phases: readonly PhaseView[]; disabled: boolean; onPhase: (id: string) => void }) {
  return (
    <div className="phase-stepper" role="group" aria-label="Phases">
      {phases.map((p) => (
        <button key={p.id} type="button" className={`phase-pill phase-pill-${p.state}`} aria-label={phaseLabel(p)} aria-current={p.state === 'current' ? 'step' : undefined}
          disabled={disabled} onClick={() => p.state !== 'current' && onPhase(p.id)}>
          {p.name}
          {p.state === 'current' && <span className="phase-pill-time"> {phaseTime(p)}</span>}
          {p.state === 'upcoming' && <span className="phase-budget"> {budget(p)}</span>}
        </button>
      ))}
    </div>
  );
}

/** The phase menu that replaces the stepper when even the short pills do not fit (D-557). */
function PhaseMenu({ phases, disabled, onPhase }: { phases: readonly PhaseView[]; disabled: boolean; onPhase: (id: string) => void }) {
  const current = phases.find((p) => p.state === 'current');
  return (
    <select className="input phase-menu ws-compact" aria-label="Phase" value={current?.id ?? ''} disabled={disabled} onChange={(e) => onPhase(e.target.value)}>
      {phases.map((p) => (
        <option key={p.id} value={p.id}>{p.name}{p.state === 'done' ? ' ✓' : p.state === 'current' ? ` ${phaseTime(p)}` : p.state === 'skipped' ? ' (skipped)' : ''}</option>
      ))}
    </select>
  );
}

/** The round's one-row header (wireframe `live-coding` note 1, FR-001, FR-002). */
export function RoundHeader({ view, viewAt, phases: given, onPhase, controls, beforeEnd, onHelp }: RoundHeaderProps) {
  const active = view.status === 'active';
  const time = useClockText(view, viewAt);
  const phases = tickPhases(given, usePassed(viewAt, active && !view.paused));
  const ai = aiLine(view);
  const head = useHeaderFit<HTMLElement>(ROUND_FITS);
  return (
    <header ref={head} className="ws-head">
      <h1 id="screen-title" className="ws-title" title={`${view.labels.type} · ${view.labels.persona} · ${ai}`}>{view.labels.type} <span className="ws-persona">· {view.labels.persona}</span></h1>
      <span className="hint ws-ai">{ai}</span>
      {view.setup.loop && <span className="tag ws-loop">{loopRoundLabel(view.setup.loop)}</span>}
      <PhaseStepper phases={phases} disabled={!active} onPhase={onPhase} />
      <PhaseMenu phases={phases} disabled={!active} onPhase={onPhase} />
      <span className="spacer" />
      <span className="ws-time">{time}</span>
      <button type="button" className="button-ghost ws-compact" aria-label="Keyboard shortcuts" onClick={onHelp}>?</button>
      {active && (view.paused
        ? <button type="button" className="button ws-compact" onClick={controls.onResume}>Resume</button>
        : <button type="button" className="button ws-compact" onClick={controls.onPause} disabled={controls.busy}>Pause</button>)}
      {active && <button type="button" className="button ws-compact" onClick={() => controls.onEnd(beforeEnd)}>End interview</button>}
    </header>
  );
}
