import type { AnswerBy, SessionView } from '@interview-prep/shared';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useDocumentTitle } from '../shell/index.ts';
import { InterviewerVoice, lastInterviewerTurn, useInterviewerVoice, useTtsAvailability } from '../speech/index.ts';
import { effectiveMode, sessionTranscriber, type SttAvailability, useSttAvailability, voiceChoices, VoicePanel, type VoiceReview } from '../voice/index.ts';
import { AnswerBox } from './AnswerBox.tsx';
import { AnswerNotesPanel } from './AnswerNotesPanel.tsx';
import { AnswerShapePanel } from './AnswerShapePanel.tsx';
import { answerContext } from './answerShape.ts';
import { ChoiceGroup } from '../ui/ChoiceGroup.tsx';
import { CoachPanel } from './CoachPanel.tsx';
import { CodingLayout } from './CodingLayout.tsx';
import { Conversation } from './Conversation.tsx';
import { DesignLayout } from './DesignLayout.tsx';
import { LoopEnding } from './LoopEnding.tsx';
import { ScratchpadPanel } from './ScratchpadPanel.tsx';
import { SessionHeader } from './SessionHeader.tsx';
import { inSmallTalk, SmallTalkCard } from './SmallTalkCard.tsx';
import { canStart, useLiveSession } from './useLiveSession.ts';
import { useStartClock } from './useStartClock.ts';

const STAR_TYPES = new Set(['behavioral', 'people-management']);
const sessionPage = (id: string) => `/feedback/${encodeURIComponent(id)}`;
/** The feedback screen grades at once when reached from the end of an interview (007, D-098). */
const GRADE = { grade: true };

function blockedReason(view: SessionView, streaming: boolean): string | undefined {
  if (view.status !== 'active') return 'The interview has ended.';
  if (view.paused) return 'Paused. Press Resume to continue.';
  if (streaming || view.busy || view.phase === 'interviewer') return 'The interviewer is replying…';
  return undefined;
}

function Ending({ view }: { view: SessionView }) {
  // A loop round offers the next round first, not its feedback (023, FR-013).
  if (view.setup.loop) return <LoopEnding view={view} link={view.setup.loop} />;
  if (view.status === 'interrupted') {
    return <p className="notice-warning">This session was interrupted when the app stopped. Its transcript is saved. <Link to={sessionPage(view.id)}>See your session</Link></p>;
  }
  return (
    <div className="card actions">
      <p className="status">{view.status === 'completed' ? 'Interview complete.' : 'This interview has ended.'}</p>
      <Link className="button-primary" to={sessionPage(view.id)} state={GRADE}>See your feedback</Link>
    </div>
  );
}

/** A failed interviewer turn: the plain message and Try again (FR-022). */
function FailureNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="notice-warning live-failure">
      <p>{message}</p>
      <button type="button" className="button" onClick={onRetry}>Try again</button>
    </div>
  );
}

/**
 * What went wrong with the last request. A failed turn, or a turn request that failed before the
 * interviewer started (the session waits for a turn nobody runs), gets Try again (FR-022).
 */
function TurnProblem({ view, error, streaming, onRetry }: { view: SessionView; error: string; streaming: boolean; onRetry: () => void }) {
  if (view.failure && !streaming) return <FailureNotice message={view.failure.message} onRetry={onRetry} />;
  if (error && !streaming && canStart(view)) return <FailureNotice message={error} onRetry={onRetry} />;
  return error ? <p role="alert" className="status status-error">{error}</p> : null;
}

/** The answers already sent for the current question (for the answer shape, FR-018). */
const answeredSoFar = (view: SessionView) =>
  view.transcript.filter((e) => e.speaker === 'you' && e.question === view.questionNumber).map((e) => e.text).join('\n');

/** The Delivery block's answers: the one in review, else the last sent voice answer (026, D-418). */
function deliveryOf(view: SessionView, review: VoiceReview | undefined) {
  const saved = view.delivery ?? [];
  const lastEntry = saved.at(-1);
  const last = lastEntry && { metrics: lastEntry, ...answerContext(view.transcript, lastEntry.answer) };
  return { review: review?.delivery, last, session: saved };
}

/** Seconds to start the last sent answer, when it was measured (026). */
function lastStart(view: SessionView): number | undefined {
  const answers = view.transcript.filter((e) => e.speaker === 'you').length;
  return view.timeToStart?.find((s) => s.answer === answers)?.seconds;
}

/**
 * Answer by: Typing, Push to talk or Hands-free; voice needs speech to text (016, FR-008). While
 * speech to text is checked Typing shows as chosen; picking it then keeps it when the check ends (038).
 */
function AnswerModeSwitch({ mode, stt, onChange }: { mode: AnswerBy; stt: SttAvailability; onChange: (mode: AnswerBy) => void }) {
  const choices = voiceChoices(stt.available);
  const hint = stt.available === false ? <>{stt.reason} <Link to="/settings#speech-title">Settings</Link></> : undefined;
  const pick = (v: string) => onChange(v as AnswerBy);
  return <ChoiceGroup legend="Answer by" name="live-answer-by" value={mode} choices={choices} onChange={pick} onReselect={pick} hint={hint} />;
}

type Voice = ReturnType<typeof useInterviewerVoice>;

type Send = (answer: string, recording?: string, startMs?: number) => Promise<boolean>;

interface AnswerAreaProps {
  view: SessionView;
  send: Send;
  /** Measure the time to start answering (026): the behavioral layout only. */
  timed: boolean;
  blocked: string | undefined;
  draft: string;
  setDraft: (text: string) => void;
  onReview: (review: VoiceReview | undefined) => void;
  voice: Voice;
  onRecording: (recording: boolean) => void;
}

/** One input for the chosen mode: the voice panel for push to talk and hands free, else the typed box (016; 026, D-420). */
function AnswerArea({ view, send, timed, blocked, draft, setDraft, onReview, voice, onRecording }: AnswerAreaProps) {
  const stt = useSttAvailability();
  const [wanted, setWanted] = useState<AnswerBy | undefined>(view.setup.answerBy);
  const mode = effectiveMode(wanted ?? 'typing', stt.available);
  const clock = useStartClock(view.transcript.length, blocked === undefined && !voice.speaking);
  const timedSend = (answer: string, recording?: string) => send(answer, recording, timed ? clock.take() : undefined);
  // The first character of a typed answer is its start (D-444).
  const type = (text: string) => {
    if (draft === '' && text !== '') clock.start();
    // Typing while speech to text is still being checked is a choice: it must not flip to voice and hide the draft.
    if (text !== '' && wanted !== 'typing') setWanted('typing');
    setDraft(text);
  };
  return (
    <>
      <AnswerModeSwitch mode={mode} stt={stt} onChange={setWanted} />
      {mode === 'typing' ? (
        <AnswerBox blocked={blocked} onSend={timedSend} draft={draft} setDraft={type} />
      ) : (
        <VoicePanel
          transcribe={sessionTranscriber(view.id)} mode={mode} turnKey={view.transcript.length} blocked={blocked} unavailable={stt.reason} fillers={stt.fillers}
          onSend={timedSend} onReview={onReview} onRestart={() => void stt.restart()}
          speaking={voice.speaking} beforeRecord={voice.stop} onRecording={onRecording} onAnswerStart={clock.start}
        />
      )}
    </>
  );
}

/** The interviewer's voice for the page: on as set up, switchable, stopped by Pause and End (017). */
function useVoice(view: SessionView | undefined, streaming: string | null) {
  const tts = useTtsAvailability();
  const [wanted, setWanted] = useState<boolean | undefined>(undefined);
  const [hidden, setHidden] = useState(false);
  const [recording, setRecording] = useState(false);
  const enabled = tts.available === true && (wanted ?? view?.setup.interviewerVoice === true);
  const pending = tts.available === undefined && wanted !== false && view?.setup.interviewerVoice === true;
  const voice = useInterviewerVoice({ enabled, entries: view?.transcript, streaming, pending });
  const hasTurn = view !== undefined && lastInterviewerTurn(view.transcript) !== '';
  const controls = { tts, enabled, onToggle: setWanted, voice, hidden, onHide: setHidden, recording, hasTurn };
  // Text stays shown while the voice is off or failing: hiding it would leave nothing to follow.
  return { voice, controls, setRecording, hideText: hidden && enabled && !voice.error };
}

function Live({ id }: { id: string }) {
  const navigate = useNavigate();
  const live = useLiveSession(id);
  const [draft, setDraft] = useState('');
  const [review, setReview] = useState<VoiceReview | undefined>(undefined);
  const { view, viewAt, streaming, sentAnswer, error } = live.state;
  const { voice, controls, setRecording, hideText } = useVoice(view, streaming);
  useDocumentTitle(view ? `${view.labels.type} interview` : 'Interview');
  if (!view) return live.state.loadError ? <p role="alert" className="status status-error">{live.state.loadError}</p> : <p className="hint">Loading the interview…</p>;
  const inLoop = view.setup.loop !== undefined;
  async function end(beforeEnd?: () => Promise<void>) {
    if (!window.confirm('End the interview now? Your transcript is saved.')) return;
    voice.stop();
    // A design or coding round saves its board or code first: an ended session refuses saves (020, 021).
    await beforeEnd?.();
    // A loop round stays here for the between-rounds panel (023, FR-013).
    if ((await live.end()) && !inLoop) navigate(sessionPage(id), { state: GRADE });
  }
  const pause = () => { voice.stop(); void live.pause(); };
  // A design or coding round passes what to save before the session ends (its board or code).
  const round = { busy: streaming !== null || view.busy, onPause: pause, onResume: () => void live.resume(), onEnd: (beforeEnd?: () => Promise<void>) => void end(beforeEnd) };
  // The one-window rounds (036, 037) dock a compact voice row.
  const voiceControls = view.status === 'active' && <InterviewerVoice {...controls} compact={view.coding !== undefined || view.design !== undefined} />;
  const problem = <TurnProblem view={view} error={error} streaming={streaming !== null} onRetry={() => void live.retry()} />;
  const answerArea = (send: Send, timed = false) => (
    <AnswerArea view={view} send={send} timed={timed} blocked={blockedReason(view, streaming !== null)} draft={draft} setDraft={setDraft} onReview={setReview} voice={voice} onRecording={setRecording} />
  );
  if (view.design) {
    // A system design round (020) in one window (037): phases, diagram and notes around the same 006 session.
    return <DesignLayout view={{ ...view, design: view.design }} viewAt={viewAt} live={live} controls={round} voice={voiceControls} problem={problem} ending={<Ending view={view} />} answerArea={answerArea} hideText={hideText} />;
  }
  if (view.coding) {
    // A coding round (021): problem, hints, editor and tests around the same 006 session.
    return <CodingLayout view={{ ...view, coding: view.coding }} viewAt={viewAt} live={live} controls={round} voice={voiceControls} problem={problem} ending={<Ending view={view} />} answerArea={answerArea} hideText={hideText} answerDraft={draft} recording={controls.recording} />;
  }
  return (
    <>
      <SessionHeader view={view} viewAt={viewAt} busy={round.busy} onPause={pause} onResume={round.onResume} onEnd={() => void end()} />
      <div className="live-layout">
        <div className="live-main-column">
          {voiceControls}
          <Conversation entries={view.transcript} streaming={streaming} sentAnswer={sentAnswer} hideInterviewer={hideText} />
          {problem}
          {view.status === 'active' ? answerArea(live.send, true) : <Ending view={view} />}
        </div>
        <aside className="live-side" aria-label="Your notes">
          {inSmallTalk(view) ? <SmallTalkCard /> : <AnswerShapePanel answered={answeredSoFar(view)} draft={review?.text ?? draft} star={STAR_TYPES.has(view.setup.type)} delivery={deliveryOf(view, review)} lastStart={lastStart(view)} />}
          {view.setup.feedback === 'after-each' && <AnswerNotesPanel view={view} />}
          <CoachPanel view={view} draft={review?.text ?? draft} waiting={streaming !== null || view.busy} />
          <ScratchpadPanel id={view.id} initial={view.scratchpad} />
        </aside>
      </div>
    </>
  );
}

/** Live interview in focus mode, typed or by voice: no app navigation (wireframe `live-behavioral`, FR-012; 016). */
export function LiveSessionScreen() {
  const id = useParams().id ?? '';
  // A story rehearsal whose competencies have no question says which question it uses (019, US4).
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  return (
    <main id="main" tabIndex={-1} className="live-screen" aria-labelledby="screen-title">
      {notice && <p className="notice-info">{notice}</p>}
      <Live key={id} id={id} />
    </main>
  );
}
