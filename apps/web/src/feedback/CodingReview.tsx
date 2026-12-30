import { formatClock, LANGUAGE_NAMES, type ReportCoding } from '@interview-prep/shared';
import { PhaseReview } from './DesignReview.tsx';

const testsLine = (t: NonNullable<ReportCoding['tests']>) =>
  `${t.passed} of ${t.total} visible tests passed${t.hidden ? ` · hidden tests: ${t.hidden.passed} of ${t.hidden.total} passed` : ''}${t.status === 'completed' ? '' : ` (${t.status})`}`;

/** The final code with line numbers, each comment under its line (FR-021). */
function CommentedCode({ code, comments }: { code: string; comments: ReportCoding['comments'] }) {
  const byLine = new Map<number, string[]>();
  for (const c of comments) byLine.set(c.line, [...(byLine.get(c.line) ?? []), c.comment]);
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <ol className="code-listing">
      {lines.map((text, i) => (
        <li key={i} value={i + 1}>
          <code>{text || ' '}</code>
          {byLine.get(i + 1)?.map((c) => <p key={c} className="code-comment">Line {i + 1}: {c}</p>)}
        </li>
      ))}
    </ol>
  );
}

/** A coding round's tests, hints, complexity, comments by code line and phases (021 FR-021). */
export function CodingReview({ coding, code }: { coding: ReportCoding; code: string | undefined }) {
  return (
    <>
      <section className="card" aria-labelledby="coding-tests-title">
        <h2 id="coding-tests-title">Tests · {LANGUAGE_NAMES[coding.language]}</h2>
        <p>{coding.tests ? testsLine(coding.tests) : 'The tests were never run.'}</p>
      </section>
      <section className="card" aria-labelledby="coding-hints-title">
        <h2 id="coding-hints-title">Hints used</h2>
        {coding.hints.length === 0 ? <p>No hints used.</p> : (
          <>
            <ol className="plain-list hint-list">{coding.hints.map((h) => <li key={h.rung}><span className="hint">Hint {h.rung} · {formatClock(h.at * 1000)}</span><p>{h.text}</p></li>)}</ol>
            {coding.cap !== null && <p className="hint">Independence is capped at {coding.cap}/5 for the hints used.</p>}
          </>
        )}
      </section>
      <section className="card" aria-labelledby="coding-complexity-title">
        <h2 id="coding-complexity-title">Complexity</h2>
        <p>{coding.complexity || 'No comment on the complexity.'}</p>
      </section>
      <section className="card code-comments" aria-labelledby="code-comments-title">
        <h2 id="code-comments-title">Code comments</h2>
        {code === undefined ? <ul className="plain-list">{coding.comments.map((c) => <li key={`${c.line}-${c.comment}`}>Line {c.line}: {c.comment}</li>)}</ul> : <CommentedCode code={code} comments={coding.comments} />}
        {coding.comments.length === 0 && <p className="hint">No comments on the code.</p>}
      </section>
      <PhaseReview phases={coding.phases} />
    </>
  );
}
