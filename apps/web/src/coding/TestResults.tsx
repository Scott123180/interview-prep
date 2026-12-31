import { type RunResult, type RunTestResult, runSummary } from '@interview-prep/shared';

function TestRow({ test }: { test: RunTestResult }) {
  return (
    <li className={test.passed ? 'test-row test-pass' : 'test-row test-fail'}>
      <span className="test-mark">{test.passed ? 'Pass' : 'Fail'}</span> <b>{test.name}</b>
      <div className="test-detail">
        <span>Input: <code>{test.input}</code></span>
        <span>Expected: <code>{test.expected}</code></span>
        {!test.passed && !test.error && <span>Got: <code>{test.actual ?? 'nothing'}</code></span>}
        {test.error && <span className="status-error">Error: <code>{test.error}</code></span>}
        {test.stdout && <details><summary>Printed</summary><pre>{test.stdout}</pre></details>}
      </div>
    </li>
  );
}

/** The console's Tests tab: per-test results for the examples, counts only for hidden tests (036 wireframe note 6). */
export function TestList({ run, running, empty }: { run: RunResult | null; running: boolean; empty: string }) {
  if (running) return <p className="hint">Running tests…</p>;
  if (!run) return <p className="hint">{empty}</p>;
  return run.tests.length > 0 ? <ul className="plain-list test-list">{run.tests.map((t) => <TestRow key={t.name} test={t} />)}</ul> : <p className="hint">No example results.</p>;
}

/** The console's summary line: "Run: 2 of 2 examples passed". */
export const runLine = (run: RunResult | null, running: boolean) => (running ? 'Running tests…' : run ? `${run.mode === 'submit' ? 'Submit' : 'Run'}: ${runSummary(run)}` : 'Not run yet');

/** The latest run: per-test results for the examples, counts only for hidden tests (wireframe note 3, FR-009, FR-012). */
export function TestResults({ run, running, title = 'Tests' }: { run: RunResult | null; running: boolean; title?: string }) {
  return (
    <section className="card coding-tests" aria-labelledby="tests-title" aria-busy={running}>
      <h2 id="tests-title">{title}</h2>
      <p role="status" className={run && run.status !== 'completed' ? 'status status-error' : 'status'}>
        {running ? 'Running tests…' : run ? `${run.mode === 'submit' ? 'Submit' : 'Run'}: ${runSummary(run)}` : 'Not run yet'}
      </p>
      {!running && run && run.tests.length > 0 && <ul className="plain-list test-list">{run.tests.map((t) => <TestRow key={t.name} test={t} />)}</ul>}
      {!running && run?.output && <details><summary>Output</summary><pre className="test-output">{run.output}</pre></details>}
    </section>
  );
}
