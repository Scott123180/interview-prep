import { type CodingProblemView, type Language, LANGUAGE_NAMES } from '@interview-prep/shared';
import type { ReactNode } from 'react';

/** The statement's paragraphs and fenced code blocks (the question file is Markdown). */
function Statement({ text }: { text: string }) {
  const parts = text.split(/^```[^\n]*$/m);
  return (
    <>
      {parts.map((part, i) => {
        const trimmed = part.replace(/^\n+|\n+$/g, '');
        if (!trimmed) return null;
        return i % 2 === 1 ? <pre key={i} className="problem-code">{trimmed}</pre> : <p key={i} className="question-text">{trimmed}</p>;
      })}
    </>
  );
}

/** The problem: statement, signature, examples and constraints from the question file (wireframe note 1). */
export function ProblemPanel({ problem, language, tags = [], children }: { problem: CodingProblemView | null; language: Language; tags?: readonly string[]; children?: ReactNode }) {
  if (!problem) return <div className="coding-problem"><p className="hint">The problem file is no longer in the library.</p></div>;
  return (
    <div className="coding-problem">
      <h2 id="problem-title">
        {problem.title} {problem.difficulty && <span className="badge">{problem.difficulty}</span>} {tags.map((t) => <span key={t} className="badge">{t}</span>)}
      </h2>
      <Statement text={problem.statement} />
      {problem.languages[language] && <p className="hint">{LANGUAGE_NAMES[language]}: <code>{problem.languages[language].signature}</code></p>}
      <h3>Examples</h3>
      <ul className="plain-list coding-examples">
        {problem.examples.map((e) => (
          <li key={e.name}><code>{problem.function}({e.input}) → {e.expected}</code></li>
        ))}
      </ul>
      {problem.constraints.length > 0 && (
        <>
          <h3>Constraints</h3>
          <ul className="plain-list">{problem.constraints.map((c) => <li key={c}>{c}</li>)}</ul>
        </>
      )}
      {children}
    </div>
  );
}
