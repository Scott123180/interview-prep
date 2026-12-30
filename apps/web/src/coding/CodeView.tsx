import { type Language, LANGUAGE_NAMES } from '@interview-prep/shared';
import { LazyEditor } from './LazyEditor.tsx';

/** The final code, read-only, in History and the report (FR-022). */
export function CodeView({ language, code }: { language: Language; code: string | undefined }) {
  return (
    <section className="card" aria-labelledby="final-code-title">
      <h2 id="final-code-title">Final code · {LANGUAGE_NAMES[language]}</h2>
      {code === undefined ? <p className="hint">No code was saved.</p> : <LazyEditor value={code} language={language} label={`Final code, ${LANGUAGE_NAMES[language]}`} readOnly />}
    </section>
  );
}
