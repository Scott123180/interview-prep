import { type CoachHint, formatClock, hintsFor, MAX_HINTS_PER_QUESTION, type SessionView } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import { requestCoachHint } from './api.ts';

interface CoachPanelProps {
  view: SessionView;
  /** The typed draft or the transcript in review, sent with a hint request. */
  draft: string;
  /** The interviewer is replying (a turn streams or runs on the server). */
  waiting: boolean;
}

const PRIVACY = "A hint sends the question, your answers so far, your draft and your stories' titles, competencies and results to the provider set for the Coach job.";

/** Why no hint can be asked for now (FR-015); undefined when one can. */
export function hintBlocked(view: SessionView, waiting: boolean): string | undefined {
  if (view.status !== 'active') return 'The interview has ended.';
  if (view.paused) return 'Paused. Resume the interview to ask for a hint.';
  if (view.questionNumber === 0) return 'Hints start with question 1.';
  if (waiting || view.busy || view.phase !== 'answer') return "Wait for the interviewer's question.";
  return undefined;
}

const sameHint = (a: CoachHint, b: CoachHint) => a.question === b.question && a.atMs === b.atMs && a.text === b.text;
/** The session's hints and the ones received since its view was read, in the order given. */
const withReceived = (saved: readonly CoachHint[], received: readonly CoachHint[]) => [...saved, ...received.filter((r) => !saved.some((s) => sameHint(s, r)))];

/** Hint requests, one at a time; with live coach hints, one automatic request per question on this page (FR-016, FR-019). */
function useCoachHints({ view, draft, waiting }: CoachPanelProps) {
  const [state, setState] = useState({ busy: false, error: '' });
  // Hints this page received; kept here so a reply never replaces a newer session view (a turn may have run meanwhile).
  const [received, setReceived] = useState<CoachHint[]>([]);
  const tried = useRef(new Set<number>());
  const hints = withReceived(view.coachHints ?? [], received);
  const question = view.questionNumber;
  const full = hintsFor(hints, question).length >= MAX_HINTS_PER_QUESTION;
  const blocked = hintBlocked(view, waiting);
  async function ask(auto: boolean) {
    setState({ busy: true, error: '' });
    const result = await requestCoachHint(view.id, auto ? { auto } : { draft });
    setState({ busy: false, error: result.ok ? '' : result.error.message });
    const given = result.ok ? result.data.hint : null;
    if (given) setReceived((r) => [...r, given]);
  }
  const wantsAuto = view.setup.feedback === 'hints' && !blocked && !full && !state.busy && !hints.some((h) => h.question === question && h.auto);
  useEffect(() => {
    if (!wantsAuto || tried.current.has(question)) return;
    tried.current.add(question);
    // Started from a callback: the request's state changes are not part of this effect's render.
    void Promise.resolve().then(() => ask(true));
  }, [wantsAuto, question]); // eslint-disable-line react-hooks/exhaustive-deps -- `ask` reads the latest props; `tried` keeps it to once per question
  return { ...state, hints, full, blocked, ask: () => void ask(false) };
}

function HintItem({ hint }: { hint: CoachHint }) {
  return (
    <li>
      <span className="hint">Question {hint.question} · {formatClock(hint.atMs)}{hint.auto && ' · Offered automatically'}</span>
      {hint.story && <p>Your story bank suggests: <strong>{hint.story.title}</strong></p>}
      <p>{hint.text}</p>
    </li>
  );
}

/** The wireframe's coach panel (live-behavioral note 6): hints on request, or by themselves with live coach hints (029). */
export function CoachPanel(props: CoachPanelProps) {
  const { busy, error, hints, full, blocked, ask } = useCoachHints(props);
  const newest = [...hints].reverse();
  const label = busy ? 'Getting a hint…' : full ? 'No more hints for this question' : 'Ask the coach for a hint';
  const last = hints.at(-1);
  return (
    <section className="card coach-panel" aria-labelledby="coach-panel-title">
      <h2 id="coach-panel-title">Coach</h2>
      {newest.length > 0 && <ul className="plain-list hint-list">{newest.map((h, i) => <HintItem key={hints.length - i} hint={h} />)}</ul>}
      <p className="visually-hidden" role="status">{last ? `Coach hint for question ${last.question}: ${last.text}` : ''}</p>
      {error && <p role="alert" className="status status-error">{error}</p>}
      <button type="button" className="button" disabled={blocked !== undefined || busy || full} aria-describedby={blocked ? 'coach-panel-blocked' : undefined} onClick={ask}>{label}</button>
      {blocked && <p id="coach-panel-blocked" className="hint">{blocked}</p>}
      <p className="hint">Hints are noted in the feedback report.</p>
      <p className="hint">{PRIVACY}</p>
    </section>
  );
}
