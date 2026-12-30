import { HIRING_SIGNAL_LABELS, type LoopRoundStatus, type LoopRoundView, type LoopView } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { getLoop, startNextRound } from '../practice/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { ungraded, useGradeLoop } from './useGradeLoop.ts';

const STATUS: Readonly<Record<LoopRoundStatus, string>> = {
  'not-started': 'Not started',
  active: 'Running',
  completed: 'Complete',
  'ended-early': 'Ended early',
  interrupted: 'Interrupted',
};

const dayText = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const lengthText = (r: LoopRoundView) => (r.minutes === null ? 'question count' : `${r.minutes} min`);
const roundName = (loop: LoopView, n: number | null) => (n === null ? null : loop.rounds[n - 1]);

function RoundItem({ round }: { round: LoopRoundView }) {
  return (
    <li className="loop-round-row">
      <h3>{`Round ${round.number} · ${round.name}`}</h3>
      <p className="hint">{`${round.type.name} · ${round.persona.name} · ${lengthText(round)}`}</p>
      <p>
        <span className="tag">{STATUS[round.status]}</span>
        {!round.report && !round.gradable && round.session && round.status !== 'active' && ' Nothing to grade'}
        {round.report && ` ${HIRING_SIGNAL_LABELS[round.report.signal]}${round.report.score === null ? '' : ` · score ${round.report.score.toFixed(1)} / 5`}`}
      </p>
      {round.session && (
        <div className="actions">
          <Link to={`/feedback/${encodeURIComponent(round.session)}`}>Feedback</Link>
          <Link to={`/history/${encodeURIComponent(round.session)}`}>Session</Link>
        </div>
      )}
    </li>
  );
}

function Debrief({ loop }: { loop: LoopView }) {
  const { debrief } = loop;
  if (!debrief) return null;
  const line = (label: string, n: number | null) => {
    const r = roundName(loop, n);
    return r && <p>{`${label}: Round ${r.number} · ${r.name} (${r.report!.score!.toFixed(1)})`}</p>;
  };
  return (
    <section className="card loop-debrief" aria-labelledby="loop-debrief-title">
      <h2 id="loop-debrief-title">Debrief</h2>
      <p className="signal-verdict">{`Loop signal (practice estimate): ${HIRING_SIGNAL_LABELS[debrief.signal]}`}</p>
      {line('Strongest', debrief.strongest)}
      {/* With every score equal (or one scored round) the weakest round is the strongest one: name it once. */}
      {debrief.weakest !== debrief.strongest && line('Weakest', debrief.weakest)}
    </section>
  );
}

/** The one primary action for the loop's state (FR-017). */
function PrimaryAction({ loop, onStart, onGrade, busy }: { loop: LoopView; onStart: () => void; onGrade: () => void; busy: boolean }) {
  const running = roundName(loop, loop.running);
  if (running?.session) return <Link className="button-primary" to={`/live/${encodeURIComponent(running.session)}`}>{`Rejoin round ${running.number}`}</Link>;
  const next = roundName(loop, loop.next);
  if (next) return <button type="button" className="button-primary" disabled={busy} onClick={onStart}>{`Start round ${next.number}: ${next.name}`}</button>;
  if (ungraded(loop).length > 0) return <button type="button" className="button-primary" disabled={busy} onClick={onGrade}>Grade the loop</button>;
  return null;
}

function Loaded({ loop, reload }: { loop: LoopView; reload: () => void }) {
  useDocumentTitle(loop.title);
  const navigate = useNavigate();
  const grading = useGradeLoop(reload);
  const [start, setStart] = useState<{ busy: boolean; error: string }>({ busy: false, error: '' });
  async function startNext() {
    setStart({ busy: true, error: '' });
    const result = await startNextRound(loop.id);
    if (result.ok) return navigate(`/live/${encodeURIComponent(result.data.session.id)}`);
    setStart({ busy: false, error: result.error.message });
  }
  const { grading: current, error } = grading.state;
  const where = loop.role ? `${loop.role.name}'s rounds` : 'your foundation readiness';
  return (
    <>
      <h1 id="screen-title">{loop.title}</h1>
      <p className="hint">
        {`Created ${dayText(loop.createdAt)} · ${loop.level.name}`}
        {loop.role && <> · <Link to={`/roles/${encodeURIComponent(loop.role.slug)}`}>{loop.role.name}</Link></>}
      </p>
      <p className="hint">Loop file: <code>{loop.file}</code></p>
      <p className="hint">{`Each round is graded on its own, like any session. Graded rounds count toward readiness for ${where}.`}</p>
      <div className="actions">
        <PrimaryAction loop={loop} onStart={() => void startNext()} onGrade={() => grading.grade(loop)} busy={start.busy || current !== null} />
      </div>
      {current && <p role="status" className="status">{`Grading round ${current.number} of ${loop.rounds.length}: ${current.name}…`}</p>}
      {error && (
        <div role="alert" className="notice-warning">
          <p>{error}</p>
          <button type="button" className="button" onClick={() => grading.grade(loop)}>Try again</button>
        </div>
      )}
      {start.error && <p role="alert" className="status status-error">{start.error}</p>}
      <Debrief loop={loop} />
      <ol className="loop-rounds-report" aria-label="Rounds">
        {loop.rounds.map((r) => <RoundItem key={r.number} round={r} />)}
      </ol>
    </>
  );
}

/** An unknown loop, or one whose file cannot be read (the message names the file and field). */
function NotFound({ message, invalid }: { message: string; invalid: boolean }) {
  const title = invalid ? 'This loop cannot be read' : 'Loop not found';
  useDocumentTitle(title);
  return (
    <>
      <h1 id="screen-title">{title}</h1>
      <p>{message}</p>
      <p><Link to="/practice">Back to Practice</Link></p>
    </>
  );
}

/** A full loop: its rounds, the next step, grading and the debrief (contracts/ui.md `/loops/:id`). */
export function LoopScreen() {
  const id = useParams().id ?? '';
  const { state, reload } = useApi(() => getLoop(id), id);
  return (
    <section className="screen" aria-labelledby="screen-title">
      {state.kind === 'loading' && <p className="hint">Loading the loop…</p>}
      {state.kind === 'error' && <NotFound message={state.error.message} invalid={state.error.code === 'validation_failed'} />}
      {state.kind === 'ok' && <Loaded loop={state.data} reload={reload} />}
    </section>
  );
}
