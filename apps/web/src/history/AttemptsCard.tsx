import { type Attempt, type Highlight, LANGUAGE_NAMES, SOLO_RESULT_LABELS } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { getAttempts } from './api.ts';
import { AnswerAudio } from '../speech/index.ts';
import { CompareAttempts } from './CompareAttempts.tsx';
import { dayLabel, reportLabel } from './format.ts';

const keyOf = (a: Attempt) => `${a.sessionId}#${a.number}`;
const KIND: Record<Highlight['kind'], string> = { strong: 'Strong', vague: 'Vague', filler: 'Filler' };

function Highlights({ highlights }: { highlights: readonly Highlight[] }) {
  if (highlights.length === 0) return null;
  return (
    <ul className="plain-list attempt-highlights" aria-label="Highlights">
      {highlights.map((h, i) => <li key={i}>{`${KIND[h.kind]}: "${h.quote}"`}{h.note && <span className="hint">{` ${h.note}`}</span>}</li>)}
    </ul>
  );
}

interface RowProps {
  attempt: Attempt;
  compare: { checked: boolean; disabled: boolean; toggle: () => void } | null;
}

/** A solo coding attempt (036): opens read-only; nothing to compare (FR-041). */
function SoloAttemptRow({ attempt, solo }: { attempt: Attempt; solo: NonNullable<Attempt['solo']> }) {
  const day = dayLabel(attempt.startedAt);
  return (
    <li className="attempt" aria-label={`Attempt ${day}`}>
      <div className="attempt-main">
        <Link to={`/history/solo/${encodeURIComponent(attempt.sessionId)}`}>{`${day} · Solo coding · ${LANGUAGE_NAMES[solo.language]}`}</Link>
        <span className="tag">{SOLO_RESULT_LABELS[solo.result]}</span>
      </div>
    </li>
  );
}

function AttemptRow({ attempt, compare }: RowProps) {
  if (attempt.solo) return <SoloAttemptRow attempt={attempt} solo={attempt.solo} />;
  const day = dayLabel(attempt.startedAt);
  const sessionLink = `/history/${encodeURIComponent(attempt.sessionId)}`;
  return (
    <li className="attempt" aria-label={`Attempt ${day}`}>
      <div className="attempt-main">
        {compare && <label className="checkbox"><input type="checkbox" checked={compare.checked} disabled={compare.disabled} onChange={compare.toggle} /><span className="visually-hidden">{`Compare ${day}`}</span></label>}
        <Link to={sessionLink}>{`${day} · ${attempt.persona.name} · ${attempt.level.name}`}</Link>
        <span className="tag">{reportLabel(attempt.report)}</span>
        {attempt.review && <span className="tag">{`${attempt.review.score}/5`}</span>}
        {attempt.report.state === 'ready' && <Link to={`/feedback/${encodeURIComponent(attempt.sessionId)}`}>Report</Link>}
      </div>
      {attempt.review && <Highlights highlights={attempt.review.highlights} />}
      {attempt.recordings.map((r) => <AnswerAudio key={r.file} sessionId={attempt.sessionId} file={r.file} />)}
    </li>
  );
}

function AttemptList({ attempts }: { attempts: readonly Attempt[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (key: string) => setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key].slice(-2)));
  const canCompare = attempts.filter((a) => !a.solo).length >= 2;
  const pair = attempts.filter((a) => selected.includes(keyOf(a)));
  return (
    <>
      {canCompare && <p className="hint">Select two attempts to compare them side by side.</p>}
      <ul className="attempt-list" aria-label="Attempts">
        {attempts.map((a) => {
          const checked = selected.includes(keyOf(a));
          const compare = canCompare ? { checked, disabled: !checked && selected.length >= 2, toggle: () => toggle(keyOf(a)) } : null;
          return <AttemptRow key={keyOf(a)} attempt={a} compare={compare} />;
        })}
      </ul>
      {pair.length === 2 && <CompareAttempts pair={[pair[0]!, pair[1]!]} />}
    </>
  );
}

/** "Your attempts" on question detail (wireframe `question` note 5, FR-020 to FR-023). */
export function AttemptsCard({ questionId, practiceLink }: { questionId: string; practiceLink: string | null }) {
  const { state } = useApi(() => getAttempts(questionId), questionId);
  const ref = useRef<HTMLElement>(null);
  const { hash } = useLocation();
  // Arriving from "All attempts" (#attempts): the card renders after loading, so scroll to it then.
  useEffect(() => {
    if (hash === '#attempts' && state.kind === 'ok') ref.current?.scrollIntoView?.();
  }, [hash, state.kind]);
  return (
    <section ref={ref} id="attempts" className="card attempts-card" aria-labelledby="attempts-title">
      <h2 id="attempts-title">Your attempts</h2>
      {state.kind === 'loading' && <p className="hint">Loading your attempts…</p>}
      {state.kind === 'error' && <p role="alert" className="status status-error">{state.error.message}</p>}
      {state.kind === 'ok' && state.data.attempts.length === 0 && (
        <p className="hint">Not practiced yet. {practiceLink && <Link to={practiceLink}>Practice it now</Link>}</p>
      )}
      {state.kind === 'ok' && state.data.attempts.length > 0 && <AttemptList attempts={state.data.attempts} />}
    </section>
  );
}
