import { type CodingView, codingPhaseName, formatClock, type RunMode, type SessionView } from '@interview-prep/shared';
import { type ReactNode, useCallback, useState } from 'react';
import { CodePanel, HintLadder, nudge, ProblemPanel, requestHint, runCode, TestResults, useCodeDraft, useSilence } from '../coding/index.ts';
import { PhaseTracker } from '../design/index.ts';
import { InterviewerPane } from './InterviewerPane.tsx';
import type { useLiveSession } from './useLiveSession.ts';

type Send = (answer: string, recording?: string) => Promise<boolean>;

interface CodingLayoutProps {
  view: SessionView & { coding: CodingView };
  viewAt: number;
  live: ReturnType<typeof useLiveSession>;
  /** The 006 header, given the phase tag and what to do before the session ends (save the code). */
  header: (tag: string, beforeEnd: () => Promise<void>) => ReactNode;
  voice: ReactNode;
  problem: ReactNode;
  ending: ReactNode;
  answerArea: (send: Send) => ReactNode;
  hideText: boolean;
  /** The typed answer so far: typing it is not silence. */
  answerDraft: string;
  /** A voice answer is being recorded: speaking is not silence (FR-014). */
  recording?: boolean;
}

/** Edits, answers, hints, interviewer turns and runs restart the silence clock (FR-014). */
function useActivity(view: SessionView & { coding: CodingView }, streaming: boolean, running: boolean, answerDraft: string) {
  const [edits, setEdits] = useState(0);
  const touch = useCallback(() => setEdits((n) => n + 1), []);
  return { activityKey: `${view.transcript.length}|${streaming}|${running}|${view.paused}|${view.coding.hints.length}|${edits}|${answerDraft}`, touch };
}

/** A live coding round: problem, hints, editor, tests, phases, the interviewer and the answer area (wireframe `live-coding`). */
export function CodingLayout({ view, viewAt, live, header, voice, problem, ending, answerArea, hideText, answerDraft, recording = false }: CodingLayoutProps) {
  const { coding } = view;
  const [running, setRunning] = useState(false);
  const [hint, setHint] = useState({ busy: false, note: '' });
  const streaming = live.state.streaming !== null;
  const { activityKey, touch } = useActivity(view, streaming, running || recording, answerDraft);
  const draft = useCodeDraft(view.id, coding, touch);
  const active = view.status === 'active';
  const send: Send = async (answer, recording) => {
    await draft.flush();
    return live.send(answer, recording);
  };

  async function run(mode: RunMode) {
    setRunning(true);
    const body = draft.take();
    // Saves already queued go first: one landing after the run would put older code back.
    await draft.flush();
    const result = await runCode(view.id, { mode, ...body });
    setRunning(false);
    if (result.ok) live.setView(result.data.session);
    else live.setError(result.error.message);
  }

  async function nextHint() {
    setHint({ busy: true, note: '' });
    const result = await requestHint(view.id);
    setHint({ busy: false, note: result.ok ? (result.data.note ?? '') : '' });
    if (result.ok) live.setView(result.data.session);
    else live.setError(result.error.message);
  }

  const suppressed = !active || view.paused || streaming || view.busy || view.phase !== 'answer' || running || recording;
  const silence = useSilence({
    activityKey, silenceMs: coding.silenceMs, suppressed,
    // A refused nudge (the server saw activity this page did not) is not an error to show.
    onDue: () => void nudge(view.id).then((r) => r.ok && live.setView(r.data)),
  });
  const suggested = coding.suggested ? { id: coding.suggested, name: codingPhaseName(coding.suggested) } : null;
  const tag = silence.showTag ? <p className="badge silent-tag">Silent {formatClock(silence.silentMs)}</p> : null;

  return (
    <>
      {header(`Phase: ${codingPhaseName(coding.phase)}`, draft.flush)}
      <div className="coding-layout">
        <div className="coding-column">
          <ProblemPanel problem={coding.problem} language={draft.language} />
          <HintLadder hints={coding.hints} hintCount={coding.problem?.hintCount ?? 0} busy={hint.busy} disabled={!active} note={hint.note} onHint={() => void nextHint()} />
          <PhaseTracker phases={coding.phases} suggested={suggested} viewAt={viewAt} running={active && !view.paused} disabled={!active} onPhase={(p) => void live.setPhase(p)} />
        </div>
        <div className="coding-column">
          <CodePanel draft={draft} running={running || coding.running} disabled={!active || view.paused} onRun={(mode) => void run(mode)} />
          <TestResults run={coding.lastRun} running={running} />
        </div>
      </div>
      <InterviewerPane view={view} live={live} voice={voice} hideText={hideText} extra={tag} />
      {problem}
      {active ? answerArea(send) : ending}
    </>
  );
}
