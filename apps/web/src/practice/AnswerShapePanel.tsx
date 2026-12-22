import { answerShape, wordCount } from './answerShape.ts';

const PARTS = [
  { key: 'situation', letter: 'S', label: 'Situation' },
  { key: 'task', letter: 'T', label: 'Task' },
  { key: 'action', letter: 'A', label: 'Action' },
  { key: 'result', letter: 'R', label: 'Result' },
] as const;

/** Answer shape: STAR marks for story-type interviews, and the word count (FR-018). */
export function AnswerShapePanel({ answered, draft, star }: { answered: string; draft: string; star: boolean }) {
  const shape = answerShape(`${answered}\n${draft}`);
  return (
    <section className="card" aria-labelledby="shape-title">
      <h2 id="shape-title">Answer shape</h2>
      {star && (
        <ul className="star" aria-label="STAR">
          {PARTS.map((p) => (
            <li key={p.key} className={shape[p.key] ? 'star-part star-found' : 'star-part'} aria-label={`${p.label}: ${shape[p.key] ? 'found' : 'not yet'}`}>
              <b aria-hidden="true">{p.letter}</b>
              <span aria-hidden="true">{p.label}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">Words in this answer: {wordCount(draft)}</p>
    </section>
  );
}
