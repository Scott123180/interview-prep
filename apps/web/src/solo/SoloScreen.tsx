import { type Language, LanguageSchema, type RunMode, type SoloAttemptView, type SoloProblemView, type SoloTimer } from '@interview-prep/shared';
import { type ReactNode, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { dataOf, useApi } from '../api/useApi.ts';
import { CodePanel, HintLadder, ProblemPanel, runLine, TestList } from '../coding/index.ts';
import { Console, type Shortcut, useWorkspaceSizes, Workspace } from '../coding/workspace/index.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { Tabs } from '../ui/Tabs.tsx';
import { getProblem, setAttemptTimer } from './api.ts';
import { AttemptsTab } from './AttemptsTab.tsx';
import { readPrefs } from './prefs.ts';
import { ResultPanel } from './ResultPanel.tsx';
import { SoloHeader } from './SoloHeader.tsx';
import { useSoloActions } from './useSoloActions.ts';
import { useSoloClock } from './useSoloClock.ts';
import { useSoloDraft } from './useSoloDraft.ts';

const SOLO_SHORTCUTS: readonly Shortcut[] = [
  { keys: 'Ctrl+Enter', what: 'Run tests' },
  { keys: 'Ctrl+Shift+Enter', what: 'Submit' },
  { keys: 'F6 / Shift+F6', what: 'Move between problem, editor and test results' },
  { keys: 'Escape, then Tab', what: 'Leave the editor' },
  { keys: '?', what: 'This list' },
];
const SOLO_AREAS = [{ id: 'problem', label: 'Problem' }, { id: 'code', label: 'Code' }, { id: 'tests', label: 'Tests' }];
/** After a Submit the console grows to show the result; the editor keeps about 12 lines (FR-030). */
const RESULT_CONSOLE = 55;

/** The whole ladder and the reference complexity, once Show approach or a Submit opened them (FR-028). */
function AllHints({ attempt }: { attempt: SoloAttemptView }) {
  if (!attempt.unlocked) return null;
  return (
    <section className="solo-card" aria-labelledby="all-hints-title">
      <h3 id="all-hints-title">All hints</h3>
      <ol className="plain-list">{attempt.allHints.map((h) => <li key={h}>{h}</li>)}</ol>
      {attempt.complexity && <p className="hint">Reference complexity: {attempt.complexity.time} time · {attempt.complexity.space} space</p>}
    </section>
  );
}

function usePanes(view: SoloProblemView, attempt: SoloAttemptView | null, draft: ReturnType<typeof useSoloDraft>, actions: ReturnType<typeof useSoloActions>) {
  const [pane, setPane] = useState('problem');
  const hintCount = attempt?.hintCount ?? view.problem.hintCount;
  const tabs = [
    { id: 'problem', label: 'Problem' },
    { id: 'hints', label: 'Hints', badge: `${attempt?.hints.length ?? 0} of ${hintCount}` },
    { id: 'attempts', label: 'Attempts', badge: String(view.attempts.filter((a) => a.id !== attempt?.id).length) },
  ];
  const panes: Record<string, ReactNode> = {
    problem: (
      <ProblemPanel problem={view.problem} language={draft.language}>
        {view.whyAsked && <details><summary>Why interviewers ask it</summary><p>{view.whyAsked}</p></details>}
      </ProblemPanel>
    ),
    hints: (
      <>
        <HintLadder solo hints={attempt?.hints ?? []} hintCount={hintCount} busy={actions.busy === 'hints'} disabled={false} note="" onHint={() => void actions.act('hints')} />
        {attempt && <AllHints attempt={attempt} />}
      </>
    ),
    attempts: <AttemptsTab attempts={view.attempts} current={attempt?.id ?? null} />,
  };
  return { pane, setPane, tabs, content: panes[pane] };
}

function useConsole() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState('tests');
  return { open, setOpen, tab, setTab, toggle: () => setOpen((o) => !o) };
}

/** The solving screen for one problem (wireframe `coding-practice`, FR-026 to FR-035). */
function SoloWorkspace({ view, language, fresh }: { view: SoloProblemView; language: Language; fresh: boolean }) {
  const prefs = readPrefs();
  const [attempt, setShown] = useState<SoloAttemptView | null>(view.attempt);
  // Once a fresh attempt exists, a reload resumes it: `fresh=1` leaves the address without a remount.
  const setAttempt = (next: SoloAttemptView) => {
    if (fresh) dropFresh();
    setShown(next);
  };
  const [timer, setTimer] = useState<SoloTimer>(view.attempt?.timer ?? prefs.timer);
  const clock = useSoloClock(view.attempt?.timeMs ?? 0);
  const draft = useSoloDraft({ problem: view.problem, attempt: view.attempt, language, timer, elapsed: clock.elapsed, onAttempt: setAttempt });
  const actions = useSoloActions(view.problem.id, draft, clock.elapsed, setAttempt);
  const panes = usePanes(view, attempt, draft, actions);
  const consoleState = useConsole();
  const sizes = useWorkspaceSizes('solo');
  const run = async (mode: RunMode) => {
    consoleState.setOpen(true);
    consoleState.setTab('tests');
    const result = await actions.run(mode);
    if (result?.mode !== 'submit') return;
    consoleState.setTab('result');
    if (sizes.sizes.console < RESULT_CONSOLE) sizes.setConsole(RESULT_CONSOLE);
  };
  const chooseTimer = (next: SoloTimer) => {
    setTimer(next);
    if (attempt) void setAttemptTimer(attempt.id, next).then((r) => r.ok && setAttempt(r.data));
  };
  const status = attempt?.solved || view.status === 'solved' ? 'solved' : attempt || view.status === 'attempted' ? 'attempted' : 'new';
  const last = actions.lastRun ?? attempt?.lastRun ?? null;
  const consoleTabs = [
    { id: 'tests', label: 'Tests', content: <TestList run={last} running={actions.running} empty="Run tests checks the examples. Submit runs the hidden tests too and shows your result." /> },
    { id: 'output', label: 'Output', content: <pre className="test-output">{last?.output || '(nothing printed)'}</pre> },
    ...(attempt && attempt.submits > 0 ? [{
      id: 'result', label: 'Result', content: (
        <ResultPanel attempt={attempt} languages={draft.languages}
          review={{ busy: actions.busy === 'review', error: actions.error.action === 'review' ? actions.error.message : '', run: () => void actions.act('review') }}
          reference={{ busy: actions.busy === 'reference', show: () => void actions.act('reference') }}
          onAllHints={() => panes.setPane('hints')} onNext={() => void actions.next()} onAgain={actions.again} />
      ),
    }] : []),
  ];
  const problemError = actions.error.message && !['review'].includes(actions.error.action) ? <p role="alert" className="status status-error ws-notice">{actions.error.message}</p> : null;
  return (
    <Workspace
      label="Solo coding" areasLabel="Solve areas" areas={SOLO_AREAS} sizes={sizes} shortcuts={SOLO_SHORTCUTS}
      actions={{ run: () => void run('run'), submit: () => void run('submit') }}
      header={(openHelp) => (
        <SoloHeader title={view.problem.title} difficulty={view.problem.difficulty ?? null} pattern={view.pattern.name} status={status}
          timer={timer} onTimer={chooseTimer} elapsedMs={clock.ms}
          approachShown={attempt?.approachAtMs !== null && attempt?.approachAtMs !== undefined}
          onApproach={() => { panes.setPane('hints'); if (attempt?.approachAtMs == null) void actions.act('approach'); }}
          onHelp={openHelp} onNext={() => void actions.next()} nextBusy={false} />
      )}
      problem={
        <>
          <Tabs label="Problem pane" idPrefix="solo-pane" variant="pane" tabs={panes.tabs} selected={panes.pane} onSelect={panes.setPane} />
          {problemError}
          <div className="ws-scroll" role="tabpanel" tabIndex={0} id={`solo-pane-panel-${panes.pane}`} aria-labelledby={`solo-pane-tab-${panes.pane}`}>{panes.content}</div>
        </>
      }
      main={{ area: 'code', label: 'Code', node: <CodePanel draft={draft} running={actions.running} disabled={false} onRun={(mode) => void run(mode)} primary="submit" /> }}
      lower={{
        area: 'tests', label: 'Test results', open: consoleState.open, node: (
          <Console idPrefix="solo-console" tabs={consoleTabs} selected={consoleState.tab} onSelect={consoleState.setTab} open={consoleState.open} onToggle={consoleState.toggle}
            summary={runLine(last, actions.running)} failed={last !== null && last.status !== 'completed'} />
        ),
      }}
    />
  );
}

function dropFresh(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('fresh')) return;
  url.searchParams.delete('fresh');
  window.history.replaceState(window.history.state, '', url);
}

/** Solo coding in focus mode: `/solo/:questionId[?language=&fresh=1]` (D-559, FR-033). */
export function SoloScreen() {
  const id = useParams().questionId ?? '';
  const [params] = useSearchParams();
  const fresh = params.get('fresh') === '1';
  const asked = LanguageSchema.safeParse(params.get('language')).data;
  const loaded = useApi(() => getProblem(id), `${id}|${params.toString()}`);
  const view = dataOf(loaded.state);
  useDocumentTitle(view ? `Solve: ${view.problem.title}` : 'Solve a problem');
  let body: ReactNode;
  if (loaded.state.kind === 'error') body = <div className="screen"><p role="alert" className="status status-error">{loaded.state.error.message}</p><Link to="/practice?tab=solve">Back to Solve problems</Link></div>;
  else if (!view) body = <p className="hint">Loading the problem…</p>;
  else body = <SoloWorkspace key={`${id}|${params.toString()}`} view={fresh ? { ...view, attempt: null } : view} language={asked ?? readPrefs().language} fresh={fresh} />;
  return <main id="main" tabIndex={-1} className="live-screen solo-screen" aria-labelledby="screen-title">{body}</main>;
}
